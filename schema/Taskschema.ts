import BaseSchema, { ColumnDefinition } from "./Baseschema";
import { db } from "../database/database";

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH";
export type TaskStatus = "OPEN" | "DONE";

class TaskSchema extends BaseSchema {
  tableName = "tasks";

  columns: ColumnDefinition[] = [
    {
      name: "id",
      type: "UUID",
      primaryKey: true,
      defaultValue: "gen_random_uuid()",
    },
    {
      name: "project_id",
      type: "UUID",
      nullable: false,
      references: { table: "projects", column: "id", onDelete: "CASCADE" },
    },
    {
      name: "title",
      type: "VARCHAR(255)",
      nullable: false,
    },
    {
      name: "description",
      type: "TEXT",
      nullable: true,
    },
    {
      name: "priority",
      type: "task_priority",
      nullable: false,
      defaultValue: "'MEDIUM'",
    },
    {
      name: "status",
      type: "task_status",
      nullable: false,
      defaultValue: "'OPEN'",
    },
    {
      name: "created_at",
      type: "TIMESTAMPTZ",
      nullable: false,
      defaultValue: "NOW()",
    },
  ];

  // Creates PostgreSQL enums before the table
  async createEnums(): Promise<void> {
    await db.query({
      text: `DO $$ BEGIN
        CREATE TYPE task_priority AS ENUM ('LOW', 'MEDIUM', 'HIGH');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;`,
    });

    await db.query({
      text: `DO $$ BEGIN
        CREATE TYPE task_status AS ENUM ('OPEN', 'DONE');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;`,
    });

    console.log("[Schema] Enums task_priority and task_status are ready.");
  }

  async createTable(): Promise<void> {
    await this.createEnums();
    await super.createTable();
  }
}

export const taskSchema = new TaskSchema();