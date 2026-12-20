// Read-only views that combine saved records for tables, reports and dashboards.
import { feeSummary, gradeFor, percentOf, resultsVisible, totalMarks, type FeeStatus } from "./logic";
import type { DB, Enrollment, Student } from "./types";

export function courseLabel(db: DB, courseId: string, levelId: string): string {
  const c = db.courses.find((x) => x.id === courseId);
  if (!c) return "—";
  const l = c.levels.find((x) => x.id === levelId);
  return l ? `${c.name} ${l.name}` : c.name;
}

export const fullName = (s: Student | undefined) => (s ? `${s.firstName} ${s.lastName}` : "—");

export type EnrollmentRow = ReturnType<typeof enrollmentRows>[number];

export function enrollmentRows(db: DB) {
  return db.enrollments.map((e) => {
    const student = db.students.find((s) => s.id === e.studentId);
    const batch = db.batches.find((b) => b.id === e.batchId);
    return {
      e,
      id: e.id,
      studentCode: student?.code ?? "—",
      studentName: fullName(student),
      course: courseLabel(db, e.courseId, e.levelId),
      batch: batch?.name ?? "—",
      fee: feeSummary(e, db.payments),
    };
  });
}

export function primaryEnrollment(db: DB, studentId: string): Enrollment | undefined {
  const list = db.enrollments.filter((e) => e.studentId === studentId);
  return list.find((e) => e.status === "Active") ?? list[list.length - 1];
}

export function studentFee(db: DB, studentId: string) {
  const list = db.enrollments.filter((e) => e.studentId === studentId && e.status !== "Cancelled");
  const sums = list.map((e) => feeSummary(e, db.payments));
  const final = sums.reduce((s, x) => s + x.final, 0);
  const paid = sums.reduce((s, x) => s + x.paid, 0);
  const balance = sums.reduce((s, x) => s + x.balance, 0);
  const status: FeeStatus | "—" = list.length === 0 ? "—" : balance <= 0 ? "Paid" : paid > 0 ? "Partial" : "Pending";
  return { final, paid, balance, status, total: sums.reduce((s, x) => s + x.total, 0), discount: sums.reduce((s, x) => s + x.discount, 0) };
}

export type ResultRow = {
  id: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  courseId: string;
  course: string;
  batchId: string;
  batch: string;
  kind: "Assignment" | "Mock Test" | "Final Test";
  refId: string;
  assessment: string;
  subject: string;
  total: number;
  obtained: number;
  percent: number;
  grade: string;
  status: "Pass" | "Fail" | "Evaluated" | "Awaiting evaluation";
  published: boolean;
  date: string;
  feedback: string;
};

export function resultRows(db: DB): ResultRow[] {
  const rows: ResultRow[] = [];
  const batchName = (id: string) => db.batches.find((b) => b.id === id)?.name ?? "—";
  for (const s of db.submissions) {
    if (s.status !== "Evaluated" || s.marks === null) continue;
    const a = db.assignments.find((x) => x.id === s.assignmentId);
    const st = db.students.find((x) => x.id === s.studentId);
    if (!a || !st) continue;
    const pct = percentOf(s.marks, a.maxMarks);
    rows.push({
      id: s.id, studentId: st.id, studentCode: st.code, studentName: fullName(st), courseId: a.courseId, course: courseLabel(db, a.courseId, ""),
      batchId: a.batchId, batch: batchName(a.batchId), kind: "Assignment", refId: a.id, assessment: a.title, subject: a.subject, total: a.maxMarks,
      obtained: s.marks, percent: pct, grade: gradeFor(pct), status: "Evaluated", published: true, date: s.reviewedAt, feedback: s.feedback,
    });
  }
  for (const t of db.attempts) {
    if (t.status === "In Progress") continue;
    const a = db.assessments.find((x) => x.id === t.assessmentId);
    const st = db.students.find((x) => x.id === t.studentId);
    if (!a || !st) continue;
    const total = totalMarks(a);
    const pct = percentOf(t.score, total);
    rows.push({
      id: t.id, studentId: st.id, studentCode: st.code, studentName: fullName(st), courseId: a.courseId, course: courseLabel(db, a.courseId, a.levelId),
      batchId: a.batchId, batch: batchName(a.batchId), kind: a.kind === "mock" ? "Mock Test" : "Final Test", refId: a.id,
      assessment: `${a.title}${a.maxAttempts > 1 ? ` (attempt ${t.attemptNo})` : ""}`, subject: a.subject, total, obtained: t.score, percent: pct,
      grade: gradeFor(pct), status: t.status === "Submitted" ? "Awaiting evaluation" : t.score >= a.passingMarks ? "Pass" : "Fail",
      published: resultsVisible(a, t), date: a.publishedAt || t.submittedAt, feedback: "",
    });
  }
  return rows.sort((x, y) => (x.date < y.date ? 1 : -1));
}

/** Last `count` months as { key: "2026-12", label: "Dec" }. */
export function recentMonths(count: number, now: Date = new Date()) {
  const out: { key: string; label: string }[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: d.toLocaleDateString("en-IN", { month: "short" }) });
  }
  return out;
}
