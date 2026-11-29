import pkg from "../../generated/prisma/index.js";
import { uploadToCloudinary } from "../utils/cloudinaryUpload.js";
const { PrismaClient } = pkg;

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { body, validationResult } from "express-validator";
import { sendPush } from "../services/pushService.js";
import { buildPricingBreakdown } from "../utils/pricing.js";

import twilioClient from "../utils/twilio.js";

const prisma = new PrismaClient();

// const twilioClient = Twilio(
//     process.env.TWILIO_ACCOUNT_SID,
//     process.env.TWILIO_AUTH_TOKEN
// );

// const twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

const generateDriverToken = (driver) => {
  return jwt.sign(
    { driver_id: driver.driver_id, type: "driver" },
    process.env.JWT_SECRET,
    { expiresIn: "7d" },
  );
};

export const driverRegisterValidation = [
  body("name").trim().notEmpty(),
  body("phone").trim().notEmpty(),
  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters"),
  body("location").trim().notEmpty(),
  body("vehicle_type").isIn(["bike", "cycle", "scooter", "van"]),
];

export const driverLoginValidation = [
  body("phone").notEmpty(),
  body("password").notEmpty(),
];

/**
 * Validators
 */
export const driverChangePasswordValidation = [
  body("currentPassword")
    .notEmpty()
    .withMessage("Current password is required"),
  body("newPassword")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters")
    .matches(/[A-Z]/)
    .withMessage("Password must contain an uppercase letter")
    .matches(/[a-z]/)
    .withMessage("Password must contain a lowercase letter")
    .matches(/[0-9]/)
    .withMessage("Password must contain a number")
    .matches(/[\W_]/)
    .withMessage("Password must contain a special character"),
];

export const driverForgotPasswordValidation = [
  body("email").isEmail().withMessage("Valid email is required"),
];

export const driverResetPasswordValidation = [
  body("newPassword")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters")
    .matches(/[A-Z]/)
    .withMessage("Password must contain an uppercase letter")
    .matches(/[a-z]/)
    .withMessage("Password must contain a lowercase letter")
    .matches(/[0-9]/)
    .withMessage("Password must contain a number")
    .matches(/[\W_]/)
    .withMessage("Password must contain a special character"),
];

/**
 * Register driver (self or admin-created)
 */
