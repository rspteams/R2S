import { createFileRoute, Link } from "@tanstack/react-router";
import { DataTable } from "@/components/lms/DataTable";
import { useStudent } from "@/components/lms/student";
import { PageHeader, StatusBadge } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { assignmentStatus, canSubmitAssignment, formatDate } from "@/lib/lms/logic";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/student/assignments/")({
  head: () => portalHead("Assignments"),
  component: StudentAssignments,
});

function StudentAssignments() {
  const { db, assignments, submissions } = useStudent();
  const now = new Date();
  const sub = (id: string) => submissions.find((s) => s.assignmentId === id);
  return (
    <div>
      <PageHeader title="Assignments" text="Open an assignment to read the instructions and submit your work." />
      <DataTable
        rows={[...assignments].sort((a, b) => (a.dueDate > b.dueDate ? 1 : -1))}
        rowKey={(a) => a.id}
        search={(a) => `${a.title} ${a.subject}`}
        searchPlaceholder="Search assignments"
        emptyTitle="No assignments yet"
        emptyText="New assignments from your trainer appear here."
        columns={[
          { header: "Assignment", cell: (a) => <span className="font-medium">{a.title}</span> },
          { header: "Course", cell: (a) => db.courses.find((c) => c.id === a.courseId)?.name ?? "—" },
          { header: "Assigned Date", cell: (a) => <span className="whitespace-nowrap">{formatDate(a.assignedDate)}</span> },
          { header: "Due Date", cell: (a) => <span className="whitespace-nowrap">{formatDate(a.dueDate)}</span> },
          { header: "Marks", cell: (a) => { const s = sub(a.id); return s?.marks != null ? `${s.marks} / ${a.maxMarks}` : a.maxMarks; } },
          { header: "Status", cell: (a) => <StatusBadge status={assignmentStatus(a, sub(a.id), now)} /> },
          { header: "Action", className: "text-right", cell: (a) => <Button asChild size="sm" variant={canSubmitAssignment(a, sub(a.id)) ? "brand" : "outline"}><Link to="/student/assignments/$id" params={{ id: a.id }}>{canSubmitAssignment(a, sub(a.id)) ? "Submit" : "Open"}</Link></Button> },
        ]}
      />
    </div>
  );
}
