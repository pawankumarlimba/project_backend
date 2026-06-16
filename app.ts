import express from "express";
import cors from "cors";
import { nodeEnv,port } from "./config/env";
import { db } from "./database/database";
import { projectRouter } from "./routes/Projectrouter/Projectrouter";
import { taskRouter } from "./routes/Taskrouter/Taskrouter";
import { dashboardRouter } from "./routes/Dashboardrouter/Dashboardrouter";
import { errorHandler, notFoundHandler } from "./middleware/Errorhandler";

const app = express();

// ─── Middleware ──────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// ─── Health Check ────────────────────────────────────────────────────────────
app.get("/health", async (req, res) => {
  const dbAlive = await db.ping();
  res.status(dbAlive ? 200 : 503).json({
    status: dbAlive ? "ok" : "degraded",
    db: dbAlive ? "connected" : "disconnected",
    env: nodeEnv,
  });
});
// ─── Routes ──────────────────────────────────────────────────────────────────
app.use("/api/projects", projectRouter.getRouter());
app.use("/api/tasks", taskRouter.getRouter());
app.use("/api/dashboard", dashboardRouter.getRouter());
// ─── Fallback Handlers ───────────────────────────────────────────────────────
app.use(notFoundHandler);
app.use(errorHandler);

export default app;