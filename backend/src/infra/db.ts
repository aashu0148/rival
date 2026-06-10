import pg from "pg";
import { config } from "../config.js";
import { logger } from "./logger.js";

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30_000,
});

pool.on("error", (err) => {
  logger.error({ event: "db.pool.error", err: err.message });
});

export async function closeDb(): Promise<void> {
  await pool.end();
}

export type DbClient = pg.PoolClient;
