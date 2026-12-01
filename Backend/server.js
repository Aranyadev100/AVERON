import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import connectDB from './config/mongodb.js';
import connectCloudinary from './config/cloudinary.js';
import productRouter from './routes/productRoute.js';
import userRouter from './routes/userRoute.js';
import orderRouter from './routes/orderRoute.js';
import cartRouter from './routes/cartRoute.js';
import contactRouter from './routes/contactRoute.js';

const app = express();
const port = process.env.PORT || 4000;
const allowedOrigins = (process.env.CORS_ORIGINS || process.env.FRONTEND_URL || 'http://localhost:5173,http://localhost:5174,http://localhost:4173,http://127.0.0.1:5173,http://127.0.0.1:5174,http://127.0.0.1:4173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

app.use(express.json({ limit: '100kb' }));
app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ''))) {
            return callback(null, true);
        }
        const error = new Error('Origin is not allowed by CORS');
        error.statusCode = 403;
        return callback(error);
    },
    allowedHeaders: ['Content-Type', 'token', 'Idempotency-Key'],
    methods: ['GET', 'POST', 'OPTIONS'],
}));

app.use('/api/product', productRouter);
app.use('/api/user', userRouter);
app.use('/api/order', orderRouter);
app.use('/api/cart', cartRouter);
app.use('/api/contact', contactRouter);
app.get('/', (req, res) => {
    res.json({ success: true, message: 'API is ready' });
});
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
});
app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    console.error('Request failed:', error.message);
    const uploadLimitError = typeof error.code === 'string' && error.code.startsWith('LIMIT_');
    const statusCode = error.statusCode || (uploadLimitError ? 413 : error.type === 'entity.parse.failed' ? 400 : 500);
    const message = statusCode >= 500 && process.env.NODE_ENV === 'production'
        ? 'Internal server error'
        : error.message;
    return res.status(statusCode).json({ success: false, message });
});

const requiredEnvironment = ['MONGODB_URI', 'JWT_SECRET', 'ADMIN_EMAIL', 'ADMIN_PASSWORD'];
const missingEnvironment = requiredEnvironment.filter((name) => !process.env[name]);

if (missingEnvironment.length > 0) {
    throw new Error(`Missing required environment variables: ${missingEnvironment.join(', ')}`);
}

const startServer = async () => {
    try {
        await connectDB();
    } catch (error) {
        if (error?.syscall === "querySrv" && error?.code === "ECONNREFUSED") {
            console.error(
                "MongoDB SRV lookup failed because Node cannot reach its configured DNS resolver. " +
                "Check local DNS, VPN, and firewall settings, or configure MONGODB_DNS_SERVERS."
            );
        } else if (error?.message?.startsWith("MONGODB_DNS_SERVERS")) {
            console.error(error.message);
        } else {
            const errorType = error?.name || "ConnectionError";
            console.error(
                `MongoDB connection failed (${errorType}). Check Atlas cluster status, Network Access IP access list, ` +
                "outbound connectivity, and MONGODB_URI."
            );
        }
        process.exitCode = 1;
        return;
    }

    connectCloudinary();
    app.listen(port, () => {
        console.log(`Server started on PORT : ${port}`);
    });
};

await startServer();