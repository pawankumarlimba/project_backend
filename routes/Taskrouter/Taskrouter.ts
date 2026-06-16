import { Request, Response } from "express";
import BaseRouter from "../Baserouter/Baserouter";
import { taskService } from "../../services/Taskservice/Taskservice";
import { NotFoundError, ValidationError } from "../../services/Baseservice/Baseservice";
import { TaskPriority, TaskStatus } from "../../schema/Taskschema";

class TaskRouter extends BaseRouter {
  protected registerRoutes(): void {
    // GET /tasks  (with optional ?projectId=&priority=&status= filters)
    this.router.get("/", (req, res) => this.getAll(req, res));

    // GET /tasks/:id
    this.router.get("/:id", (req, res) => this.getById(req, res));

    // POST /tasks
    this.router.post("/", (req, res) => this.create(req, res));

    // PUT /tasks/:id
    this.router.put("/:id", (req, res) => this.update(req, res));

    // PATCH /tasks/:id/done
    this.router.patch("/:id/done", (req, res) => this.markDone(req, res));

    // PATCH /tasks/:id/open
    this.router.patch("/:id/open", (req, res) => this.markOpen(req, res));

    // DELETE /tasks/:id
    this.router.delete("/:id", (req, res) => this.remove(req, res));
  }

  // ─── GET /tasks ───────────────────────────────────────────────────────────

  private async getAll(req: Request, res: Response): Promise<void> {
    try {
      const { projectId, priority, status } = req.query;

      const tasks = await taskService.filterTasks({
        projectId: projectId as string | undefined,
        priority: priority as TaskPriority | undefined,
        status: status as TaskStatus | undefined,
      });

      this.sendSuccess(res, tasks);
    } catch (error) {
      this.sendError(res, "Failed to fetch tasks.");
    }
  }

  // ─── GET /tasks/:id ───────────────────────────────────────────────────────

  private async getById(req: Request, res: Response): Promise<void> {
    try {
      const task = await taskService.findById(req.params.id);
      this.sendSuccess(res, task);
    } catch (error) {
      if (error instanceof NotFoundError) {
        this.sendNotFound(res, error.message);
      } else {
        this.sendError(res, "Failed to fetch task.");
      }
    }
  }

  // ─── POST /tasks ──────────────────────────────────────────────────────────

  private async create(req: Request, res: Response): Promise<void> {
    try {
      const task = await taskService.createTask(req.body);
      this.sendCreated(res, task);
    } catch (error) {
      if (error instanceof ValidationError) {
        this.sendBadRequest(res, error.message);
      } else if (error instanceof NotFoundError) {
        this.sendBadRequest(res, error.message);
      } else {
        this.sendError(res, "Failed to create task.");
      }
    }
  }

  // ─── PUT /tasks/:id ───────────────────────────────────────────────────────

  private async update(req: Request, res: Response): Promise<void> {
    try {
      const task = await taskService.updateTask(req.params.id, req.body);
      this.sendSuccess(res, task);
    } catch (error) {
      if (error instanceof NotFoundError) {
        this.sendNotFound(res, error.message);
      } else if (error instanceof ValidationError) {
        this.sendBadRequest(res, error.message);
      } else {
        this.sendError(res, "Failed to update task.");
      }
    }
  }

  // ─── PATCH /tasks/:id/done ────────────────────────────────────────────────

  private async markDone(req: Request, res: Response): Promise<void> {
    try {
      const task = await taskService.markDone(req.params.id);
      this.sendSuccess(res, task);
    } catch (error) {
      if (error instanceof NotFoundError) {
        this.sendNotFound(res, error.message);
      } else {
        this.sendError(res, "Failed to mark task as done.");
      }
    }
  }

  // ─── PATCH /tasks/:id/open ────────────────────────────────────────────────

  private async markOpen(req: Request, res: Response): Promise<void> {
    try {
      const task = await taskService.markOpen(req.params.id);
      this.sendSuccess(res, task);
    } catch (error) {
      if (error instanceof NotFoundError) {
        this.sendNotFound(res, error.message);
      } else {
        this.sendError(res, "Failed to mark task as open.");
      }
    }
  }

  // ─── DELETE /tasks/:id ────────────────────────────────────────────────────

  private async remove(req: Request, res: Response): Promise<void> {
    try {
      await taskService.delete(req.params.id);
      this.sendNoContent(res);
    } catch (error) {
      if (error instanceof NotFoundError) {
        this.sendNotFound(res, error.message);
      } else {
        this.sendError(res, "Failed to delete task.");
      }
    }
  }
}

export const taskRouter = new TaskRouter();