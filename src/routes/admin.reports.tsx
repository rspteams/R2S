import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { EmptyState, lookups, PageHeader, Panel, Sel } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { downloadText, toCSV } from "@/lib/lms/csv";
import { attendanceFor, percentOf } from "@/lib/lms/logic";
import { useDB } from "@/lib/lms/store";
import type { DB } from "@/lib/lms/types";
import { courseLabel, enrollmentRows, fullName, primaryEnrollment, resultRows } from "@/lib/lms/views";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/reports")({
  head: () => portalHead("Reports"),
  component: ReportsAdmin,
});

type Cell = string | number;
type Report = { headers: string[]; rows: Cell[][] };
type Flt = { from: string; to: string; courseId: string; batchId: string };

const REPORTS = [
  "Student admission report", "Active and inactive student report", "Course enrollment report", "Batch-wise student report", "Fee collection report", "Pending fee report",
  "Payment history report", "Assignment submission report", "Mock test performance report", "Final examination report", "Attendance report", "Student progress report",
];

function build(db: DB, name: string, f: Flt): Report {
  const inRange = (d: string) => (!f.from || d.slice(0, 10) >= f.from) && (!f.to || d.slice(0, 10) <= f.to);
  const enr = enrollmentRows(db).filter((r) => (!f.courseId || r.e.courseId === f.courseId) && (!f.batchId || r.e.batchId === f.batchId));
  const scoped = f.courseId !== "" || f.batchId !== "";
  const students = db.students.filter((s) => !scoped || enr.some((r) => r.e.studentId === s.id));
  const results = resultRows(db).filter((r) => (!f.courseId || r.courseId === f.courseId) && (!f.batchId || r.batchId === f.batchId) && inRange(r.date));
  const batchName = (id: string) => db.batches.find((b) => b.id === id)?.name ?? "—";
  const tests = (kind: "Mock Test" | "Final Test"): Report => ({
    headers: ["Student ID", "Student", "Test", "Course", "Total", "Obtained", "%", "Grade", "Result"],
    rows: results.filter((r) => r.kind === kind).map((r) => [r.studentCode, r.studentName, r.assessment, r.course, r.total, r.obtained, r.percent, r.grade, r.status]),
  });
  switch (name) {
    case "Student admission report":
      return { headers: ["Student ID", "Name", "Mobile", "Email", "Course", "Admission Date"], rows: students.filter((s) => inRange(s.admissionDate)).map((s) => { const e = primaryEnrollment(db, s.id); return [s.code, fullName(s), s.mobile, s.email, e ? courseLabel(db, e.courseId, e.levelId) : "—", s.admissionDate]; }) };
    case "Active and inactive student report":
      return { headers: ["Student ID", "Name", "Mobile", "Account Status", "Admission Date"], rows: students.map((s) => [s.code, fullName(s), s.mobile, s.accountStatus, s.admissionDate]) };
    case "Course enrollment report":
      return { headers: ["Course", "Category", "Active", "Completed", "Other", "Total"], rows: db.courses.filter((c) => !f.courseId || c.id === f.courseId).map((c) => { const list = enr.filter((r) => r.e.courseId === c.id && inRange(r.e.admissionDate)); const a = list.filter((r) => r.e.status === "Active").length; const d = list.filter((r) => r.e.status === "Completed").length; return [c.name, c.category, a, d, list.length - a - d, list.length]; }) };
    case "Batch-wise student report":
      return { headers: ["Batch", "Course", "Student ID", "Student", "Enrollment Status"], rows: enr.filter((r) => r.e.batchId).map((r) => [r.batch, r.course, r.studentCode, r.studentName, r.e.status]) };
    case "Fee collection report":
      return { headers: ["Student ID", "Student", "Course", "Final Fee", "Paid", "Balance", "Status"], rows: enr.filter((r) => r.e.status !== "Cancelled").map((r) => [r.studentCode, r.studentName, r.course, r.fee.final, r.fee.paid, r.fee.balance, r.fee.status]) };
    case "Pending fee report":
      return { headers: ["Student ID", "Student", "Course", "Final Fee", "Paid", "Balance", "Course End Date"], rows: enr.filter((r) => r.e.status !== "Cancelled" && r.fee.balance > 0).map((r) => [r.studentCode, r.studentName, r.course, r.fee.final, r.fee.paid, r.fee.balance, r.e.endDate]) };
    case "Payment history report":
      return { headers: ["Date", "Receipt No.", "Student ID", "Student", "Course", "Mode", "Reference", "Amount"], rows: db.payments.filter((p) => inRange(p.date)).flatMap((p) => { const r = enr.find((x) => x.id === p.enrollmentId); return r ? [[p.date, p.receiptNo, r.studentCode, r.studentName, r.course, p.mode, p.reference, p.amount]] : []; }) };
    case "Assignment submission report":
      return { headers: ["Assignment", "Course", "Batch", "Due Date", "Expected", "Submitted", "Evaluated", "Pending"], rows: db.assignments.filter((a) => a.status !== "Draft" && (!f.courseId || a.courseId === f.courseId) && (!f.batchId || !a.batchId || a.batchId === f.batchId) && inRange(a.assignedDate)).map((a) => { const exp = db.enrollments.filter((e) => e.status === "Active" && e.courseId === a.courseId && (!a.batchId || e.batchId === a.batchId)).length; const subs = db.submissions.filter((s) => s.assignmentId === a.id); return [a.title, courseLabel(db, a.courseId, ""), a.batchId ? batchName(a.batchId) : "All", a.dueDate, exp, subs.length, subs.filter((s) => s.status === "Evaluated").length, Math.max(0, exp - subs.length)]; }) };
    case "Mock test performance report":
      return tests("Mock Test");
    case "Final examination report":
      return tests("Final Test");
    case "Attendance report":
      return { headers: ["Student ID", "Student", "Batch", "Classes Held", "Present", "Late", "Absent", "Attendance %"], rows: enr.filter((r) => r.e.batchId && r.e.status !== "Cancelled").map((r) => { const a = attendanceFor(r.e.studentId, db.attendance.filter((s) => s.batchId === r.e.batchId && inRange(s.date))); return [r.studentCode, r.studentName, r.batch, a.total, a.present, a.late, a.absent, a.percent]; }) };
    default:
      return { headers: ["Student ID", "Student", "Course", "Attendance %", "Assignments Submitted", "Tests Taken", "Average Score %", "Fee Balance"], rows: enr.filter((r) => r.e.status !== "Cancelled").map((r) => { const a = attendanceFor(r.e.studentId, db.attendance.filter((s) => s.batchId === r.e.batchId)); const mine = resultRows(db).filter((x) => x.studentId === r.e.studentId && x.courseId === r.e.courseId); const testsTaken = mine.filter((x) => x.kind !== "Assignment"); const avg = mine.length ? Math.round(mine.reduce((s, x) => s + percentOf(x.obtained, x.total), 0) / mine.length) : 0; return [r.studentCode, r.studentName, r.course, a.percent, db.submissions.filter((s) => s.studentId === r.e.studentId).length, testsTaken.length, avg, r.fee.balance]; }) };
  }
}

