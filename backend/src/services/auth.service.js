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
import * as otpService from "./otp.service.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeAndValidateEmail = (email) => {
  if (!email || typeof email !== "string" || !email.trim()) {
    const error = new Error("Email is required");
    error.statusCode = 400;
    throw error;
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    const error = new Error("Invalid email format");
    error.statusCode = 400;
    throw error;
  }

  return normalizedEmail;
};

const validatePassword = (password, fieldName = "Password") => {
  if (!password || typeof password !== "string" || password.length < 6) {
    const error = new Error("Password must be at least 6 characters long");
    error.statusCode = 400;
    throw error;
  }
};

const validateRegistrationFields = async ({ name, email, password }) => {
  if (!name || typeof name !== "string" || !name.trim()) {
    const error = new Error("Name is required");
    error.statusCode = 400;
    throw error;
  }

  const normalizedEmail = normalizeAndValidateEmail(email);
  validatePassword(password);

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

const getSafeIatOffset = async (userId) => {
  try {
    const pwdChangedAt = await redis.get(otpService.passwordChangedKey(userId));
    if (pwdChangedAt) {
      const changedSec = Number(pwdChangedAt);
      const nowSec = Math.floor(Date.now() / 1000);
      if (nowSec <= changedSec) {
        return changedSec + 1;
      }
    }
  } catch {
    // non-fatal when issuing new tokens
  }
  return undefined;
};

export const registerUser = async ({ name, email, password }) => {
  const { name: cleanName, email: normalizedEmail, passwordHash } =
    await validateRegistrationFields({ name, email, password });

  await otpService.issueRegistrationOtp({
    name: cleanName,
    email: normalizedEmail,
    passwordHash,
    role: "USER",
  });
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

  await otpService.issueRegistrationOtp({
    name: cleanName,
    email: normalizedEmail,
    passwordHash,
    role: "OWNER",
    restaurantName: restaurantName.trim(),
    description: cleanDescription,
  });
};

export const verifyRegistrationOtp = async ({ email, otp }) => {
  const normalizedEmail = normalizeAndValidateEmail(email);

  const payload = await otpService.verifyOtp({
    purpose: "register",
    email: normalizedEmail,
    otp,
    consume: false,
  });

  if (!payload) {
    const error = new Error("Invalid registration payload");
    error.statusCode = 400;
    throw error;
  }

  let created;
  try {
    if (payload.role === "OWNER") {
      created = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name: payload.name,
            email: payload.email,
            password: payload.passwordHash,
            role: "OWNER",
          },
        });

        const restaurant = await tx.restaurant.create({
          data: {
            ownerId: user.id,
            name: payload.restaurantName,
            description: payload.description ?? null,
            status: "PENDING",
          },
        });

        return { user, restaurant };
      });
    } else {
      const user = await prisma.user.create({
        data: {
          name: payload.name,
          email: payload.email,
          password: payload.passwordHash,
          role: "USER",
        },
      });
      created = { user };
    }
  } catch (err) {
    if (err.code === "P2002") {
      await otpService.deleteOtp("register", normalizedEmail);
      const error = new Error("Email is already registered");
      error.statusCode = 409;
      throw error;
    }
    throw err;
  }

  await otpService.deleteOtp("register", normalizedEmail);

  return {
    user: sanitizeUser(created.user),
    ...(created.restaurant ? { restaurant: created.restaurant } : {}),
  };
};

export const resendRegistrationOtp = async ({ email }) => {
  const normalizedEmail = normalizeAndValidateEmail(email);
  await otpService.resendRegistrationOtp(normalizedEmail);
};

export const forgotPassword = async ({ email }) => {
  const normalizedEmail = normalizeAndValidateEmail(email);

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true, name: true, email: true },
  });

  await otpService.issuePasswordResetOtp({
    email: normalizedEmail,
    user,
  });
};

export const resetPassword = async ({ email, otp, newPassword }) => {
  const normalizedEmail = normalizeAndValidateEmail(email);
  validatePassword(newPassword, "New password");

  await otpService.verifyOtp({
    purpose: "reset",
    email: normalizedEmail,
    otp,
    consume: false,
  });

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!user) {
    await otpService.deleteOtp("reset", normalizedEmail);
    const error = new Error("OTP expired or not found. Please request a new one.");
    error.statusCode = 400;
    throw error;
  }

  const isSamePassword = await comparePassword(newPassword, user.password);
  if (isSamePassword) {
    const error = new Error("New password must be different from your current password");
    error.statusCode = 400;
    throw error;
  }

  const newPasswordHash = await hashPassword(newPassword);

  await prisma.user.update({
    where: { id: user.id },
    data: { password: newPasswordHash },
  });

  await otpService.deleteOtp("reset", normalizedEmail);
  await otpService.markPasswordChanged(user.id);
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

  const isPasswordValid = await comparePassword(password, user.password);
  if (!isPasswordValid) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  const iat = await getSafeIatOffset(user.id);

  const tokenPayload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    ...(iat !== undefined ? { iat } : {}),
  };

  const refreshPayload = {
    userId: user.id,
    ...(iat !== undefined ? { iat } : {}),
  };

  const accessToken = generateAccessToken(tokenPayload);
  const refreshToken = generateRefreshToken(refreshPayload);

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

    const pwdChangedAt = await redis.get(otpService.passwordChangedKey(decoded.userId));
    if (pwdChangedAt && decoded.iat <= Number(pwdChangedAt)) {
      const error = new Error("Please login again");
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

  const iat = await getSafeIatOffset(user.id);
  const newAccessToken = generateAccessToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    ...(iat !== undefined ? { iat } : {}),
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
