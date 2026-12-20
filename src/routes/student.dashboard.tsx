import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, ClipboardList, GraduationCap, Wallet } from "lucide-react";
import { CourseCard, useStudent } from "@/components/lms/student";
import { EmptyState, PageHeader, Panel, StatCard } from "@/components/lms/ui";
import { assessmentWindow, canSubmitAssignment, formatDate, formatDateTime, formatINR } from "@/lib/lms/logic";
import { resultRows, studentFee } from "@/lib/lms/views";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/student/dashboard")({
  head: () => portalHead("Student Dashboard"),
  component: StudentDashboard,
});

function StudentDashboard() {
  const st = useStudent();
  const { db, student, enrollments } = st;
  const now = new Date();
  const todo = st.assignments.filter((a) => canSubmitAssignment(a, st.submissions.find((s) => s.assignmentId === a.id)));
  const fee = studentFee(db, st.studentId);
  const upcomingTests = st.assessments.filter((a) => ["Upcoming", "Available"].includes(assessmentWindow(a, now)));
  const results = resultRows(db).filter((r) => r.studentId === st.studentId && r.published).slice(0, 3);
  const activity = [
    ...st.materials.map((m) => ({ at: m.publishDate, text: `New material: ${m.title}`, to: "/student/materials" as const })),
    ...st.assignments.map((a) => ({ at: a.assignedDate, text: `New assignment: ${a.title}`, to: "/student/assignments" as const })),
    ...results.map((r) => ({ at: r.date.slice(0, 10), text: `Result published: ${r.assessment}`, to: "/student/results" as const })),
    ...st.announcements.map((a) => ({ at: a.publishDate, text: `Announcement: ${a.title}`, to: "/student/announcements" as const })),
  ].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 6);
  const schedule = [
    ...enrollments.flatMap((e) => { const b = db.batches.find((x) => x.id === e.batchId); return b && b.status === "Active" ? [{ at: "", when: `${b.classDays} · ${b.classTime}`, text: `Classes: ${b.name}` }] : []; }),
    ...todo.map((a) => ({ at: a.dueDate, when: `Due ${formatDate(a.dueDate)}`, text: `Assignment: ${a.title}` })),
    ...upcomingTests.map((a) => ({ at: a.startAt, when: `${formatDateTime(a.startAt)} – ${formatDateTime(a.endAt)}`, text: `${a.kind === "mock" ? "Mock test" : "Final exam"}: ${a.title}` })),
  ].sort((a, b) => (a.at > b.at ? 1 : -1));

  return (
    <div className="space-y-5">
      <PageHeader title={`Welcome, ${student?.firstName ?? ""}`} text={`Student ID: ${student?.code ?? ""}`} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Total Enrolled Courses" value={st.allEnrollments.length} hint="Enrolled courses" icon={<BookOpen />} />
        <StatCard label="Active Courses" value={enrollments.filter((e) => e.status === "Active").length} hint="Currently learning" icon={<GraduationCap />} tone="green" />
        <StatCard label="Pending Assignments" value={todo.length} hint="Require submission" icon={<ClipboardList />} tone="orange" />
        <StatCard label="Pending Fees" value={formatINR(fee.balance)} hint="Outstanding balance" icon={<Wallet />} tone="red" />
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr]">
        <section className="space-y-3">
          <h2 className="text-base font-semibold">My Course</h2>
          {enrollments.length === 0 ? <EmptyState title="No active course yet" text="Your course appears here once the office completes your enrollment." /> : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">{enrollments.map((e) => <CourseCard key={e.id} db={db} e={e} />)}</div>
          )}
        </section>
        <div className="space-y-4">
          <Panel title="Upcoming Schedule">
            {schedule.length === 0 ? <p className="text-sm text-muted-foreground">Nothing scheduled.</p> : (
              <ul className="divide-y text-sm">{schedule.map((s, i) => <li key={i} className="py-2"><p className="font-medium">{s.text}</p><p className="text-xs text-muted-foreground">{s.when}</p></li>)}</ul>
            )}
          </Panel>
          <Panel title="Recent Activities">
            {activity.length === 0 ? <p className="text-sm text-muted-foreground">No recent activity.</p> : (
              <ul className="divide-y text-sm">{activity.map((a, i) => <li key={i} className="flex items-center justify-between gap-2 py-2"><Link to={a.to} className="min-w-0 truncate text-primary hover:underline">{a.text}</Link><span className="shrink-0 text-xs text-muted-foreground">{formatDate(a.at)}</span></li>)}</ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
