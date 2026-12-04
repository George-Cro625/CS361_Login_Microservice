const express = require("express");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");
const helmet = require('helmet');
const cors = require('cors');
const app = express();
const ratelimiter = require('express-rate-limit')

// Essential Security Headers
app.use(helmet());

app.use(
    cors({
    origin:[
        process.env.FRONTEND_URL, "http://localhost:3000", "http://localhost:5173"
    ].filter(Boolean),
    credentials: true, 
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
}),
);

// Rate limiting
const limiter = ratelimiter({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: {
        success: false, 
        message: "Too many requests, please try again later",
    },
});

app.use("/api/", limiter);

// Middleware
app.use(express.json({ limit: "10kb" }));

app.use("/api/v2/auth", authRoutes);
app.use("/api/v2/users", userRoutes);

// Error Handler
app.use(notFound)
app.use(errorHandler);

module.exports = app;