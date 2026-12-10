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
  {
    version: 2,
    sql: `
      CREATE TABLE booking_lesson_types (
        key TEXT PRIMARY KEY,
        label TEXT NOT NULL,
        price REAL NOT NULL,
        minutes INTEGER NOT NULL,
        active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
      );

      INSERT INTO booking_lesson_types (key, label, price, minutes) VALUES
        ('30', '30-min lesson', 30, 30),
        ('60', '1-hr lesson', 50, 60),
        ('90', '90-min lesson', 70, 90),
        ('buddy', 'Buddy lesson ($35/person)', 35, 60),
        ('clinic', 'Clinic, 3-4 players ($25/person)', 25, 60),
        ('nine', '9-hole playing lesson', 110, 150);

      CREATE TABLE bookings (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL,
        start_time TEXT NOT NULL,
        lesson_type TEXT NOT NULL REFERENCES booking_lesson_types(key),
        lesson_label TEXT NOT NULL,
        price REAL NOT NULL,
        minutes INTEGER NOT NULL,
        student_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'pending'
          CHECK (status IN ('pending', 'confirmed', 'cancelled')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX bookings_date_status_idx ON bookings (date, status);

      CREATE TABLE blocked_slots (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL,
        start_time TEXT NOT NULL,
        reason TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        UNIQUE (date, start_time)
      );
      CREATE INDEX blocked_slots_date_idx ON blocked_slots (date);
    `,
  },
] as const;
