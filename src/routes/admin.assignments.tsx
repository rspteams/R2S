import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Inbox } from "lucide-react";
import { toast } from "sonner";
import { CrudPage, opts } from "@/components/lms/CrudPage";
import { F, N, S } from "@/components/lms/FormDialog";
import { FileLink, lookups, StatusBadge } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, formatDateTime, nextCode, todayISO } from "@/lib/lms/logic";
import { logAudit, uid, updateDB, useDB, useSessionUser } from "@/lib/lms/store";
import type { Assignment, Submission } from "@/lib/lms/types";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/assignments")({
  head: () => portalHead("Assignments"),
  component: AssignmentsAdmin,
});

const TYPES = ["Text Answer", "PDF Upload", "Document Upload", "Image Upload", "Multiple File Upload"];

function ReviewCard({ sub, assignment, name }: { sub: Submission; assignment: Assignment; name: string }) {
  const actor = useSessionUser()?.name ?? "Admin";
  const [marks, setMarks] = useState(sub.marks === null ? "" : String(sub.marks));
  const [feedback, setFeedback] = useState(sub.feedback);
  const save = (status: Submission["status"]) => {
    const m = Number(marks);
    if (status === "Evaluated" && (marks === "" || !Number.isFinite(m) || m < 0 || m > assignment.maxMarks)) {
      toast.error(`Enter marks between 0 and ${assignment.maxMarks}.`);
      return;
    }
    updateDB((d) => {
      const x = d.submissions.find((y) => y.id === sub.id);
      if (!x) return;
      if (x.marks !== null && status === "Evaluated" && x.marks !== m) logAudit(d, actor, "Marks changed", `${assignment.title} · ${name}: ${x.marks} → ${m}`);
      x.status = status;
      x.marks = status === "Evaluated" ? m : null;
      x.feedback = feedback.trim();
      x.reviewedAt = new Date().toISOString();
    });
    toast.success(status === "Evaluated" ? "Marked as reviewed" : "Resubmission requested");
  };
  return (
    <li className="space-y-3 rounded-lg border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">{name}</p>
        <div className="flex items-center gap-2"><span className="text-xs text-muted-foreground">{formatDateTime(sub.submittedAt)}</span><StatusBadge status={sub.status} /></div>
      </div>
      {sub.answerText ? <p className="whitespace-pre-wrap rounded-md bg-muted p-3 text-sm">{sub.answerText}</p> : null}
      {sub.files.length > 0 ? <div className="flex flex-wrap gap-2">{sub.files.map((f, i) => <FileLink key={i} file={f} />)}</div> : null}
      <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
        <div className="space-y-1"><Label htmlFor={`m-${sub.id}`}>Marks / {assignment.maxMarks}</Label><Input id={`m-${sub.id}`} type="number" min={0} max={assignment.maxMarks} value={marks} onChange={(e) => setMarks(e.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor={`f-${sub.id}`}>Feedback</Label><Textarea id={`f-${sub.id}`} rows={2} value={feedback} onChange={(e) => setFeedback(e.target.value)} /></div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="brand" onClick={() => save("Evaluated")}>Save marks &amp; mark reviewed</Button>
        <Button size="sm" variant="outline" onClick={() => save("Resubmission Required")}>Request resubmission</Button>
      </div>
    </li>
  );
}

function AssignmentsAdmin() {
  const db = useDB();
  const L = lookups(db);
  const [reviewId, setReviewId] = useState<string | null>(null);
  const reviewing = db.assignments.find((a) => a.id === reviewId);
  const expected = (a: Assignment) => db.enrollments.filter((e) => e.status === "Active" && e.courseId === a.courseId && (!a.batchId || e.batchId === a.batchId)).length;
  const subs = (a: Assignment) => db.submissions.filter((s) => s.assignmentId === a.id);
  return (
    <>
      <CrudPage<Assignment>
        title="Assignments"
        text="Create assignments, then review what students submit."
        noun="assignment"
        rows={db.assignments}
        rowKey={(a) => a.id}
        rowName={(a) => a.title}
        exportName="assignments"
        search={(a) => `${a.title} ${a.code} ${a.subject}`}
        filters={[
          { label: "Courses", options: L.courseOptions, match: (a, v) => a.courseId === v },
          { label: "Status", options: opts(["Draft", "Published", "Closed"]), match: (a, v) => a.status === v },
        ]}
        columns={[
          { header: "ID", cell: (a) => <span className="whitespace-nowrap font-medium">{a.code}</span>, csv: (a) => a.code },
          { header: "Title", cell: (a) => <span className="font-medium">{a.title}</span>, csv: (a) => a.title },
          { header: "Course", cell: (a) => L.courseName(a.courseId), csv: (a) => L.courseName(a.courseId) },
          { header: "Batch", cell: (a) => (a.batchId ? L.batchName(a.batchId) : "All batches"), csv: (a) => (a.batchId ? L.batchName(a.batchId) : "All") },
          { header: "Assigned", cell: (a) => <span className="whitespace-nowrap">{formatDate(a.assignedDate)}</span>, csv: (a) => a.assignedDate },
          { header: "Due", cell: (a) => <span className="whitespace-nowrap">{formatDate(a.dueDate)}</span>, csv: (a) => a.dueDate },
          { header: "Submissions", cell: (a) => subs(a).length, csv: (a) => subs(a).length },
          { header: "Pending", cell: (a) => Math.max(0, expected(a) - subs(a).length), csv: (a) => Math.max(0, expected(a) - subs(a).length) },
          { header: "Status", cell: (a) => <StatusBadge status={a.status} />, csv: (a) => a.status },
        ]}
        fields={[
          { name: "title", label: "Assignment title", required: true, wide: true },
          { name: "courseId", label: "Course", type: "select", options: L.courseOptions, required: true },
          { name: "batchId", label: "Batch", type: "select", options: (v) => L.batchOptions(S(v, "courseId")), emptyLabel: "All batches of the course" },
          { name: "subject", label: "Subject" },
          { name: "submissionType", label: "Submission type", type: "select", options: opts(TYPES), required: true },
          { name: "assignedDate", label: "Assigned date", type: "date", required: true },
          { name: "dueDate", label: "Due date", type: "date", required: true },
          { name: "maxMarks", label: "Maximum marks", type: "number", required: true },
          { name: "status", label: "Assignment status", type: "select", options: opts(["Draft", "Published", "Closed"]), required: true },
          { name: "description", label: "Description", type: "textarea" },
          { name: "instructions", label: "Instructions", type: "textarea" },
          { name: "attachment", label: "Attachment", type: "file" },
        ]}
        blank={() => ({ title: "", courseId: "", batchId: "", subject: "", submissionType: "Text Answer", assignedDate: todayISO(), dueDate: "", maxMarks: 20, status: "Published", description: "", instructions: "", attachment: null })}
        toValues={(a) => ({ ...a })}
        onSave={(v, existing) => {
          if (S(v, "dueDate") < S(v, "assignedDate")) return "The due date cannot be before the assigned date.";
          if (N(v, "maxMarks") <= 0) return "Maximum marks must be more than zero.";
          const data = { title: S(v, "title").trim(), courseId: S(v, "courseId"), batchId: S(v, "batchId"), subject: S(v, "subject"), submissionType: S(v, "submissionType"), assignedDate: S(v, "assignedDate"), dueDate: S(v, "dueDate"), maxMarks: N(v, "maxMarks"), status: S(v, "status") as Assignment["status"], description: S(v, "description"), instructions: S(v, "instructions"), attachment: F(v, "attachment") };
          const ok = updateDB((d) => {
            const a = existing ? d.assignments.find((x) => x.id === existing.id) : undefined;
            if (a) Object.assign(a, data);
            else d.assignments.push({ id: uid(), code: nextCode("R2S-ASG-", d.assignments.map((x) => x.code)), ...data });
          });
          return ok ? undefined : "Could not save.";
        }}
        deleteText="The assignment and every student submission for it will be removed permanently."
        onDelete={(a) => { updateDB((d) => { d.assignments = d.assignments.filter((x) => x.id !== a.id); d.submissions = d.submissions.filter((x) => x.assignmentId !== a.id); }); return undefined; }}
        rowActions={(a) => <Button variant="ghost" size="icon" aria-label={`Review submissions for ${a.title}`} title="Review submissions" onClick={() => setReviewId(a.id)}><Inbox /></Button>}
      />
      <Dialog open={reviewing !== undefined} onOpenChange={(o) => { if (!o) setReviewId(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>Submissions · {reviewing?.title}</DialogTitle><DialogDescription>Read the answers, enter marks and feedback, or ask for a resubmission.</DialogDescription></DialogHeader>
          {reviewing && subs(reviewing).length === 0 ? <p className="text-sm text-muted-foreground">No student has submitted this assignment yet.</p> : null}
          <ul className="space-y-3">
            {reviewing ? subs(reviewing).map((s) => <ReviewCard key={s.id} sub={s} assignment={reviewing} name={L.studentName(s.studentId)} />) : null}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
