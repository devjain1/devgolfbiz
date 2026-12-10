import type { TrackerDatabase } from "./tracker-db";
import type { TrackerCost, TrackerData, TrackerLesson } from "./tracker-types";

type StoredLesson = Omit<TrackerLesson, "paid"> & { paid: number };

export function getTrackerData(database: TrackerDatabase): TrackerData {
  const storedLessons = database
    .prepare("SELECT * FROM tracker_lessons ORDER BY date DESC, created_at DESC")
    .all() as StoredLesson[];
  const costs = database
    .prepare("SELECT * FROM tracker_costs ORDER BY date DESC, created_at DESC")
    .all() as TrackerCost[];

  return {
    lessons: storedLessons.map((lesson) => ({ ...lesson, paid: lesson.paid === 1 })),
    costs,
  };
}

export function insertLesson(database: TrackerDatabase, lesson: TrackerLesson) {
  database
    .prepare(
      `INSERT INTO tracker_lessons
        (id, date, student, type, price, minutes, paid, method, notes, booking_id, created_at, updated_at)
       VALUES (@id, @date, @student, @type, @price, @minutes, @paid, @method, @notes, @booking_id, @created_at, @updated_at)`,
    )
    .run({ ...lesson, paid: lesson.paid ? 1 : 0 });
}

export function updateLesson(database: TrackerDatabase, lesson: TrackerLesson) {
  database
    .prepare(
      `UPDATE tracker_lessons
       SET date = @date, student = @student, type = @type, price = @price,
           minutes = @minutes, paid = @paid, method = @method, notes = @notes,
           booking_id = @booking_id, updated_at = @updated_at
       WHERE id = @id`,
    )
    .run({ ...lesson, paid: lesson.paid ? 1 : 0 });
}

export function insertCost(database: TrackerDatabase, cost: TrackerCost) {
  database
    .prepare(
      `INSERT INTO tracker_costs (id, date, category, amount, note, created_at, updated_at)
       VALUES (@id, @date, @category, @amount, @note, @created_at, @updated_at)`,
    )
    .run(cost);
}

export function updateCost(database: TrackerDatabase, cost: TrackerCost) {
  database
    .prepare(
      `UPDATE tracker_costs
       SET date = @date, category = @category, amount = @amount, note = @note, updated_at = @updated_at
       WHERE id = @id`,
    )
    .run(cost);
}
