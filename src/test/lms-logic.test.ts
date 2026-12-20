import { describe, expect, it } from "vitest";
import {
  attendanceFor,
  attendancePercent,
  canSubmitAssignment,
  feeStatus,
  feeSummary,
  finalFee,
  materialVisible,
  paymentError,
  resultsVisible,
  scoreAttempt,
  studentExamState,
} from "@/lib/lms/logic";
import { SEED } from "@/lib/lms/seed";
import type { Assessment, Attempt, Enrollment, Payment } from "@/lib/lms/types";

const enr = { ...SEED.enrollments[0]!, id: "e", totalFee: 18880, discount: 880 } as Enrollment;
const pay = (amount: number): Payment => ({ ...SEED.payments[0]!, id: `p${amount}`, enrollmentId: "e", amount });
const mock = SEED.assessments[0] as Assessment;
const attempt = (over: Partial<Attempt>): Attempt => ({
  id: "t", assessmentId: mock.id, studentId: "s", attemptNo: 1, startedAt: "2026-12-20T10:00:00.000Z", submittedAt: "",
  order: [], responses: {}, review: [], manualMarks: {}, score: 0, status: "In Progress", ...over,
});

describe("fees", () => {
  it("final fee is total fee minus discount", () => {
    expect(finalFee(18880, 880)).toBe(18000);
  });
  it("balance is final fee minus total paid", () => {
    const s = feeSummary(enr, [pay(10000), pay(3000)]);
    expect(s.paid).toBe(13000);
    expect(s.balance).toBe(5000);
  });
  it("status is Paid at zero balance, Partial when some is paid, Pending when nothing is paid", () => {
    expect(feeStatus(18000, 18000)).toBe("Paid");
    expect(feeStatus(18000, 5000)).toBe("Partial");
    expect(feeStatus(18000, 0)).toBe("Pending");
  });
  it("a payment cannot exceed the outstanding balance", () => {
    expect(paymentError(5001, 5000)).not.toBeNull();
    expect(paymentError(5000, 5000)).toBeNull();
    expect(paymentError(0, 5000)).not.toBeNull();
  });
});

describe("attendance", () => {
  it("percentage is classes attended over classes held", () => {
    expect(attendancePercent(3, 4)).toBe(75);
    expect(attendancePercent(0, 0)).toBe(0);
  });
  it("counts present, absent and late per student", () => {
    const a = attendanceFor("stu-1", SEED.attendance);
    expect(a).toMatchObject({ total: 3, present: 2, late: 1, absent: 0, percent: 100 });
  });
});

describe("tests", () => {
  it("marks objective questions automatically", () => {
    expect(scoreAttempt(mock, { responses: { q1: [1], q2: [2], q3: [0] }, manualMarks: {} })).toBe(4);
  });
  it("applies negative marking to wrong answers only", () => {
    const neg = { ...mock, negativeMarks: 0.5 };
    expect(scoreAttempt(neg, { responses: { q1: [1], q2: [0] }, manualMarks: {} })).toBe(1.5);
  });
  it("hides results until the admin publishes them, unless immediate results are on", () => {
    const done = attempt({ status: "Evaluated" });
    expect(resultsVisible({ ...mock, immediateResults: false, resultsPublished: false }, done)).toBe(false);
    expect(resultsVisible({ ...mock, immediateResults: false, resultsPublished: true }, done)).toBe(true);
    expect(resultsVisible({ ...mock, immediateResults: true }, done)).toBe(true);
  });
  it("does not let a student enter outside the schedule or beyond the attempt limit", () => {
    expect(studentExamState(mock, [], new Date("2026-11-01T10:00")).state).toBe("Upcoming");
    expect(studentExamState(mock, [], new Date("2026-12-20T10:00")).state).toBe("Available");
    const used = [attempt({ id: "a", status: "Evaluated" }), attempt({ id: "b", status: "Evaluated" })];
    expect(studentExamState(mock, used, new Date("2026-12-20T10:00")).state).not.toBe("Available");
    expect(studentExamState(mock, [], new Date("2027-08-01T10:00")).state).toBe("Closed");
  });
});

describe("student access", () => {
  it("resubmission is allowed only when requested", () => {
    const a = SEED.assignments[0]!;
    const sub = SEED.submissions[0]!;
    expect(canSubmitAssignment(a, undefined)).toBe(true);
    expect(canSubmitAssignment(a, sub)).toBe(false);
    expect(canSubmitAssignment(a, { ...sub, status: "Resubmission Required" })).toBe(true);
  });
  it("students only see published materials of their own course and batch", () => {
    const m = SEED.materials[0]!;
    expect(materialVisible(m, [enr], "2026-12-20")).toBe(true);
    expect(materialVisible({ ...m, visibility: "Draft" }, [enr], "2026-12-20")).toBe(false);
    expect(materialVisible({ ...m, courseId: "crs-python" }, [enr], "2026-12-20")).toBe(false);
    expect(materialVisible({ ...m, visibility: "Batch", batchId: "bat-2" }, [enr], "2026-12-20")).toBe(false);
  });
});
