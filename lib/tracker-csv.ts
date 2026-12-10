import { lessonTypes } from "./tracker-options";
import type { TrackerCost, TrackerLesson } from "./tracker-types";

function csvCell(value: string | number) {
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function ordered<T extends { date: string; created_at: string }>(rows: T[]) {
  return [...rows].sort(
    (left, right) => left.date.localeCompare(right.date) || left.created_at.localeCompare(right.created_at),
  );
}

const typeLabels = new Map<string, string>(lessonTypes.map((lessonType) => [lessonType.key, lessonType.label]));

export function lessonsCsv(lessons: TrackerLesson[]) {
  const rows = [
    ["date", "student", "lesson_type", "price", "minutes", "paid", "payment_method", "notes"],
    ...ordered(lessons).map((lesson) => [
      lesson.date,
      lesson.student,
      typeLabels.get(lesson.type) ?? typeLabels.get("60")!,
      lesson.price,
      lesson.minutes,
      lesson.paid ? "yes" : "no",
      lesson.method,
      lesson.notes,
    ]),
  ];
  return rows.map((row) => row.map(csvCell).join(",")).join("\n");
}

export function costsCsv(costs: TrackerCost[]) {
  const rows = [
    ["date", "category", "amount", "note"],
    ...ordered(costs).map((cost) => [cost.date, cost.category, cost.amount, cost.note]),
  ];
  return rows.map((row) => row.map(csvCell).join(",")).join("\n");
}
