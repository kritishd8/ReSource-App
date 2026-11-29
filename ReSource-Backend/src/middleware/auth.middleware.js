import jwt from "jsonwebtoken";

export const authenticate = (req, res, next) => {
    let token;

    if (req.cookies?.user_token) {
        token = req.cookies.user_token;
    }
    else if (req.headers.authorization) {
        token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
        return res.status(401).json({ message: "No token provided" });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ message: "Invalid token" });
    }
};

export const authenticateDriver = (req, res, next) => {
    let token;

    if (req.cookies?.driver_token) {
        token = req.cookies.driver_token;
    } else if (req.headers.authorization) {
        token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
        return res.status(401).json({ message: "No token provided" });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Optional safety check
        if (!decoded.driver_id) {
            return res.status(401).json({ message: "Invalid driver token" });
        }

        req.driver = {
            driver_id: decoded.driver_id,
        };

        next();
    } catch (err) {
        return res.status(401).json({ message: "Invalid driver token" });
    }
};

export const authenticateAny = (req, res, next) => {
    let token;
    const { appType } = req.body;

    // If appType is specified, use the appropriate authentication
    if (appType === "collector") {
        if (req.cookies?.driver_token) {
            token = req.cookies.driver_token;

            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);

                if (!decoded.driver_id) {
                    return res.status(401).json({ message: "Invalid driver token" });
                }

                req.driver = {
                    driver_id: decoded.driver_id
                };

                return next();
            } catch (err) {}
        }
    } else if (appType === "user") {
        if (req.cookies?.user_token) {
            token = req.cookies.user_token;

            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                req.user = decoded;
                return next();
            } catch (err) {}
        }
    } else {
        // If no appType, check both (fallback for other routes)
        if (req.cookies?.driver_token) {
            token = req.cookies.driver_token;

            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);

                if (!decoded.driver_id) {
                    return res.status(401).json({ message: "Invalid driver token" });
                }

                req.driver = {
                    driver_id: decoded.driver_id
                };

                return next();
            } catch (err) {}
        }

        if (req.cookies?.user_token) {
            token = req.cookies.user_token;

            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                req.user = decoded;
                return next();
            } catch (err) {}
        }
    }

    return res.status(401).json({
        message: "No valid authentication provided"
    });
};

export const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) return res.status(401).json({ message: "Unauthorized" });

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({ message: "Forbidden: Insufficient role" });
        }

        next();
    };
};

export const adminOnly = (req, res, next) => {
    if (req.user.role !== "admin") {
        return res.status(403).json({ message: "Admin access only" });
    }
    next();
};

export const moderatorOrAdmin = (req, res, next) => {
    if (!["admin", "moderator"].includes(req.user.role)) {
        return res.status(403).json({ message: "Access denied" });
    }
    next();
};

export const requireVerifiedEmail = (req, res, next) => {
    console.log(req.user);
    // if (!req.user.email_verified) {
    //     return res.status(403).json({
    //         message: "Please verify your email to access this feature"
    //     });
    // }
    // next();
};

export const blockSuspended = (req, res, next) => {
    if (req.user?.is_suspended) {
        return res.status(403).json({
            message: `Account suspended for ${req.user?.suspension_reason}`
        });
    }
    next();
};