import prisma from "../lib/prisma.js";

const VALID_ROLES = ["USER", "OWNER"];

export const getAllUsers = async (role) => {
  let roleFilter;

  if (role !== undefined && String(role).trim() !== "") {
    const normalizedRole = String(role).trim().toUpperCase();
    if (!VALID_ROLES.includes(normalizedRole)) {
      const error = new Error(
        `Invalid role filter. Allowed values: ${VALID_ROLES.join(", ")}`
      );
      error.statusCode = 400;
      throw error;
    }
    roleFilter = normalizedRole;
  }

  return await prisma.user.findMany({
    where: roleFilter ? { role: roleFilter } :  { role: { in: VALID_ROLES } },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
      updatedAt: true,
      restaurant: {
        select: {
          id: true,
          name: true,
          status: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
};
