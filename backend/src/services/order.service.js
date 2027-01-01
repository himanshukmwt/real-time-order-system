import { Prisma } from "@prisma/client";
import prisma from "../lib/prisma.js";
import { getOrCreateCart } from "./cart.service.js";
import { deleteByPrefix } from "../utils/cache.utils.js";
import { publishOrderCreated } from "./orderEvents.service.js";
import { getOrderStatusCache, setOrderStatusCache } from "../utils/orderStatus.utils.js";

export const getOrderStatus = async (userId, orderId) => {
  const cached = await getOrderStatusCache(orderId);

  if (cached) {
    if (cached.userId !== userId) {
      const error = new Error("Order not found");
      error.statusCode = 404;
      throw error;
    }
    return { orderId, status: cached.status, updatedAt: cached.updatedAt };
  }

  // Cache miss: take it from DB
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    select: { id: true, userId: true, status: true, updatedAt: true },
  });

  if (!order) {
    const error = new Error("Order not found");
    error.statusCode = 404;
    throw error;
  }

  await setOrderStatusCache(order.id, order.userId, order.status);
  return { orderId: order.id, status: order.status, updatedAt: order.updatedAt };
};




export const createOrderFromCart = async (userId) => {
  const cart = await getOrCreateCart(userId);

  if (!cart.items || cart.items.length === 0) {
    const error = new Error(
      "Cart is empty. Add items before placing an order."
    );
    error.statusCode = 400;
    throw error;
  }

  const restaurantIds = new Set(
    cart.items.map((item) => item.product?.restaurantId).filter(Boolean)
  );
  if (restaurantIds.size !== 1) {
    const error = new Error("Clear your cart to order from another restaurant");
    error.statusCode = 409;
    throw error;
  }

  const restaurantId = cart.items[0].product.restaurantId;
  const productIds = cart.items.map((item) => item.productId);

  const order = await prisma.$transaction(async (tx) => {
    const restaurant = await tx.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true, status: true, isOpen: true },
    });

    if (!restaurant || restaurant.status !== "APPROVED") {
      const error = new Error("Restaurant is not approved");
      error.statusCode = 400;
      throw error;
    }

    if (!restaurant.isOpen) {
      const error = new Error("Restaurant is currently closed");
      error.statusCode = 409;
      throw error;
    }

    const lockedProducts = await tx.$queryRaw`
      SELECT id, name, price, stock
      FROM products
      WHERE id IN (${Prisma.join(productIds)})
      ORDER BY id
      FOR UPDATE
    `;

    const productMap = new Map();
    for (const product of lockedProducts) {
      productMap.set(product.id, product);
    }

    let totalAmount = 0;
    const orderItemsData = [];

    for (const cartItem of cart.items) {
      const product = productMap.get(cartItem.productId);

      if (!product) {
        const error = new Error(
          `Product "${cartItem.product?.name || cartItem.productId}" is no longer available`
        );
        error.statusCode = 400;
        throw error;
      }

      if (product.stock < cartItem.quantity) {
        const error = new Error(
          `Insufficient stock for "${product.name}". Available: ${product.stock}, Requested: ${cartItem.quantity}`
        );
        error.statusCode = 400;
        throw error;
      }

      const unitPrice = Number(product.price);
      totalAmount += unitPrice * cartItem.quantity;

      orderItemsData.push({
        productId: cartItem.productId,
        quantity: cartItem.quantity,
        unitPrice,
      });
    }

    totalAmount = Number(totalAmount.toFixed(2));

    const createdOrder = await tx.order.create({
      data: {
        userId,
        restaurantId,
        totalAmount,
        status: "PENDING",
        items: {
          create: orderItemsData,
        },
      },
      include: {
        items: {
          include: { product: true },
        },
      },
    });

    //stock update
    for (const item of orderItemsData) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity } },
      });
    }

    await tx.cartItem.deleteMany({
      where: { cartId: cart.id },
    });

    return createdOrder;
  });
  await deleteByPrefix("products:");
  await setOrderStatusCache(order.id, order.userId, "PENDING");

  try {
    await publishOrderCreated(order);
  } catch (err) {
    // The order has already been saved to the database, so don't show the user a failure message.
    console.error(`Failed to publish order.created for ${order.id}:`, err.message);
  }
  return formatOrderResponse(order);
};


const formatOrderResponse = (order) => {
  return {
    id: order.id,
    userId: order.userId,
    restaurantId: order.restaurantId,
    status: order.status,
    totalAmount: Number(order.totalAmount),
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
      subtotal: Number((Number(item.unitPrice) * item.quantity).toFixed(2)),
      product: {
        id: item.product.id,
        name: item.product.name,
        description: item.product.description,
        imageUrl: item.product.imageUrl,
      },
    })),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
};

export const getRecentOrders = async (userId) => {
  return await prisma.order.findMany({
    where: { userId },
     include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              restaurant: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 5,
  });
};
