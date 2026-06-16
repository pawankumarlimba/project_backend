import BaseSchema, { ColumnDefinition } from "./Baseschema";

class ProjectSchema extends BaseSchema {
  tableName = "projects";

  columns: ColumnDefinition[] = [
    {
      name: "id",
      type: "UUID",
      primaryKey: true,
      defaultValue: "gen_random_uuid()",
    },
    {
      name: "name",
      type: "VARCHAR(255)",
      nullable: false,
    },
    {
      name: "description",
      type: "TEXT",
      nullable: true,
    },
    {
      name: "created_at",
      type: "TIMESTAMPTZ",
      nullable: false,
      defaultValue: "NOW()",
    },
  ];
}

export const projectSchema = new ProjectSchema();