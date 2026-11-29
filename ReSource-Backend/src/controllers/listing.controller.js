import pkg from "fs";
import path from "path";
import fs from "fs/promises";
import { fileURLToPath } from "url";
import prismaPkg from "../../generated/prisma/index.js";
import { uploadMultipleToCloudinary } from "../utils/cloudinaryUpload.js";
import {
  buildPricingBreakdown,
  calculateDeliveryPricing,
} from "../utils/pricing.js";

const { PrismaClient } = prismaPkg;
const prisma = new PrismaClient();
const { unlink } = pkg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOAD_DIR = path.join(__dirname, "../../uploads/listings");

/**
 * CREATE LISTING
 */
export const createListing = async (req, res) => {
  try {
    const {
      title,
      description,
      quantity,
      unit,
      price,
      category_id,
      pickup_location,
    } = req.body;

    const pricing = calculateDeliveryPricing({
      quantity,
      unit,
    });

    const listing = await prisma.wasteListing.create({
      data: {
        user_id: req.user.user_id,
        category_id: Number(category_id),
        title,
        description,
        quantity,
        unit,
        price,
        delivery_charge: pricing.deliveryCharge,
        delivery_distance_km: 0,
        pickup_location,
        pickup_times: "Anytime",
      },
    });

    let imageUrls = [];
    if (req.files && req.files.length > 0) {
      imageUrls = await uploadMultipleToCloudinary(
        req.files,
        "waste-app/listings",
        "image",
      );
    }

    if (imageUrls.length > 0) {
      const imagesData = imageUrls.map((url) => ({
        listing_id: listing.listing_id,
        image_url: url,
      }));
      await prisma.wasteListingImage.createMany({ data: imagesData });
    }

    res
      .status(201)
      .json({ message: "Listing created", listing_id: listing.listing_id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to create listing" });
  }
};

/**
 * GET USER'S OWN LISTINGS (paginated)
 */
export const getMyListings = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const LIMIT = 12;
    const skip = (page - 1) * LIMIT;

    const [listings, totalCount] = await Promise.all([
      prisma.wasteListing.findMany({
        where: { user_id: req.user.user_id },
        include: { images: true, category: true },
        orderBy: { created_at: "desc" },
        take: LIMIT,
        skip,
      }),
      prisma.wasteListing.count({
        where: { user_id: req.user.user_id },
      }),
    ]);

    res.json({
      listings,
      pagination: {
        page,
        totalPages: Math.ceil(totalCount / LIMIT),
        totalCount,
        hasNext: skip + LIMIT < totalCount,
        hasPrev: page > 1,
      },
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch listings" });
  }
};

/**
 * UPDATE LISTING
 */
export const updateListing = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      quantity,
      unit,
      price,
      pickup_location,
      category_id,
      existingImages,
    } = req.body;

    const existingListing = await prisma.wasteListing.findUnique({
      where: { listing_id: Number(id) },
      select: {
        quantity: true,
        unit: true,
      },
    });

    if (!existingListing) {
      return res.status(404).json({ message: "Listing not found" });
    }

    const pricing = calculateDeliveryPricing({
      quantity: quantity ?? existingListing.quantity,
      unit: unit ?? existingListing.unit,
    });

    // Update listing fields
    const listing = await prisma.wasteListing.update({
      where: { listing_id: Number(id) },
      data: {
        title,
        description,
        quantity: quantity ? Number(quantity) : undefined,
        unit,
        price: price ? Number(price) : undefined,
        delivery_charge: pricing.deliveryCharge,
        delivery_distance_km: 0,
        pickup_location,
        category_id: category_id ? Number(category_id) : undefined,
      },
    });

    // Parse existing images IDs
    let keepIds = [];
    if (existingImages) {
      if (typeof existingImages === "string") {
        try {
          const parsed = JSON.parse(existingImages);
          if (Array.isArray(parsed)) keepIds = parsed.map((i) => Number(i));
        } catch {}
      } else if (Array.isArray(existingImages)) {
        keepIds = existingImages.map((i) => Number(i));
      }
    }

    // Find images to delete
    const imagesToDelete = await prisma.wasteListingImage.findMany({
      where: {
        listing_id: Number(id),
        NOT: { image_id: { in: keepIds } },
      },
    });

    // Delete files from server
    for (const img of imagesToDelete) {
      try {
        const filePath = path.join(__dirname, "../../", img.image_url);
        await fs.unlink(filePath);
      } catch (err) {
        console.error("Failed to delete file:", img.image_url, err);
      }
    }

    // Delete image records from database
    await prisma.wasteListingImage.deleteMany({
      where: {
        listing_id: Number(id),
        NOT: { image_id: { in: keepIds } },
      },
    });

    // Handle new uploaded images
    if (req.files && req.files.length > 0) {
      const imagesData = req.files.map((file) => ({
        listing_id: listing.listing_id,
        image_url: `/uploads/listings/${file.filename}`,
      }));
      await prisma.wasteListingImage.createMany({ data: imagesData });
    }

    res.json({ message: "Listing updated successfully", listing });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ message: "Failed to update listing", error: err.message });
  }
};

