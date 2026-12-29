import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import prisma from "./config/database.js";
import postRoutes from "./routes/postRoutes.js";

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.use("/api/posts", postRoutes);

app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Social Media Studio API",
        version: "1.0.0"
    });
});

app.get("/health", async(req, res) => {
    try {
        await prisma.$queryRaw `SELECT 1`;

        res.status(200).json({
            success: true,
            status: "healthy",
            database: "connected",
            service: "Social Media Studio Backend",
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(503).json({
            success: false,
            status: "unhealthy",
            database: "disconnected",
            error: error.message
        });
    }
});

export default app;