import { Router } from "express";
import * as orderController from "../controllers/order.controller.js";
import { authenticateUser } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { orderLimiter } from '../middleware/ratelimiter.middleware.js';

const router = Router();

router.post("/", authenticateUser, authorizeRoles("USER"), orderLimiter, orderController.createOrder);
router.get("/:id/status", authenticateUser, authorizeRoles("USER"), orderController.getOrderStatus);
router.get("/recent", authenticateUser, authorizeRoles("USER"), orderController.getRecentOrders);

export default router;
