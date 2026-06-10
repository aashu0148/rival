import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pool, closeDb } from "./db.js";
import { logger } from "./logger.js";

const MIGRATIONS_DIR = resolve(process.cwd(), "migrations");

async function ensureSchemaTable(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name        TEXT PRIMARY KEY,
      applied_at  TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
}

async function getApplied(): Promise<Set<string>> {
  const { rows } = await pool.query<{ name: string }>(
    "SELECT name FROM schema_migrations"
  );
  return new Set(rows.map((r) => r.name));
}

function loadMigrationFiles(): { name: string; sql: string }[] {
  return readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((name) => ({
      name,
      sql: readFileSync(resolve(MIGRATIONS_DIR, name), "utf8"),
    }));
}

async function applyMigration(name: string, sql: string): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(sql);
    await client.query(
      "INSERT INTO schema_migrations (name) VALUES ($1)",
      [name]
    );
    await client.query("COMMIT");
    logger.info({ event: "migration.applied", name });
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function runMigrations(): Promise<void> {
  await ensureSchemaTable();
  const applied = await getApplied();
  const files = loadMigrationFiles();
  for (const { name, sql } of files) {
    if (applied.has(name)) continue;
    await applyMigration(name, sql);
  }
}

const isEntry = import.meta.url === `file://${process.argv[1]}`;
if (isEntry) {
  runMigrations()
    .then(() => closeDb())
    .then(() => {
      logger.info({ event: "migration.done" });
      process.exit(0);
    })
    .catch((err) => {
      logger.error({ event: "migration.failed", err: err.message });
      process.exit(1);
    });
}
