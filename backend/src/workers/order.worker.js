import "dotenv/config";
import prisma from "../lib/prisma.js";
import {
  connectRabbitMQ,
  onRabbitReady,
  QUEUES,
  DLX,
  ROUTING_KEYS,
  RETRY_EXCHANGE,
  RETRY_TIERS,
} from "../config/rabbitmq.js";
import { deleteByPrefix } from "../utils/cache.utils.js";
import { setOrderStatusCache } from "../utils/orderStatus.utils.js";

import { notifyOrderStatus } from "../services/notification.service.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const MAX_RETRIES = RETRY_TIERS.length;

// No retry need error (bad payload)
class PermanentError extends Error {}

const publishConfirmed = (ch, exchange, routingKey, content, options) =>
  new Promise((resolve, reject) => {
    ch.publish(exchange, routingKey, content, options, (err) =>
      err ? reject(err) : resolve()
    );
  });

const sendToRetry = (ch, msg, retryCount, err) => {
  const tier = RETRY_TIERS[retryCount];
  return publishConfirmed(ch, RETRY_EXCHANGE, tier.routingKey, msg.content, {
    persistent: true,
    contentType: "application/json",
    messageId: msg.properties.messageId,
    headers: {
      "x-retry-count": retryCount + 1,
      "x-last-error": err.message,
    },
  });
};

const sendToDlq = (ch, msg, retryCount, err) =>
  publishConfirmed(ch, DLX, ROUTING_KEYS.ORDER_FAILED, msg.content, {
    persistent: true,
    contentType: "application/json",
    messageId: msg.properties.messageId,
    headers: {
      "x-retry-count": retryCount,
      "x-error": err.message,
      "x-failed-at": new Date().toISOString(),
    },
  });

// Dummy payment: 80% success
const simulatePayment = async () => {
  await sleep(2000);
  return Math.random() > 0.2;
};

const transition = async (order, from, to) => {
  const result = await prisma.order.updateMany({
    where: { id: order.id, status: from },
    data: { status: to },
  });

  if (result.count !== 1) return false; // status updated by other (cancel, duplicate message)

  await setOrderStatusCache(order.id, order.userId, to);
  console.log(`Order ${order.id}: ${to}`);

  notifyOrderStatus(order, to);
  return true;
};

const handlePaymentFailure = async (order) => {
  const failed = await prisma.$transaction(async (tx) => {
    const updated = await tx.order.updateMany({
      where: { id: order.id, status: "PENDING" },
      data: { status: "FAILED" },
    });

    if (updated.count !== 1) return false;

    const sortedItems = [...order.items].sort((a, b) =>
      a.productId.localeCompare(b.productId)
    );
    for (const item of sortedItems) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } },
      });
    }

    return true;
  });

  if (failed) {
    await setOrderStatusCache(order.id, order.userId, "FAILED");
    await deleteByPrefix("products:"); // stock badla, product cache purana
    notifyOrderStatus(order, "FAILED");
    console.log(`Order ${order.id}: payment FAILED, stock restored`);
  }
};

// const processOrder = async (orderId) => {
//   const order = await prisma.order.findUnique({
//     where: { id: orderId },
//     include: { items: true },
//   });

//   if (!order) {
//     console.warn(`Order ${orderId} not found, skipping`);
//     return;
//   }

//   // Idempotency: duplicate message aaye to dobara process nahi hoga
//   if (order.status !== "PENDING") {
//     console.log(`Order ${orderId} already ${order.status}, skipping`);
//     return;
//   }

//   const paid = await simulatePayment();

//   if (!paid) {
//     await handlePaymentFailure(order);
//     return;
//   }

//   if (!(await transition(order, "PENDING", "PAYMENT_CONFIRMED"))) return;

//   await sleep(3000);
//   if (!(await transition(order, "PAYMENT_CONFIRMED", "PREPARING"))) return;

//   await sleep(3000);
//   if (!(await transition(order, "PREPARING", "OUT_FOR_DELIVERY"))) return;

//   await sleep(3000);
//   await transition(order, "OUT_FOR_DELIVERY", "DELIVERED");
// };


