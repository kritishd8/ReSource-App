import pkg from "../../generated/prisma/index.js";
const { PrismaClient } = pkg;

const prisma = new PrismaClient();

export const getCategories = async (req, res) => {
    try {
        const categories = await prisma.wasteCategory.findMany({
            orderBy: { category_name: "asc" }
        });
        res.json({ categories });
    } catch {
        res.status(500).json({ message: "Failed to fetch categories" });
    }
};

export const createCategory = async (req, res) => {
    try {
        const { category_name, description, unit } = req.body;

        if (!category_name || !category_name.trim()) {
            return res.status(400).json({ message: "Category name is required" });
        }
        if (!unit || !unit.trim()) {
            return res.status(400).json({ message: "Unit is required" });
        }

        const existing = await prisma.wasteCategory.findFirst({
            where: { category_name: category_name.trim() }
        });

        if (existing) {
            return res.status(409).json({ message: "Category already exists" });
        }

        const category = await prisma.wasteCategory.create({
            data: {
                category_name: category_name.trim(),
                description: description?.trim() || null,
                unit: unit.trim()
            }
        });

        res.status(201).json({ category });
    } catch (err) {
        console.error("Failed to create category:", err);
        res.status(500).json({ message: "Failed to create category" });
    }
};
