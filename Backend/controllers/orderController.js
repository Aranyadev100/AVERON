import mongoose from "mongoose";
import Stripe from "stripe";
import razorpay from "razorpay";
import orderModel from "../models/orderModel.js";
import productModel from "../models/productModel.js";
import userModel from "../models/userModel.js";
import { sendControllerError } from "../utils/sendControllerError.js";

const currency = "inr";
const deliveryCharge = 10;
const allowedStatuses = ["Order Placed", "Packing", "Shipped", "Out for delivery", "Delivered"];
let stripeClient;
let razorpayClient;

const getStripe = () => {
    if (!process.env.STRIPE_SECRET_KEY) {
        const error = new Error("Stripe payments are not configured");
        error.statusCode = 503;
        throw error;
    }

    stripeClient ??= new Stripe(process.env.STRIPE_SECRET_KEY);
    return stripeClient;
};

const getRazorpay = () => {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
        const error = new Error("Razorpay payments are not configured");
        error.statusCode = 503;
        throw error;
    }

    razorpayClient ??= new razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
    return razorpayClient;
};

const getIdempotencyKey = (req) => {
    const key = req.get("Idempotency-Key");
    if (!key) {
        const error = new Error("An idempotency key is required");
        error.statusCode = 400;
        throw error;
    }
    if (key && (key.length > 128 || !/^[a-zA-Z0-9._:-]+$/.test(key))) {
        const error = new Error("Invalid idempotency key");
        error.statusCode = 400;
        throw error;
    }
    return key || undefined;
};

const validateAddress = (address) => {
    const fields = ["firstName", "lastName", "email", "street", "city", "state", "zipcode", "country", "phone"];
    if (!address || fields.some((field) => typeof address[field] !== "string" || !address[field].trim() || address[field].length > 200)) {
        const error = new Error("A complete delivery address is required");
        error.statusCode = 400;
        throw error;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email)) {
        const error = new Error("A valid email address is required");
        error.statusCode = 400;
        throw error;
    }
    return Object.fromEntries(fields.map((field) => [field, address[field].trim()]));
};

const getPricedItems = async (items) => {
    if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
        const error = new Error("Your cart is empty or invalid");
        error.statusCode = 400;
        throw error;
    }

    const requestedItems = new Map();
    for (const item of items) {
        const productId = item?._id || item?.productId;
        const quantity = item?.quantity;
        const size = typeof item?.size === "string" ? item.size.trim() : "";
        if (!mongoose.Types.ObjectId.isValid(productId) || !size || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 50) {
            const error = new Error("One or more cart items are invalid");
            error.statusCode = 400;
            throw error;
        }
        const key = `${productId}:${size}`;
        requestedItems.set(key, (requestedItems.get(key) || 0) + quantity);
        if (requestedItems.get(key) > 50) {
            const error = new Error("Cart quantity exceeds the allowed limit");
            error.statusCode = 400;
            throw error;
        }
    }

    const ids = [...new Set([...requestedItems.keys()].map((key) => key.split(":")[0]))];
    const products = await productModel.find({ _id: { $in: ids } }).lean();
    const productsById = new Map(products.map((product) => [product._id.toString(), product]));
    const pricedItems = [];
    const quantitiesByProduct = new Map();

    for (const [key, quantity] of requestedItems) {
        const [productId, size] = key.split(":");
        const product = productsById.get(productId);
        if (!product) {
            const error = new Error("A product in your cart is no longer available");
            error.statusCode = 400;
            throw error;
        }
        if (!product.sizes.includes(size)) {
            const error = new Error(`${product.name} is not available in size ${size}`);
            error.statusCode = 400;
            throw error;
        }
        quantitiesByProduct.set(productId, (quantitiesByProduct.get(productId) || 0) + quantity);
        pricedItems.push({
            productId: product._id,
            name: product.name,
            image: product.image,
            price: Math.round(product.price * 100) / 100,
            size,
            quantity,
        });
    }
    for (const [productId, quantity] of quantitiesByProduct) {
        const product = productsById.get(productId);
        if (Number.isSafeInteger(product.stock) && quantity > product.stock) {
            const error = new Error(`${product.name} does not have enough stock for this order`);
            error.statusCode = 409;
            throw error;
        }
    }

    const subtotalInMinorUnits = pricedItems.reduce(
        (total, item) => total + Math.round(item.price * 100) * item.quantity,
        0
    );
    const amountInMinorUnits = subtotalInMinorUnits + deliveryCharge * 100;
    if (!Number.isSafeInteger(subtotalInMinorUnits) || !Number.isSafeInteger(amountInMinorUnits)) {
        const error = new Error("Unable to calculate the order total");
        error.statusCode = 400;
        throw error;
    }
    return {
        items: pricedItems,
        subtotal: subtotalInMinorUnits / 100,
        amount: amountInMinorUnits / 100,
    };
};

