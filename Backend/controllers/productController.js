import { v2 as cloudinary } from "cloudinary";
import { unlink } from "node:fs/promises";
import mongoose from "mongoose";
import productModel from "../models/productModel.js";
import { sendControllerError } from "../utils/sendControllerError.js";

const parseCatalogImages = (value) => {
    if (value === undefined) return [];
    let images;
    try {
        images = JSON.parse(value);
    } catch {
        const error = new Error("Catalog images must be a valid list");
        error.statusCode = 400;
        throw error;
    }
    if (!Array.isArray(images) || images.length > 4 ||
        images.some((image) => typeof image !== "string" ||
            !/^\/products\/[a-zA-Z0-9._-]+\.(?:png|jpe?g|webp)$/i.test(image))) {
        const error = new Error("Catalog images must be valid local product asset paths");
        error.statusCode = 400;
        throw error;
    }
    return images;
};

const parseStock = (value) => {
    const stock = typeof value === "string" && value.trim() ? Number(value) : Number.NaN;
    if (!Number.isSafeInteger(stock) || stock < 0) {
        const error = new Error("Stock must be a non-negative whole number");
        error.statusCode = 400;
        throw error;
    }
    return stock;
};

const addProduct = async (req, res) => {
    const files = Object.values(req.files || {}).flat();
    try {
        const { catalogId, name, description, color, price, category, subCategory, sizes, stock, bestseller } = req.body || {};
        const numericPrice = Number(price);
        const priceInMinorUnits = Math.round(numericPrice * 100);
        const catalogImages = parseCatalogImages(req.body?.imageUrls);
        const numericStock = parseStock(stock);
        let parsedSizes;
        try {
            parsedSizes = JSON.parse(sizes);
        } catch {
            return res.status(400).json({ success: false, message: "Product sizes must be a valid list" });
        }
        if (typeof name !== "string" || !name.trim() || name.length > 200 ||
            typeof description !== "string" || !description.trim() || description.length > 5000 ||
            (color !== undefined && (typeof color !== "string" || color.trim().length > 50)) ||
            !Number.isFinite(numericPrice) || numericPrice <= 0 ||
            !Number.isSafeInteger(priceInMinorUnits) || Math.abs(numericPrice * 100 - priceInMinorUnits) > 1e-8 ||
            !["Men", "Women", "Kids"].includes(category) ||
            !["Topwear", "Bottomwear", "Winterwear"].includes(subCategory) ||
            !Array.isArray(parsedSizes) || parsedSizes.length === 0 ||
            parsedSizes.some((size) => !["S", "M", "L", "XL", "XXL"].includes(size)) ||
            !["true", "false", true, false].includes(bestseller) ||
            catalogImages.length + files.length === 0 ||
            catalogImages.length + files.length > 4 ||
            (catalogId !== undefined && (typeof catalogId !== "string" || !/^asset:p_img\d+$/.test(catalogId)))) {
            return res.status(400).json({ success: false, message: "Complete all product fields and upload at least one valid image" });
        }

        const uploadedImages = await Promise.all(
            files.map(async (item) => {
                const result = await cloudinary.uploader.upload(item.path, {
                    resource_type: 'image',
                    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
                    transformation: [{ width: 1600, height: 1600, crop: 'limit' }],
                });
                return result.secure_url;
            })
        );

        const productData = {
            ...(catalogId ? { catalogId } : {}),
            name: name.trim(),
            description: description.trim(),
            color: typeof color === "string" ? color.trim() : "",
            category,
            price: priceInMinorUnits / 100,
            subCategory,
            bestseller: bestseller === "true",
            sizes: parsedSizes,
            image: [...catalogImages, ...uploadedImages],
            stock: numericStock,
            date: Date.now()
        }

        const product = new productModel(productData);
        await product.save();

        return res.status(201).json({ success: true, message: "Product Added" });

    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({ success: false, message: "This catalog product already exists" });
        }
        return sendControllerError(res, error);
    } finally {
        const cleanupResults = await Promise.allSettled(files.map((file) => unlink(file.path)));
        cleanupResults.forEach((result) => {
            if (result.status === "rejected" && result.reason.code !== "ENOENT") {
                console.error("Unable to remove temporary product image:", result.reason.message);
            }
        });
    }
}

