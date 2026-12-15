import { Router } from "express";
import * as adminController from "../controllers/admin.controller.js";
import { authenticateUser } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = Router();

router.use(authenticateUser, authorizeRoles("ADMIN"));

router.get("/users", adminController.getUsers);
router.get("/restaurants", adminController.getRestaurants);
router.patch("/restaurants/:id/approve", adminController.approveRestaurant);
router.patch("/restaurants/:id/reject", adminController.rejectRestaurant);

export default router;
