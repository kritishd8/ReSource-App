import prisma from "../prisma/client.js";

const requireVerifiedRecycler = async (req, res, next) => {
    if (req.user.role !== "recycler") return next();

    const recycler = await prisma.recycler.findUnique({
        where: { user_id: req.user.id },
    });

    if (!recycler) {
        return res.status(403).json({
            code: "RECYCLER_PROFILE_REQUIRED",
            message: "Recycler onboarding required",
        });
    }

    if (!recycler.verified_status) {
        return res.status(403).json({
            code: "RECYCLER_PENDING",
            message: "Recycler verification pending",
        });
    }

    next();
};

export default requireVerifiedRecycler;