function ReportsAdmin() {
  const db = useDB();
  const L = lookups(db);
  const [name, setName] = useState(REPORTS[0] ?? "");
  const [f, setF] = useState<Flt>({ from: "", to: "", courseId: "", batchId: "" });
  const report = build(db, name, f);
  return (
    <div className="space-y-4">
      <PageHeader title="Reports" text="Pick a report, narrow it with filters and export it.">
        <Button variant="brand" disabled={report.rows.length === 0} onClick={() => downloadText(`${name.toLowerCase().replace(/\s+/g, "-")}.csv`, toCSV(report.headers, report.rows))}><Download /> Export CSV</Button>
      </PageHeader>
      <Panel>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1 lg:col-span-1"><Label htmlFor="rep-name">Report</Label><Sel id="rep-name" value={name} onChange={setName} options={REPORTS.map((r) => ({ value: r, label: r }))} /></div>
          <div className="space-y-1"><Label htmlFor="rep-from">From date</Label><Input id="rep-from" type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></div>
          <div className="space-y-1"><Label htmlFor="rep-to">To date</Label><Input id="rep-to" type="date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></div>
          <div className="space-y-1"><Label htmlFor="rep-course">Course</Label><Sel id="rep-course" value={f.courseId} onChange={(v) => setF({ ...f, courseId: v, batchId: "" })} options={L.courseOptions} emptyLabel="All courses" /></div>
          <div className="space-y-1"><Label htmlFor="rep-batch">Batch</Label><Sel id="rep-batch" value={f.batchId} onChange={(v) => setF({ ...f, batchId: v })} options={L.batchOptions(f.courseId || undefined)} emptyLabel="All batches" /></div>
        </div>
      </Panel>
      {report.rows.length === 0 ? <EmptyState title="No records for this report" text="Try clearing the filters." /> : (
        <div className="overflow-hidden rounded-xl border bg-card shadow-card">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow className="bg-muted/60 hover:bg-muted/60">{report.headers.map((h) => <TableHead key={h} className="whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-muted-foreground">{h}</TableHead>)}</TableRow></TableHeader>
              <TableBody>{report.rows.slice(0, 200).map((r, i) => <TableRow key={i}>{r.map((c, j) => <TableCell key={j} className="text-sm">{c === "" ? "—" : c}</TableCell>)}</TableRow>)}</TableBody>
            </Table>
          </div>
          <p className="border-t px-3 py-2 text-xs text-muted-foreground">{report.rows.length} records{report.rows.length > 200 ? " · showing the first 200, export to see all" : ""}</p>
        </div>
      )}
    </div>
  );
}
