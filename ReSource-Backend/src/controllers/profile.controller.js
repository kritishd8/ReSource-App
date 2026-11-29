import pkg from "../../generated/prisma/index.js";
import { uploadToCloudinary } from "../utils/cloudinaryUpload.js";
const { PrismaClient, Role } = pkg;
const prisma = new PrismaClient();

// GET profile
export const getProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { user_id: req.user.user_id },
      select: {
        user_id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        bio: true,
        role: true,
        profile_image: true,
        created_at: true,
      },
    });
    res.json({ user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch profile" });
  }
};

// UPDATE profile info
export const updateProfile = async (req, res) => {
  try {
    const { name, email, phone, address, bio } = req.body;

    // Optional: check email uniqueness
    if (email) {
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing && existing.user_id !== req.user.user_id) {
        return res.status(400).json({ message: "Email already in use" });
      }
    }

    const updatedUser = await prisma.user.update({
      where: { user_id: req.user.user_id },
      data: { name, email, phone, address, bio },
    });

    res.json({ message: "Profile updated", user: updatedUser });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update profile" });
  }
};

// UPLOAD profile image
export const uploadProfileImage = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const cloudinaryUrl = await uploadToCloudinary(
      req.file.buffer,
      "waste-app/profiles",
      "image",
      `profile-${req.user.user_id}`,
    );

    // const imageUrl = `/uploads/profile/${req.file.filename}`;

    const user = await prisma.user.update({
      where: { user_id: req.user.user_id },
      data: { profile_image: cloudinaryUrl },
    });

    res.json({
      message: "Profile image updated",
      profile_image: user.profile_image,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to upload profile image" });
  }
};

// GET profile by id
export const getProfileById = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { user_id: Number(id) },
      select: {
        user_id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        bio: true,
        role: true,
        profile_image: true,
        created_at: true,
        is_suspended: true,
        suspended_at: true,
        suspended_by: true,
        suspension_reason: true,
        recyclerProfile: {
          select: {
            recycler_id: true,
            org_name: true,
            accepted_categories: true,
            established_date: true,
            website: true,
            contact_email: true,
            contact_phone: true,
            verified_status: true,
          },
        },
      },
    });

    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.recyclerProfile?.accepted_categories) {
      const categoryIds = user.recyclerProfile.accepted_categories
        .split(",")
        .map((id) => Number(id.trim()))
        .filter(Boolean);

      const categories = await prisma.wasteCategory.findMany({
        where: { category_id: { in: categoryIds } },
        select: { category_id: true, category_name: true, description: true },
      });

      user.recyclerProfile.accepted_categories = categories.map((c) => ({
        category_id: c.category_id,
        category_name: c.category_name,
        description: c.description,
      }));
    }

    res.json({ user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch profile" });
  }
};

// GET all recyclers (paginated)
export const getAllRecyclers = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const { q, verified } = req.query;
    const LIMIT = 12;
    const skip = (page - 1) * LIMIT;

    const where = {
      role: Role.recycler,
      ...(q && {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          {
            recyclerProfile: { org_name: { contains: q, mode: "insensitive" } },
          },
        ],
      }),
      ...(verified === "true" && {
        recyclerProfile: { verified_status: true },
      }),
      ...(verified === "false" && {
        recyclerProfile: { verified_status: false },
      }),
    };

    const [recyclers, totalCount] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          user_id: true,
          name: true,
          address: true,
          profile_image: true,
          created_at: true,
          role: true,
          recyclerProfile: {
            select: {
              recycler_id: true,
              org_name: true,
              accepted_categories: true,
              established_date: true,
              verified_status: true,
            },
          },
        },
        orderBy: { created_at: "desc" },
        take: LIMIT,
        skip,
      }),
      prisma.user.count({ where }),
    ]);

    // Collect unique category IDs
    const allCategoryIds = [
      ...new Set(
        recyclers.flatMap(
          (r) =>
            r.recyclerProfile?.accepted_categories
              ?.split(",")
              .map((id) => Number(id.trim()))
              .filter(Boolean) || [],
        ),
      ),
    ];

    // Fetch category id + name once
    const categories = await prisma.wasteCategory.findMany({
      where: { category_id: { in: allCategoryIds } },
      select: { category_id: true, category_name: true },
    });

    const categoryMap = new Map(categories.map((c) => [c.category_id, c]));

    // Replace accepted_categories per recycler
    recyclers.forEach((r) => {
      if (!r.recyclerProfile?.accepted_categories) return;

      const ids = r.recyclerProfile.accepted_categories
        .split(",")
        .map((id) => Number(id.trim()))
        .filter(Boolean);

      r.recyclerProfile.accepted_categories = ids
        .map((id) => categoryMap.get(id))
        .filter(Boolean);
    });

    res.json({
      recyclers,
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
    res.status(500).json({ message: "Failed to fetch recyclers" });
  }
};

// GET all users (paginated)
export const getAllUsers = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const { q, suspended } = req.query;
    const LIMIT = 12;
    const skip = (page - 1) * LIMIT;

    const where = {
      role: Role.user,
      ...(q && {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
        ],
      }),
      ...(suspended === "true" && { is_suspended: true }),
      ...(suspended === "false" && { is_suspended: false }),
    };

    const [users, totalCount] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          user_id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          bio: true,
          profile_image: true,
          created_at: true,
          role: true,
          is_suspended: true,
        },
        orderBy: { created_at: "desc" },
        take: LIMIT,
        skip,
      }),
      prisma.user.count({ where }),
    ]);

    res.json({
      users,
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
    res.status(500).json({ message: "Failed to fetch users" });
  }
};

// GET all moderators (paginated)
export const getAllModerators = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const { q } = req.query;
    const LIMIT = 12;
    const skip = (page - 1) * LIMIT;

    const where = {
      role: Role.moderator,
      ...(q && {
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { email: { contains: q, mode: "insensitive" } },
        ],
      }),
    };

    const [users, totalCount] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          user_id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          bio: true,
          profile_image: true,
          created_at: true,
          role: true,
          is_suspended: true,
        },
        orderBy: { created_at: "desc" },
        take: LIMIT,
        skip,
      }),
      prisma.user.count({ where }),
    ]);

    res.json({
      users,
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
    res.status(500).json({ message: "Failed to fetch moderators" });
  }
};

// GET recycler profile documents only
export const getProfileDocuments = async (req, res) => {
  try {
    const userId = Number(req.params.userId);

    const recycler = await prisma.user.findFirst({
      where: {
        user_id: userId,
        role: Role.recycler,
      },
      select: {
        recyclerProfile: {
          select: {
            document_path: true,
          },
        },
      },
    });

    if (!recycler || !recycler.recyclerProfile) {
      return res.status(404).json({ message: "Recycler not found" });
    }

    res.json({
      document_path: recycler.recyclerProfile.document_path,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch profile documents" });
  }
};
