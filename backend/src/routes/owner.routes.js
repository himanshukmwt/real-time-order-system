import { Router } from "express";
import * as ownerController from "../controllers/owner.controller.js";
import { authenticateUser } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = Router();

router.use(authenticateUser, authorizeRoles("OWNER"));

router.get("/restaurant", ownerController.getMyRestaurant);
router.patch("/restaurant", ownerController.updateMyRestaurant);
router.get("/orders", ownerController.getMyOrders);

export default router;
