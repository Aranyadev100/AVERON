import express from 'express'
import { placeOrder, placeOrderStripe, placeOrderRazorpay, allOrders, orderAnalytics, userOrders, updateStatus, verifyStripe, verifyRazorpay } from '../controllers/orderController.js'
import adminAuth from '../middleware/adminAuth.js'
import authUser from '../middleware/authUser.js'

const orderRouter = express.Router();

// Admin Features
orderRouter.post('/list', adminAuth, allOrders)
orderRouter.post('/status', adminAuth, updateStatus)
orderRouter.get('/analytics', adminAuth, orderAnalytics)

// Payment Features
orderRouter.post('/place', authUser, placeOrder)
orderRouter.post('/stripe', authUser, placeOrderStripe)
orderRouter.post('/razorpay', authUser, placeOrderRazorpay) // 👉 Razorpay রাউট এখানে যোগ করা হলো

// User Feature
orderRouter.post('/userorders', authUser, userOrders)

// Verify payment
orderRouter.post('/verifyStripe', authUser, verifyStripe)
orderRouter.post('/verifyRazorpay', authUser, verifyRazorpay) // 👉 Razorpay পেমেন্ট ভেরিফাই করার রাউটও যুক্ত করা হলো

export default orderRouter;