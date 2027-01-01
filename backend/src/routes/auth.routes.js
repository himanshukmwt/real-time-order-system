import { Router } from "express";
import * as authController from "../controllers/auth.controller.js";
import { authenticateUser } from "../middleware/auth.middleware.js";
import { authIpLimiter } from "../middleware/ratelimiter.middleware.js";

const router = Router();

router.post("/register", authIpLimiter, authController.register);
router.post("/register-owner", authIpLimiter, authController.registerOwner);
router.post("/verify-otp", authIpLimiter, authController.verifyOtp);
router.post("/resend-otp", authIpLimiter, authController.resendOtp);
router.post("/forgot-password", authIpLimiter, authController.forgotPassword);
router.post("/reset-password", authIpLimiter, authController.resetPassword);
router.post("/login", authIpLimiter, authController.login);
router.post("/refresh", authController.refresh);
router.post("/logout", authenticateUser, authController.logout);

router.get("/me", authenticateUser, authController.getMe);

export default router;
