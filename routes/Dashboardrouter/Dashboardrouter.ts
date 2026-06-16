import { Request, Response } from "express";
import BaseRouter from "../Baserouter/Baserouter";
import { dashboardService } from "../../services/Dashboardservice/Dashboardservice";

class DashboardRouter extends BaseRouter {
  protected registerRoutes(): void {
    // GET /dashboard
    this.router.get("/", (req, res) => this.getStats(req, res));
  }

  private async getStats(req: Request, res: Response): Promise<void> {
    try {
      const stats = await dashboardService.getStats();
      this.sendSuccess(res, stats);
    } catch (error) {
      this.sendError(res, "Failed to fetch dashboard stats.");
    }
  }
}

export const dashboardRouter = new DashboardRouter();