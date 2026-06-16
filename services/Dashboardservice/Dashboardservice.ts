import { db } from "../../database/database";

export interface DashboardStats {
  totalProjects: number;
  totalTasks: number;
  completedTasks: number;
  openTasks: number;
  completionPercentage: number;
}

class DashboardService {
  async getStats(): Promise<DashboardStats> {
    const row = await db.findOne<{
      totalProjects: string;
      totalTasks: string;
      completedTasks: string;
    }>({
      text: `
        SELECT
          (SELECT COUNT(*) FROM projects)                             AS "totalProjects",
          (SELECT COUNT(*) FROM tasks)                               AS "totalTasks",
          (SELECT COUNT(*) FROM tasks WHERE status = 'DONE')        AS "completedTasks"
      `,
    });

    const totalProjects = parseInt(row?.totalProjects ?? "0", 10);
    const totalTasks = parseInt(row?.totalTasks ?? "0", 10);
    const completedTasks = parseInt(row?.completedTasks ?? "0", 10);
    const openTasks = totalTasks - completedTasks;
    const completionPercentage =
      totalTasks === 0
        ? 0
        : Math.round((completedTasks / totalTasks) * 100 * 100) / 100;

    return {
      totalProjects,
      totalTasks,
      completedTasks,
      openTasks,
      completionPercentage,
    };
  }
}

export const dashboardService = new DashboardService();