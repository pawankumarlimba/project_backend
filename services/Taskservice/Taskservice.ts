import { QueryResultRow } from "pg";
import BaseService, { NotFoundError, ValidationError } from "../Baseservice/Baseservice";
import { db } from "../../database/database";
import { TaskPriority, TaskStatus } from "../../schema/Taskschema";
import { projectService } from "../Projectservice/Projectservice";

export interface TaskRow extends QueryResultRow {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  created_at: Date;
}

export interface CreateTaskDto {
  projectId: string;
  title: string;
  description?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
}

export interface UpdateTaskDto {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
}

export interface TaskFilterOptions {
  projectId?: string;
  priority?: TaskPriority;
  status?: TaskStatus;
}

const VALID_PRIORITIES: TaskPriority[] = ["LOW", "MEDIUM", "HIGH"];
const VALID_STATUSES: TaskStatus[] = ["OPEN", "DONE"];

class TaskService extends BaseService<TaskRow> {
  protected tableName = "tasks";
  protected resourceName = "Task";

  // ─── Create Task ───────────────────────────────────────────────────────────

  async createTask(dto: CreateTaskDto): Promise<TaskRow> {
    await this.validateCreateDto(dto);

    const data: Record<string, unknown> = {
      project_id: dto.projectId,
      title: dto.title.trim(),
      priority: dto.priority ?? "MEDIUM",
      status: dto.status ?? "OPEN",
    };

    if (dto.description !== undefined) {
      data.description = dto.description.trim();
    }

    return this.create(data);
  }

  // ─── Update Task ───────────────────────────────────────────────────────────

  async updateTask(id: string, dto: UpdateTaskDto): Promise<TaskRow> {
    if (Object.keys(dto).length === 0) {
      throw new ValidationError("No fields provided for update.");
    }

    this.validateUpdateDto(dto);

    const data: Record<string, unknown> = {};
    if (dto.title !== undefined) data.title = dto.title.trim();
    if (dto.description !== undefined) data.description = dto.description.trim();
    if (dto.priority !== undefined) data.priority = dto.priority;
    if (dto.status !== undefined) data.status = dto.status;

    return this.update(id, data);
  }

  // ─── Get Tasks By Project ──────────────────────────────────────────────────

  async getTasksByProject(projectId: string): Promise<TaskRow[]> {
    return this.findWhere(
      { project_id: projectId },
      undefined,
      { column: "created_at", direction: "DESC" }
    );
  }

  // ─── Filter Tasks ──────────────────────────────────────────────────────────

  async filterTasks(filters: TaskFilterOptions): Promise<TaskRow[]> {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (filters.projectId) {
      conditions.push(`project_id = $${paramIndex++}`);
      values.push(filters.projectId);
    }
    if (filters.priority) {
      conditions.push(`priority = $${paramIndex++}`);
      values.push(filters.priority);
    }
    if (filters.status) {
      conditions.push(`status = $${paramIndex++}`);
      values.push(filters.status);
    }

    const whereClause = conditions.length > 0
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    return db.findMany<TaskRow>({
      text: `SELECT * FROM tasks ${whereClause} ORDER BY created_at DESC`,
      values,
    });
  }

  // ─── Mark Task Done ────────────────────────────────────────────────────────

  async markDone(id: string): Promise<TaskRow> {
    return this.update(id, { status: "DONE" });
  }

  // ─── Mark Task Open ────────────────────────────────────────────────────────

  async markOpen(id: string): Promise<TaskRow> {
    return this.update(id, { status: "OPEN" });
  }

  // ─── Ensure Task Belongs To Project ───────────────────────────────────────

  async assertBelongsToProject(taskId: string, projectId: string): Promise<TaskRow> {
    const task = await this.findById(taskId);
    if (task.project_id !== projectId) {
      throw new NotFoundError("Task", taskId);
    }
    return task;
  }

  // ─── Validation ────────────────────────────────────────────────────────────

  private async validateCreateDto(dto: CreateTaskDto): Promise<void> {
    if (!dto.title || dto.title.trim().length === 0) {
      throw new ValidationError("Task title is required.");
    }
    if (dto.title.trim().length > 255) {
      throw new ValidationError("Task title must not exceed 255 characters.");
    }
    if (!dto.projectId) {
      throw new ValidationError("Project ID is required.");
    }
    if (dto.priority && !VALID_PRIORITIES.includes(dto.priority)) {
      throw new ValidationError(`Priority must be one of: ${VALID_PRIORITIES.join(", ")}.`);
    }
    if (dto.status && !VALID_STATUSES.includes(dto.status)) {
      throw new ValidationError(`Status must be one of: ${VALID_STATUSES.join(", ")}.`);
    }

    // Ensure referenced project exists
    await projectService.findById(dto.projectId);
  }

  private validateUpdateDto(dto: UpdateTaskDto): void {
    if (dto.title !== undefined && dto.title.trim().length === 0) {
      throw new ValidationError("Task title cannot be empty.");
    }
    if (dto.title !== undefined && dto.title.trim().length > 255) {
      throw new ValidationError("Task title must not exceed 255 characters.");
    }
    if (dto.priority && !VALID_PRIORITIES.includes(dto.priority)) {
      throw new ValidationError(`Priority must be one of: ${VALID_PRIORITIES.join(", ")}.`);
    }
    if (dto.status && !VALID_STATUSES.includes(dto.status)) {
      throw new ValidationError(`Status must be one of: ${VALID_STATUSES.join(", ")}.`);
    }
  }
}

export const taskService = new TaskService();