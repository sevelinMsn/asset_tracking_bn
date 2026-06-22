import { verifyToken } from "../utils/jwt.js";
export const authMiddleware = (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token)
            return res.status(401).json({ message: "No token provided" });
        const decoded = verifyToken(token);
        req.user = { id: decoded.id, role: decoded.role };
        next();
    }
    catch {
        return res.status(401).json({ message: "Invalid token" });
    }
};
export const adminOnly = (req, res, next) => {
    if (req.user?.role !== "ADMIN") {
        return res.status(403).json({ message: "Admin access required" });
    }
    next();
};
