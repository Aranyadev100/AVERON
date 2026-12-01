import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { 
    adminLogin, 
    registerUser, 
    loginUser, 
    googleLogin, 
    listCustomers, 
    getProfile, 
    updateProfile 
} from '../controllers/userController.js';
import adminAuth from '../middleware/adminAuth.js';
import authUser from '../middleware/authUser.js';

const userRouter = express.Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many authentication attempts. Try again later." },
});

userRouter.post('/admin', authLimiter, adminLogin);
userRouter.post('/register', authLimiter, registerUser);
userRouter.post('/login', authLimiter, loginUser);
userRouter.post('/google-login', authLimiter, googleLogin); // গুগল লগইন রাউট

userRouter.get('/customers', adminAuth, listCustomers);
userRouter.get('/profile', authUser, getProfile);
userRouter.post('/profile', authUser, updateProfile);

export default userRouter;