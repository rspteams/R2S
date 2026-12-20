import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { startAttempt } from "@/lib/lms/actions";
import { formatDateTime, studentExamState, totalMarks } from "@/lib/lms/logic";
import { updateDB } from "@/lib/lms/store";
import type { Assessment } from "@/lib/lms/types";
import { courseLabel } from "@/lib/lms/views";
import { useStudent } from "./student";
import { EmptyState, PageHeader, StatusBadge } from "./ui";

export function StudentTests({ kind }: { kind: "mock" | "final" }) {
  const st = useStudent();
  const navigate = useNavigate();
  const [opening, setOpening] = useState<Assessment | null>(null);
  const [agreed, setAgreed] = useState(false);
  const now = new Date();
  const tests = st.assessments.filter((a) => a.kind === kind).sort((a, b) => (a.startAt > b.startAt ? 1 : -1));

  const begin = (a: Assessment) => {
    let result: string | { id: string } = "Could not start the test.";
    updateDB((d) => { const fresh = d.assessments.find((x) => x.id === a.id); if (fresh) result = startAttempt(d, fresh, st.studentId); });
    if (typeof result === "string") { toast.error(result); return; }
    setOpening(null);
    void navigate({ to: "/student/exam/$id", params: { id: a.id } });
  };

  return (
    <div>
      <PageHeader title={kind === "mock" ? "Mock Tests" : "Final Tests"} text={kind === "mock" ? "Practice tests for your courses." : "Your formal course examinations. You can enter only during the scheduled time."} />
      {tests.length === 0 ? <EmptyState title={`No ${kind === "mock" ? "mock tests" : "final tests"} yet`} text="Tests appear here when they are published for your course." /> : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {tests.map((a) => {
            const s = studentExamState(a, st.attempts, now);
            return (
              <article key={a.id} className="flex flex-col rounded-xl border bg-card p-4 shadow-card">
                <div className="flex items-start justify-between gap-2"><h2 className="font-semibold text-primary">{a.title}</h2><StatusBadge status={s.state} /></div>
                <p className="text-xs text-muted-foreground">{courseLabel(st.db, a.courseId, a.levelId)}{a.subject ? ` · ${a.subject}` : ""}</p>
                <dl className="mt-3 grid flex-1 grid-cols-2 gap-2 text-sm">
                  <div><dt className="text-xs text-muted-foreground">Questions</dt><dd className="font-medium">{a.questions.length}</dd></div>
                  <div><dt className="text-xs text-muted-foreground">Total marks</dt><dd className="font-medium">{totalMarks(a)}</dd></div>
                  <div><dt className="text-xs text-muted-foreground">Duration</dt><dd className="font-medium">{a.duration} min</dd></div>
                  <div><dt className="text-xs text-muted-foreground">{kind === "mock" ? "Attempts remaining" : "Passing marks"}</dt><dd className="font-medium">{kind === "mock" ? s.attemptsLeft : a.passingMarks}</dd></div>
                  <div className="col-span-2"><dt className="text-xs text-muted-foreground">Opens</dt><dd className="font-medium">{formatDateTime(a.startAt)}</dd></div>
                  <div className="col-span-2"><dt className="text-xs text-muted-foreground">Closes</dt><dd className="font-medium">{formatDateTime(a.endAt)}</dd></div>
                </dl>
                <div className="mt-4">
                  {s.state === "In Progress" ? <Button variant="brand" className="w-full" onClick={() => void navigate({ to: "/student/exam/$id", params: { id: a.id } })}>Resume test</Button>
                    : s.state === "Available" ? <Button variant="brand" className="w-full" onClick={() => { setAgreed(false); setOpening(a); }}>{s.done.length > 0 ? "Attempt again" : "Start test"}</Button>
                    : s.state === "Results Published" ? <Button variant="outline" className="w-full" onClick={() => void navigate({ to: "/student/results" })}>View result</Button>
                    : <Button variant="outline" className="w-full" disabled>{s.state === "Upcoming" ? "Not open yet" : s.state === "Closed" ? "Closed" : "Awaiting results"}</Button>}
                </div>
              </article>
            );
          })}
        </div>
      )}
      <Dialog open={opening !== null} onOpenChange={(o) => { if (!o) setOpening(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{opening?.title}</DialogTitle><DialogDescription>Please read the instructions before you begin.</DialogDescription></DialogHeader>
          {opening ? (
            <div className="space-y-3 text-sm">
              <dl className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-3">
                <div><dt className="text-xs text-muted-foreground">Duration</dt><dd className="font-semibold">{opening.duration} minutes</dd></div>
                <div><dt className="text-xs text-muted-foreground">Total questions</dt><dd className="font-semibold">{opening.questions.length}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Total marks</dt><dd className="font-semibold">{totalMarks(opening)}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Passing marks</dt><dd className="font-semibold">{opening.passingMarks}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Negative marking</dt><dd className="font-semibold">{opening.negativeMarks > 0 ? `−${opening.negativeMarks} per wrong answer` : "None"}</dd></div>
                <div><dt className="text-xs text-muted-foreground">Attempts allowed</dt><dd className="font-semibold">{opening.maxAttempts}</dd></div>
              </dl>
              {opening.description ? <p className="whitespace-pre-line">{opening.description}</p> : null}
              <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                <li>The timer starts as soon as you begin and cannot be paused.</li>
                <li>Your answers are saved as you go. If the page reloads, you can resume.</li>
                <li>The test is submitted automatically when the time runs out.</li>
              </ul>
              <label className="flex items-start gap-2 font-medium"><Checkbox checked={agreed} onCheckedChange={(c) => setAgreed(c === true)} className="mt-0.5" /> I have read the instructions and I am ready to begin.</label>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpening(null)}>Cancel</Button>
            <Button variant="brand" disabled={!agreed} onClick={() => { if (opening) begin(opening); }}>Begin test</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
