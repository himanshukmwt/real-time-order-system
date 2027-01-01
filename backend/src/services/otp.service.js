import crypto from "crypto";
import redis from "../config/redis.js";
import { sendEmail } from "./email.service.js";
import { authTemplates } from "../templates/authEmails.js";
import { getRefreshTokenTtlSeconds } from "../utils/auth.utils.js";

const getOtpSecret = () => {
  const secret = process.env.OTP_HMAC_SECRET;
  if (!secret) {
    throw new Error("OTP_HMAC_SECRET environment variable is not defined");
  }
  return secret;
};

const getOtpTtlSeconds = () => Number(process.env.OTP_TTL_SECONDS) || 600;
const getOtpMaxAttempts = () => Number(process.env.OTP_MAX_ATTEMPTS) || 5;
const getResendCooldownSeconds = () =>
  Number(process.env.OTP_RESEND_COOLDOWN_SECONDS) || 60;
const getMaxSendsPerHour = () => Number(process.env.OTP_MAX_SENDS_PER_HOUR) || 5;

const otpKey = (purpose, email) => `otp:${purpose}:${email}`;
const cooldownKey = (purpose, email) => `otp:cooldown:${purpose}:${email}`;
const sendsKey = (purpose, email) => `otp:sends:${purpose}:${email}`;
export const passwordChangedKey = (userId) => `pwdchanged:${userId}`;

const runRedisOrFail = async (fn) => {
  if (redis.status === "reconnecting" || redis.status === "end") {
    const error = new Error("OTP service temporarily unavailable");
    error.statusCode = 503;
    throw error;
  }

  try {
    return await fn();
  } catch (err) {
    if (err.statusCode) throw err;
    console.error("OTP Redis error:", err.message);
    const error = new Error("OTP service temporarily unavailable");
    error.statusCode = 503;
    throw error;
  }
};

const generateOtp = () => String(crypto.randomInt(0, 1000000)).padStart(6, "0");

const hashOtp = (purpose, email, otp) => {
  return crypto
    .createHmac("sha256", getOtpSecret())
    .update(`${purpose}:${email}:${otp}`)
    .digest("hex");
};

