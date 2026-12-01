import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
    catalogId: { type: String, trim: true, maxlength: 120 },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    color: { type: String, trim: true, maxlength: 50, default: "" },
    price: { type: Number, required: true, min: 0.01 },
    image: { type: [String], required: true, validate: (images) => images.length > 0 },
    category: { type: String, required: true, enum: ["Men", "Women", "Kids"] },
    subCategory: { type: String, required: true, enum: ["Topwear", "Bottomwear", "Winterwear"] },
    sizes: {
        type: [{ type: String, enum: ["S", "M", "L", "XL", "XXL"] }],
        required: true,
        validate: (sizes) => sizes.length > 0,
    },
    stock: {
        type: Number,
        min: 0,
        validate: Number.isSafeInteger,
    },
    bestseller: { type: Boolean, default: false },
    date: { type: Number, required: true, default: Date.now }
}, { timestamps: true });

productSchema.index({ catalogId: 1 }, { unique: true, sparse: true });

const productModel = mongoose.models.product || mongoose.model("product", productSchema);

export default productModel;