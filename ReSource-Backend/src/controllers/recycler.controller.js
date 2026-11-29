import pkg from "../../generated/prisma/index.js";
import { uploadMultipleToCloudinary } from "../utils/cloudinaryUpload.js";
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

export const createRecyclerProfile = async (req, res) => {
    try {
        const userId = req.user.user_id;

        const {
            org_name,
            accepted_categories,
            established_date,
            website,
            contact_email,
            contact_phone,
        } = req.body;

        // Required fields check
        if (!org_name || !accepted_categories || !established_date || !contact_email) {
            return res.status(400).json({
                message: "Required fields missing",
            });
        }

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ message: "At least one document is required" });
        }

        const documentUrls = await uploadMultipleToCloudinary(
            req.files,
            "waste-app/recycler-documents",
            "raw"
        );

        const data = {
            org_name,
            accepted_categories,
            established_date: new Date(established_date),
            website: website || null,
            contact_email,
            contact_phone: contact_phone || null,
            document_path: JSON.stringify(documentUrls), // store array as JSON string
            verified_status: false,
        };

        const existing = await prisma.recycler.findUnique({ where: { user_id: userId } });
        if (existing) {
            await prisma.recycler.update({ where: { user_id: userId }, data });
        } else {
            await prisma.recycler.create({ data: { user_id: userId, ...data } });
        }

        return res.status(200).json({
            message: "Recycler onboarding submitted",
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({
            message: "Recycler onboarding failed",
        });
    }
};

export const getMyRecyclerProfile = async (req, res) => {
    try {
        const recycler = await prisma.recycler.findUnique({
            where: { user_id: req.user.user_id },
        });

        if (!recycler || !recycler.accepted_categories) {
            return res.json(recycler);
        }

        const categoryIds = recycler.accepted_categories
            .split(",")
            .map(id => Number(id.trim()))
            .filter(Boolean);

        const categories = await prisma.wasteCategory.findMany({
            where: { category_id: { in: categoryIds } },
            select: {
                category_id: true,
                category_name: true,
            },
        });

        return res.json({
            ...recycler,
            accepted_categories: categories, // [{ category_id, category_name }]
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({
            message: "Failed to fetch recycler profile",
        });
    }
};

export const updateMyRecyclerProfile = async (req, res) => {
    try {
        const userId = req.user.user_id;

        const {
            org_name,
            accepted_categories,
            website,
            contact_email,
            contact_phone,
        } = req.body;

        // Validate required fields
        if (!org_name || !accepted_categories || !contact_email) {
            return res.status(400).json({
                message: "Organization Name, Accepted Categories, and Contact Email are required.",
            });
        }

        const existing = await prisma.recycler.findUnique({
            where: { user_id: userId },
        });

        if (!existing) {
            return res.status(404).json({ message: "Recycler profile not found" });
        }

        const updated = await prisma.recycler.update({
            where: { user_id: userId },
            data: {
                org_name,
                accepted_categories,
                website: website || null,
                contact_email,
                contact_phone: contact_phone || null,
            },
        });

        return res.json({
            message: "Recycler profile updated",
            recycler: updated,
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "Failed to update recycler profile" });
    }
};