const createOrder = async (req, paymentMethod) => {
    const address = validateAddress(req.body?.address);
    const { items, subtotal, amount } = await getPricedItems(req.body?.items);
    const idempotencyKey = getIdempotencyKey(req);

    const existingOrder = await orderModel.findOne({ userId: req.userId, idempotencyKey });
    if (existingOrder) {
        if (existingOrder.paymentMethod !== paymentMethod) {
            const error = new Error("This order key was already used for a different payment method");
            error.statusCode = 409;
            throw error;
        }
        return { order: existingOrder, isNew: false };
    }

    const order = await orderModel.create({
        userId: req.userId,
        items,
        address,
        subtotal,
        deliveryCharge,
        amount,
        paymentMethod,
        payment: false,
        idempotencyKey,
        date: Date.now(),
    });
    return { order, isNew: true };
};

const clearCartForOrder = async (userId, order) => {
    const orderId = order._id;

    for (let attempt = 0; attempt < 5; attempt += 1) {
        const user = await userModel.findById(userId)
            .select("cartData cartVersion cartCleanupOrderIds")
            .lean();
        if (!user) {
            const error = new Error("User not found");
            error.statusCode = 404;
            throw error;
        }

        if (user.cartCleanupOrderIds?.some((id) => id.toString() === orderId.toString())) {
            return;
        }

        const cartData = user.cartData && typeof user.cartData === "object" && !Array.isArray(user.cartData)
            ? structuredClone(user.cartData)
            : {};

        for (const item of order.items) {
            const productId = item.productId.toString();
            const productCart = cartData[productId];
            if (!productCart || typeof productCart !== "object" || Array.isArray(productCart)) {
                continue;
            }

            const quantity = Number.isSafeInteger(productCart[item.size]) && productCart[item.size] > 0
                ? productCart[item.size]
                : 0;
            const remainingQuantity = Math.max(0, quantity - item.quantity);
            if (remainingQuantity > 0) {
                productCart[item.size] = remainingQuantity;
            } else {
                delete productCart[item.size];
                if (Object.keys(productCart).length === 0) delete cartData[productId];
            }
        }

        const cartVersion = user.cartVersion ?? 0;
        const result = await userModel.updateOne(
            {
                _id: userId,
                cartCleanupOrderIds: { $ne: orderId },
                $or: [
                    { cartVersion },
                    { cartVersion: { $exists: false } },
                ],
            },
            {
                $set: { cartData },
                $inc: { cartVersion: 1 },
                $addToSet: { cartCleanupOrderIds: orderId },
            }
        );

        if (result.matchedCount === 1) return;
    }

    const error = new Error("Cart changed repeatedly while completing the order. Please retry.");
    error.statusCode = 409;
    throw error;
};

const placeOrder = async (req, res) => {
    try {
        const { order, isNew } = await createOrder(req, "COD");
        await clearCartForOrder(req.userId, order);
        return res.status(isNew ? 201 : 200).json({ success: true, orderId: order._id, message: "Order placed" });
    } catch (error) {
        if (error?.code === 11000) {
            const order = await orderModel.findOne({
                userId: req.userId,
                idempotencyKey: req.get("Idempotency-Key"),
                paymentMethod: "COD",
            });
            if (order) {
                try {
                    await clearCartForOrder(req.userId, order);
                } catch (cleanupError) {
                    return sendControllerError(res, cleanupError);
                }
                return res.json({ success: true, orderId: order._id, message: "Order already placed" });
            }
        }
        return sendControllerError(res, error);
    }
};

