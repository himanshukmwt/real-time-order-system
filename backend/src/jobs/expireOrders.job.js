import prisma from "../lib/prisma.js";
import { deleteByPrefix } from "../utils/cache.utils.js";
import { setOrderStatusCache } from "../utils/orderStatus.utils.js";

const EXPIRY_MINUTES = 15;

export const expireStaleOrders = async () => {
  const cutoff = new Date(Date.now() - EXPIRY_MINUTES * 60 * 1000);

  const staleOrders = await prisma.order.findMany({
    where: { status: "PENDING", createdAt: { lt: cutoff } },
    include: { items: true },
    take: 50,
  });

  let expiredCount = 0;

  for (const order of staleOrders) {
    const expired = await prisma.$transaction(async (tx) => {
      // Cancel only if the order is still PENDING to prevent race conditions with the worker
      const updated = await tx.order.updateMany({
        where: { id: order.id, status: "PENDING" },
        data: { status: "CANCELLED" },
      });

      if (updated.count !== 1) return false;

      // Restore stock in sorted order to reduce the risk of deadlocks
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

    if (expired) {
      expiredCount++;

      // Update the Redis status cache to prevent polling from showing PENDING for up to 10 minutes
      await setOrderStatusCache(order.id, order.userId, "CANCELLED");

      console.log(`Order ${order.id} expired (PENDING > ${EXPIRY_MINUTES} min), stock restored`);
    }
  }

  if (expiredCount > 0) {
    await deleteByPrefix("products:"); // Invalidate outdated product cache after stock changes
  }
};