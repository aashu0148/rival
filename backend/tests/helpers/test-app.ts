import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/server.js";
import { pool, closeDb } from "../../src/infra/db.js";
import { runMigrations } from "../../src/infra/migrate.js";

let appRef: FastifyInstance | null = null;
let ready = false;

export async function getApp(): Promise<FastifyInstance> {
  if (!ready) {
    await runMigrations();
    ready = true;
  }
  if (!appRef) {
    appRef = await buildApp();
    await appRef.ready();
  }
  return appRef;
}

export async function resetDatabase(): Promise<void> {
  await pool.query("TRUNCATE task_activities, tasks, users RESTART IDENTITY CASCADE");
}

export async function teardown(): Promise<void> {
  if (appRef) await appRef.close();
  await closeDb();
}

export async function promoteToAdmin(userId: string): Promise<void> {
  await pool.query("UPDATE users SET role = 'admin' WHERE id = $1", [userId]);
}
