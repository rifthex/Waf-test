const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

require("dotenv").config();

const db = require("./config/db");
const productRoutes = require("./routes/productRoutes");
const authRoutes = require("./routes/authRoutes");

const app = express();

const PORT = process.env.PORT || 5000;

// Security headers
app.use(helmet());

// Allow frontend to communicate with backend
const allowedOrigins = [
    "http://127.0.0.1:5500",
    "https://gamerig.site.je"
];

app.use(
    cors({
        origin: function (origin, callback) {
            if (!origin || allowedOrigins.includes(origin)) {
                callback(null, true);
            } else {
                callback(new Error("Not allowed by CORS"));
            }
        },
        credentials: true
    })
);

// Allow JSON requests
app.use(express.json());

// Basic test route
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "GameRig backend is running!"
    });
});

// MySQL connection test
app.get("/api/health", async (req, res) => {
    try {
        await db.query("SELECT 1");

        res.json({
            success: true,
            message: "GameRig API and MySQL database are connected!"
        });
    } catch (error) {
        console.error("Database connection error:", error);

        res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
});
app.use("/api/products", productRoutes);
app.use("/api/auth", authRoutes);

// Start server
app.listen(PORT, "0.0.0.0", () => {
    console.log(`GameRig backend running on port ${PORT}`);
});