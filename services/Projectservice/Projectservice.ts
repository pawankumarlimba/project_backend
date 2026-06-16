import { QueryResultRow } from "pg";
import BaseService, { ValidationError } from "../Baseservice/Baseservice";
import { db } from "../../database/database";

export interface ProjectRow extends QueryResultRow {
  id: string;
  name: string;
  description: string | null;
  created_at: Date;
}

export interface ProjectWithStats extends ProjectRow {
  totalTasks: number;
  completedTasks: number;
  openTasks: number;
}

export interface CreateProjectDto {
  name: string;
  description?: string;
}

export interface UpdateProjectDto {
  name?: string;
  description?: string;
}

class ProjectService extends BaseService<ProjectRow> {
  protected tableName = "projects";
  protected resourceName = "Project";

  // ─── Create Project ────────────────────────────────────────────────────────

  async createProject(dto: CreateProjectDto): Promise<ProjectRow> {
    this.validateCreateDto(dto);

    const data: Record<string, unknown> = { name: dto.name.trim() };
    if (dto.description !== undefined) {
      data.description = dto.description.trim();
    }

    return this.create(data);
  }

  // ─── Update Project ────────────────────────────────────────────────────────

  async updateProject(id: string, dto: UpdateProjectDto): Promise<ProjectRow> {
    if (Object.keys(dto).length === 0) {
      throw new ValidationError("No fields provided for update.");
    }

    const data: Record<string, unknown> = {};
    if (dto.name !== undefined) data.name = dto.name.trim();
    if (dto.description !== undefined) data.description = dto.description.trim();

    return this.update(id, data);
  }

  // ─── Get Project With Task Stats ───────────────────────────────────────────

  async getProjectWithStats(id: string): Promise<ProjectWithStats> {
    const row = await db.findOne<ProjectWithStats>({
      text: `
        SELECT
          p.*,
          COUNT(t.id)::int                                 AS "totalTasks",
          COUNT(t.id) FILTER (WHERE t.status = 'DONE')::int AS "completedTasks",
          COUNT(t.id) FILTER (WHERE t.status = 'OPEN')::int AS "openTasks"
        FROM projects p
        LEFT JOIN tasks t ON t.project_id = p.id
        WHERE p.id = $1
        GROUP BY p.id
      `,
      values: [id],
    });

    if (!row) {
      const { NotFoundError } = await import("../Baseservice/Baseservice");
      throw new NotFoundError("Project", id);
    }

    return row;
  }

  // ─── Get All Projects With Task Stats ──────────────────────────────────────

  async getAllProjectsWithStats(): Promise<ProjectWithStats[]> {
    const records=await db.findMany<ProjectWithStats>({
      text: `
        SELECT
          p.*,
          COUNT(t.id)::int                                 AS "totalTasks",
          COUNT(t.id) FILTER (WHERE t.status = 'DONE')::int AS "completedTasks",
          COUNT(t.id) FILTER (WHERE t.status = 'OPEN')::int AS "openTasks"
        FROM projects p
        LEFT JOIN tasks t ON t.project_id = p.id
        GROUP BY p.id
        ORDER BY p.created_at DESC
      `,
    });
    return records
  }



  // ─── Validation ────────────────────────────────────────────────────────────

  private validateCreateDto(dto: CreateProjectDto): void {
    if (!dto.name || dto.name.trim().length === 0) {
      throw new ValidationError("Project name is required.");
    }
    if (dto.name.trim().length > 255) {
      throw new ValidationError("Project name must not exceed 255 characters.");
    }
  }
}

export const projectService = new ProjectService();