import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    password: { type: String, required: false, select: false }, // পাসওয়ার্ড অপশনাল করা হলো
    image: { type: String, default: "" }, // গুগলের প্রোফাইল ছবি সেভ করার জন্য
    cartData: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    cartVersion: { type: Number, default: 0 },
    cartCleanupOrderIds: {
        type: [{ type: mongoose.Schema.Types.ObjectId, ref: "order" }],
        default: [],
    },
}, { timestamps: true });

const userModel = mongoose.models.user || mongoose.model("user", userSchema);

export default userModel;