const placeOrderStripe = async (req, res) => {
    try {
        const { order, isNew } = await createOrder(req, "Stripe");
        if (order.stripeSessionId && !isNew) {
            const existingSession = await getStripe().checkout.sessions.retrieve(order.stripeSessionId);
            if (existingSession.url && existingSession.payment_status !== "paid") {
                return res.json({ success: true, session_url: existingSession.url });
            }
        }

        const allowedOrigins = (process.env.CORS_ORIGINS || process.env.FRONTEND_URL || "http://localhost:5173,http://localhost:5174,http://localhost:4173,http://127.0.0.1:5173,http://127.0.0.1:5174,http://127.0.0.1:4173")
            .split(",")
            .map((value) => value.trim().replace(/\/$/, ""))
            .filter(Boolean);
        const requestOrigin = req.get("origin")?.replace(/\/$/, "");
        const origin = requestOrigin && allowedOrigins.includes(requestOrigin)
            ? requestOrigin
            : process.env.FRONTEND_URL?.replace(/\/$/, "") || "http://localhost:5173";
        const session = await getStripe().checkout.sessions.create({
            success_url: `${origin}/verify?orderId=${order._id}`,
            cancel_url: `${origin}/verify?orderId=${order._id}&cancelled=true`,
            line_items: [
                ...order.items.map((item) => ({
                    price_data: {
                        currency,
                        product_data: { name: item.name },
                        unit_amount: Math.round(item.price * 100),
                    },
                    quantity: item.quantity,
                })),
                {
                    price_data: {
                        currency,
                        product_data: { name: "Delivery Charges" },
                        unit_amount: deliveryCharge * 100,
                    },
                    quantity: 1,
                },
            ],
            mode: "payment",
            client_reference_id: order._id.toString(),
            metadata: { orderId: order._id.toString(), userId: req.userId.toString() },
        }, { idempotencyKey: `${req.userId}:${order.idempotencyKey}` });

        await orderModel.findByIdAndUpdate(order._id, { stripeSessionId: session.id });
        return res.status(isNew ? 201 : 200).json({ success: true, session_url: session.url });
    } catch (error) {
        if (error?.code === 11000) {
            const existingOrder = await orderModel.findOne({
                userId: req.userId,
                idempotencyKey: req.get("Idempotency-Key"),
                paymentMethod: "Stripe",
            });
            if (existingOrder?.stripeSessionId) {
                const session = await getStripe().checkout.sessions.retrieve(existingOrder.stripeSessionId);
                if (session.url && session.payment_status !== "paid") {
                    return res.json({ success: true, session_url: session.url });
                }
            }
            return res.status(409).json({ success: false, message: "This order is already being processed" });
        }
        return sendControllerError(res, error);
    }
};

const verifyStripe = async (req, res) => {
    try {
        const { orderId } = req.body || {};
        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({ success: false, message: "Invalid order" });
        }
        const order = await orderModel.findOne({ _id: orderId, userId: req.userId, paymentMethod: "Stripe" });
        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }
        if (!order.stripeSessionId) {
            return res.status(409).json({ success: false, message: "Payment session is not available" });
        }

        const session = await getStripe().checkout.sessions.retrieve(order.stripeSessionId);
        if (session.metadata?.orderId !== order._id.toString() ||
            session.metadata?.userId !== req.userId.toString() ||
            session.payment_status !== "paid" ||
            session.currency !== currency ||
            session.amount_total !== Math.round(order.amount * 100)) {
            return res.status(409).json({ success: false, message: "Payment has not been confirmed" });
        }

        if (!order.payment) {
            order.payment = true;
            await order.save();
        }
        await clearCartForOrder(req.userId, order);
        return res.json({ success: true });
    } catch (error) {
        return sendControllerError(res, error);
    }
};

// Razorpay Order Creation Controller
const placeOrderRazorpay = async (req, res) => {
    try {
        const { order, isNew } = await createOrder(req, "Razorpay");
        const options = {
            amount: Math.round(order.amount * 100),
            currency: currency.toUpperCase(),
            receipt: order._id.toString(),
        };

        const rzpOrder = await getRazorpay().orders.create(options);
        return res.status(isNew ? 201 : 200).json({ success: true, order: rzpOrder });
    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({ success: false, message: "This order is already being processed" });
        }
        return sendControllerError(res, error);
    }
};

// Razorpay Payment Verification Controller
const verifyRazorpay = async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            return res.status(400).json({ success: false, message: "Invalid payment details" });
        }

        const crypto = await import("crypto");
        const expectedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(`${razorpay_order_id}|${razorpay_payment_id}`)
            .digest("hex");

        if (expectedSignature !== razorpay_signature) {
            return res.status(400).json({ success: false, message: "Invalid payment signature" });
        }

        const rzpOrder = await getRazorpay().orders.fetch(razorpay_order_id);
        const order = await orderModel.findOne({ _id: rzpOrder.receipt, userId: req.userId, paymentMethod: "Razorpay" });
        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }

        if (!order.payment) {
            order.payment = true;
            await order.save();
        }
        await clearCartForOrder(req.userId, order);
        return res.json({ success: true, message: "Payment verified successfully" });
    } catch (error) {
        return sendControllerError(res, error);
    }
};

