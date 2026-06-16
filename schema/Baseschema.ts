import { db } from "../database/database";

export interface ColumnDefinition {
  name: string;
  type: string;
  nullable?: boolean;
  defaultValue?: string;
  primaryKey?: boolean;
  unique?: boolean;
  references?: { table: string; column: string; onDelete?: string };
}

abstract class BaseSchema {
  abstract tableName: string;
  abstract columns: ColumnDefinition[];

  protected buildColumnSql(col: ColumnDefinition): string {
    let sql = `${col.name} ${col.type}`;

    if (col.primaryKey) sql += " PRIMARY KEY";
    if (col.unique) sql += " UNIQUE";
    if (!col.nullable && !col.primaryKey) sql += " NOT NULL";
    if (col.defaultValue !== undefined) sql += ` DEFAULT ${col.defaultValue}`;
    if (col.references) {
      const onDelete = col.references.onDelete ?? "CASCADE";
      sql += ` REFERENCES ${col.references.table}(${col.references.column}) ON DELETE ${onDelete}`;
    }

    return sql;
  }

  buildCreateTableSql(): string {
    const columnsSql = this.columns.map((col) => this.buildColumnSql(col)).join(",\n  ");
    return `CREATE TABLE IF NOT EXISTS ${this.tableName} (\n  ${columnsSql}\n);`;
  }

  async createTable(): Promise<void> {
    const sql = this.buildCreateTableSql();
    await db.query({ text: sql });
    console.log(`[Schema] Table "${this.tableName}" is ready.`);
  }

  async dropTable(): Promise<void> {
    await db.query({ text: `DROP TABLE IF EXISTS ${this.tableName} CASCADE` });
    console.log(`[Schema] Table "${this.tableName}" dropped.`);
  }

  async tableExists(): Promise<boolean> {
    const result = await db.findOne<{ exists: boolean }>({
      text: `SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = $1
      ) as exists`,
      values: [this.tableName],
    });
    return result?.exists ?? false;
  }

  getTableName(): string {
    return this.tableName;
  }

  getColumns(): ColumnDefinition[] {
    return this.columns;
  }
}

export default BaseSchema;