import { Router } from "express";
import * as restaurantController from "../controllers/restaurant.controller.js";
import { authenticateUser } from "../middleware/auth.middleware.js";

const router = Router();

router.get("/", restaurantController.getRestaurants);
router.get("/:id", authenticateUser, restaurantController.getRestaurant);

export default router;
