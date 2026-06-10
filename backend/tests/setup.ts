process.env.NODE_ENV = "test";

const { runMigrations } = await import("../src/infra/migrate.js");
await runMigrations();

export {};
