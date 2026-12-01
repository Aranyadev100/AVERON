import jwt from "jsonwebtoken";

const authUser = (req, res, next) => {
    const token = req.get("token");
    if (!token) {
        return res.status(401).json({ success: false, message: "Authentication required" });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded.role !== "user" || !decoded.sub) {
            return res.status(401).json({ success: false, message: "Invalid authentication token" });
        }
        req.userId = decoded.sub;
        return next();
    } catch {
        return res.status(401).json({ success: false, message: "Authentication token is invalid or expired" });
    }
};

export default authUser;
