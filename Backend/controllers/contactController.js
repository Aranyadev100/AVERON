import contactMessageModel from "../models/contactMessageModel.js";
import { sendControllerError } from "../utils/sendControllerError.js";

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const createContactMessage = async (req, res) => {
    const { name, email, message } = req.body || {};
    if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 100 ||
        typeof email !== "string" || email.trim().length > 254 || !isValidEmail(email.trim()) ||
        typeof message !== "string" || message.trim().length < 10 || message.trim().length > 2000) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid name, email address, and message (10 to 2000 characters)",
        });
    }

    try {
        await contactMessageModel.create({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            message: message.trim(),
        });
        return res.status(201).json({ success: true, message: "Your message has been received." });
    } catch (error) {
        return sendControllerError(res, error);
    }
};

export { createContactMessage };
