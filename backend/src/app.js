import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes.js";
import productRoutes from "./routes/product.routes.js";
import cartRoutes from "./routes/cart.routes.js";
import orderRoutes from "./routes/order.routes.js";
import restaurantRoutes from "./routes/restaurant.routes.js";
import ownerRoutes from "./routes/owner.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import { globalIpLimiter } from "./middleware/ratelimiter.middleware.js";

const app = express();

const allowedOrigin = process.env.CLIENT_URL || "http://localhost:3000";

app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
  })
);
app.set('trust proxy', 1); 
app.use(express.json());
app.use(globalIpLimiter);

app.use(cookieParser());

// Base Route
app.get("/", (req, res) => {
  res.json({
    message: "Real-Time Order Processing API is running",
  });
});

// Authentication Routes
app.use("/api/auth", authRoutes);

// Product Routes
app.use("/api/products", productRoutes);

// Cart Routes
app.use("/api/cart", cartRoutes);

// Order Routes
app.use("/api/orders", orderRoutes);

// Restaurant Routes 
app.use("/api/restaurants", restaurantRoutes);

//Owner Routes
app.use("/api/owner", ownerRoutes);

// Admin Routes
app.use("/api/admin", adminRoutes);

// Centralized Error Handler
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

export default app;