import pkg from "../../generated/prisma/index.js";
const { PrismaClient } = pkg;

const prisma = new PrismaClient();

/**
 * Get impact summary for a user or recycler
 * role: "user" | "recycler"
 */
export const getImpactSummary = async (req, res) => {
    const { role, id } = req.params;

    if (!["user", "recycler"].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
    }

    const numericId = Number(id);
    const idField = role === "user" ? "user_id" : "recycler_id";

    try {
        /* ---------- lifetime aggregates ---------- */
        const aggregates = await prisma.impactRecord.aggregate({
            where: { [idField]: numericId },
            _sum: {
                weight: true,
                carbon_offset: true
            },
            _count: {
                impact_id: true
            }
        });

        /* ---------- monthly leaderboard rank ---------- */
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

        const monthlyLeaderboard = await prisma.impactRecord.groupBy({
            by: [idField],
            where: {
                record_date: {
                    gte: startOfMonth,
                    lt: startOfNextMonth
                }
            },
            _sum: {
                carbon_offset: true
            },
            orderBy: {
                _sum: { carbon_offset: "desc" }
            }
        });

        const rankIndex = monthlyLeaderboard.findIndex(
            entry => entry[idField] === numericId
        );

        res.json({
            totalWeightRecycled: aggregates._sum.weight || 0,
            totalCarbonOffset: aggregates._sum.carbon_offset || 0,
            totalTransactions: aggregates._count.impact_id,
            monthlyRank: rankIndex === -1 ? null : rankIndex + 1,
            monthlyCarbonOffset:
                rankIndex === -1
                    ? 0
                    : monthlyLeaderboard[rankIndex]._sum.carbon_offset
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to fetch impact summary" });
    }
};

/**
 * Get category-wise impact breakdown
 */
export const getImpactByCategory = async (req, res) => {
    const { role, id } = req.params;

    try {
        const where =
            role === "user"
                ? { user_id: Number(id) }
                : role === "recycler"
                    ? { recycler_id: Number(id) }
                    : null;

        if (!where) {
            return res.status(400).json({ message: "Invalid role" });
        }

        const impact = await prisma.impactRecord.groupBy({
            by: ["category_id"],
            where,
            _sum: {
                weight: true,
                carbon_offset: true
            }
        });

        const categories = await prisma.wasteCategory.findMany();

        const formatted = impact.map((item) => {
            const category = categories.find(
                (c) => c.category_id === item.category_id
            );

            return {
                category: category?.category_name || "Unknown",
                weight: item._sum.weight,
                carbonOffset: item._sum.carbon_offset
            };
        });

        res.json(formatted);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to fetch category impact" });
    }
};

/**
 * Get recent impact records
 */
export const getRecentImpact = async (req, res) => {
    const { role, id } = req.params;
    const page = Number(req.query.page) || 1;
    const LIMIT = 12;
    const skip = (page - 1) * LIMIT;

    try {
        const where =
            role === "user"
                ? { user_id: Number(id) }
                : role === "recycler"
                    ? { recycler_id: Number(id) }
                    : null;

        if (!where) {
            return res.status(400).json({ message: "Invalid role" });
        }

        const [records, total] = await Promise.all([
            prisma.impactRecord.findMany({
                where,
                include: {
                    category: true,
                    recycler: { select: { org_name: true } },
                    seller: { select: { name: true } }
                },
                orderBy: { record_date: "desc" },
                take: LIMIT,
                skip
            }),
            prisma.impactRecord.count({ where })
        ]);

        res.json({
            records,
            pagination: {
                page,
                totalPages: Math.ceil(total / LIMIT),
                total
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to fetch impact records" });
    }
};

/**
 * Impact leaderboard (monthly / yearly)
 * role: "user" | "recycler"
 * type: "month" | "year"
 * year: 2026
 * month: 1-12 (required only for month)
 */
export const getImpactLeaderboard = async (req, res) => {
    const { role } = req.params;
    const { type, year, month } = req.query;

    if (!["user", "recycler"].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
    }

    if (!["month", "year"].includes(type)) {
        return res.status(400).json({ message: "Invalid leaderboard type" });
    }

    if (!year || (type === "month" && !month)) {
        return res.status(400).json({ message: "Missing date parameters" });
    }

    try {
        let startDate, endDate;

        if (type === "month") {
            startDate = new Date(year, month - 1, 1);
            endDate = new Date(year, month, 1);
        } else {
            startDate = new Date(year, 0, 1);
            endDate = new Date(year + 1, 0, 1);
        }

        const groupByField = role === "user" ? "user_id" : "recycler_id";

        const leaderboard = await prisma.impactRecord.groupBy({
            by: [groupByField],
            where: {
                record_date: {
                    gte: startDate,
                    lt: endDate
                }
            },
            _sum: {
                weight: true,
                carbon_offset: true
            },
            orderBy: {
                _sum: {
                    carbon_offset: "desc"
                }
            },
            take: 12
        });

        let enrichedResults = [];

        if (role === "user") {
            const users = await prisma.user.findMany({
                where: {
                    user_id: {
                        in: leaderboard.map(l => l.user_id)
                    }
                },
                select: {
                    user_id: true,
                    name: true,
                    profile_image: true
                }
            });

            enrichedResults = leaderboard.map((entry, index) => {
                const user = users.find(u => u.user_id === entry.user_id);

                return {
                    rank: index + 1,
                    user_id: entry.user_id,
                    name: user?.name,
                    profile_image: user?.profile_image,
                    totalWeight: entry._sum.weight,
                    totalCarbonOffset: entry._sum.carbon_offset
                };
            });
        }

        if (role === "recycler") {
            const recyclers = await prisma.recycler.findMany({
                where: {
                    recycler_id: {
                        in: leaderboard.map(l => l.recycler_id)
                    }
                },
                select: {
                    user_id: true,
                    recycler_id: true,
                    org_name: true,
                    verified_status: true
                }
            });

            const users = await prisma.user.findMany({
                where: {
                    user_id: {
                        in: recyclers.map(r => r.user_id)
                    }
                },
                select: {
                    user_id: true,
                    profile_image: true
                }
            });

            enrichedResults = leaderboard.map((entry, index) => {
                const recycler = recyclers.find(r => r.recycler_id === entry.recycler_id);
                const user = users.find(u => u.user_id === recycler?.user_id);

                return {
                    rank: index + 1,
                    user_id: recycler?.user_id,
                    recycler_id: entry.recycler_id,
                    org_name: recycler?.org_name,
                    profile_image: user?.profile_image || null,
                    verified: recycler?.verified_status,
                    totalWeight: entry._sum.weight,
                    totalCarbonOffset: entry._sum.carbon_offset
                };
            });
        }

        res.json({
            period: type,
            year,
            month: type === "month" ? month : null,
            leaderboard: enrichedResults
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to fetch leaderboard" });
    }
};

/**
 * Get my leaderboard rank (even outside top 10)
 * role: "user" | "recycler"
 * params: role, id
 * query: type ("month" | "year"), year, month?
 */
export const getMyLeaderboardRank = async (req, res) => {
    const { role, id } = req.params;
    const { type, year, month } = req.query;

    if (!["user", "recycler"].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
    }

    if (!["month", "year"].includes(type)) {
        return res.status(400).json({ message: "Invalid leaderboard type" });
    }

    if (!year || (type === "month" && !month)) {
        return res.status(400).json({ message: "Missing date parameters" });
    }

    try {
        let startDate, endDate;

        if (type === "month") {
            startDate = new Date(year, month - 1, 1);
            endDate = new Date(year, month, 1);
        } else {
            startDate = new Date(year, 0, 1);
            endDate = new Date(year + 1, 0, 1);
        }

        let targetId;
        let idField;

        /* ---------- resolve correct ID ---------- */
        if (role === "user") {
            targetId = Number(id);
            idField = "user_id";
        } else {
            const recycler = await prisma.recycler.findUnique({
                where: { user_id: Number(id) },
                select: { recycler_id: true }
            });

            if (!recycler) {
                return res.json({ rank: null, totalCarbonOffset: 0 });
            }

            targetId = recycler.recycler_id;
            idField = "recycler_id";
        }

        /* ---------- my total ---------- */
        const myAggregate = await prisma.impactRecord.aggregate({
            where: {
                [idField]: targetId,
                record_date: { gte: startDate, lt: endDate }
            },
            _sum: { carbon_offset: true }
        });

        const myCarbonOffset = myAggregate._sum.carbon_offset || 0;

        if (myCarbonOffset === 0) {
            return res.json({ rank: null, totalCarbonOffset: 0 });
        }

        /* ---------- count higher ---------- */
        const higher = await prisma.impactRecord.groupBy({
            by: [idField],
            where: {
                record_date: { gte: startDate, lt: endDate }
            },
            _sum: { carbon_offset: true },
            having: {
                carbon_offset: {
                    _sum: { gt: myCarbonOffset }
                }
            }
        });

        res.json({
            rank: higher.length + 1,
            totalCarbonOffset: myCarbonOffset
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to fetch leaderboard rank" });
    }
};