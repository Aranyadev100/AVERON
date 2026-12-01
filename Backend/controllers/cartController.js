import mongoose from "mongoose";
import userModel from "../models/userModel.js";
import productModel from "../models/productModel.js";
import { sendControllerError } from "../utils/sendControllerError.js";

const allowedSizes = ["S", "M", "L", "XL", "XXL"];

const saveCart = async (user, cartData) => {
    const cartVersion = user.cartVersion ?? 0;
    const result = await userModel.updateOne(
        {
            _id: user._id,
            $or: [
                { cartVersion },
                { cartVersion: { $exists: false } },
            ],
        },
        {
            $set: { cartData },
            $inc: { cartVersion: 1 },
        }
    );

    if (result.matchedCount === 0) {
        const error = new Error("Cart changed while it was being updated. Please retry.");
        error.statusCode = 409;
        throw error;
    }
};

const getCart = async (userId) => {
    const user = await userModel.findById(userId).select("cartData cartVersion");
    if (!user) {
        const error = new Error("User account not found");
        error.statusCode = 404;
        throw error;
    }
    return user;
};

const getUserCart = async (req, res) => {
    try {
        const user = await getCart(req.userId);
        return res.json({ success: true, cartData: user.cartData || {} });
    } catch (error) {
        return sendControllerError(res, error);
    }
};

const addToCart = async (req, res) => {
    try {
        const { itemId, size } = req.body || {};
        const requestedQuantity = req.body?.quantity === undefined ? 1 : req.body.quantity;
        if (!mongoose.Types.ObjectId.isValid(itemId) || typeof size !== "string" || !size.trim()) {
            return res.status(400).json({ success: false, message: "Invalid cart item" });
        }
        if (!Number.isSafeInteger(requestedQuantity) || requestedQuantity < 1 || requestedQuantity > 50) {
            return res.status(400).json({ success: false, message: "Quantity must be a whole number between 1 and 50" });
        }
        const product = await productModel.findById(itemId).select("sizes stock");
        if (!product || !product.sizes.includes(size)) {
            return res.status(404).json({ success: false, message: "Product or size not available" });
        }
        const user = await getCart(req.userId);
        const cartData = user.cartData && typeof user.cartData === "object" && !Array.isArray(user.cartData)
            ? { ...user.cartData }
            : {};
        cartData[itemId] = cartData[itemId] && typeof cartData[itemId] === "object" && !Array.isArray(cartData[itemId])
            ? { ...cartData[itemId] }
            : {};
        const quantity = (Number.isSafeInteger(cartData[itemId][size]) ? cartData[itemId][size] : 0) + requestedQuantity;
        if (quantity > 50) {
            return res.status(400).json({ success: false, message: "Maximum quantity reached" });
        }
        const productQuantity = Object.values(cartData[itemId]).reduce(
            (total, currentQuantity) => total + (Number.isSafeInteger(currentQuantity) && currentQuantity > 0 ? currentQuantity : 0),
            0
        ) + requestedQuantity;
        if (Number.isSafeInteger(product.stock) && productQuantity > product.stock) {
            return res.status(409).json({ success: false, message: "Requested quantity exceeds available stock" });
        }
        cartData[itemId][size] = quantity;
        await saveCart(user, cartData);
        return res.json({ success: true, cartData });
    } catch (error) {
        return sendControllerError(res, error);
    }
};

