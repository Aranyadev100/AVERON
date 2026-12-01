import express from "express";
import { rateLimit } from "express-rate-limit";
import { createContactMessage } from "../controllers/contactController.js";

const contactRouter = express.Router();
const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many messages. Please try again later." },
});

contactRouter.post("/message", contactLimiter, createContactMessage);

export default contactRouter;
