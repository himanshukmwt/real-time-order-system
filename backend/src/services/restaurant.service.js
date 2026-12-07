import prisma from "../lib/prisma.js";
import { deleteByPrefix } from "../utils/cache.utils.js";

const PUBLIC_RESTAURANT_SELECT = {
  id: true,
  ownerId: true,
  name: true,
  description: true,
  imageUrl: true,
  status: true,
  isOpen: true,
  createdAt: true,
  updatedAt: true,
};

const VALID_RESTAURANT_STATUSES = ["PENDING", "APPROVED", "REJECTED"];
const MAX_ORDERS_LIMIT = 50;

const requireValidId = (id, label = "Restaurant ID") => {
  if (!id || typeof id !== "string" || !id.trim()) {
    const error = new Error(`Invalid ${label}`);
    error.statusCode = 400;
    throw error;
  }
  return id.trim();
};

export const getApprovedRestaurants = async () => {
  return await prisma.restaurant.findMany({
    where: { status: "APPROVED" },
    select: PUBLIC_RESTAURANT_SELECT,
    orderBy: { createdAt: "desc" },
  });
};

export const getRestaurantById = async (id, currentUser = null) => {
  const cleanId = requireValidId(id);

  const restaurant = await prisma.restaurant.findUnique({
    where: { id: cleanId },
  });

  if (!restaurant) {
    const error = new Error("Restaurant not found");
    error.statusCode = 404;
    throw error;
  }

  if (restaurant.status === "APPROVED") {
    const { rejectionReason, ...publicRestaurant } = restaurant;
    return publicRestaurant;
  }

  const isAdmin = currentUser?.role === "ADMIN";
  const isOwner =
    currentUser?.role === "OWNER" && restaurant.ownerId === currentUser.userId;

  if (!isAdmin && !isOwner) {
    const error = new Error("Restaurant not found");
    error.statusCode = 404;
    throw error;
  }

  return restaurant;
};

export const getOwnerRestaurant = async (ownerId) => {
  const restaurant = await prisma.restaurant.findUnique({
    where: { ownerId },
  });

  if (!restaurant) {
    const error = new Error("Restaurant not found");
    error.statusCode = 404;
    throw error;
  }

  return restaurant;
};

export const updateOwnerRestaurant = async (ownerId, updateData) => {
  const existing = await getOwnerRestaurant(ownerId);
  const dataToUpdate = {};

  if (updateData.name !== undefined) {
    if (!updateData.name || typeof updateData.name !== "string" || !updateData.name.trim()) {
      const error = new Error("Restaurant name must be a non-empty string");
      error.statusCode = 400;
      throw error;
    }
    dataToUpdate.name = updateData.name.trim();
  }

  if (updateData.description !== undefined) {
    dataToUpdate.description =
      updateData.description && typeof updateData.description === "string" && updateData.description.trim()
        ? updateData.description.trim()
        : null;
  }

  if (updateData.imageUrl !== undefined) {
    dataToUpdate.imageUrl =
      updateData.imageUrl && typeof updateData.imageUrl === "string" && updateData.imageUrl.trim()
        ? updateData.imageUrl.trim()
        : null;
  }

  if (updateData.isOpen !== undefined) {
    if (typeof updateData.isOpen !== "boolean") {
      const error = new Error("isOpen must be a boolean");
      error.statusCode = 400;
      throw error;
    }
    dataToUpdate.isOpen = updateData.isOpen;
  }

  const updated = await prisma.restaurant.update({
    where: { id: existing.id },
    data: dataToUpdate,
  });

  await deleteByPrefix("products:");
  return updated;
};

export const getOwnerOrders = async (ownerId, { page = 1, limit = 10 } = {}) => {
  const restaurant = await getOwnerRestaurant(ownerId);

  const parsedPage = Number(page);
  const parsedLimit = Number(limit);

  if (!Number.isInteger(parsedPage) || parsedPage < 1) {
    const error = new Error("Page must be a positive integer");
    error.statusCode = 400;
    throw error;
  }

  if (!Number.isInteger(parsedLimit) || parsedLimit < 1) {
    const error = new Error("Limit must be a positive integer");
    error.statusCode = 400;
    throw error;
  }

  const safeLimit = Math.min(parsedLimit, MAX_ORDERS_LIMIT);
  const skip = (parsedPage - 1) * safeLimit;

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where: { restaurantId: restaurant.id },
      orderBy: { createdAt: "desc" },
      skip,
      take: safeLimit,
      include: {
        user: {
          select: { id: true, name: true },
        },
        items: {
          include: {
            product: {
              select: { id: true, name: true, imageUrl: true },
            },
          },
        },
      },
    }),
    prisma.order.count({
      where: { restaurantId: restaurant.id },
    }),
  ]);

  const formattedOrders = orders.map((order) => ({
    id: order.id,
    userId: order.userId,
    restaurantId: order.restaurantId,
    status: order.status,
    totalAmount: Number(order.totalAmount),
    customer: order.user,
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
      subtotal: Number((Number(item.unitPrice) * item.quantity).toFixed(2)),
      product: item.product,
    })),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  }));

  return {
    orders: formattedOrders,
    pagination: {
      page: parsedPage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
};

export const getRestaurantsForAdmin = async (status = "PENDING") => {
  const normalizedStatus =
    typeof status === "string" && status.trim()
      ? status.trim().toUpperCase()
      : "PENDING";

  if (!VALID_RESTAURANT_STATUSES.includes(normalizedStatus)) {
    const error = new Error(
      `Invalid status filter. Allowed values: ${VALID_RESTAURANT_STATUSES.join(", ")}`
    );
    error.statusCode = 400;
    throw error;
  }

  return await prisma.restaurant.findMany({
    where: { status: normalizedStatus },
    include: {
      owner: {
        select: { id: true, name: true, email: true, role: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
};

export const approveRestaurant = async (id) => {
  const cleanId = requireValidId(id);

  const existing = await prisma.restaurant.findUnique({
    where: { id: cleanId },
  });

  if (!existing) {
    const error = new Error("Restaurant not found");
    error.statusCode = 404;
    throw error;
  }

  if (existing.status === "APPROVED") {
    const error = new Error("Restaurant is already approved");
    error.statusCode = 409;
    throw error;
  }

  const updated = await prisma.restaurant.update({
    where: { id: cleanId },
    data: {
      status: "APPROVED",
      rejectionReason: null,
    },
  });

  await deleteByPrefix("products:");
  return updated;
};

export const rejectRestaurant = async (id, reason) => {
  const cleanId = requireValidId(id);

  if (!reason || typeof reason !== "string" || !reason.trim()) {
    const error = new Error("Rejection reason is required");
    error.statusCode = 400;
    throw error;
  }

  const existing = await prisma.restaurant.findUnique({
    where: { id: cleanId },
  });

  if (!existing) {
    const error = new Error("Restaurant not found");
    error.statusCode = 404;
    throw error;
  }

  const updated = await prisma.restaurant.update({
    where: { id: cleanId },
    data: {
      status: "REJECTED",
      rejectionReason: reason.trim(),
    },
  });

  await deleteByPrefix("products:");
  return updated;
};
