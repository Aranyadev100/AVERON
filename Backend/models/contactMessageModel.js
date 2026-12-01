import mongoose from "mongoose";

const contactMessageSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
}, { timestamps: true });

const contactMessageModel = mongoose.models.contactMessage ||
    mongoose.model("contactMessage", contactMessageSchema);

export default contactMessageModel;
