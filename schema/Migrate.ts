import { projectSchema } from "./Projectschema";
import { taskSchema } from "./Taskschema";
import { db } from "../database/database";

async function migrate(): Promise<void> {
  console.log("[Migrate] Starting database migration...");

  try {
    // Projects first (Tasks FK depends on it)
    await projectSchema.createTable();
    await taskSchema.createTable();

    console.log("[Migrate] Migration completed successfully.");
  } catch (error) {
    console.error("[Migrate] Migration failed:", error);
    throw error;
  } finally {
    await db.close();
  }
}

migrate();