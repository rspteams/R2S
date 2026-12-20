// Pure business rules for the LMS. No browser APIs here so they can be tested.
import type {
  Announcement,
  Answer,
  Assessment,
  Assignment,
  Attempt,
  AttendanceSession,
  DB,
  Enrollment,
  Material,
  Payment,
  Question,
  Submission,
} from "./types";

export type FeeStatus = "Paid" | "Partial" | "Pending";

export function finalFee(totalFee: number, discount: number): number {
  return Math.max(0, totalFee - discount);
}

export function feeStatus(final: number, paid: number): FeeStatus {
  if (paid <= 0) return final <= 0 ? "Paid" : "Pending";
  return final - paid <= 0 ? "Paid" : "Partial";
}

export function feeSummary(enrollment: Enrollment, payments: Payment[]) {
  const final = finalFee(enrollment.totalFee, enrollment.discount);
  const paid = payments
    .filter((p) => p.enrollmentId === enrollment.id)
    .reduce((sum, p) => sum + p.amount, 0);
  const balance = Math.max(0, final - paid);
  return { total: enrollment.totalFee, discount: enrollment.discount, final, paid, balance, status: feeStatus(final, paid) };
}

/** An ordinary payment must be above zero and never exceed the outstanding balance. */
export function paymentError(amount: number, balance: number): string | null {
  if (!Number.isFinite(amount) || amount <= 0) return "Enter an amount greater than zero.";
  if (amount > balance) return `Amount cannot be more than the outstanding balance (${formatINR(balance)}).`;
  return null;
}

export function attendancePercent(attended: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((attended / total) * 1000) / 10;
}

export function attendanceFor(studentId: string, sessions: AttendanceSession[]) {
  let present = 0;
  let absent = 0;
  let late = 0;
  for (const s of sessions) {
    const r = s.records[studentId];
    if (!r) continue;
    if (r.status === "Present") present += 1;
    else if (r.status === "Late") late += 1;
    else absent += 1;
  }
  const total = present + absent + late;
  // A late entry still counts as a class attended.
  return { total, present, absent, late, percent: attendancePercent(present + late, total) };
}

export function percentOf(obtained: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((obtained / total) * 1000) / 10;
}

export function gradeFor(percent: number): string {
  if (percent >= 90) return "A+";
  if (percent >= 80) return "A";
  if (percent >= 70) return "B";
  if (percent >= 60) return "C";
  if (percent >= 50) return "D";
  return "F";
}

export function isObjective(q: Question): boolean {
  return q.type !== "short";
}

export function totalMarks(a: Assessment): number {
  return a.questions.reduce((s, q) => s + q.marks, 0);
}

function sameSet(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const sb = new Set(b);
  return a.every((x) => sb.has(x));
}

/** Marks for one question. Short answers are marked by the admin. */
export function markQuestion(q: Question, answer: Answer | undefined, negativeMarks: number, manual?: number): number {
  if (q.type === "short") return Math.min(q.marks, Math.max(0, manual ?? 0));
  if (!Array.isArray(answer) || answer.length === 0) return 0;
  return sameSet(answer, q.correct) ? q.marks : -Math.abs(negativeMarks);
}

export function scoreAttempt(a: Assessment, attempt: Pick<Attempt, "responses" | "manualMarks">): number {
  const raw = a.questions.reduce(
    (s, q) => s + markQuestion(q, attempt.responses[q.id], a.negativeMarks, attempt.manualMarks[q.id]),
    0,
  );
  return Math.max(0, Math.round(raw * 100) / 100);
}

/** True once every written answer has been marked (or there are none). */
export function isFullyEvaluated(a: Assessment, attempt: Pick<Attempt, "manualMarks">): boolean {
  return a.questions.filter((q) => q.type === "short").every((q) => attempt.manualMarks[q.id] !== undefined);
}

export function resultsVisible(a: Assessment, attempt: Attempt): boolean {
  if (attempt.status === "In Progress") return false;
  if (a.resultsPublished) return attempt.status === "Evaluated";
  return a.immediateResults && attempt.status === "Evaluated";
}

export type WindowState = "Draft" | "Upcoming" | "Available" | "Closed";

export function assessmentWindow(a: Assessment, now: Date): WindowState {
  if (a.status === "Draft") return "Draft";
  if (a.status === "Closed") return "Closed";
  if (a.startAt && now < new Date(a.startAt)) return "Upcoming";
  if (a.endAt && now > new Date(a.endAt)) return "Closed";
  return "Available";
}