/**
 * DELETE LISTING
 */
export const deleteListing = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if the user owns the listing
    const listing = await prisma.wasteListing.findUnique({
      where: { listing_id: Number(id) },
      select: { user_id: true },
    });

    if (!listing || listing.user_id !== req.user.user_id) {
      return res.status(403).json({ message: "You do not own this listing" });
    }

    // Fetch images for the listing
    const images = await prisma.wasteListingImage.findMany({
      where: { listing_id: Number(id) },
    });

    // Delete image files from disk
    for (const img of images) {
      try {
        const filePath = path.join(__dirname, "../../", img.image_url);
        await fs.unlink(filePath);
      } catch (err) {
        console.error("Failed to delete file:", img.image_url, err);
      }
    }

    // Delete related DB records
    await prisma.wasteListingImage.deleteMany({
      where: { listing_id: Number(id) },
    });
    await prisma.pickupRequest.deleteMany({
      where: { listing_id: Number(id) },
    });
    await prisma.wasteListing.delete({ where: { listing_id: Number(id) } });

    res.json({ message: "Listing deleted successfully" });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ message: "Failed to delete listing", error: err.message });
  }
};

/**
 * GET SINGLE LISTING (with delivery context)
 */
export const getListingById = async (req, res) => {
  try {
    const { id } = req.params;

    const listing = await prisma.wasteListing.findUnique({
      where: { listing_id: Number(id) },
      include: {
        images: true,
        category: true,
        user: { select: { name: true } }, // owner

        pickupRequests: {
          include: {
            delivery: {
              select: {
                delivery_id: true,
              },
            },
            recycler: {
              include: {
                user: {
                  select: {
                    recyclerProfile: {
                      select: { org_name: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!listing) {
      return res.status(404).json({ message: "Listing not found" });
    }

    let buyer = null;
    let deliveryId = null;
    const pricing = buildPricingBreakdown({
      listingPrice: listing.price,
      deliveryCharge: listing.delivery_charge ?? 0,
      distanceKm: 0,
    });

    // Since your system allows only one active pickup per listing
    const pickup = listing.pickupRequests?.[0];

    if (pickup) {
      if (pickup.recycler) {
        buyer = {
          recycler_id: pickup.recycler.recycler_id,
          name: pickup.recycler.user.recyclerProfile.org_name,
        };
      }

      if (pickup.delivery) {
        deliveryId = pickup.delivery.delivery_id;
      }
    }

    res.json({
      listing,
      buyer,
      delivery_id: deliveryId,
      pricing,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch listing" });
  }
};

/**
 * GET LISTINGS BY USER ID (paginated, 15 per page)
 */
export const getListingsByUserId = async (req, res) => {
  try {
    const { userId } = req.params;
    const page = Number(req.query.page) || 1;
    const LIMIT = 12;
    const skip = (page - 1) * LIMIT;

    const [listings, totalCount] = await Promise.all([
      prisma.wasteListing.findMany({
        where: { user_id: Number(userId) },
        include: {
          images: true,
          category: true,
        },
        orderBy: { created_at: "desc" },
        take: LIMIT,
        skip,
      }),
      prisma.wasteListing.count({
        where: { user_id: Number(userId) },
      }),
    ]);

    res.json({
      listings,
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
    res.status(500).json({ message: "Failed to fetch user listings" });
  }
};

/**
 * GET ALL LISTINGS (paginated, 10 per page)
 */
export const getAllListings = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const LIMIT = 12;
    const skip = (page - 1) * LIMIT;

    const [listings, totalCount] = await Promise.all([
      prisma.wasteListing.findMany({
        include: {
          images: true,
          category: true,
          user: { select: { user_id: true, name: true } },
        },
        orderBy: { created_at: "desc" },
        take: LIMIT,
        skip,
      }),
      prisma.wasteListing.count(),
    ]);

    res.json({
      listings,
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
    res.status(500).json({ message: "Failed to fetch listings" });
  }
};

/**
 * SEARCH / FILTER / SORT LISTINGS (paginated)
 */
export const filterListings = async (req, res) => {
  try {
    const {
      q,
      category_id,
      minPrice,
      maxPrice,
      sortPrice,
      status,
      page = 1,
    } = req.query;

    const LIMIT = 12;
    const skip = (Number(page) - 1) * LIMIT;

    // status: if "all" → no filter; if specific value → filter by it; default → active only
    const statusFilter = status === "all" ? {} : { status: status || "active" };

    const where = {
      ...statusFilter,
      ...(q && {
        title: {
          contains: q,
          mode: "insensitive",
        },
      }),
      ...(category_id && {
        category_id: {
          in: category_id.split(",").map(Number),
        },
      }),
      ...((minPrice || maxPrice) && {
        price: {
          ...(minPrice && { gte: Number(minPrice) }),
          ...(maxPrice && { lte: Number(maxPrice) }),
        },
      }),
    };

    const orderBy = sortPrice
      ? { price: sortPrice === "asc" ? "asc" : "desc" }
      : { created_at: "desc" };

    const [listings, totalCount] = await Promise.all([
      prisma.wasteListing.findMany({
        where,
        include: {
          images: true,
          category: true,
          user: { select: { user_id: true, name: true } },
        },
        orderBy,
        take: LIMIT,
        skip,
      }),
      prisma.wasteListing.count({ where }),
    ]);

    res.json({
      listings,
      pagination: {
        page: Number(page),
        totalPages: Math.ceil(totalCount / LIMIT),
        totalCount,
        hasNext: skip + LIMIT < totalCount,
        hasPrev: Number(page) > 1,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to search listings" });
  }
};

/**
 * GET LISTINGS BOUGHT BY CURRENT RECYCLER
 */
/**
 * GET LISTINGS BOUGHT BY CURRENT USER (recycler) (paginated)
 */
export const getBoughtListings = async (req, res) => {
  try {
    const userId = req.user.user_id;
    const page = Number(req.query.page) || 1;
    const LIMIT = 12;
    const skip = (page - 1) * LIMIT;

    const [listings, totalCount] = await Promise.all([
      prisma.wasteListing.findMany({
        where: { buyer_id: userId },
        include: {
          images: true,
          category: true,
          user: { select: { user_id: true, name: true } }, // owner info
        },
        orderBy: { created_at: "desc" },
        take: LIMIT,
        skip,
      }),
      prisma.wasteListing.count({
        where: { buyer_id: userId },
      }),
    ]);

    res.json({
      listings,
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
    res.status(500).json({ message: "Failed to fetch bought listings" });
  }
};

// GET /listings/bought/:userId (paginated)
export const getBoughtListingsByUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const page = Number(req.query.page) || 1;
    const LIMIT = 12;
    const skip = (page - 1) * LIMIT;

    const [listings, totalCount] = await Promise.all([
      prisma.wasteListing.findMany({
        where: { buyer_id: Number(userId) },
        include: {
          images: true,
          category: true,
          user: { select: { user_id: true, name: true } },
        },
        orderBy: { created_at: "desc" },
        take: LIMIT,
        skip,
      }),
      prisma.wasteListing.count({
        where: { buyer_id: Number(userId) },
      }),
    ]);

    res.json({
      listings,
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
    res.status(500).json({ message: "Failed to fetch bought listings" });
  }
};
