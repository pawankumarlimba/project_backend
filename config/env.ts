import * as dotenv from "dotenv";
dotenv.config();

// database related config

export const config = {
        host: process.env.DB_HOST || "localhost",
        port: parseInt(process.env.DB_PORT || "5434"),
        name: process.env.DB_NAME || "task-manger",
        user: process.env.DB_USER || "postgres",
        password: process.env.DB_PASSWORD || "secret123",
        poolMax:parseInt(process.env.DB_POOL_MAX || "10"),
        poolIdleTimeout:parseInt(process.env.DB_POOL_IDLE_TIMEOUT || "30000"),
        connectionTimeoutMillis:parseInt(process.env.DB_POOL_CONNECTION_TIMEOUT || "2000"),
    }
export const nodeEnv=process.env.NODE_ENV || "localhost"
export const port=process.env.port || "3000"
