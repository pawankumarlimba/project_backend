import { Pool, PoolClient, QueryResult, QueryResultRow } from "pg";
import {config,nodeEnv} from "../config/env";
import { error } from "console";

export interface QueryOptions {
  text: string;
  values?: unknown[];
}

export interface PaginationOptions {
  limit: number;
  offset: number;
}

export interface OrderOptions {
  column: string;
  direction: "ASC" | "DESC";
}

class Database {
  private static instance: Database;
  private pool: Pool;
  private constructor() {
    this.pool = new Pool({
      host: config.host,
      port: config.port,
      database: config.name,
      user: config.user,
      password: config.password,
      ssl: { rejectUnauthorized: false },
      max: config.poolMax,
      idleTimeoutMillis: config.poolIdleTimeout,
      connectionTimeoutMillis: config.connectionTimeoutMillis,
      query_timeout: 15000,           // ← ADD THIS: per-query timeout
      statement_timeout: 15000,
    });
    this.pool.on("error", (err) => {
      console.error("Unexpected error on idle PostgreSQL client:", err);
    });
  }

  static getInstance(): Database {
    if (!Database.instance) {
      Database.instance = new Database();
    }
    return Database.instance;
  }

  // ─── Core Query Executor ────────────────────────────────────────────────────

  async query<T extends QueryResultRow>(options: QueryOptions): Promise<QueryResult<T>> {
    const start = Date.now();
    const result = await this.pool.query<T>(options);
    const duration = Date.now() - start;
    if (nodeEnv === "development") {
      console.log(`[DB] query: ${options.text} | duration: ${duration}ms | rows: ${result.rowCount}`);
    }
    return result;
  }

  // ─── Single Row Fetch ───────────────────────────────────────────────────────

  async findOne<T extends QueryResultRow>(options: QueryOptions): Promise<T | null> {
    const result = await this.query<T>(options);
    return result.rows[0] ?? null;
  }

  // ─── Multiple Rows Fetch ────────────────────────────────────────────────────

  async findMany<T extends QueryResultRow>(options: QueryOptions): Promise<T[]> {
  try {
    const result = await this.query<T>(options);
    return result.rows;
  } catch (error) {
    console.error('[DB] findMany failed:', error);
    throw error;                                   
  }
}

  // ─── Generic Insert ─────────────────────────────────────────────────────────

  async insert<T extends QueryResultRow>(
    table: string,
    data: Record<string, unknown>
  ): Promise<T> {
    const keys = Object.keys(data);
    const values = Object.values(data);
    const columns = keys.join(", ");
    const placeholders = keys.map((_, i) => `$${i + 1}`).join(", ");

    const result = await this.query<T>({
      text: `INSERT INTO ${table} (${columns}) VALUES (${placeholders}) RETURNING *`,
      values,
    });

    return result.rows[0];
  }

  // ─── Generic Update ─────────────────────────────────────────────────────────

  async update<T extends QueryResultRow>(
    table: string,
    id: string,
    data: Record<string, unknown>
  ): Promise<T | null> {
    const keys = Object.keys(data);
    const values = Object.values(data);
    const setClause = keys.map((key, i) => `${key} = $${i + 1}`).join(", ");

    const result = await this.query<T>({
      text: `UPDATE ${table} SET ${setClause} WHERE id = $${keys.length + 1} RETURNING *`,
      values: [...values, id],
    });

    return result.rows[0] ?? null;
  }

  // ─── Generic Delete ─────────────────────────────────────────────────────────

  async delete(table: string, id: string): Promise<boolean> {
    const result = await this.query({
      text: `DELETE FROM ${table} WHERE id = $1`,
      values: [id],
    });
    return (result.rowCount ?? 0) > 0;
  }

  // ─── Delete By Condition ────────────────────────────────────────────────────

  async deleteWhere(
    table: string,
    conditions: Record<string, unknown>
  ): Promise<number> {
    const keys = Object.keys(conditions);
    const values = Object.values(conditions);
    const whereClause = keys.map((key, i) => `${key} = $${i + 1}`).join(" AND ");

    const result = await this.query({
      text: `DELETE FROM ${table} WHERE ${whereClause}`,
      values,
    });
    return result.rowCount ?? 0;
  }

  // ─── Find By ID ─────────────────────────────────────────────────────────────

