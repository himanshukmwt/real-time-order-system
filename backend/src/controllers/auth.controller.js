import * as authService from "../services/auth.service.js";
import {
  getRefreshTokenCookieOptions,
  verifyRefreshToken,
} from "../utils/auth.utils.js";
import redis from "../config/redis.js";

const blacklistToken = async (token, exp) => {
  const ttl = exp - Math.floor(Date.now() / 1000);
  if (ttl > 0) {
    await redis.set(`blacklist:${token}`, "1", "EX", ttl);
  }
};

export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    await authService.registerUser({ name, email, password });

    return res.status(200).json({
      success: true,
      message: "OTP sent to your email",
    });
  } catch (error) {
    next(error);
  }
};

export const registerOwner = async (req, res, next) => {
  try {
    const { name, email, password, restaurantName, description } = req.body;
    await authService.registerOwner({
      name,
      email,
      password,
      restaurantName,
      description,
    });

    return res.status(200).json({
      success: true,
      message: "OTP sent to your email",
    });
  } catch (error) {
    next(error);
  }
};

export const verifyOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    const data = await authService.verifyRegistrationOtp({ email, otp });

    return res.status(201).json({
      success: true,
      message: "Email verified successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const resendOtp = async (req, res, next) => {
  try {
    const { email } = req.body;
    await authService.resendRegistrationOtp({ email });

    return res.status(200).json({
      success: true,
      message: "If a pending registration exists for this email, a new OTP has been sent",
    });
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    await authService.forgotPassword({ email });

    return res.status(200).json({
      success: true,
      message: "If an account with that email exists, a password reset OTP has been sent",
    });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { email, otp, newPassword } = req.body;
    await authService.resetPassword({ email, otp, newPassword });

    if (req.cookies?.refreshToken) {
      res.clearCookie("refreshToken", getRefreshTokenCookieOptions());
    }

    return res.status(200).json({
      success: true,
      message: "Password reset successful. Please login again.",
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const { user, accessToken, refreshToken } = await authService.loginUser({
      email,
      password,
    });

    res.cookie("refreshToken", refreshToken, getRefreshTokenCookieOptions());

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user,
        accessToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    const { accessToken } = await authService.refreshTokenService(refreshToken);

    return res.status(200).json({
      success: true,
      message: "Access token refreshed successfully",
      data: {
        accessToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    await blacklistToken(req.token, req.user.exp);

    const refreshToken = req.cookies?.refreshToken;
    if (refreshToken) {
      try {
        const decoded = verifyRefreshToken(refreshToken);
        await blacklistToken(refreshToken, decoded.exp);
      } catch {
      }
    }

    res.clearCookie("refreshToken", getRefreshTokenCookieOptions());

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const user = await authService.getUserProfile(req.user.userId);

    return res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};
