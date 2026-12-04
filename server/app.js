const express = require("express");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");

const { notFound, errorHandler } = require("./middleware/errorMiddleware");
const app = express();

// Middleware
app.use(express.json())

app.use("/api/v2/auth", authRoutes);
app.use("/api/v2/users", userRoutes);

// Error Handler
app.use(notFound)
app.use(errorHandler);

module.exports = app;