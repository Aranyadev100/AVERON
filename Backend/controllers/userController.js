import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import userModel from "../models/userModel.js";
import { sendControllerError } from "../utils/sendControllerError.js";

const scrypt = promisify(scryptCallback);
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const createPasswordHash = async (password) => {
    const salt = randomBytes(16).toString("hex");
    const derivedKey = await scrypt(password, salt, 64);
    return `scrypt$${salt}$${derivedKey.toString("hex")}`;
};

const verifyPassword = async (password, encodedHash) => {
    const [algorithm, salt, storedHash] = encodedHash.split("$");
    if (algorithm !== "scrypt" || !salt || !storedHash) return false;
    const expected = Buffer.from(storedHash, "hex");
    const actual = await scrypt(password, salt, expected.length);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
};

const createUserToken = (userId) => jwt.sign({ role: "user" }, process.env.JWT_SECRET, {
    subject: userId.toString(),
    expiresIn: "7d",
});

const adminLogin = async (req, res) => {
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string") {
        return res.status(400).json({ success: false, message: "Email and password are required" });
    }
    if (email.trim().toLowerCase() !== process.env.ADMIN_EMAIL?.trim().toLowerCase() ||
        password !== process.env.ADMIN_PASSWORD) {
        return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const token = jwt.sign({ role: "admin", email: process.env.ADMIN_EMAIL.trim().toLowerCase() }, process.env.JWT_SECRET, {
        expiresIn: "8h",
    });
    return res.json({ success: true, token });
};

const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body || {};
        if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 100 ||
            typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            typeof password !== "string" || password.length < 8 || password.length > 128) {
            return res.status(400).json({ success: false, message: "Enter a valid name, email, and password (at least 8 characters)" });
        }
        const normalizedEmail = email.trim().toLowerCase();
        if (await userModel.exists({ email: normalizedEmail })) {
            return res.status(409).json({ success: false, message: "An account with this email already exists" });
        }
        const user = await userModel.create({
            name: name.trim(),
            email: normalizedEmail,
            password: await createPasswordHash(password),
        });
        return res.status(201).json({ success: true, token: createUserToken(user._id), name: user.name });
    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({ success: false, message: "An account with this email already exists" });
        }
        return sendControllerError(res, error);
    }
};

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body || {};
        if (typeof email !== "string" || typeof password !== "string") {
            return res.status(400).json({ success: false, message: "Email and password are required" });
        }
        const user = await userModel.findOne({ email: email.trim().toLowerCase() }).select("+password");
        if (!user || !user.password || !(await verifyPassword(password, user.password))) {
            return res.status(401).json({ success: false, message: "Invalid credentials" });
        }
        return res.json({ success: true, token: createUserToken(user._id), name: user.name });
    } catch (error) {
        return sendControllerError(res, error);
    }
};

// Google Login Controller
const googleLogin = async (req, res) => {
    try {
        const { token } = req.body || {};
        if (!token) {
            return res.status(400).json({ success: false, message: "Google token is required" });
        }

        const ticket = await googleClient.verifyIdToken({
            idToken: token,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const { name, email, picture } = ticket.getPayload();
        if (!email) {
            return res.status(400).json({ success: false, message: "Google authentication failed" });
        }

        const normalizedEmail = email.trim().toLowerCase();
        let user = await userModel.findOne({ email: normalizedEmail });

        if (!user) {
            user = await userModel.create({
                name: name ? name.trim() : "Google User",
                email: normalizedEmail,
                image: picture || "",
            });
        }

        return res.json({ 
            success: true, 
            token: createUserToken(user._id), 
            name: user.name,
            message: "Google login successful" 
        });

    } catch (error) {
        return sendControllerError(res, error);
    }
};

const listCustomers = async (_req, res) => {
    try {
        const customers = await userModel.find({})
            .select("name email createdAt")
            .sort({ createdAt: -1 })
            .lean();
        return res.json({ success: true, customers });
    } catch (error) {
        return sendControllerError(res, error);
    }
};

const getProfile = async (req, res) => {
    try {
        const user = await userModel.findById(req.userId).select("name email createdAt").lean();
        if (!user) {
            return res.status(404).json({ success: false, message: "User account not found" });
        }
        return res.json({ success: true, profile: user });
    } catch (error) {
        return sendControllerError(res, error);
    }
};

const updateProfile = async (req, res) => {
    try {
        const { name, email } = req.body || {};
        if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 100 ||
            typeof email !== "string" || email.trim().length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return res.status(400).json({ success: false, message: "Enter a valid name and email address" });
        }

        const user = await userModel.findById(req.userId);
        if (!user) {
            return res.status(404).json({ success: false, message: "User account not found" });
        }
        user.name = name.trim();
        user.email = email.trim().toLowerCase();
        await user.save();

        return res.json({
            success: true,
            message: "Profile updated",
            profile: { _id: user._id, name: user.name, email: user.email, createdAt: user.createdAt },
        });
    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({ success: false, message: "An account with this email already exists" });
        }
        return sendControllerError(res, error);
    }
};

export { adminLogin, registerUser, loginUser, googleLogin, listCustomers, getProfile, updateProfile };