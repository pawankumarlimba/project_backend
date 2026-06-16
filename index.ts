import app from "./app";
import { port, nodeEnv } from "./config/env";
import { db } from "./database/database";

async function startServer() {
  // Check DB connection first
  const isConnected = await db.ping();

  if (!isConnected) {
    console.error(" Database connection failed. Exiting...");
    process.exit(1);
  }

  console.log("Database connected successfully");

  app.listen(port, () => {
    console.log(`[Server] Running on http://localhost:${port} (${nodeEnv})`);
  });
}

startServer();