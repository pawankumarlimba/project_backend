import { Request, Response } from "express";
import BaseRouter from "../Baserouter/Baserouter";
import { projectService } from "../../services/Projectservice/Projectservice";
import { NotFoundError, ValidationError } from "../../services/Baseservice/Baseservice";

class ProjectRouter extends BaseRouter {
  protected registerRoutes(): void {
    // GET /projects
    this.router.get("/", (req, res) => this.getAll(req, res));

    // GET /projects/:id
    this.router.get("/:id", (req, res) => this.getById(req, res));

    // POST /projects
    this.router.post("/", (req, res) => this.create(req, res));

    // PUT /projects/:id
    this.router.put("/:id", (req, res) => this.update(req, res));

    // DELETE /projects/:id
    this.router.delete("/:id", (req, res) => this.remove(req, res));
  }

  // ─── GET /projects ─────────────────────────────────────────────────────────

 // In ProjectRouter.getAll()
private async getAll(req: Request, res: Response): Promise<void> {
  try {
    const projects = await projectService.getAllProjectsWithStats();
    this.sendSuccess(res, projects);
  } catch (error) {
    console.error('[ProjectRouter] getAll error:', error); // ← ADD THIS
    this.sendError(res, "Failed to fetch projects.");
  }
}

  // ─── GET /projects/:id ────────────────────────────────────────────────────

  private async getById(req: Request, res: Response): Promise<void> {
    try {
      const project = await projectService.getProjectWithStats(req.params.id);
      this.sendSuccess(res, project);
    } catch (error) {
      if (error instanceof NotFoundError) {
        this.sendNotFound(res, error.message);
      } else {
        this.sendError(res, "Failed to fetch project.");
      }
    }
  }

  // ─── POST /projects ───────────────────────────────────────────────────────

  private async create(req: Request, res: Response): Promise<void> {
    try {
      const project = await projectService.createProject(req.body);
      this.sendCreated(res, project);
    } catch (error) {
      if (error instanceof ValidationError) {
        this.sendBadRequest(res, error.message);
      } else {
        this.sendError(res, "Failed to create project.");
      }
    }
  }

  // ─── PUT /projects/:id ────────────────────────────────────────────────────

  private async update(req: Request, res: Response): Promise<void> {
    try {
      const project = await projectService.updateProject(req.params.id, req.body);
      this.sendSuccess(res, project);
    } catch (error) {
      if (error instanceof NotFoundError) {
        this.sendNotFound(res, error.message);
      } else if (error instanceof ValidationError) {
        this.sendBadRequest(res, error.message);
      } else {
        this.sendError(res, "Failed to update project.");
      }
    }
  }

  // ─── DELETE /projects/:id ─────────────────────────────────────────────────

  private async remove(req: Request, res: Response): Promise<void> {
    try {
      await projectService.delete(req.params.id);
      this.sendNoContent(res);
    } catch (error) {
      if (error instanceof NotFoundError) {
        this.sendNotFound(res, error.message);
      } else {
        this.sendError(res, "Failed to delete project.");
      }
    }
  }
}

export const projectRouter = new ProjectRouter();