const NEXT_STEPS = [
  { from: "PAYMENT_CONFIRMED", to: "PREPARING" },
  { from: "PREPARING", to: "OUT_FOR_DELIVERY" },
  { from: "OUT_FOR_DELIVERY", to: "DELIVERED" },
];


const processOrder = async (orderId) => {
  // const order = await prisma.order.findUnique({
  //   where: { id: orderId },
  //   include: { items: true },
  // });

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      user: { select: { name: true, email: true } },
      items: { include: { product: { select: { name: true } } } },
    },
  });

  if (!order) {
    console.warn(`Order ${orderId} not found, skipping`);
    return;
  }


  // if (Math.random() < 0.2) throw new Error("Simulated DB failure");

  let status = order.status;

  if (["DELIVERED", "FAILED", "CANCELLED"].includes(status)) {
    console.log(`Order ${orderId} already ${status}, skipping`);
    return;
  }

  // Payment only for pending orders
  if (status === "PENDING") {
    const paid = await simulatePayment();

    if (!paid) {
      await handlePaymentFailure(order); // business failure: no retry , order FAILED
      return;
    }

    if (!(await transition(order, "PENDING", "PAYMENT_CONFIRMED"))) return;
    status = "PAYMENT_CONFIRMED";
  }

  // starts where you stop before retry
  for (const step of NEXT_STEPS) {
    if (status !== step.from) continue;

    await sleep(3000);
    if (!(await transition(order, step.from, step.to))) return;
    status = step.to;
  }
};

// const startConsumer = async (ch) => {
//   await ch.prefetch(1); // single message at a time

//   await ch.consume(QUEUES.ORDER_PROCESSING, async (msg) => {
//     if (!msg) return;

//     try {
//       const payload = JSON.parse(msg.content.toString());
//       await processOrder(payload.orderId);
//       ch.ack(msg);
//     } catch (err) {
//       console.error("Order processing failed:", err.message);
//       ch.nack(msg, false, false); // requeue nahi, put into DLQ 
//     }
//   });

//   console.log(`Worker listening on ${QUEUES.ORDER_PROCESSING}`);
// };

// onRabbitReady(startConsumer);

// connectRabbitMQ().catch((err) =>
//   console.error("Worker RabbitMQ connect failed:", err.message)
// );


const startConsumer = async (ch) => {
  await ch.prefetch(1);

  await ch.consume(QUEUES.ORDER_PROCESSING, async (msg) => {
    if (!msg) return;

    const retryCount = Number(msg.properties.headers?.["x-retry-count"] || 0);

    try {
      let payload;
      try {
        payload = JSON.parse(msg.content.toString());
      } catch {
        throw new PermanentError("Invalid JSON payload");
      }
      if (!payload.orderId) throw new PermanentError("orderId missing in payload");

      await processOrder(payload.orderId);
      ch.ack(msg);
    } catch (err) {
      console.error(`Order processing failed (attempt ${retryCount + 1}):`, err.message);

      try {
        if (err instanceof PermanentError || retryCount >= MAX_RETRIES) {
          await sendToDlq(ch, msg, retryCount, err);
          console.error("Message moved to DLQ");
        } else {
          await sendToRetry(ch, msg, retryCount, err);
          console.log(`Retry #${retryCount + 1} scheduled in ${RETRY_TIERS[retryCount].delay / 1000}s`);
        }
        ch.ack(msg); // Acknowledge the original message only after the retry/DLQ message has been successfully published and confirmed by RabbitMQ.
      } catch (publishErr) {
        console.error("Could not republish message:", publishErr.message);
        try {
          ch.nack(msg, false, true); // Requeue the original message if publishing to the retry queue or DLQ fails, so the message is not lost.
        } catch {
          // channel is closed, RabbitMQ redeliver's itself
        }
      }
    }
  });

  console.log(`Worker listening on ${QUEUES.ORDER_PROCESSING}`);
};

onRabbitReady(startConsumer);

connectRabbitMQ().catch((err) =>
  console.error("Worker RabbitMQ connect failed:", err.message)
);