const updateCart = async (req, res) => {
    try {
        const { itemId, size, quantity } = req.body || {};
        if (!mongoose.Types.ObjectId.isValid(itemId) || typeof size !== "string" ||
            !Number.isSafeInteger(quantity) || quantity < 0 || quantity > 50) {
            return res.status(400).json({ success: false, message: "Invalid cart update" });
        }
        const user = await getCart(req.userId);
        const cartData = user.cartData && typeof user.cartData === "object" && !Array.isArray(user.cartData)
            ? { ...user.cartData }
            : {};
        if (cartData[itemId] && typeof cartData[itemId] === "object" && !Array.isArray(cartData[itemId])) {
            cartData[itemId] = { ...cartData[itemId] };
            if (quantity === 0) {
                delete cartData[itemId][size];
                if (Object.keys(cartData[itemId]).length === 0) delete cartData[itemId];
            } else {
                const product = await productModel.findById(itemId).select("sizes stock");
                if (!product || !product.sizes.includes(size)) {
                    return res.status(404).json({ success: false, message: "Product or size not available" });
                }
                const productQuantity = Object.entries(cartData[itemId]).reduce(
                    (total, [cartSize, currentQuantity]) =>
                        total + (cartSize === size ? quantity : Number.isSafeInteger(currentQuantity) && currentQuantity > 0 ? currentQuantity : 0),
                    0
                );
                if (Number.isSafeInteger(product.stock) && productQuantity > product.stock) {
                    return res.status(409).json({ success: false, message: "Requested quantity exceeds available stock" });
                }
                cartData[itemId][size] = quantity;
            }
        }
        await saveCart(user, cartData);
        return res.json({ success: true, cartData });
    } catch (error) {
        return sendControllerError(res, error);
    }
};

const mergeCart = async (req, res) => {
    try {
        const guestCart = req.body?.cartData;
        if (!guestCart || typeof guestCart !== "object" || Array.isArray(guestCart) ||
            Object.keys(guestCart).length > 100) {
            return res.status(400).json({ success: false, message: "Invalid guest cart" });
        }

        const guestItems = [];
        for (const [itemId, sizes] of Object.entries(guestCart)) {
            if (!mongoose.Types.ObjectId.isValid(itemId) || !sizes || typeof sizes !== "object" || Array.isArray(sizes)) {
                return res.status(400).json({ success: false, message: "Invalid guest cart item" });
            }
            for (const [size, quantity] of Object.entries(sizes)) {
                if (!allowedSizes.includes(size) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 50) {
                    return res.status(400).json({ success: false, message: "Invalid guest cart quantity" });
                }
                guestItems.push({ itemId, size, quantity });
            }
        }

        if (guestItems.length > 200) {
            return res.status(400).json({ success: false, message: "Guest cart contains too many items" });
        }

        const productIds = [...new Set(guestItems.map(({ itemId }) => itemId))];
        const products = await productModel.find({ _id: { $in: productIds } }).select("sizes stock").lean();
        const productsById = new Map(products.map((product) => [product._id.toString(), product]));
        if (guestItems.some(({ itemId, size }) => !productsById.get(itemId)?.sizes.includes(size))) {
            return res.status(409).json({ success: false, message: "Some guest cart items are no longer available" });
        }

        const user = await getCart(req.userId);
        const cartData = user.cartData && typeof user.cartData === "object" && !Array.isArray(user.cartData)
            ? structuredClone(user.cartData)
            : {};
        for (const { itemId, size, quantity } of guestItems) {
            cartData[itemId] = cartData[itemId] && typeof cartData[itemId] === "object" && !Array.isArray(cartData[itemId])
                ? { ...cartData[itemId] }
                : {};
            const existingQuantity = Number.isSafeInteger(cartData[itemId][size]) && cartData[itemId][size] > 0
                ? cartData[itemId][size]
                : 0;
            const mergedQuantity = existingQuantity + quantity;
            if (mergedQuantity > 50) {
                return res.status(400).json({ success: false, message: "Maximum quantity reached" });
            }
            cartData[itemId][size] = mergedQuantity;
        }
        for (const [itemId, sizes] of Object.entries(cartData)) {
            if (!productIds.includes(itemId)) continue;
            const quantity = Object.values(sizes).reduce(
                (total, currentQuantity) =>
                    total + (Number.isSafeInteger(currentQuantity) && currentQuantity > 0 ? currentQuantity : 0),
                0
            );
            const product = productsById.get(itemId);
            if (Number.isSafeInteger(product.stock) && quantity > product.stock) {
                return res.status(409).json({ success: false, message: `${product.name} has fewer items in stock than your cart requests` });
            }
        }

        await saveCart(user, cartData);
        return res.json({ success: true, cartData });
    } catch (error) {
        return sendControllerError(res, error);
    }
};

export { getUserCart, addToCart, updateCart, mergeCart };
