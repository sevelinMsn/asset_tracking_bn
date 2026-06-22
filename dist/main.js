import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import assetRoutes from "./routes/asset.routes.js";
import maintenanceRoutes from "./routes/maintenance.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import lookupRoutes from "./routes/lookup.routes.js";
import allocationRoutes from "./routes/allocation.routes.js";
import reportRoutes from "./routes/report.routes.js";
import auditRoutes from "./routes/audit.routes.js";
import { errorMiddleware } from "./middelware/error.middleware.js";
dotenv.config();
const app = express();
const PORT = process.env.PORT || 3000;
app.use(cors());
app.use(express.json());
app.get("/", (_req, res) => {
    res.json({
        name: "Agati Asset Management System API",
        version: "1.0.0",
        endpoints: {
            auth: "/api/auth",
            users: "/api/users",
            assets: "/api/assets",
            maintenance: "/api/maintenance",
            dashboard: "/api/dashboard",
            lookup: "/api/lookup",
            allocations: "/api/allocations",
            reports: "/api/reports",
            audit: "/api/audit",
        },
    });
});
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/assets", assetRoutes);
app.use("/api/maintenance", maintenanceRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/lookup", lookupRoutes);
app.use("/api/allocations", allocationRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/audit", auditRoutes);
app.use(errorMiddleware);
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
