import { Router, Request, Response } from "express";

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

abstract class BaseRouter {
  protected router: Router;

  constructor() {
    this.router = Router();
    this.registerRoutes();
  }

  protected abstract registerRoutes(): void;

  getRouter(): Router {
    return this.router;
  }

  // ─── Response Helpers ──────────────────────────────────────────────────────

  protected sendSuccess<T>(res: Response, data: T, statusCode = 200): void {
    const response: ApiResponse<T> = { success: true, data };
    res.status(statusCode).json(response);
  }

  protected sendCreated<T>(res: Response, data: T): void {
    this.sendSuccess(res, data, 201);
  }

  protected sendNoContent(res: Response): void {
    res.status(204).send();
  }

  protected sendError(res: Response, message: string, statusCode = 500): void {
    const response: ApiResponse<null> = { success: false, error: message };
    res.status(statusCode).json(response);
  }

  protected sendNotFound(res: Response, message = "Resource not found."): void {
    this.sendError(res, message, 404);
  }

  protected sendBadRequest(res: Response, message: string): void {
    this.sendError(res, message, 400);
  }
}

export default BaseRouter;