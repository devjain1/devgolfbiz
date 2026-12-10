import { costCategories, lessonTypes } from "./tracker-options";
import type { TrackerCost, TrackerLesson } from "./tracker-types";

export type MonthTotals = {
  key: string;
  label: string;
  revenue: number;
  costs: number;
};

export type StudentTotals = {
  name: string;
  lessons: number;
  totalPaid: number;
  owes: number;
  credits: number;
  boughtPack: boolean;
  lastSeen: string;
};

const lessonTypeByKey = new Map<string, (typeof lessonTypes)[number]>(
  lessonTypes.map((lessonType) => [lessonType.key, lessonType]),
);

export function calculateTracker(lessons: TrackerLesson[], costs: TrackerCost[], today: string) {
  const thisMonth = today.slice(0, 7);
  const revenue = lessons.reduce((total, lesson) => total + (lesson.paid ? lesson.price : 0), 0);
  const costTotal = costs.reduce((total, cost) => total + cost.amount, 0);
  const unpaid = lessons.reduce((total, lesson) => total + (!lesson.paid ? lesson.price : 0), 0);
  const monthLessons = lessons.filter(
    (lesson) => lesson.date.startsWith(thisMonth) && lessonTypeByKey.get(lesson.type)?.isLesson,
  );
  const monthMinutes = monthLessons.reduce((total, lesson) => total + lesson.minutes, 0);
  const students = buildStudentTotals(lessons);

  const monthKeys = Array.from(
    new Set([...lessons.map((lesson) => lesson.date.slice(0, 7)), ...costs.map((cost) => cost.date.slice(0, 7))]),
  )
    .filter((key) => /^\d{4}-\d{2}$/.test(key))
    .sort()
    .slice(-6);
  const months: MonthTotals[] = monthKeys.map((key) => {
    const [year, month] = key.split("-").map(Number);
    return {
      key,
      label: new Date(year, month - 1, 1).toLocaleDateString("en-US", { month: "short", year: "2-digit" }),
      revenue: lessons.reduce(
        (total, lesson) =>
          total + (lesson.date.startsWith(key) && lesson.paid ? lesson.price : 0),
        0,
      ),
      costs: costs.reduce(
        (total, cost) => total + (cost.date.startsWith(key) ? cost.amount : 0),
        0,
      ),
    };
  });
  const totalsByCategory = costCategories
    .map((category) => ({
      category,
      total: costs.reduce((total, cost) => total + (cost.category === category ? cost.amount : 0), 0),
    }))
    .filter((item) => item.total > 0);

  return {
    revenue,
    costs: costTotal,
    profit: revenue - costTotal,
    unpaid,
    lessonsThisMonth: monthLessons.length,
    minutesThisMonth: monthMinutes,
    studentCount: students.length,
    months,
    students,
    totalsByCategory,
  };
}

function buildStudentTotals(lessons: TrackerLesson[]): StudentTotals[] {
  const groups = new Map<string, StudentTotals>();
  const firstSeenOrder = [...lessons].sort(
    (left, right) => left.created_at.localeCompare(right.created_at) || left.date.localeCompare(right.date),
  );

  for (const lesson of firstSeenOrder) {
    const key = lesson.student.trim().toLocaleLowerCase("en-US");
    let student = groups.get(key);
    if (!student) {
      student = {
        name: lesson.student,
        lessons: 0,
        totalPaid: 0,
        owes: 0,
        credits: 0,
        boughtPack: false,
        lastSeen: lesson.date,
      };
      groups.set(key, student);
    }

    const lessonType = lessonTypeByKey.get(lesson.type);
    if (lessonType?.isLesson) student.lessons += 1;
    if (lesson.paid) student.totalPaid += lesson.price;
    else student.owes += lesson.price;
    if (lessonType && lessonType.addsCredits > 0) {
      student.credits += lessonType.addsCredits;
      student.boughtPack = true;
    }
    if (lessonType?.usesCredit) student.credits -= 1;
    if (lesson.date > student.lastSeen) student.lastSeen = lesson.date;
  }

  return Array.from(groups.values()).sort((left, right) => right.lastSeen.localeCompare(left.lastSeen));
}

export function formatMoney(value: number) {
  const absolute = Math.abs(value);
  const digits = Number.isInteger(value) ? 0 : 2;
  const formatted = absolute.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: 2,
  });
  return `${value < 0 ? "-" : ""}$${formatted}`;
}

export function formatHours(minutes: number) {
  const hours = minutes / 60;
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)} hrs`;
}
