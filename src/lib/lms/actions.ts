// Multi-record changes. Each takes the draft passed to updateDB and edits it in place.
import { assessmentWindow, feeSummary, isFullyEvaluated, nextCode, paymentError, scoreAttempt } from "./logic";
import { logAudit, uid } from "./store";
import type { Assessment, Attempt, DB, Enrollment, Payment } from "./types";
import { courseLabel } from "./views";

export function addEnrollment(db: DB, data: Omit<Enrollment, "id" | "history">, actor: string): Enrollment {
  const e: Enrollment = { ...data, id: uid(), history: [{ at: new Date().toISOString(), note: `Enrolled in ${courseLabel(db, data.courseId, data.levelId)}` }] };
  db.enrollments.push(e);
  logAudit(db, actor, "Enrollment created", `${courseLabel(db, data.courseId, data.levelId)} for student ${db.students.find((s) => s.id === data.studentId)?.code ?? ""}`);
  return e;
}

/** Records a payment. Returns an error message when the amount is not allowed. */
export function addPayment(db: DB, data: Pick<Payment, "enrollmentId" | "amount" | "date" | "mode" | "reference" | "remarks">, actor: string): string | Payment {
  const e = db.enrollments.find((x) => x.id === data.enrollmentId);
  if (!e) return "Choose an enrollment.";
  const err = paymentError(data.amount, feeSummary(e, db.payments).balance);
  if (err) return err;
  const p: Payment = { ...data, id: uid(), receiptNo: nextCode(db.settings.receiptPrefix, db.payments.map((x) => x.receiptNo)), createdAt: new Date().toISOString(), edits: [] };
  db.payments.push(p);
  logAudit(db, actor, "Payment recorded", `${p.receiptNo} · ₹${p.amount}`);
  return p;
}

export function startAttempt(db: DB, a: Assessment, studentId: string): Attempt | string {
  if (assessmentWindow(a, new Date()) !== "Available") return "This test is not open right now.";
  const mine = db.attempts.filter((t) => t.assessmentId === a.id && t.studentId === studentId);
  const active = mine.find((t) => t.status === "In Progress");
  if (active) return active;
  if (mine.length >= a.maxAttempts) return "You have used all your attempts.";
  const ids = a.questions.map((q) => q.id);
  if (a.randomize) {
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const x = ids[i];
      const y = ids[j];
      if (x !== undefined && y !== undefined) {
        ids[i] = y;
        ids[j] = x;
      }
    }
  }
  const t: Attempt = { id: uid(), assessmentId: a.id, studentId, attemptNo: mine.length + 1, startedAt: new Date().toISOString(), submittedAt: "", order: ids, responses: {}, review: [], manualMarks: {}, score: 0, status: "In Progress" };
  db.attempts.push(t);
  return t;
}

/** Submits once. A second call on a submitted attempt changes nothing. */
export function submitAttempt(db: DB, attemptId: string) {
  const t = db.attempts.find((x) => x.id === attemptId);
  if (!t || t.status !== "In Progress") return;
  const a = db.assessments.find((x) => x.id === t.assessmentId);
  if (!a) return;
  t.submittedAt = new Date().toISOString();
  t.score = scoreAttempt(a, t);
  t.status = isFullyEvaluated(a, t) ? "Evaluated" : "Submitted";
}

export function evaluateAttempt(db: DB, attemptId: string, manualMarks: Record<string, number>, actor: string) {
  const t = db.attempts.find((x) => x.id === attemptId);
  const a = t ? db.assessments.find((x) => x.id === t.assessmentId) : undefined;
  if (!t || !a || t.status === "In Progress") return;
  const before = t.score;
  t.manualMarks = { ...t.manualMarks, ...manualMarks };
  t.score = scoreAttempt(a, t);
  if (isFullyEvaluated(a, t)) t.status = "Evaluated";
  logAudit(db, actor, "Test evaluated", `${a.title}: marks ${before} → ${t.score}`);
}
