import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema({
    productId: { type: mongoose.Schema.Types.ObjectId, ref: "product", required: true },
    name: { type: String, required: true },
    image: { type: [String], default: [] },
    price: { type: Number, required: true, min: 0 },
    size: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1, max: 50 },
}, { _id: false });

const orderSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "user", required: true, index: true },
    items: { type: [orderItemSchema], required: true, validate: (items) => items.length > 0 },
    address: {
        firstName: { type: String, required: true },
        lastName: { type: String, required: true },
        email: { type: String, required: true },
        street: { type: String, required: true },
        city: { type: String, required: true },
        state: { type: String, required: true },
        zipcode: { type: String, required: true },
        country: { type: String, required: true },
        phone: { type: String, required: true },
    },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryCharge: { type: Number, required: true, min: 0 },
    amount: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, enum: ["COD", "Stripe", "Razorpay"], required: true }, // 👉 'Razorpay' এখানে যোগ করা হলো
    payment: { type: Boolean, default: false },
    stripeSessionId: { type: String },
    razorpayOrderId: { type: String }, // 👉 অপশনালভাবে Razorpay Order ID সেভ করার জন্য এটিও রাখতে পারেন
    idempotencyKey: { type: String, maxlength: 128 },
    status: {
        type: String,
        enum: ["Order Placed", "Packing", "Shipped", "Out for delivery", "Delivered"],
        default: "Order Placed",
    },
    date: { type: Number, required: true, default: Date.now },
}, { timestamps: true });

orderSchema.index({ userId: 1, idempotencyKey: 1 }, { unique: true, sparse: true });

const orderModel = mongoose.models.order || mongoose.model("order", orderSchema);

export default orderModel;