export const registerDriver = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ errors: errors.array() });

  try {
    const {
      name,
      phone,
      password,
      location,
      vehicle_type,
      vehicle_name,
      vehicle_number,
      photo,
    } = req.body;

    const existing = await prisma.driver.findUnique({
      where: { phone },
    });

    if (existing)
      return res
        .status(400)
        .json({ message: "Phone number already registered" });

    const password_hash = await bcrypt.hash(password, 12);

    const driver = await prisma.driver.create({
      data: {
        name,
        phone,
        password_hash,
        location,
        vehicle_type,
        vehicle_name: vehicle_name || vehicle_type,
        vehicle_number: vehicle_number || null,
        photo,
        active: true,
      },
    });

    const token = generateDriverToken(driver);

    res.cookie("driver_token", token, {
      httpOnly: true,
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      partitioned: process.env.NODE_ENV === "production"
    });

    res.status(201).json({
      message: "Driver registered successfully",
      driver: {
        driver_id: driver.driver_id,
        name: driver.name,
        vehicle_type: driver.vehicle_type,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Driver registration failed" });
  }
};

/**
 * Driver login
 */
export const loginDriver = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ errors: errors.array() });

  try {
    const { phone, password, remember } = req.body;

    const driver = await prisma.driver.findUnique({
      where: { phone },
    });

    if (!driver)
      return res.status(401).json({ message: "Invalid credentials" });

    const match = await bcrypt.compare(password, driver.password_hash);
    if (!match) return res.status(401).json({ message: "Invalid credentials" });

    const token = generateDriverToken(driver);

    res.cookie("driver_token", token, {
      httpOnly: true,
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: remember ? 30 * 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000,
      partitioned: process.env.NODE_ENV === "production"
    });

    res.json({
      message: "Login successful",
      driver: {
        driver_id: driver.driver_id,
        name: driver.name,
        vehicle_type: driver.vehicle_type,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Login failed" });
  }
};

/**
 * Driver logout
 */
export const logoutDriver = async (req, res) => {
  // Clear old cookies (without partitioned)
  res.clearCookie("driver_token", {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    secure: process.env.NODE_ENV === "production"
  });

  // Clear new cookies (with partitioned)
  res.clearCookie("driver_token", {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    secure: process.env.NODE_ENV === "production",
    partitioned: process.env.NODE_ENV === "production"
  });

  res.json({ message: "Logged out" });
};

/**
 * Get logged-in driver
 */
export const getDriver = async (req, res) => {
  try {
    const driver = await prisma.driver.findUnique({
      where: { driver_id: req.driver.driver_id },
      select: {
        driver_id: true,
        name: true,
        phone: true,
        bio: true,
        location: true,
        vehicle_type: true,
        vehicle_name: true,
        vehicle_number: true,
        photo: true,
        active: true,
        created_at: true,
      },
    });

    if (!driver) return res.status(404).json({ message: "Driver not found" });

    res.json({ driver });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch driver" });
  }
};

export const getDriverById = async (req, res) => {
  try {
    const driverId = Number(req.params.id);
    const driver = await prisma.driver.findUnique({
      where: { driver_id: driverId },
      select: {
        driver_id: true,
        name: true,
        phone: true,
        bio: true,
        location: true,
        vehicle_type: true,
        vehicle_name: true,
        vehicle_number: true,
        photo: true,
        active: true,
        created_at: true,
      },
    });

    if (!driver) return res.status(404).json({ message: "Driver not found" });

    res.json({ driver });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch driver" });
  }
};

export const getAllDrivers = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const { q, active } = req.query;
    const LIMIT = 12;
    const skip = (page - 1) * LIMIT;

    const where = {
      ...(q && {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { phone: { contains: q, mode: "insensitive" } },
        ],
      }),
      ...(active === "true" && { active: true }),
      ...(active === "false" && { active: false }),
    };

    const [drivers, totalCount] = await Promise.all([
      prisma.driver.findMany({
        where,
        select: {
          driver_id: true,
          name: true,
          phone: true,
          bio: true,
          location: true,
          vehicle_type: true,
          vehicle_name: true,
          vehicle_number: true,
          photo: true,
          active: true,
          created_at: true,
        },
        orderBy: { created_at: "desc" },
        take: LIMIT,
        skip,
      }),
      prisma.driver.count({ where }),
    ]);

    res.json({
      drivers,
      pagination: {
        page,
        totalPages: Math.ceil(totalCount / LIMIT),
        totalCount,
        hasNext: skip + LIMIT < totalCount,
        hasPrev: page > 1,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch drivers" });
  }
};

/**
 * Update logged-in driver
 */
export const updateDriver = async (req, res) => {
  try {
    const {
      name,
      location,
      vehicle_name,
      vehicle_type,
      vehicle_number,
      bio,
      photo,
    } = req.body;

    const driver = await prisma.driver.update({
      where: { driver_id: req.driver.driver_id },
      data: {
        name,
        location,
        vehicle_name,
        vehicle_type,
        vehicle_number,
        bio,
        photo,
      },
    });

    res.json({
      message: "Driver updated successfully",
      driver,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update driver" });
  }
};

/**
 * Upload driver profile image
 */
export const uploadDriverPhoto = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const cloudinaryUrl = await uploadToCloudinary(
      req.file.buffer,
      "waste-app/drivers",
      "image",
      `driver-${req.driver.driver_id}`,
    );

    const driver = await prisma.driver.update({
      where: { driver_id: req.driver.driver_id },
      data: { photo: cloudinaryUrl },
    });

    res.json({
      message: "Driver photo updated",
      photo: driver.photo,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to upload driver photo" });
  }
};

/**
 * Deactivate own account
 */
export const deactivateDriver = async (req, res) => {
  try {
    await prisma.driver.update({
      where: { driver_id: req.driver.driver_id },
      data: { active: false },
    });

    res.json({ message: "Driver account deactivated" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to deactivate driver" });
  }
};

/**
 * Reactivate account (login required)
 */
export const reactivateDriver = async (req, res) => {
  try {
    await prisma.driver.update({
      where: { driver_id: req.driver.driver_id },
      data: { active: true },
    });

    res.json({ message: "Driver account reactivated" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to reactivate driver" });
  }
};

/**
 * Get all deliveries assigned to a driver (paginated)
 */
export const getAllAssigned = async (req, res) => {
  try {
    const driverId = Number(req.params.driverId);
    const page = Number(req.query.page) || 1;
    const LIMIT = 12;
    const skip = (page - 1) * LIMIT;

    const [deliveries, totalCount] = await Promise.all([
      prisma.delivery.findMany({
        where: {
          driver_id: driverId,
          status: { not: "delivered" }, // only active deliveries
        },
        include: {
          pickup: {
            include: {
              listing: {
                include: { images: true, category: true, user: true },
              },
              recycler: true,
            },
          },
        },
        orderBy: { created_at: "desc" },
        take: LIMIT,
        skip,
      }),
      prisma.delivery.count({
        where: {
          driver_id: driverId,
          status: { not: "delivered" },
        },
      }),
    ]);

    res.json({
      deliveries,
      pagination: {
        page,
        totalPages: Math.ceil(totalCount / LIMIT),
        totalCount,
        hasNext: skip + LIMIT < totalCount,
        hasPrev: page > 1,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch assigned deliveries" });
  }
};

/**
 * Get all deliveries completed by a driver (paginated)
 */
export const getAllCompleted = async (req, res) => {
  try {
    const driverId = Number(req.params.driverId);
    const page = Number(req.query.page) || 1;
    const LIMIT = 12;
    const skip = (page - 1) * LIMIT;

    const [deliveries, totalCount] = await Promise.all([
      prisma.delivery.findMany({
        where: {
          driver_id: driverId,
          status: "delivered",
        },
        include: {
          pickup: {
            include: {
              listing: {
                include: { images: true, category: true, user: true },
              },
              recycler: true,
            },
          },
        },
        orderBy: { delivered_at: "desc" },
        take: LIMIT,
        skip,
      }),
      prisma.delivery.count({
        where: {
          driver_id: driverId,
          status: "delivered",
        },
      }),
    ]);

    res.json({
      deliveries,
      pagination: {
        page,
        totalPages: Math.ceil(totalCount / LIMIT),
        totalCount,
        hasNext: skip + LIMIT < totalCount,
        hasPrev: page > 1,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch completed deliveries" });
  }
};

/**
 * Update delivery status
 */
export const updateDeliveryStatus = async (req, res) => {
  const deliveryId = Number(req.params.deliveryId);
  const { status } = req.body;

  if (
    ![
      "heading_to_pickup",
      "picked_up",
      "delivered",
      "cancelled",
    ].includes(status)
  ) {
    return res.status(400).json({ message: "Invalid status" });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const delivery = await tx.delivery.findUnique({
        where: { delivery_id: deliveryId },
        include: {
          pickup: {
            include: {
              listing: {
                include: {
                  category: true,
                },
              },
              recycler: { include: { user: true } },
            },
          },
          driver: true,
        },
      });

      if (!delivery) throw new Error("DELIVERY_NOT_FOUND");

      if (delivery.status === "delivered") {
        throw new Error("ALREADY_COMPLETED");
      }

      const now = new Date();
      const updateData = { status };

      if (status === "picked_up") updateData.picked_up_at = now;
      if (status === "delivered") {
        updateData.delivered_at = now;
      }

      const updatedDelivery = await tx.delivery.update({
        where: { delivery_id: deliveryId },
        data: updateData,
      });

      /* FINALIZATION LOGIC */
      if (status === "delivered") {
        const pickupId = delivery.pickup_id;
        const listing = delivery.pickup.listing;

        // 1. Complete pickup
        await tx.pickupRequest.update({
          where: { pickup_id: pickupId },
          data: {
            pickup_status: "completed",
            completion_time: now,
          },
        });

        // 2. Mark transaction paid
        const transaction = await tx.transaction.update({
          where: { pickup_id: pickupId },
          data: {
            payment_status: "paid",
            completed_at: now,
          },
        });

        // 3. Complete listing
        await tx.wasteListing.update({
          where: { listing_id: listing.listing_id },
          data: { status: "completed" },
        });

        // 4. Create impact records (seller + recycler)
        const EMISSION_FACTORS = {
          paper: 1,
          plastic: 2,
          metal: 2.5,
          "e-waste": 1.5,
          glass: 0.4,
        };

        // 5. Update driver status back to idle
        if (delivery.driver_id) {
          await tx.driver.update({
            where: { driver_id: delivery.driver_id },
            data: { status: "idle" },
          });
        }

        const weight = listing.quantity; // in kg
        const category = listing.category.category_name.toLowerCase();

        const carbonOffset = (EMISSION_FACTORS[category] || 0) * weight;

        await tx.impactRecord.create({
          data: {
            seller: { connect: { user_id: listing.user_id } },
            recycler: {
              connect: { recycler_id: delivery.pickup.recycler.recycler_id },
            }, // <-- correct ID
            transaction: {
              connect: { transaction_id: transaction.transaction_id },
            },
            category: { connect: { category_id: listing.category_id } },
            weight,
            carbon_offset: carbonOffset,
          },
        });
      }

      return updatedDelivery;
    });

    const STATUS_NOTIFICATIONS = {
      heading_to_pickup: {
        title: "Collector on the way",
        seller: (driver, title) =>
          `${driver} is heading to your pickup location. Please have "${title}" ready for handover.`,
        recycler: (driver, title) =>
          `${driver} is on the way to collect "${title}" from the seller.`,
      },
      picked_up: {
        title: "Pickup complete",
        seller: (driver, title, recycler) =>
          `${driver} has picked up "${title}" and is heading to deliver it to ${recycler}.`,
        recycler: (driver, title) =>
          `${driver} has picked up "${title}" and is heading to your facility.`,
      },
      delivered: {
        title: "Delivery complete",
        seller: (driver, title, recycler) =>
          `${driver} has delivered "${title}" to ${recycler}. Thank you for recycling — your impact record is ready.`,
        recycler: (driver, title) =>
          `${driver} has delivered "${title}" to your facility. The order is complete.`,
      },
      cancelled: {
        title: "Delivery cancelled",
        seller: (driver) =>
          `The pickup handled by ${driver} has been cancelled.`,
        recycler: (driver) =>
          `The pickup with ${driver} has been cancelled.`,
      },
    };

    const notificationConfig = STATUS_NOTIFICATIONS[status];

    if (notificationConfig) {
      const delivery = await prisma.delivery.findUnique({
        where: { delivery_id: deliveryId },
        include: {
          pickup: {
            include: {
              listing: { include: { user: true } },
              recycler: { include: { user: true } },
            },
          },
          driver: true,
        },
      });

      const driverName = delivery.driver?.name || "The collector";

      const listingTitle = delivery.pickup.listing.title;
      const recyclerName = delivery.pickup.recycler.org_name;

      const pushTitle = notificationConfig.title;

      const sellerMessage = notificationConfig.seller(
        driverName,
        listingTitle,
        recyclerName,
      );

      const recyclerMessage = notificationConfig.recycler(
        driverName,
        listingTitle,
        recyclerName,
      );

      const sellerId = delivery.pickup.listing.user.user_id;
      const recyclerUserId = delivery.pickup.recycler.user.user_id;

      const sellerTokens = await prisma.pushToken.findMany({
        where: { user_id: sellerId },
      });

      const recyclerTokens = await prisma.pushToken.findMany({
        where: { user_id: recyclerUserId },
      });

      const sellerDeviceTokens = sellerTokens.map((t) => t.token);
      const recyclerDeviceTokens = recyclerTokens.map((t) => t.token);

      if (sellerDeviceTokens.length && sellerMessage) {
        await sendPush(
          sellerDeviceTokens,
          pushTitle,
          sellerMessage,
          `/delivery/${deliveryId}`,
        );
      }

      if (recyclerDeviceTokens.length && recyclerMessage) {
        await sendPush(
          recyclerDeviceTokens,
          pushTitle,
          recyclerMessage,
          `/delivery/${deliveryId}`,
        );
      }
    }

    res.json({
      message: "Delivery status updated",
      delivery: result,
    });
  } catch (err) {
    console.error(err);

    if (err.message === "DELIVERY_NOT_FOUND") {
      return res.status(404).json({ message: "Delivery not found" });
    }

    if (err.message === "ALREADY_COMPLETED") {
      return res.status(409).json({
        message: "Delivery already completed",
      });
    }

    res.status(500).json({ message: "Failed to update delivery status" });
  }
};

/**
 * Get a single delivery (driver-only)
 */
export const getDeliveryById = async (req, res) => {
  try {
    const deliveryId = Number(req.params.deliveryId);
    const driverId = req.driver.driver_id;

    const delivery = await prisma.delivery.findUnique({
      where: { delivery_id: deliveryId },
      include: {
        pickup: {
          include: {
            listing: {
              include: {
                images: true,
                category: true,
                user: {
                  select: {
                    user_id: true,
                    address: true,
                    name: true,
                    phone: true,
                    profile_image: true,
                    role: true,
                  },
                },
              },
            },
            recycler: {
              select: {
                org_name: true,
                user_id: true,
                contact_email: true,
                contact_phone: true,
                user: {
                  select: {
                    address: true,
                    profile_image: true,
                  },
                },
              },
            },
          },
        },
        driver: true,
      },
    });

    if (!delivery)
      return res.status(404).json({ message: "Delivery not found" });

    if (delivery.driver_id !== driverId) {
      return res
        .status(403)
        .json({ message: "Forbidden: Not assigned to this delivery" });
    }

    const pricing = buildPricingBreakdown({
      listingPrice: delivery.pickup.listing.price,
      deliveryCharge: delivery.pickup.listing.delivery_charge ?? 0,
      distanceKm: 0,
    });

    res.json({ delivery, pricing });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch delivery" });
  }
};

/**
 * Change password (driver)
 */
export const changeDriverPassword = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ errors: errors.array() });

  try {
    const { currentPassword, newPassword } = req.body;

    const driver = await prisma.driver.findUnique({
      where: { driver_id: req.driver.driver_id },
    });

    if (!driver) return res.status(404).json({ message: "Driver not found" });

    const match = await bcrypt.compare(currentPassword, driver.password_hash);
    if (!match)
      return res.status(401).json({ message: "Current password is incorrect" });

    const newHash = await bcrypt.hash(newPassword, 12);

    await prisma.driver.update({
      where: { driver_id: driver.driver_id },
      data: { password_hash: newHash },
    });

    res.json({ message: "Password changed successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to change password" });
  }
};

/**
 * Forgot password (driver)
 */
export const driverForgotPassword = async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) return res.status(400).json({ message: "Phone is required" });

    const driver = await prisma.driver.findUnique({ where: { phone } });

    if (!driver) {
      return res.json({ message: "If the phone exists, an SMS has been sent" });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.driver.update({
      where: { driver_id: driver.driver_id },
      data: {
        password_reset_token: resetToken,
        password_reset_expiry: resetExpiry,
      },
    });

    const resetUrl = `${process.env.FRONTEND_URL}/collector/reset-password?token=${resetToken}`;

    let smsPhone = phone.trim();
    if (!smsPhone.startsWith("+977")) {
      if (smsPhone.startsWith("0")) smsPhone = smsPhone.substring(1);
      smsPhone = "+977" + smsPhone;
    }

    // Send the reset link to the driver's registered phone number.
    await twilioClient.messages.create({
      body: `Reset your driver password: ${resetUrl}`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: smsPhone,
    });

    res.json({ message: "If the phone exists, an SMS has been sent" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to send SMS" });
  }
};

/**
 * Reset password (driver)
 */
export const driverResetPassword = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ errors: errors.array() });

  try {
    const { token } = req.query;
    const { newPassword } = req.body;

    if (!token || !newPassword)
      return res.status(400).json({ message: "Invalid request" });

    const driver = await prisma.driver.findFirst({
      where: {
        password_reset_token: token,
        password_reset_expiry: { gt: new Date() },
      },
    });

    if (!driver)
      return res
        .status(400)
        .json({ message: "Reset link is invalid or expired" });

    const newHash = await bcrypt.hash(newPassword, 12);

    await prisma.driver.update({
      where: { driver_id: driver.driver_id },
      data: {
        password_hash: newHash,
        password_reset_token: null,
        password_reset_expiry: null,
      },
    });

    res.json({ message: "Password reset successful" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to reset password" });
  }
};

/**
 * Get lifetime impact stats for a driver
 * params: id
 */
export const getDriverImpactStats = async (req, res) => {
  try {
    const driverId = Number(req.params.id);

    // Ensure driver exists
    const driver = await prisma.driver.findUnique({
      where: { driver_id: driverId },
      select: { driver_id: true, name: true },
    });

    if (!driver) {
      return res.status(404).json({ message: "Driver not found" });
    }

    /**
     * We only consider DELIVERED deliveries
     * Each delivered delivery → pickup → transaction → impactRecord
     */
    const deliveries = await prisma.delivery.findMany({
      where: {
        driver_id: driverId,
        status: "delivered",
      },
      select: {
        delivered_at: true,
        pickup: {
          select: {
            transaction: {
              select: {
                impactRecord: {
                  select: {
                    weight: true,
                    carbon_offset: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (deliveries.length === 0) {
      return res.json({
        driver_id: driver.driver_id,
        deliveriesCompleted: 0,
        totalWeightHandled: 0,
        totalCarbonOffset: 0,
        firstDelivery: null,
        lastDelivery: null,
        averageCarbonPerDelivery: 0,
      });
    }

    let totalWeight = 0;
    let totalCarbon = 0;

    for (const d of deliveries) {
      const impact = d.pickup?.transaction?.impactRecord;
      if (impact) {
        totalWeight += Number(impact.weight);
        totalCarbon += Number(impact.carbon_offset);
      }
    }

    const deliveryDates = deliveries
      .map((d) => d.delivered_at)
      .filter(Boolean)
      .sort((a, b) => a - b);

    res.json({
      driver_id: driver.driver_id,
      deliveriesCompleted: deliveries.length,
      totalWeightHandled: totalWeight,
      totalCarbonOffset: totalCarbon,
      firstDelivery: deliveryDates[0],
      lastDelivery: deliveryDates[deliveryDates.length - 1],
      averageCarbonPerDelivery:
        deliveries.length > 0
          ? Number((totalCarbon / deliveries.length).toFixed(2))
          : 0,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch driver impact stats" });
  }
};

export const getWeeklyEarnings = async (req, res) => {
  try {
    const driverId = req.driver.driver_id;

    const now = new Date();
    const day = now.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;

    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() + diffToMonday);
    weekStart.setHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);

    const deliveries = await prisma.delivery.findMany({
      where: {
        driver_id: driverId,
        status: "delivered",
        delivered_at: {
          gte: weekStart,
          lt: weekEnd,
        },
      },
      orderBy: {
        delivered_at: "desc",
      },
      select: {
        delivery_id: true,
        delivered_at: true,
        pickup: {
          select: {
            transaction: {
              select: {
                delivery_charge: true,
              },
            },
            listing: {
              select: {
                listing_id: true,
                title: true,
                category: {
                  select: {
                    category_name: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    const breakdown = deliveries.map((delivery) => {
      const grossDeliveryCharge = Number(
        delivery.pickup?.transaction?.delivery_charge || 0,
      );
      const resourceCut = Number((grossDeliveryCharge * 0.1).toFixed(2));
      const driverEarnings = Number((grossDeliveryCharge - resourceCut).toFixed(2));

      return {
        delivery_id: delivery.delivery_id,
        delivered_at: delivery.delivered_at,
        listing_id: delivery.pickup?.listing?.listing_id,
        listing_title: delivery.pickup?.listing?.title || "Untitled listing",
        category_name:
          delivery.pickup?.listing?.category?.category_name || "Unknown",
        gross_delivery_charge: grossDeliveryCharge,
        resource_cut: resourceCut,
        driver_earnings: driverEarnings,
      };
    });

    const totals = breakdown.reduce(
      (acc, item) => {
        acc.grossDeliveryCharges += item.gross_delivery_charge;
        acc.resourceCut += item.resource_cut;
        acc.driverEarnings += item.driver_earnings;
        return acc;
      },
      {
        grossDeliveryCharges: 0,
        resourceCut: 0,
        driverEarnings: 0,
      },
    );

    res.json({
      weekStart,
      weekEnd,
      totals: {
        grossDeliveryCharges: Number(totals.grossDeliveryCharges.toFixed(2)),
        resourceCut: Number(totals.resourceCut.toFixed(2)),
        driverEarnings: Number(totals.driverEarnings.toFixed(2)),
      },
      deliveriesCompleted: breakdown.length,
      deliveries: breakdown,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch weekly earnings" });
  }
};
