import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { DataTable } from "@/components/lms/DataTable";
import { EmptyState, Initials, KeyValue, lookups, PageHeader, Panel, StatCard, StatusBadge } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { activeEnrollments, assignmentStatus, assignmentVisible, attendanceFor, feeSummary, formatDate, formatDateTime, formatINR, materialVisible, todayISO } from "@/lib/lms/logic";
import { useDB } from "@/lib/lms/store";
import { courseLabel, fullName, resultRows, studentFee } from "@/lib/lms/views";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/students/$id")({
  head: () => portalHead("Student Profile"),
  component: StudentProfilePage,
});

const TABS = ["Overview", "Personal Details", "Course Details", "Fee Details", "Learning Materials", "Assignments", "Mock Tests", "Final Tests", "Attendance", "Results", "Activity History"];

function StudentProfilePage() {
  const { id } = Route.useParams();
  const db = useDB();
  const L = lookups(db);
  const s = db.students.find((x) => x.id === id);
  if (!s) {
    return (
      <EmptyState title="Student not found" text="This record may have been deleted.">
        <Button asChild variant="brand"><Link to="/admin/students">Back to students</Link></Button>
      </EmptyState>
    );
  }
  const user = db.users.find((u) => u.studentId === s.id);
  const enrollments = db.enrollments.filter((e) => e.studentId === s.id);
  const active = activeEnrollments(db, s.id);
  const fee = studentFee(db, s.id);
  const sessions = db.attendance.filter((a) => enrollments.some((e) => e.batchId === a.batchId));
  const att = attendanceFor(s.id, sessions);
  const results = resultRows(db).filter((r) => r.studentId === s.id);
  const payments = db.payments.filter((p) => enrollments.some((e) => e.id === p.enrollmentId));
  const materials = db.materials.filter((m) => materialVisible(m, active, todayISO()));
  const assignments = db.assignments.filter((a) => assignmentVisible(a, active));
  const now = new Date();
  const activity = [
    ...enrollments.flatMap((e) => e.history.map((h) => ({ at: h.at, text: h.note }))),
    ...payments.map((p) => ({ at: p.createdAt, text: `Payment ${p.receiptNo} of ${formatINR(p.amount)} recorded` })),
    ...db.submissions.filter((x) => x.studentId === s.id).map((x) => ({ at: x.submittedAt, text: `Submitted assignment "${db.assignments.find((a) => a.id === x.assignmentId)?.title ?? ""}"` })),
    ...db.attempts.filter((x) => x.studentId === s.id).map((x) => ({ at: x.startedAt, text: `Started test "${db.assessments.find((a) => a.id === x.assessmentId)?.title ?? ""}" (attempt ${x.attemptNo})` })),
  ].sort((a, b) => (a.at < b.at ? 1 : -1));
  const tests = (kind: "Mock Test" | "Final Test") => results.filter((r) => r.kind === kind);

  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="sm"><Link to="/admin/students"><ArrowLeft /> All students</Link></Button>
      <PageHeader title={fullName(s)} text={`${s.code} · ${s.email}`}>
        <StatusBadge status={s.accountStatus} />
      </PageHeader>
      <Tabs defaultValue="Overview">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-muted p-1">
          {TABS.map((t) => <TabsTrigger key={t} value={t} className="text-xs sm:text-sm">{t}</TabsTrigger>)}
        </TabsList>

        <TabsContent value="Overview" className="space-y-4">
          <Panel>
            <div className="flex flex-wrap items-center gap-4">
              <Initials name={fullName(s)} photo={s.photo} className="size-16 text-lg" />
              <div className="min-w-0">
                <p className="text-lg font-semibold">{fullName(s)}</p>
                <p className="text-sm text-muted-foreground">{s.mobile} · Admitted {formatDate(s.admissionDate)}</p>
                <p className="text-sm text-muted-foreground">Login: {user?.username ?? "—"}{user?.mustChangePassword ? " · must set a new password at next login" : ""}</p>
              </div>
            </div>
          </Panel>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Enrollments" value={enrollments.length} />
            <StatCard label="Attendance" value={`${att.percent}%`} hint={`${att.present + att.late} of ${att.total} classes`} tone="green" />
            <StatCard label="Total paid" value={formatINR(fee.paid)} tone="green" />
            <StatCard label="Balance" value={formatINR(fee.balance)} tone="red" />
          </div>
        </TabsContent>

        <TabsContent value="Personal Details">
          <Panel title="Personal details">
            <KeyValue items={[["Student ID", s.code], ["First name", s.firstName], ["Last name", s.lastName], ["Date of birth", formatDate(s.dob)], ["Gender", s.gender], ["Mobile", s.mobile], ["WhatsApp", s.whatsapp], ["Email", s.email], ["Qualification", s.qualification], ["College", s.college], ["Address", s.address], ["City", s.city], ["State", s.state], ["PIN code", s.pincode]]} />
          </Panel>
        </TabsContent>

        <TabsContent value="Course Details" className="space-y-3">
          {enrollments.length === 0 ? <EmptyState title="No enrollments" text="Enroll this student from the Enrollments page." /> : enrollments.map((e) => (
            <Panel key={e.id} title={courseLabel(db, e.courseId, e.levelId)} action={<StatusBadge status={e.status} />}>
              <KeyValue items={[["Batch", L.batchName(e.batchId)], ["Trainer", L.trainerName(L.batch(e.batchId)?.trainerId ?? "")], ["Admission date", formatDate(e.admissionDate)], ["Start date", formatDate(e.startDate)], ["End date", formatDate(e.endDate)], ["Payment plan", e.paymentPlan]]} />
            </Panel>
          ))}
        </TabsContent>

        <TabsContent value="Fee Details" className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <StatCard label="Total fee" value={formatINR(fee.total)} />
            <StatCard label="Discount" value={formatINR(fee.discount)} />
            <StatCard label="Final fee" value={formatINR(fee.final)} />
            <StatCard label="Paid" value={formatINR(fee.paid)} tone="green" />
            <StatCard label="Balance" value={formatINR(fee.balance)} tone="red" />
          </div>
          {enrollments.map((e) => { const f = feeSummary(e, db.payments); return (
            <p key={e.id} className="flex flex-wrap items-center gap-2 text-sm"><span className="font-medium">{courseLabel(db, e.courseId, e.levelId)}:</span> {formatINR(f.paid)} of {formatINR(f.final)} <StatusBadge status={f.status} /></p>
          ); })}
          <DataTable rows={payments} rowKey={(p) => p.id} emptyTitle="No payments recorded" exportName={`${s.code}-payments`} columns={[
            { header: "Date", cell: (p) => formatDate(p.date), csv: (p) => p.date },
            { header: "Receipt No.", cell: (p) => p.receiptNo, csv: (p) => p.receiptNo },
            { header: "Mode", cell: (p) => p.mode, csv: (p) => p.mode },
            { header: "Reference", cell: (p) => p.reference || "—", csv: (p) => p.reference },
            { header: "Amount", cell: (p) => formatINR(p.amount), csv: (p) => p.amount },
          ]} />
          <Button asChild variant="brand"><Link to="/admin/fees">Record a payment</Link></Button>
        </TabsContent>

        <TabsContent value="Learning Materials">
          <DataTable rows={materials} rowKey={(m) => m.id} emptyTitle="No materials available to this student" columns={[
            { header: "Title", cell: (m) => m.title }, { header: "Subject", cell: (m) => m.subject || "—" }, { header: "Module", cell: (m) => m.module || "—" }, { header: "Type", cell: (m) => m.type }, { header: "Published", cell: (m) => formatDate(m.publishDate) },
          ]} />
        </TabsContent>

        <TabsContent value="Assignments">
          <DataTable rows={assignments} rowKey={(a) => a.id} emptyTitle="No assignments for this student" columns={[
            { header: "Assignment", cell: (a) => a.title },
            { header: "Due", cell: (a) => formatDate(a.dueDate) },
            { header: "Status", cell: (a) => <StatusBadge status={assignmentStatus(a, db.submissions.find((x) => x.assignmentId === a.id && x.studentId === s.id), now)} /> },
            { header: "Marks", cell: (a) => { const sub = db.submissions.find((x) => x.assignmentId === a.id && x.studentId === s.id); return sub?.marks != null ? `${sub.marks} / ${a.maxMarks}` : "—"; } },
          ]} />
        </TabsContent>

        {(["Mock Test", "Final Test"] as const).map((kind) => (
          <TabsContent key={kind} value={`${kind}s`}>
            <DataTable rows={tests(kind)} rowKey={(r) => r.id} emptyTitle={`No ${kind.toLowerCase()} attempts yet`} columns={[
              { header: "Test", cell: (r) => r.assessment }, { header: "Submitted", cell: (r) => formatDateTime(r.date) }, { header: "Marks", cell: (r) => `${r.obtained} / ${r.total}` }, { header: "Percentage", cell: (r) => `${r.percent}%` }, { header: "Result", cell: (r) => <StatusBadge status={r.status} /> },
            ]} />
          </TabsContent>
        ))}

        <TabsContent value="Attendance" className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <StatCard label="Total classes" value={att.total} /><StatCard label="Present" value={att.present} tone="green" /><StatCard label="Absent" value={att.absent} tone="red" /><StatCard label="Late" value={att.late} tone="orange" /><StatCard label="Attendance" value={`${att.percent}%`} />
          </div>
          <DataTable rows={sessions.filter((x) => x.records[s.id])} rowKey={(x) => x.id} emptyTitle="No attendance marked yet" columns={[
            { header: "Date", cell: (x) => formatDate(x.date) }, { header: "Batch", cell: (x) => L.batchName(x.batchId) }, { header: "Topic", cell: (x) => x.topic || "—" }, { header: "Status", cell: (x) => <StatusBadge status={x.records[s.id]?.status ?? "—"} /> }, { header: "Remarks", cell: (x) => x.records[s.id]?.remarks || "—" },
          ]} />
        </TabsContent>

        <TabsContent value="Results">
          <DataTable rows={results} rowKey={(r) => r.id} emptyTitle="No results yet" exportName={`${s.code}-results`} columns={[
            { header: "Assessment", cell: (r) => r.assessment, csv: (r) => r.assessment }, { header: "Type", cell: (r) => r.kind, csv: (r) => r.kind }, { header: "Marks", cell: (r) => `${r.obtained} / ${r.total}`, csv: (r) => `${r.obtained}/${r.total}` },
            { header: "Percentage", cell: (r) => `${r.percent}%`, csv: (r) => r.percent }, { header: "Grade", cell: (r) => r.grade, csv: (r) => r.grade }, { header: "Result", cell: (r) => <StatusBadge status={r.status} />, csv: (r) => r.status },
            { header: "Visible to student", cell: (r) => (r.published ? "Yes" : "Not yet"), csv: (r) => (r.published ? "Yes" : "No") },
          ]} />
        </TabsContent>

        <TabsContent value="Activity History">
          <Panel title="Activity history">
            {activity.length === 0 ? <p className="text-sm text-muted-foreground">No activity yet.</p> : (
              <ol className="space-y-3 border-l-2 border-border pl-4">
                {activity.map((a, i) => (
                  <li key={`${a.at}-${i}`} className="relative text-sm">
                    <span className="absolute -left-[1.4rem] top-1.5 size-2.5 rounded-full bg-brand" />
                    <p>{a.text}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(a.at)}</p>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  );
}
