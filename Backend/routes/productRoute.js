import express from 'express';
import { addProduct, updateProduct, listProducts, removeProduct, singleProduct } from '../controllers/productController.js';
import upload from '../middleware/multer.js';
import adminAuth from '../middleware/adminAuth.js'; // সিকিউরিটি গার্ড ইম্পোর্ট করা হলো

const productRouter = express.Router();

// প্রোডাক্ট অ্যাড এবং রিমুভ করার আগে adminAuth চেক করবে
productRouter.post('/add', adminAuth, upload.fields([{name:'image1',maxCount:1},{name:'image2',maxCount:1},{name:'image3',maxCount:1},{name:'image4',maxCount:1}]), addProduct);
productRouter.post('/update', adminAuth, upload.fields([{name:'image1',maxCount:1},{name:'image2',maxCount:1},{name:'image3',maxCount:1},{name:'image4',maxCount:1}]), updateProduct);
productRouter.post('/remove', adminAuth, removeProduct);

// লিস্ট দেখা এবং সিঙ্গেল প্রোডাক্ট দেখা সবার জন্য ওপেন
productRouter.post('/single', singleProduct);
productRouter.get('/list', listProducts);

export default productRouter;