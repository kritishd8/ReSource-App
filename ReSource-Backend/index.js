import "dotenv/config";

import pkg from "./generated/prisma/index.js";
const { PrismaClient } = pkg;

import express from "express";
import cors from "cors";
import http from "http";
import { Server } from "socket.io";

import cookieParser from "cookie-parser";

import path from "path";
import { fileURLToPath } from "url";

import authRoutes from "./src/routes/auth.routes.js";
import profileRoutes from "./src/routes/profile.routes.js";
import listingRoutes from "./src/routes/listing.routes.js";
import wasteCategoryRoutes from "./src/routes/wasteCategory.routes.js";
import recyclerRoutes from "./src/routes/recycler.routes.js";
import pickupRoutes from "./src/routes/pickup.routes.js";
import deliveryRoutes from "./src/routes/delivery.routes.js";
import adminRoutes from "./src/routes/admin.routes.js";
import driverRoutes from "./src/routes/driver.routes.js";
import impactRoutes from "./src/routes/impact.routes.js";
import pushNotificationRoutes from "./src/routes/pushNotification.routes.js";

import testRoutes from "./src/routes/test.routes.js";
import { v2 as cloudinary } from "cloudinary";
import { repairLegacyDeliveryStatuses } from "./src/utils/deliveryStatus.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 5000;

function buildAllowedOrigins() {
    const configured = (process.env.CORS_ORIGINS || "")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);

    return [
        "http://localhost:5173",
        "http://localhost:5174",
        process.env.FRONTEND_URL,
        process.env.COLLECTOR_FRONTEND_URL,
        ...configured,
    ].filter(Boolean);
}

const allowedOrigins = [...new Set(buildAllowedOrigins())];

export const prisma = new PrismaClient();
const app = express();
app.use(cookieParser());

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

app.use(
    cors({
        origin: allowedOrigins,
        credentials: true,
    }),
);
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/test", testRoutes);
app.use("/api/listings", listingRoutes);
app.use("/api/waste-categories", wasteCategoryRoutes);
app.use("/api/recycler", recyclerRoutes);
app.use("/api/pickup", pickupRoutes);
app.use("/api/delivery", deliveryRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/driver", driverRoutes);
app.use("/api/impact", impactRoutes);
app.use("/api/push", pushNotificationRoutes);

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Health check
app.get("/", (req, res) => {
    res.send("ReSource backend is running");
});

// ===== HTTP SERVER + SOCKET.IO SETUP =====
const server = http.createServer(app);

// Initialize Socket.IO
export const io = new Server(server, {
    cors: {
        origin: allowedOrigins,
        credentials: true,
    },
});

export const activeOffers = new Map();

// Handle WebSocket connections
io.on("connection", (socket) => {
    console.log("Driver connected:", socket.id);

    // Each driver joins their own room
    socket.on("joinDriverRoom", (driverId) => {
        socket.join(`driver_${driverId}`);
        console.log(`Driver ${driverId} joined their room`);
    });

    socket.on("disconnect", () => {
        console.log("Driver disconnected:", socket.id);
    });
});

// Start the server
await repairLegacyDeliveryStatuses(prisma);

server.listen(PORT, "0.0.0.0", () => {
    console.log(`Backend running on port ${PORT} with WebSocket support`);
});
