import pkg from "../../generated/prisma/index.js";
const { PrismaClient } = pkg;

const prisma = new PrismaClient();

export const registerPushToken = async (req, res) => {
    try {

        const { token, appType } = req.body;

        if (!token || !appType) {
            return res.status(400).json({
                message: "token and appType required"
            });
        }

        let data = {
            token
        };

        if (appType === "user") {
            data.user_id = req.user.user_id;
        }

        if (appType === "collector") {
            if (!req.driver || !req.driver.driver_id) {
                return res.status(401).json({
                    message: "Driver authentication required for collector appType"
                });
            }
            data.driver_id = req.driver.driver_id;
        }

        await prisma.pushToken.upsert({
            where: { token },
            update: {},
            create: data
        });

        return res.json({
            message: "Push token registered"
        });

    } catch (err) {
        console.error(err);

        return res.status(500).json({
            message: "Failed to register push token"
        });
    }
};