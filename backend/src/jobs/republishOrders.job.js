import prisma from "../lib/prisma.js";
import redis from "../config/redis.js";
import { publishOrderCreated } from "../services/orderEvents.service.js";

const MIN_AGE_MS = 2* 60 * 1000;   // Orders older than 2 minutes
const MAX_AGE_MS = 15 * 60 * 1000;  // Orders older than 15 minutes are handled by the expiry job

export const republishStuckOrders = async () => {
  const now = Date.now();

  const orders = await prisma.order.findMany({
    where: {
      status: "PENDING",
      createdAt: {
        lt: new Date(now - MIN_AGE_MS),
        gt: new Date(now - MAX_AGE_MS),
      },
    },
    include: { items: true },
    orderBy: { createdAt: "asc" },
    take: 50,
  });

  for (const order of orders) {
    // Cooldown: Republish each order only once every 5 minutes
    const cooldownKey = `republish:${order.id}`;
    let acquired = true;

    try {
      acquired = await redis.set(cooldownKey, "1", "EX", 300, "NX");
    } catch {
      // If Redis is unavailable, continue without the cooldown
    }

    if (!acquired) continue;

    try {
      await publishOrderCreated(order);
      console.log(`Republished order.created for stuck order ${order.id}`);
    } catch (err) {
      console.error(`Republish failed for ${order.id}:`, err.message);
      await redis.del(cooldownKey).catch(() => {});
      break; // Stop processing remaining orders because the broker may be unavailable
    }
  }
};