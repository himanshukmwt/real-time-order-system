import { Router } from "express";
import * as productController from "../controllers/product.controller.js";
import { authenticateUser } from "../middleware/auth.middleware.js";
import { authorizeRoles } from "../middleware/role.middleware.js";

const router = Router();

// Public Routes
router.get("/", productController.getProducts);
router.get("/:id", productController.getProduct);

// Owner & Admin Protected Routes
router.post("/", authenticateUser, authorizeRoles("OWNER", "ADMIN"), productController.createProduct);
router.put("/:id", authenticateUser, authorizeRoles("OWNER", "ADMIN"), productController.updateProduct);
router.delete("/:id", authenticateUser, authorizeRoles("OWNER", "ADMIN"), productController.deleteProduct);

export default router;
