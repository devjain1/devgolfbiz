import "server-only";
import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";
import { trackerMigrations } from "./tracker-migrations";

type TrackerDatabase = InstanceType<typeof Database>;

const globalForTracker = globalThis as typeof globalThis & {
  __devgolfTrackerDatabase?: TrackerDatabase;
};

function openTrackerDatabase() {
  const configuredPath = process.env.SQLITE_DATABASE_PATH || "./data/devgolf.sqlite";
  const databasePath = isAbsolute(configuredPath)
    ? configuredPath
    : resolve(process.cwd(), configuredPath);

  mkdirSync(dirname(databasePath), { recursive: true });
  const database = new Database(databasePath);
  database.pragma("journal_mode = WAL");
  database.pragma("foreign_keys = ON");
  database.exec(`
    CREATE TABLE IF NOT EXISTS tracker_schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL
    )
  `);

  const appliedVersions = new Set(
    (database.prepare("SELECT version FROM tracker_schema_migrations").all() as { version: number }[])
      .map((row) => row.version),
  );
  const applyMigration = database.transaction((migration: (typeof trackerMigrations)[number]) => {
    database.exec(migration.sql);
    database
      .prepare("INSERT INTO tracker_schema_migrations (version, applied_at) VALUES (?, ?)")
      .run(migration.version, new Date().toISOString());
  });

  for (const migration of trackerMigrations) {
    if (!appliedVersions.has(migration.version)) applyMigration(migration);
  }

  return database;
}

export function getTrackerDatabase() {
  globalForTracker.__devgolfTrackerDatabase ??= openTrackerDatabase();
  return globalForTracker.__devgolfTrackerDatabase;
}

export type { TrackerDatabase };