const safeEqualHex = (a, b) => {
  if (typeof a !== "string" || typeof b !== "string" || !a || a.length !== b.length) {
    return false;
  }
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

const enforceSendLimits = async (purpose, email) => {
  const maxSends = getMaxSendsPerHour();
  const sKey = sendsKey(purpose, email);
  const cKey = cooldownKey(purpose, email);

  const currentSends = Number((await redis.get(sKey)) || 0);
  if (currentSends >= maxSends) {
    const ttl = await redis.ttl(sKey);
    const waitSec = Math.max(1, ttl);
    const error = new Error(
      `Maximum OTP limit reached. Please try again in ${waitSec} seconds.`
    );
    error.statusCode = 429;
    throw error;
  }

  const cooldownTtl = await redis.ttl(cKey);
  if (cooldownTtl > 0) {
    const error = new Error(
      `Please wait ${cooldownTtl} seconds before requesting another OTP.`
    );
    error.statusCode = 429;
    throw error;
  }
};

const recordSend = async (purpose, email) => {
  const cooldownSec = getResendCooldownSeconds();
  const sKey = sendsKey(purpose, email);
  const cKey = cooldownKey(purpose, email);

  await redis.set(cKey, "1", "EX", cooldownSec);
  const count = await redis.incr(sKey);
  if (count === 1) {
    await redis.expire(sKey, 3600);
  }
};

export const issueRegistrationOtp = async (payload) => {
  const email = payload.email;
  const ttlSeconds = getOtpTtlSeconds();
  const otp = generateOtp();
  const otpHash = hashOtp("register", email, otp);
  const rKey = otpKey("register", email);

  await runRedisOrFail(async () => {
    await enforceSendLimits("register", email);
    await redis.set(
      rKey,
      JSON.stringify({ otpHash, attempts: 0, payload }),
      "EX",
      ttlSeconds
    );
    await recordSend("register", email);
  });

  try {
    const { subject, html } = authTemplates.REGISTRATION_OTP({
      name: payload.name,
      otp,
      ttlSeconds,
    });
    await sendEmail({ to: email, subject, html });
  } catch (err) {
    console.error("Failed to send registration OTP email:", err.message);
    try {
      await redis.del(rKey, cooldownKey("register", email));
    } catch {
      // ignore cleanup errors
    }
    const error = new Error("Failed to send verification OTP email");
    error.statusCode = 502;
    throw error;
  }
};

export const resendRegistrationOtp = async (email) => {
  const ttlSeconds = getOtpTtlSeconds();
  const rKey = otpKey("register", email);

  const pendingPayload = await runRedisOrFail(async () => {
    await enforceSendLimits("register", email);
    const raw = await redis.get(rKey);
    await recordSend("register", email);

    if (!raw) return null;

    const existing = JSON.parse(raw);
    const otp = generateOtp();
    const otpHash = hashOtp("register", email, otp);

    await redis.set(
      rKey,
      JSON.stringify({ otpHash, attempts: 0, payload: existing.payload }),
      "EX",
      ttlSeconds
    );

    return { name: existing.payload?.name, otp };
  });

  if (!pendingPayload) return;

  try {
    const { subject, html } = authTemplates.REGISTRATION_OTP({
      name: pendingPayload.name,
      otp: pendingPayload.otp,
      ttlSeconds,
    });
    await sendEmail({ to: email, subject, html });
  } catch (err) {
    console.error("Failed to resend registration OTP email:", err.message);
    try {
      await redis.del(cooldownKey("register", email));
    } catch {
      // ignore cleanup errors
    }
    const error = new Error("Failed to send verification OTP email");
    error.statusCode = 502;
    throw error;
  }
};

export const issuePasswordResetOtp = async ({ email, user }) => {
  const ttlSeconds = getOtpTtlSeconds();
  // Generate and hash unconditionally to minimize timing differences
  const otp = generateOtp();
  const otpHash = hashOtp("reset", email, otp);

  await runRedisOrFail(async () => {
    await enforceSendLimits("reset", email);
    await recordSend("reset", email);

    if (user) {
      await redis.set(
        otpKey("reset", email),
        JSON.stringify({ otpHash, attempts: 0 }),
        "EX",
        ttlSeconds
      );
    }
  });

  if (!user) return;

  try {
    const { subject, html } = authTemplates.PASSWORD_RESET_OTP({
      name: user.name,
      otp,
      ttlSeconds,
    });
    await sendEmail({ to: email, subject, html });
  } catch (err) {
    // Forgot-password must still return the generic 200 response
    console.error("Failed to send password reset OTP email:", err.message);
  }
};

export const verifyOtp = async ({ purpose, email, otp, consume = true }) => {
  if (!otp || typeof otp !== "string" || !otp.trim()) {
    const error = new Error("OTP is required");
    error.statusCode = 400;
    throw error;
  }

  const cleanOtp = otp.trim();
  const maxAttempts = getOtpMaxAttempts();
  const key = otpKey(purpose, email);

  return await runRedisOrFail(async () => {
    const raw = await redis.get(key);
    if (!raw) {
      const error = new Error("OTP expired or not found. Please request a new one.");
      error.statusCode = 400;
      throw error;
    }

    const entry = JSON.parse(raw);
    const currentAttempts = Number(entry.attempts || 0);

    if (currentAttempts >= maxAttempts) {
      await redis.del(key);
      const error = new Error(
        "Maximum OTP attempts exceeded. Please request a new OTP."
      );
      error.statusCode = 429;
      throw error;
    }

    const candidateHash = hashOtp(purpose, email, cleanOtp);
    const isMatch = safeEqualHex(candidateHash, entry.otpHash);

    if (!isMatch) {
      const nextAttempts = currentAttempts + 1;
      if (nextAttempts >= maxAttempts) {
        await redis.del(key);
        const error = new Error(
          "Too many wrong attempts. OTP invalidated, please request a new one."
        );
        error.statusCode = 429;
        throw error;
      }

      const remainingTtl = await redis.ttl(key);
      if (remainingTtl > 0) {
        await redis.set(
          key,
          JSON.stringify({ ...entry, attempts: nextAttempts }),
          "EX",
          remainingTtl
        );
      }

      const error = new Error(
        `Invalid OTP. ${maxAttempts - nextAttempts} attempt(s) remaining.`
      );
      error.statusCode = 400;
      throw error;
    }

    if (consume) {
      await redis.del(key);
    }

    return entry.payload ?? null;
  });
};

export const deleteOtp = async (purpose, email) => {
  await runRedisOrFail(async () => {
    await redis.del(otpKey(purpose, email));
  });
};

export const markPasswordChanged = async (userId) => {
  const nowSec = Math.floor(Date.now() / 1000);
  const ttl = getRefreshTokenTtlSeconds();
  await runRedisOrFail(async () => {
    await redis.set(passwordChangedKey(userId), String(nowSec), "EX", ttl);
  });
  return nowSec;
};
