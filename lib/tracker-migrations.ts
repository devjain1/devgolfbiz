export const trackerMigrations = [
  {
    version: 1,
    sql: `
      CREATE TABLE tracker_lessons (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL,
        student TEXT NOT NULL,
        type TEXT NOT NULL CHECK (type IN ('30', '60', '90', 'pack4', 'pack8', 'packuse', 'buddy', 'clinic', 'nine')),
        price REAL NOT NULL,
        minutes REAL NOT NULL,
        paid INTEGER NOT NULL CHECK (paid IN (0, 1)),
        method TEXT NOT NULL CHECK (method IN ('Venmo', 'Zelle', 'Apple Pay', 'Cash', 'Package credit')),
        notes TEXT NOT NULL DEFAULT '',
        booking_id TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE UNIQUE INDEX tracker_lessons_booking_id_unique
        ON tracker_lessons (booking_id)
        WHERE booking_id IS NOT NULL;
      CREATE INDEX tracker_lessons_date_idx ON tracker_lessons (date DESC, created_at DESC);

      CREATE TABLE tracker_costs (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL,
        category TEXT NOT NULL CHECK (category IN ('Range balls', 'Greens fees', 'Gear', 'Gas', 'Marketing', 'Other')),
        amount REAL NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX tracker_costs_date_idx ON tracker_costs (date DESC, created_at DESC);
    `,
  },
] as const;