  async findById<T extends QueryResultRow>(
    table: string,
    id: string
  ): Promise<T | null> {
    return this.findOne<T>({
      text: `SELECT * FROM ${table} WHERE id = $1`,
      values: [id],
    });
  }

  // ─── Find All With Optional Pagination & Order ──────────────────────────────

  async findAll<T extends QueryResultRow>(
    table: string,
    pagination?: PaginationOptions,
    order?: OrderOptions
  ): Promise<T[]> {
    let text = `SELECT * FROM ${table}`;
    const values: unknown[] = [];

    if (order) {
      text += ` ORDER BY ${order.column} ${order.direction}`;
    } else {
      text += ` ORDER BY created_at DESC`;
    }

    if (pagination) {
      text += ` LIMIT $${values.length + 1} OFFSET $${values.length + 2}`;
      values.push(pagination.limit, pagination.offset);
    }

    return this.findMany<T>({ text, values });
  }

  // ─── Find By Condition ──────────────────────────────────────────────────────

  async findWhere<T extends QueryResultRow>(
    table: string,
    conditions: Record<string, unknown>,
    pagination?: PaginationOptions,
    order?: OrderOptions
  ): Promise<T[]> {
    const keys = Object.keys(conditions);
    const values = Object.values(conditions);
    const whereClause = keys.map((key, i) => `${key} = $${i + 1}`).join(" AND ");

    let text = `SELECT * FROM ${table} WHERE ${whereClause}`;

    if (order) {
      text += ` ORDER BY ${order.column} ${order.direction}`;
    } else {
      text += ` ORDER BY created_at DESC`;
    }

    if (pagination) {
      text += ` LIMIT $${values.length + 1} OFFSET $${values.length + 2}`;
      values.push(pagination.limit, pagination.offset);
    }

    return this.findMany<T>({ text, values: values as unknown[] });
  }

  // ─── Bulk Insert ────────────────────────────────────────────────────────────

  async bulkInsert<T extends QueryResultRow>(
    table: string,
    rows: Record<string, unknown>[]
  ): Promise<T[]> {
    if (rows.length === 0) return [];

    const keys = Object.keys(rows[0]);
    const columns = keys.join(", ");
    const values: unknown[] = [];
    const placeholderGroups: string[] = [];

    rows.forEach((row) => {
      const start = values.length;
      const placeholders = keys.map((_, i) => `$${start + i + 1}`).join(", ");
      placeholderGroups.push(`(${placeholders})`);
      keys.forEach((key) => values.push(row[key]));
    });

    const result = await this.query<T>({
      text: `INSERT INTO ${table} (${columns}) VALUES ${placeholderGroups.join(", ")} RETURNING *`,
      values,
    });

    return result.rows;
  }

  // ─── Count ──────────────────────────────────────────────────────────────────

  async count(table: string, conditions?: Record<string, unknown>): Promise<number> {
    let text = `SELECT COUNT(*) as total FROM ${table}`;
    const values: unknown[] = [];

    if (conditions && Object.keys(conditions).length > 0) {
      const keys = Object.keys(conditions);
      const whereClause = keys.map((key, i) => `${key} = $${i + 1}`).join(" AND ");
      text += ` WHERE ${whereClause}`;
      Object.values(conditions).forEach((v) => values.push(v));
    }

    const result = await this.query<{ total: string }>({ text, values });
    return parseInt(result.rows[0].total, 10);
  }

  // ─── Exists ─────────────────────────────────────────────────────────────────

  async exists(table: string, conditions: Record<string, unknown>): Promise<boolean> {
    const keys = Object.keys(conditions);
    const values = Object.values(conditions);
    const whereClause = keys.map((key, i) => `${key} = $${i + 1}`).join(" AND ");

    const result = await this.query<{ exists: boolean }>({
      text: `SELECT EXISTS(SELECT 1 FROM ${table} WHERE ${whereClause}) as exists`,
      values,
    });

    return result.rows[0].exists;
  }

  // ─── Transaction Support ────────────────────────────────────────────────────

  async getClient(): Promise<PoolClient> {
    return this.pool.connect();
  }

  async withTransaction<T>(
    callback: (client: PoolClient) => Promise<T>
  ): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const result = await callback(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  // ─── Health Check ───────────────────────────────────────────────────────────

  async ping(): Promise<boolean> {
    try {
      await this.query({ text: "SELECT 1" });
      return true;
    } catch (error) {
      console.error("❌ Database ping failed:", error);
      return false;
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

export const db = Database.getInstance();