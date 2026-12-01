import jwt from "jsonwebtoken";

const adminAuth = async (req, res, next) => {
    const token = req.get("token");
    if (!token) {
        return res.status(401).json({ success: false, message: "Admin authentication required" });
    }
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
        if (decoded.role !== "admin" || decoded.email !== configuredEmail) {
            return res.status(403).json({ success: false, message: "Admin access required" });
        }
        return next();
    } catch {
        return res.status(401).json({ success: false, message: "Admin token is invalid or expired" });
    }
}

export default adminAuth;