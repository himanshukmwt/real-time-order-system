import prisma from "../lib/prisma.js";
import {
  hashPassword,
  comparePassword,
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  sanitizeUser,
} from "../utils/auth.utils.js";
import redis from "../config/redis.js";

const validateRegistrationFields = async ({ name, email, password }) => {
  if (!name || typeof name !== "string" || !name.trim()) {
    const error = new Error("Name is required");
    error.statusCode = 400;
    throw error;
  }

  if (!email || typeof email !== "string" || !email.trim()) {
    const error = new Error("Email is required");
    error.statusCode = 400;
    throw error;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const normalizedEmail = email.trim().toLowerCase();
  if (!emailRegex.test(normalizedEmail)) {
    const error = new Error("Invalid email format");
    error.statusCode = 400;
    throw error;
  }

  if (!password || typeof password !== "string" || password.length < 6) {
    const error = new Error("Password must be at least 6 characters long");
    error.statusCode = 400;
    throw error;
  }

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existingUser) {
    const error = new Error("Email is already registered");
    error.statusCode = 409;
    throw error;
  }

  const passwordHash = await hashPassword(password);

  return {
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
  };
};

export const registerUser = async ({ name, email, password }) => {
  const { name: cleanName, email: normalizedEmail, passwordHash } =
    await validateRegistrationFields({ name, email, password });

  const user = await prisma.user.create({
    data: {
      name: cleanName,
      email: normalizedEmail,
      password: passwordHash,
      role: "USER",
    },
  });

  return sanitizeUser(user);
};

export const registerOwner = async ({
  name,
  email,
  password,
  restaurantName,
  description,
}) => {
  if (!restaurantName || typeof restaurantName !== "string" || !restaurantName.trim()) {
    const error = new Error("Restaurant name is required");
    error.statusCode = 400;
    throw error;
  }

  const { name: cleanName, email: normalizedEmail, passwordHash } =
    await validateRegistrationFields({ name, email, password });

  const cleanDescription =
    description && typeof description === "string" && description.trim()
      ? description.trim()
      : null;

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: cleanName,
        email: normalizedEmail,
        password: passwordHash,
        role: "OWNER",
      },
    });

    const restaurant = await tx.restaurant.create({
      data: {
        ownerId: user.id,
        name: restaurantName.trim(),
        description: cleanDescription,
        status: "PENDING",
      },
    });

    return { user, restaurant };
  });

  return {
    user: sanitizeUser(result.user),
    restaurant: result.restaurant,
  };
};

export const loginUser = async ({ email, password }) => {
  if (!email || !password) {
    const error = new Error("Email and password are required");
    error.statusCode = 400;
    throw error;
  }

  const normalizedEmail = email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!user) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  const isPasswordValid = await comparePassword(password, user.passwordHash || user.password);
  if (!isPasswordValid) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  const tokenPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
  };

  const accessToken = generateAccessToken(tokenPayload);
  const refreshToken = generateRefreshToken({ userId: user.id });

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
  };
};

export const refreshTokenService = async (refreshToken) => {
  if (!refreshToken) {
    const error = new Error("Refresh token missing");
    error.statusCode = 401;
    throw error;
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch (err) {
    const error = new Error(
      err.name === "TokenExpiredError"
        ? "Refresh token has expired"
        : "Invalid refresh token"
    );
    error.statusCode = 401;
    throw error;
  }

  try {
    const revoked = await redis.get(`blacklist:${refreshToken}`);
    if (revoked) {
      const error = new Error("Refresh token has been revoked");
      error.statusCode = 401;
      throw error;
    }
  } catch (err) {
    if (err.statusCode) throw err;
    console.error("Refresh blacklist check failed:", err.message);
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.userId },
  });

  if (!user) {
    const error = new Error("User no longer exists");
    error.statusCode = 401;
    throw error;
  }

  const newAccessToken = generateAccessToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  return { accessToken: newAccessToken };
};


export const getUserProfile = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  return sanitizeUser(user);
};