const updateProduct = async (req, res) => {
    const files = Object.values(req.files || {}).flat();
    try {
        const { id } = req.body || {};
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid product id" });
        }

        const product = await productModel.findById(id);
        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }

        const { catalogId, name, description, color, price, category, subCategory, sizes, stock, bestseller } = req.body || {};
        const numericPrice = Number(price);
        const priceInMinorUnits = Math.round(numericPrice * 100);
        const catalogImages = parseCatalogImages(req.body?.imageUrls);
        let parsedSizes;
        let existingImages;
        try {
            parsedSizes = JSON.parse(sizes);
            existingImages = req.body.existingImages === undefined
                ? product.image
                : JSON.parse(req.body.existingImages);
        } catch {
            return res.status(400).json({ success: false, message: "Product sizes and images must be valid lists" });
        }

        if (typeof name !== "string" || !name.trim() || name.length > 200 ||
            typeof description !== "string" || !description.trim() || description.length > 5000 ||
            (color !== undefined && (typeof color !== "string" || color.trim().length > 50)) ||
            !Number.isFinite(numericPrice) || numericPrice <= 0 ||
            !Number.isSafeInteger(priceInMinorUnits) || Math.abs(numericPrice * 100 - priceInMinorUnits) > 1e-8 ||
            !["Men", "Women", "Kids"].includes(category) ||
            !["Topwear", "Bottomwear", "Winterwear"].includes(subCategory) ||
            !Array.isArray(parsedSizes) || parsedSizes.length === 0 ||
            parsedSizes.some((size) => !["S", "M", "L", "XL", "XXL"].includes(size)) ||
            !Array.isArray(existingImages) ||
            existingImages.some((image) => typeof image !== "string" || !image.trim()) ||
            existingImages.length + catalogImages.length + files.length === 0 ||
            existingImages.length + catalogImages.length + files.length > 4 ||
            (catalogId !== undefined && (typeof catalogId !== "string" || !/^asset:p_img\d+$/.test(catalogId))) ||
            !["true", "false", true, false].includes(bestseller)) {
            return res.status(400).json({ success: false, message: "Complete all product fields and keep between one and four valid images" });
        }

        const uploadedImages = await Promise.all(
            files.map(async (item) => {
                const result = await cloudinary.uploader.upload(item.path, {
                    resource_type: "image",
                    allowed_formats: ["jpg", "jpeg", "png", "webp"],
                    transformation: [{ width: 1600, height: 1600, crop: "limit" }],
                });
                return result.secure_url;
            })
        );

        const nextProduct = {
            name: name.trim(),
            description: description.trim(),
            category,
            price: priceInMinorUnits / 100,
            subCategory,
            bestseller: bestseller === "true" || bestseller === true,
            sizes: parsedSizes,
            image: [...existingImages, ...catalogImages, ...uploadedImages],
        };
        if (color !== undefined) nextProduct.color = typeof color === "string" ? color.trim() : "";
        if (catalogId !== undefined) nextProduct.catalogId = catalogId;
        if (stock !== undefined && stock !== "") nextProduct.stock = parseStock(stock);
        product.set(nextProduct);
        await product.save();

        return res.json({ success: true, message: "Product Updated" });
    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({ success: false, message: "This catalog product already exists" });
        }
        return sendControllerError(res, error);
    } finally {
        const cleanupResults = await Promise.allSettled(files.map((file) => unlink(file.path)));
        cleanupResults.forEach((result) => {
            if (result.status === "rejected" && result.reason.code !== "ENOENT") {
                console.error("Unable to remove temporary product image:", result.reason.message);
            }
        });
    }
}

const listProducts = async (req, res) => {
    try {
        const products = await productModel.find({}).sort({ date: -1 }).lean();
        return res.json({ success: true, products });
    } catch (error) {
        return sendControllerError(res, error);
    }
}

const removeProduct = async (req, res) => {
    try {
        const { id } = req.body || {};
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid product id" });
        }
        const product = await productModel.findByIdAndDelete(id);
        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }
        return res.json({ success: true, message: "Product Removed" })
    } catch (error) {
        return sendControllerError(res, error);
    }
}

const singleProduct = async (req, res) => {
    try {
        const { id } = req.body || {};
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid product id" });
        }
        const product = await productModel.findById(id).lean();
        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }
        return res.json({ success: true, product })
    } catch (error) {
        return sendControllerError(res, error);
    }
}

export { addProduct, updateProduct, listProducts, removeProduct, singleProduct }