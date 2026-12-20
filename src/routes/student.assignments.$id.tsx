import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { useStudent } from "@/components/lms/student";
import { EmptyState, FileLink, FilePicker, KeyValue, PageHeader, Panel, StatusBadge } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { assignmentStatus, canSubmitAssignment, formatDate, formatDateTime } from "@/lib/lms/logic";
import { uid, updateDB } from "@/lib/lms/store";
import type { FileRef } from "@/lib/lms/types";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/student/assignments/$id")({
  head: () => portalHead("Assignment"),
  component: AssignmentDetails,
});

const ACCEPT: Record<string, string> = { "PDF Upload": "application/pdf", "Document Upload": ".doc,.docx,.pdf", "Image Upload": "image/*" };

function AssignmentDetails() {
  const { id } = Route.useParams();
  const st = useStudent();
  const a = st.assignments.find((x) => x.id === id);
  const sub = st.submissions.find((s) => s.assignmentId === id);
  const [text, setText] = useState("");
  const [files, setFiles] = useState<FileRef[]>([]);
  if (!a) {
    return <EmptyState title="Assignment not available" text="This assignment is not assigned to you."><Button asChild variant="brand"><Link to="/student/assignments">All assignments</Link></Button></EmptyState>;
  }
  const canSubmit = canSubmitAssignment(a, sub);
  const wantsText = a.submissionType === "Text Answer";
  const multiple = a.submissionType === "Multiple File Upload";
  const submit = () => {
    if (wantsText && text.trim().length === 0) { toast.error("Write your answer before submitting."); return; }
    if (!wantsText && files.length === 0) { toast.error("Attach your file before submitting."); return; }
    if (text.length > 10000) { toast.error("Please keep your answer under 10,000 characters."); return; }
    const ok = updateDB((d) => {
      const prev = d.submissions.find((s) => s.assignmentId === a.id && s.studentId === st.studentId);
      if (prev && prev.status !== "Resubmission Required") return;
      const data = { answerText: text.trim(), files, submittedAt: new Date().toISOString(), status: "Submitted" as const, marks: null, feedback: prev?.feedback ?? "", reviewedAt: "" };
      if (prev) Object.assign(prev, data);
      else d.submissions.push({ id: uid(), assignmentId: a.id, studentId: st.studentId, ...data });
    });
    if (ok) { toast.success("Assignment submitted"); setText(""); setFiles([]); }
  };
  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="sm"><Link to="/student/assignments"><ArrowLeft /> All assignments</Link></Button>
      <PageHeader title={a.title} text={st.db.courses.find((c) => c.id === a.courseId)?.name ?? ""}><StatusBadge status={assignmentStatus(a, sub, new Date())} /></PageHeader>
      <Panel>
        <KeyValue items={[["Assigned date", formatDate(a.assignedDate)], ["Due date", formatDate(a.dueDate)], ["Maximum marks", a.maxMarks], ["Subject", a.subject], ["Submission type", a.submissionType]]} />
        {a.description ? <div className="mt-4"><h2 className="text-sm font-semibold">Description</h2><p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{a.description}</p></div> : null}
        {a.instructions ? <div className="mt-4"><h2 className="text-sm font-semibold">Instructions</h2><p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{a.instructions}</p></div> : null}
        {a.attachment ? <div className="mt-4"><h2 className="mb-1 text-sm font-semibold">Attachment</h2><FileLink file={a.attachment} /></div> : null}
      </Panel>

      {sub ? (
        <Panel title="Your submission" action={<StatusBadge status={sub.status} />}>
          <p className="text-xs text-muted-foreground">Submitted {formatDateTime(sub.submittedAt)}</p>
          {sub.answerText ? <p className="mt-2 whitespace-pre-wrap rounded-md bg-muted p-3 text-sm">{sub.answerText}</p> : null}
          {sub.files.length > 0 ? <div className="mt-2 flex flex-wrap gap-2">{sub.files.map((f, i) => <FileLink key={i} file={f} />)}</div> : null}
          {sub.status === "Evaluated" ? <p className="mt-3 text-base font-semibold text-primary">Marks: {sub.marks} / {a.maxMarks}</p> : null}
          {sub.feedback && sub.status !== "Submitted" ? <div className="mt-2 rounded-md border-l-4 border-brand bg-accent p-3 text-sm"><p className="font-semibold">Feedback</p><p className="whitespace-pre-line">{sub.feedback}</p></div> : null}
        </Panel>
      ) : null}

      {canSubmit ? (
        <Panel title={sub ? "Resubmit your work" : "Submit your work"}>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ans">{wantsText ? "Your answer" : "Notes for your trainer (optional)"}</Label>
              <Textarea id="ans" rows={wantsText ? 8 : 3} maxLength={10000} value={text} onChange={(e) => setText(e.target.value)} />
            </div>
            {wantsText ? null : (
              <div className="space-y-1.5">
                <Label>Attach {multiple ? "files" : "file"}</Label>
                <FilePicker files={files} onChange={setFiles} multiple={multiple} {...(ACCEPT[a.submissionType] ? { accept: ACCEPT[a.submissionType] } : {})} label={multiple ? "Add files" : "Choose file"} />
                <p className="text-xs text-muted-foreground">Each file can be up to 1 MB.</p>
              </div>
            )}
            <Button variant="brand" onClick={submit}>Submit assignment</Button>
          </div>
        </Panel>
      ) : sub ? null : <Panel><p className="text-sm text-muted-foreground">This assignment is closed for submissions.</p></Panel>}
    </div>
  );
}
