import type { ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, IndianRupee, Layers, UserCheck, UserCog, UserX, Users, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader, Panel, StatCard, StatusBadge } from "@/components/lms/ui";
import { assessmentWindow, formatDate, formatDateTime, formatINR, percentOf, totalMarks } from "@/lib/lms/logic";
import { useDB } from "@/lib/lms/store";
import { enrollmentRows, fullName, recentMonths } from "@/lib/lms/views";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/dashboard")({
  head: () => portalHead("Admin Dashboard"),
  component: AdminDashboard,
});

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

function ChartBox({ title, empty, children }: { title: string; empty: boolean; children: ReactNode }) {
  return (
    <Panel title={title}>
      {empty ? (
        <p className="grid h-56 place-items-center text-sm text-muted-foreground">No data yet.</p>
      ) : (
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">{children as React.ReactElement}</ResponsiveContainer>
        </div>
      )}
    </Panel>
  );
}

function AdminDashboard() {
  const db = useDB();
  const rows = enrollmentRows(db).filter((r) => r.e.status !== "Cancelled");
  const pending = rows.reduce((s, r) => s + r.fee.balance, 0);
  const collected = db.payments.reduce((s, p) => s + p.amount, 0);
  const months = recentMonths(6);
  const admissions = months.map((m) => ({ name: m.label, Students: db.students.filter((s) => s.admissionDate.startsWith(m.key)).length }));
  const collections = months.map((m) => ({ name: m.label, Amount: db.payments.filter((p) => p.date.startsWith(m.key)).reduce((s, p) => s + p.amount, 0) }));
  const byCourse = db.courses.map((c) => ({ name: c.name, value: rows.filter((r) => r.e.courseId === c.id).length })).filter((x) => x.value > 0);
  const byBatch = db.batches.map((b) => ({ name: b.name, Students: rows.filter((r) => r.e.batchId === b.id).length }));
  const published = db.assignments.filter((a) => a.status !== "Draft");
  const expected = published.reduce((s, a) => s + rows.filter((r) => r.e.courseId === a.courseId && (!a.batchId || r.e.batchId === a.batchId)).length, 0);
  const submitted = db.submissions.filter((s) => published.some((a) => a.id === s.assignmentId)).length;
  const completion = [{ name: "Submitted", value: submitted }, { name: "Pending", value: Math.max(0, expected - submitted) }];
  const mockPerf = db.assessments.filter((a) => a.kind === "mock").map((a) => {
    const done = db.attempts.filter((t) => t.assessmentId === a.id && t.status !== "In Progress");
    const avg = done.length ? done.reduce((s, t) => s + percentOf(t.score, totalMarks(a)), 0) / done.length : 0;
    return { name: a.title, "Average %": Math.round(avg), attempts: done.length };
  }).filter((x) => x.attempts > 0);
  const now = new Date();
  const upcoming = db.assessments.filter((a) => ["Upcoming", "Available"].includes(assessmentWindow(a, now))).slice(0, 5);
  const dueRows = rows.filter((r) => r.fee.balance > 0).sort((a, b) => b.fee.balance - a.fee.balance).slice(0, 5);

  return (
    <div className="space-y-5">
      <PageHeader title="Dashboard" text="A live summary of students, courses and fees." />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Students" value={db.students.length} icon={<Users />} />
        <StatCard label="Active Students" value={db.students.filter((s) => s.accountStatus === "Active").length} icon={<UserCheck />} tone="green" />
        <StatCard label="Inactive Students" value={db.students.filter((s) => s.accountStatus !== "Active").length} icon={<UserX />} tone="red" />
        <StatCard label="Total Courses" value={db.courses.length} icon={<BookOpen />} tone="orange" />
        <StatCard label="Active Batches" value={db.batches.filter((b) => b.status === "Active").length} icon={<Layers />} />
        <StatCard label="Total Trainers" value={db.trainers.length} icon={<UserCog />} tone="orange" />
        <StatCard label="Pending Fees" value={formatINR(pending)} icon={<Wallet />} tone="red" />
        <StatCard label="Total Collections" value={formatINR(collected)} icon={<IndianRupee />} tone="green" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <ChartBox title="Monthly student admissions" empty={admissions.every((a) => a.Students === 0)}>
          <BarChart data={admissions}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" fontSize={12} /><YAxis allowDecimals={false} fontSize={12} width={28} /><Tooltip /><Bar dataKey="Students" fill="var(--chart-2)" radius={[4, 4, 0, 0]} /></BarChart>
        </ChartBox>
        <ChartBox title="Monthly fee collections" empty={collections.every((a) => a.Amount === 0)}>
          <BarChart data={collections}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" fontSize={12} /><YAxis fontSize={12} width={48} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} /><Tooltip formatter={(v) => formatINR(Number(v))} /><Bar dataKey="Amount" fill="var(--chart-1)" radius={[4, 4, 0, 0]} /></BarChart>
        </ChartBox>
        <ChartBox title="Course-wise enrollment" empty={byCourse.length === 0}>
          <PieChart><Pie data={byCourse} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75}>{byCourse.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length] ?? "var(--chart-1)"} />)}</Pie><Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} /></PieChart>
        </ChartBox>
        <ChartBox title="Batch-wise students" empty={byBatch.every((b) => b.Students === 0)}>
          <BarChart data={byBatch} layout="vertical"><CartesianGrid strokeDasharray="3 3" horizontal={false} /><XAxis type="number" allowDecimals={false} fontSize={12} /><YAxis type="category" dataKey="name" width={130} fontSize={11} /><Tooltip /><Bar dataKey="Students" fill="var(--chart-4)" radius={[0, 4, 4, 0]} /></BarChart>
        </ChartBox>
        <ChartBox title="Assignment completion" empty={expected === 0}>
          <PieChart><Pie data={completion} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75}><Cell fill="var(--chart-5)" /><Cell fill="var(--chart-3)" /></Pie><Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} /></PieChart>
        </ChartBox>
        <ChartBox title="Mock test performance" empty={mockPerf.length === 0}>
          <BarChart data={mockPerf}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" fontSize={11} /><YAxis domain={[0, 100]} fontSize={12} width={32} /><Tooltip /><Bar dataKey="Average %" fill="var(--chart-1)" radius={[4, 4, 0, 0]} /></BarChart>
        </ChartBox>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Panel title="Recently registered students" action={<Link to="/admin/students" className="text-xs font-semibold text-primary hover:underline">View all</Link>}>
          <ul className="divide-y text-sm">
            {[...db.students].sort((a, b) => (a.admissionDate < b.admissionDate ? 1 : -1)).slice(0, 5).map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-2 py-2">
                <Link to="/admin/students/$id" params={{ id: s.id }} className="min-w-0 truncate font-medium text-primary hover:underline">{fullName(s)}</Link>
                <span className="shrink-0 text-xs text-muted-foreground">{formatDate(s.admissionDate)}</span>
              </li>
            ))}
            {db.students.length === 0 ? <li className="py-3 text-muted-foreground">No students yet.</li> : null}
          </ul>
        </Panel>
        <Panel title="Latest fee payments" action={<Link to="/admin/payments" className="text-xs font-semibold text-primary hover:underline">View all</Link>}>
          <ul className="divide-y text-sm">
            {[...db.payments].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)).slice(0, 5).map((p) => {
              const e = db.enrollments.find((x) => x.id === p.enrollmentId);
              return (
                <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="min-w-0 truncate">{fullName(db.students.find((s) => s.id === e?.studentId))} <span className="text-xs text-muted-foreground">· {p.receiptNo}</span></span>
                  <span className="shrink-0 font-semibold">{formatINR(p.amount)}</span>
                </li>
              );
            })}
            {db.payments.length === 0 ? <li className="py-3 text-muted-foreground">No payments yet.</li> : null}
          </ul>
        </Panel>
        <Panel title="Students with pending fees" action={<Link to="/admin/fees" className="text-xs font-semibold text-primary hover:underline">View all</Link>}>
          <ul className="divide-y text-sm">
            {dueRows.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2 py-2">
                <span className="min-w-0 truncate">{r.studentName} <span className="text-xs text-muted-foreground">· {r.course}</span></span>
                <span className="shrink-0 font-semibold text-destructive">{formatINR(r.fee.balance)}</span>
              </li>
            ))}
            {dueRows.length === 0 ? <li className="py-3 text-muted-foreground">No pending fees.</li> : null}
          </ul>
        </Panel>
        <Panel title="Recently created assignments">
          <ul className="divide-y text-sm">
            {[...db.assignments].sort((a, b) => (a.assignedDate < b.assignedDate ? 1 : -1)).slice(0, 5).map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-2 py-2"><span className="min-w-0 truncate">{a.title}</span><StatusBadge status={a.status} /></li>
            ))}
            {db.assignments.length === 0 ? <li className="py-3 text-muted-foreground">No assignments yet.</li> : null}
          </ul>
        </Panel>
        <Panel title="Upcoming examinations">
          <ul className="divide-y text-sm">
            {upcoming.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-2 py-2"><span className="min-w-0 truncate">{a.title}</span><span className="shrink-0 text-xs text-muted-foreground">{formatDateTime(a.startAt)}</span></li>
            ))}
            {upcoming.length === 0 ? <li className="py-3 text-muted-foreground">Nothing scheduled.</li> : null}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
