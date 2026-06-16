import { QueryResultRow } from "pg";
import { db, PaginationOptions, OrderOptions } from "../../database/database";

export class NotFoundError extends Error {
  constructor(resource: string, id: string) {
    super(`${resource} with id "${id}" not found.`);
    this.name = "NotFoundError";
  }
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

abstract class BaseService<T extends QueryResultRow> {
  protected abstract tableName: string;
  protected abstract resourceName: string;

  // ─── Create ────────────────────────────────────────────────────────────────

  async create(data: Record<string, unknown>): Promise<T> {
    return db.insert<T>(this.tableName, data);
  }

  // ─── Find By ID ────────────────────────────────────────────────────────────

  async findById(id: string): Promise<T> {
    const record = await db.findById<T>(this.tableName, id);
    if (!record) throw new NotFoundError(this.resourceName, id);
    return record;
  }

  // ─── Find By ID (nullable) ─────────────────────────────────────────────────

  async findByIdOrNull(id: string): Promise<T | null> {
    return db.findById<T>(this.tableName, id);
  }

  // ─── Find All ──────────────────────────────────────────────────────────────

  async findAll(
    pagination?: PaginationOptions,
    order?: OrderOptions
  ): Promise<T[]> {
    return db.findAll<T>(this.tableName, pagination, order);
  }

  // ─── Find Where ────────────────────────────────────────────────────────────

  async findWhere(
    conditions: Record<string, unknown>,
    pagination?: PaginationOptions,
    order?: OrderOptions
  ): Promise<T[]> {
    return db.findWhere<T>(this.tableName, conditions, pagination, order);
  }

  // ─── Update ────────────────────────────────────────────────────────────────

  async update(id: string, data: Record<string, unknown>): Promise<T> {
    const record = await db.update<T>(this.tableName, id, data);
    if (!record) throw new NotFoundError(this.resourceName, id);
    return record;
  }

  // ─── Delete ────────────────────────────────────────────────────────────────

  async delete(id: string): Promise<void> {
    const deleted = await db.delete(this.tableName, id);
    if (!deleted) throw new NotFoundError(this.resourceName, id);
  }

  // ─── Count ─────────────────────────────────────────────────────────────────

  async count(conditions?: Record<string, unknown>): Promise<number> {
    return db.count(this.tableName, conditions);
  }

  // ─── Exists ────────────────────────────────────────────────────────────────

  async exists(conditions: Record<string, unknown>): Promise<boolean> {
    return db.exists(this.tableName, conditions);
  }

  // ─── Bulk Insert ───────────────────────────────────────────────────────────

  async bulkCreate(rows: Record<string, unknown>[]): Promise<T[]> {
    return db.bulkInsert<T>(this.tableName, rows);
  }
}

export default BaseService;