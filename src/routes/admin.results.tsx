import { createFileRoute } from "@tanstack/react-router";
import { DataTable } from "@/components/lms/DataTable";
import { lookups, PageHeader, StatusBadge } from "@/components/lms/ui";
import { formatDate } from "@/lib/lms/logic";
import { useDB } from "@/lib/lms/store";
import { resultRows } from "@/lib/lms/views";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/results")({
  head: () => portalHead("Results"),
  component: ResultsAdmin,
});

function ResultsAdmin() {
  const db = useDB();
  const L = lookups(db);
  return (
    <div>
      <PageHeader title="Results" text="Assignment, mock test and final test results for all students. Marks are entered from the Assignments and Tests pages; results are published from each test." />
      <DataTable
        rows={resultRows(db)}
        rowKey={(r) => r.id}
        search={(r) => `${r.studentName} ${r.studentCode} ${r.assessment}`}
        searchPlaceholder="Search by student or assessment"
        exportName="results"
        emptyTitle="No results yet"
        emptyText="Results appear once assignments are marked or tests are submitted."
        filters={[
          { label: "Students", options: db.students.map((s) => ({ value: s.id, label: `${s.firstName} ${s.lastName}` })), match: (r, v) => r.studentId === v },
          { label: "Courses", options: L.courseOptions, match: (r, v) => r.courseId === v },
          { label: "Batches", options: L.batchOptions(), match: (r, v) => r.batchId === v },
          { label: "Types", options: ["Assignment", "Mock Test", "Final Test"].map((x) => ({ value: x, label: x })), match: (r, v) => r.kind === v },
        ]}
        columns={[
          { header: "Student ID", cell: (r) => <span className="whitespace-nowrap font-medium">{r.studentCode}</span>, csv: (r) => r.studentCode },
          { header: "Student Name", cell: (r) => r.studentName, csv: (r) => r.studentName },
          { header: "Course", cell: (r) => r.course, csv: (r) => r.course },
          { header: "Batch", cell: (r) => r.batch, csv: (r) => r.batch },
          { header: "Assessment", cell: (r) => <span>{r.assessment}<br /><span className="text-xs text-muted-foreground">{r.kind}</span></span>, csv: (r) => `${r.assessment} (${r.kind})` },
          { header: "Total", cell: (r) => r.total, csv: (r) => r.total },
          { header: "Obtained", cell: (r) => r.obtained, csv: (r) => r.obtained },
          { header: "%", cell: (r) => `${r.percent}%`, csv: (r) => r.percent },
          { header: "Grade", cell: (r) => r.grade, csv: (r) => r.grade },
          { header: "Result", cell: (r) => <StatusBadge status={r.status} />, csv: (r) => r.status },
          { header: "Published", cell: (r) => (r.published ? <span className="whitespace-nowrap">{formatDate(r.date)}</span> : <span className="text-muted-foreground">Not yet</span>), csv: (r) => (r.published ? r.date.slice(0, 10) : "No") },
        ]}
      />
    </div>
  );
}