export function attemptDeadline(a: Assessment, attempt: Attempt): number {
  const byTimer = new Date(attempt.startedAt).getTime() + a.duration * 60_000;
  const byWindow = a.endAt ? new Date(a.endAt).getTime() : Number.POSITIVE_INFINITY;
  return Math.min(byTimer, byWindow);
}

export type StudentExamState =
  | "Upcoming"
  | "Available"
  | "In Progress"
  | "Submitted"
  | "Evaluated"
  | "Results Published"
  | "Closed";

export function studentExamState(a: Assessment, attempts: Attempt[], now: Date) {
  const mine = attempts.filter((t) => t.assessmentId === a.id);
  const active = mine.find((t) => t.status === "In Progress");
  const done = mine.filter((t) => t.status !== "In Progress");
  const attemptsLeft = Math.max(0, a.maxAttempts - mine.length);
  const win = assessmentWindow(a, now);
  let state: StudentExamState;
  if (active && now.getTime() < attemptDeadline(a, active)) state = "In Progress";
  else if (win === "Available" && attemptsLeft > 0 && !active) state = "Available";
  else if (done.length > 0 || active) {
    const last = done[done.length - 1];
    if (last && resultsVisible(a, last)) state = "Results Published";
    else if (last && last.status === "Evaluated") state = "Evaluated";
    else state = "Submitted";
  } else if (win === "Upcoming") state = "Upcoming";
  else state = "Closed";
  return { state, active, attemptsLeft, done };
}

export type StudentAssignmentStatus =
  | "New"
  | "Pending"
  | "Submitted"
  | "Evaluated"
  | "Resubmission Required"
  | "Overdue";

export function assignmentStatus(a: Assignment, sub: Submission | undefined, now: Date): StudentAssignmentStatus {
  if (sub) return sub.status;
  if (a.dueDate && now > endOfDay(a.dueDate)) return "Overdue";
  const ageDays = (now.getTime() - new Date(a.assignedDate).getTime()) / 86_400_000;
  return ageDays <= 2 ? "New" : "Pending";
}

/** A student may submit when nothing is submitted yet, or a resubmission was requested. */
export function canSubmitAssignment(a: Assignment, sub: Submission | undefined): boolean {
  if (a.status !== "Published") return false;
  return !sub || sub.status === "Resubmission Required";
}

function endOfDay(date: string): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

/* ---------- What a student is allowed to see ---------- */

export function activeEnrollments(db: DB, studentId: string): Enrollment[] {
  return db.enrollments.filter((e) => e.studentId === studentId && (e.status === "Active" || e.status === "Completed"));
}

export function materialVisible(m: Material, enrollments: Enrollment[], today: string): boolean {
  if (m.visibility === "Draft") return false;
  if (m.publishDate && m.publishDate > today) return false;
  return enrollments.some((e) => {
    if (e.courseId !== m.courseId) return false;
    if (m.levelId && e.levelId && m.levelId !== e.levelId) return false;
    if (m.visibility === "Batch") return m.batchId === e.batchId;
    return true;
  });
}

export function assignmentVisible(a: Assignment, enrollments: Enrollment[]): boolean {
  if (a.status === "Draft") return false;
  return enrollments.some((e) => e.courseId === a.courseId && (!a.batchId || a.batchId === e.batchId));
}

export function assessmentVisible(a: Assessment, enrollments: Enrollment[]): boolean {
  if (a.status === "Draft") return false;
  return enrollments.some(
    (e) =>
      e.courseId === a.courseId &&
      (!a.batchId || a.batchId === e.batchId) &&
      (!a.levelId || !e.levelId || a.levelId === e.levelId),
  );
}

export function announcementVisible(a: Announcement, studentId: string, enrollments: Enrollment[], today: string): boolean {
  if (a.status !== "Published") return false;
  if (a.publishDate && a.publishDate > today) return false;
  if (a.expiryDate && a.expiryDate < today) return false;
  if (a.target === "All") return true;
  if (a.target === "Student") return a.studentId === studentId;
  if (a.target === "Course") return enrollments.some((e) => e.courseId === a.courseId);
  return enrollments.some((e) => e.batchId === a.batchId);
}

/* ---------- Formatting ---------- */

export function formatINR(n: number): string {
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

export function formatDate(d: string): string {
  if (!d) return "—";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return d;
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatDateTime(d: string): string {
  if (!d) return "—";
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return d;
  return date.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function todayISO(now: Date = new Date()): string {
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${m}-${d}`;
}

export function nextCode(prefix: string, existing: string[], pad = 4): string {
  let max = 0;
  for (const c of existing) {
    if (!c.startsWith(prefix)) continue;
    const n = Number.parseInt(c.slice(prefix.length), 10);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return `${prefix}${String(max + 1).padStart(pad, "0")}`;
}

export function fileSizeLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