const allOrders = async (_req, res) => {
    try {
        const orders = await orderModel.find({}).sort({ date: -1 }).lean();
        return res.json({ success: true, orders });
    } catch (error) {
        return sendControllerError(res, error);
    }
};

const orderAnalytics = async (_req, res) => {
    try {
        const now = new Date();
        const firstMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));
        const months = Array.from({ length: 6 }, (_, index) => {
            const month = new Date(Date.UTC(firstMonth.getUTCFullYear(), firstMonth.getUTCMonth() + index, 1));
            return {
                key: month.toISOString().slice(0, 7),
                label: month.toLocaleString("en-IN", { month: "short", timeZone: "UTC" }),
            };
        });
        const [summaryRows, monthlyRows, productCount, customerCount, recentOrders] = await Promise.all([
            orderModel.aggregate([
                {
                    $group: {
                        _id: null,
                        totalOrders: { $sum: 1 },
                        paidOrders: { $sum: { $cond: ["$payment", 1, 0] } },
                        paidRevenue: { $sum: { $cond: ["$payment", "$amount", 0] } },
                        averagePaidOrder: { $avg: { $cond: ["$payment", "$amount", null] } },
                    },
                },
            ]),
            orderModel.aggregate([
                { $match: { date: { $gte: firstMonth.getTime() } } },
                {
                    $group: {
                        _id: {
                            $dateToString: {
                                format: "%Y-%m",
                                date: { $toDate: "$date" },
                                timezone: "UTC",
                            },
                        },
                        orders: { $sum: 1 },
                        paidRevenue: { $sum: { $cond: ["$payment", "$amount", 0] } },
                    },
                },
                { $sort: { _id: 1 } },
            ]),
            productModel.countDocuments(),
            userModel.countDocuments(),
            orderModel.find({})
                .sort({ date: -1 })
                .limit(5)
                .select("date status amount payment address.firstName address.lastName")
                .lean(),
        ]);
        const analytics = summaryRows[0];
        const monthlyByKey = new Map(monthlyRows.map((month) => [month._id, month]));
        return res.json({
            success: true,
            analytics: {
                totalOrders: analytics?.totalOrders || 0,
                paidOrders: analytics?.paidOrders || 0,
                paidRevenue: Math.round((analytics?.paidRevenue || 0) * 100) / 100,
                averagePaidOrder: Math.round((analytics?.averagePaidOrder || 0) * 100) / 100,
                totalProducts: productCount,
                totalCustomers: customerCount,
                monthlyRevenue: months.map(({ key, label }) => {
                    const month = monthlyByKey.get(key);
                    return {
                        label,
                        orders: month?.orders || 0,
                        revenue: Math.round((month?.paidRevenue || 0) * 100) / 100,
                    };
                }),
                recentOrders,
            },
        });
    } catch (error) {
        return sendControllerError(res, error);
    }
};

const userOrders = async (req, res) => {
    try {
        const orders = await orderModel.find({ userId: req.userId }).sort({ date: -1 }).lean();
        return res.json({ success: true, orders });
    } catch (error) {
        return sendControllerError(res, error);
    }
};

const updateStatus = async (req, res) => {
    try {
        const { orderId, status } = req.body || {};
        if (!mongoose.Types.ObjectId.isValid(orderId) || !allowedStatuses.includes(status)) {
            return res.status(400).json({ success: false, message: "Invalid order status" });
        }
        const order = await orderModel.findByIdAndUpdate(orderId, { status }, { new: true, runValidators: true });
        if (!order) {
            return res.status(404).json({ success: false, message: "Invalid order" });
        }
        return res.json({ success: true, message: "Status updated successfully" });
    } catch (error) {
        return sendControllerError(res, error);
    }
};

export { 
    placeOrder, 
    placeOrderStripe, 
    verifyStripe, 
    placeOrderRazorpay, 
    verifyRazorpay, 
    allOrders, 
    orderAnalytics, 
    userOrders, 
    updateStatus 
};