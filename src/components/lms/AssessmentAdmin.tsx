import { useEffect, useState } from "react";
import { Eye, ListChecks, Plus, Send, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { evaluateAttempt } from "@/lib/lms/actions";
import { assessmentWindow, formatDateTime, markQuestion, totalMarks } from "@/lib/lms/logic";
import { logAudit, uid, updateDB, useDB, useSessionUser } from "@/lib/lms/store";
import type { Assessment, Attempt, Question, QuestionType } from "@/lib/lms/types";
import { courseLabel } from "@/lib/lms/views";
import { CrudPage, opts } from "./CrudPage";
import { B, N, S } from "./FormDialog";
import { lookups, Sel, StatusBadge } from "./ui";

const QTYPES: { value: QuestionType; label: string }[] = [
  { value: "mcq", label: "Multiple choice" },
  { value: "tf", label: "True / False" },
  { value: "multi", label: "Multiple select" },
  { value: "short", label: "Short / written answer" },
];
const FORMATS = ["MCQ exam", "Written exam", "Practical assessment", "File-based submission"];
const LETTERS = ["A", "B", "C", "D", "E", "F"];

const newQuestion = (): Question => ({ id: uid(), text: "", type: "mcq", options: ["", "", "", ""], correct: [0], marks: 1, explanation: "" });

function QuestionsDialog({ assessment, onClose }: { assessment: Assessment | undefined; onClose: () => void }) {
  const [qs, setQs] = useState<Question[]>([]);
  useEffect(() => { if (assessment) setQs(assessment.questions); }, [assessment]);
  const patch = (i: number, c: Partial<Question>) => setQs((p) => p.map((q, j) => (j === i ? { ...q, ...c } : q)));
  const setType = (i: number, type: QuestionType) => patch(i, type === "tf" ? { type, options: ["True", "False"], correct: [0] } : type === "short" ? { type, options: [], correct: [] } : { type, options: ["", "", "", ""], correct: [0] });
  const save = () => {
    if (!assessment) return;
    for (const [i, q] of qs.entries()) {
      const n = i + 1;
      if (!q.text.trim()) { toast.error(`Question ${n} needs its text.`); return; }
      if (q.marks <= 0) { toast.error(`Question ${n} needs marks above zero.`); return; }
      if (q.type !== "short") {
        if (q.options.some((o) => !o.trim())) { toast.error(`Question ${n}: fill in every option.`); return; }
        if (q.correct.length === 0) { toast.error(`Question ${n}: choose the correct answer.`); return; }
      }
    }
    updateDB((d) => { const a = d.assessments.find((x) => x.id === assessment.id); if (a) a.questions = qs; });
    toast.success("Questions saved");
    onClose();
  };
  return (
    <Dialog open={assessment !== undefined} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Questions · {assessment?.title}</DialogTitle>
          <DialogDescription>{qs.length} questions · {qs.reduce((s, q) => s + q.marks, 0)} marks in total</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {qs.map((q, i) => (
            <fieldset key={q.id} className="space-y-3 rounded-lg border p-3">
              <legend className="px-1 text-sm font-semibold text-primary">Question {i + 1}</legend>
              <Textarea aria-label={`Question ${i + 1} text`} rows={2} value={q.text} onChange={(e) => patch(i, { text: e.target.value })} placeholder="Type the question" />
              <div className="grid gap-3 sm:grid-cols-[1fr_7rem_auto]">
                <Sel value={q.type} onChange={(v) => setType(i, v as QuestionType)} options={QTYPES} />
                <Input aria-label={`Question ${i + 1} marks`} type="number" min={0} step="any" value={q.marks} onChange={(e) => patch(i, { marks: Number(e.target.value) || 0 })} />
                <Button variant="ghost" size="icon" aria-label={`Remove question ${i + 1}`} onClick={() => setQs((p) => p.filter((_, j) => j !== i))}><Trash2 className="text-destructive" /></Button>
              </div>
              {q.type === "short" ? <p className="text-xs text-muted-foreground">Students type their answer. You mark it after they submit.</p> : (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">Tick the correct answer{q.type === "multi" ? "s" : ""}.</p>
                  {q.options.map((o, oi) => (
                    <div key={oi} className="flex items-center gap-2">
                      <Checkbox
                        aria-label={`Option ${LETTERS[oi] ?? oi + 1} is correct`}
                        checked={q.correct.includes(oi)}
                        onCheckedChange={(c) => patch(i, { correct: q.type === "multi" ? (c === true ? [...q.correct, oi] : q.correct.filter((x) => x !== oi)) : [oi] })}
                      />
                      <span className="w-5 text-sm font-semibold">{LETTERS[oi]}</span>
                      <Input aria-label={`Option ${LETTERS[oi] ?? oi + 1}`} value={o} readOnly={q.type === "tf"} onChange={(e) => patch(i, { options: q.options.map((x, j) => (j === oi ? e.target.value : x)) })} />
                    </div>
                  ))}
                </div>
              )}
              <Input aria-label={`Question ${i + 1} explanation`} value={q.explanation} onChange={(e) => patch(i, { explanation: e.target.value })} placeholder="Explanation shown with results (optional)" />
            </fieldset>
          ))}
          <Button variant="outline" onClick={() => setQs((p) => [...p, newQuestion()])}><Plus /> Add question</Button>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button variant="brand" onClick={save}>Save questions</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PreviewDialog({ assessment, onClose }: { assessment: Assessment | undefined; onClose: () => void }) {
  return (
    <Dialog open={assessment !== undefined} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Preview · {assessment?.title}</DialogTitle>
          <DialogDescription>{assessment ? `${assessment.questions.length} questions · ${totalMarks(assessment)} marks · ${assessment.duration} minutes · pass mark ${assessment.passingMarks}` : ""}</DialogDescription>
        </DialogHeader>
        {assessment?.questions.length === 0 ? <p className="text-sm text-muted-foreground">No questions added yet.</p> : null}
        <ol className="space-y-4">
          {assessment?.questions.map((q, i) => (
            <li key={q.id} className="rounded-lg border p-3 text-sm">
              <p className="font-medium">{i + 1}. {q.text} <span className="text-xs text-muted-foreground">({q.marks} marks)</span></p>
              <ul className="mt-2 space-y-1">
                {q.options.map((o, oi) => <li key={oi} className={q.correct.includes(oi) ? "font-semibold text-success" : ""}>{LETTERS[oi]}. {o}{q.correct.includes(oi) ? " ✓" : ""}</li>)}
              </ul>
              {q.type === "short" ? <p className="mt-2 text-xs text-muted-foreground">Written answer, marked manually.</p> : null}
            </li>
          ))}
        </ol>
      </DialogContent>
    </Dialog>
  );
}

function AttemptCard({ attempt, assessment, name }: { attempt: Attempt; assessment: Assessment; name: string }) {
  const actor = useSessionUser()?.name ?? "Admin";
  const [open, setOpen] = useState(attempt.status === "Submitted");
  const [marks, setMarks] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(attempt.manualMarks).map(([k, v]) => [k, String(v)])));
  const written = assessment.questions.filter((q) => q.type === "short");
  const save = () => {
    const out: Record<string, number> = {};
    for (const q of written) {
      const raw = marks[q.id] ?? "";
      const n = Number(raw);
      if (raw === "" || !Number.isFinite(n) || n < 0 || n > q.marks) { toast.error(`Enter marks between 0 and ${q.marks} for each written answer.`); return; }
      out[q.id] = n;
    }
    updateDB((d) => evaluateAttempt(d, attempt.id, out, actor));
    toast.success("Evaluation saved");
  };
  return (
    <li className="rounded-lg border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-medium">{name} <span className="text-xs text-muted-foreground">· attempt {attempt.attemptNo}</span></p>
          <p className="text-xs text-muted-foreground">{attempt.status === "In Progress" ? `Started ${formatDateTime(attempt.startedAt)}` : `Submitted ${formatDateTime(attempt.submittedAt)}`}</p>
        </div>
        <div className="flex items-center gap-2">
          {attempt.status !== "In Progress" ? <span className="text-sm font-semibold">{attempt.score} / {totalMarks(assessment)}</span> : null}
          <StatusBadge status={attempt.status} />
          {attempt.status !== "In Progress" ? <Button size="sm" variant="outline" onClick={() => setOpen((o) => !o)}>{open ? "Hide answers" : "Review answers"}</Button> : null}
        </div>
      </div>
      {open && attempt.status !== "In Progress" ? (
        <div className="mt-3 space-y-3">
          <ol className="space-y-2 text-sm">
            {assessment.questions.map((q, i) => {
              const ans = attempt.responses[q.id];
              const got = markQuestion(q, ans, assessment.negativeMarks, attempt.manualMarks[q.id]);
              return (
                <li key={q.id} className="rounded-md bg-muted p-2.5">
                  <p className="font-medium">{i + 1}. {q.text}</p>
                  {q.type === "short" ? (
                    <div className="mt-1.5 space-y-2">
                      <p className="whitespace-pre-wrap rounded bg-card p-2">{typeof ans === "string" && ans ? ans : "No answer given."}</p>
                      <div className="flex items-center gap-2"><Label htmlFor={`mm-${attempt.id}-${q.id}`}>Marks / {q.marks}</Label><Input id={`mm-${attempt.id}-${q.id}`} type="number" min={0} max={q.marks} step="any" className="w-24 bg-card" value={marks[q.id] ?? ""} onChange={(e) => setMarks((m) => ({ ...m, [q.id]: e.target.value }))} /></div>
                    </div>
                  ) : (
                    <p className="mt-1">Answer: {Array.isArray(ans) && ans.length ? ans.map((x) => q.options[x] ?? "?").join(", ") : "Not answered"} · <span className={got > 0 ? "font-semibold text-success" : "font-semibold text-destructive"}>{got} / {q.marks}</span></p>
                  )}
                </li>
              );
            })}
          </ol>
          {written.length > 0 ? <Button size="sm" variant="brand" onClick={save}>Save evaluation</Button> : null}
        </div>
      ) : null}
    </li>
  );
}

export function AssessmentAdmin({ kind }: { kind: "mock" | "final" }) {
  const db = useDB();
  const L = lookups(db);
  const actor = useSessionUser()?.name ?? "Admin";
  const [questionsId, setQuestionsId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [attemptsId, setAttemptsId] = useState<string | null>(null);
  const find = (id: string | null) => db.assessments.find((a) => a.id === id);
  const viewing = find(attemptsId);
  const attempts = (a: Assessment) => db.attempts.filter((t) => t.assessmentId === a.id);
  const label = kind === "mock" ? "mock test" : "final test";
  const now = new Date();

  const publishResults = (a: Assessment, publish: boolean) => {
    const waiting = attempts(a).filter((t) => t.status === "Submitted").length;
    if (publish && waiting > 0) { toast.error(`${waiting} attempt${waiting > 1 ? "s" : ""} still need evaluation before results can be published.`); return; }
    updateDB((d) => {
      const x = d.assessments.find((y) => y.id === a.id);
      if (!x) return;
      x.resultsPublished = publish;
      x.publishedAt = publish ? new Date().toISOString() : "";
      logAudit(d, actor, publish ? "Results published" : "Results unpublished", a.title);
    });
    toast.success(publish ? "Results published to students" : "Results hidden from students");
  };

  return (
    <>
      <CrudPage<Assessment>
        title={kind === "mock" ? "Mock Tests" : "Final Tests"}
        text={kind === "mock" ? "Practice tests. Objective questions are marked automatically." : "Formal course examinations with a fixed schedule."}
        noun={label}
        rows={db.assessments.filter((a) => a.kind === kind)}
        rowKey={(a) => a.id}
        rowName={(a) => a.title}
        exportName={kind === "mock" ? "mock-tests" : "final-tests"}
        search={(a) => `${a.title} ${a.subject}`}
        filters={[
          { label: "Courses", options: L.courseOptions, match: (a, v) => a.courseId === v },
          { label: "Status", options: opts(["Draft", "Published", "Closed"]), match: (a, v) => a.status === v },
        ]}
        columns={[
          { header: "Title", cell: (a) => <span className="font-medium">{a.title}</span>, csv: (a) => a.title },
          { header: "Course", cell: (a) => courseLabel(db, a.courseId, a.levelId), csv: (a) => courseLabel(db, a.courseId, a.levelId) },
          { header: "Batch", cell: (a) => (a.batchId ? L.batchName(a.batchId) : "All batches"), csv: (a) => (a.batchId ? L.batchName(a.batchId) : "All") },
          { header: "Questions", cell: (a) => `${a.questions.length} · ${totalMarks(a)} marks`, csv: (a) => a.questions.length },
          { header: "Duration", cell: (a) => `${a.duration} min`, csv: (a) => a.duration },
          { header: "Opens", cell: (a) => <span className="whitespace-nowrap">{formatDateTime(a.startAt)}</span>, csv: (a) => a.startAt },
          { header: "Closes", cell: (a) => <span className="whitespace-nowrap">{formatDateTime(a.endAt)}</span>, csv: (a) => a.endAt },
          { header: "Attempts", cell: (a) => attempts(a).filter((t) => t.status !== "In Progress").length, csv: (a) => attempts(a).length },
          { header: "Status", cell: (a) => <div className="flex flex-col items-start gap-1"><StatusBadge status={a.status === "Published" ? assessmentWindow(a, now) : a.status} />{a.resultsPublished ? <span className="text-[11px] font-medium text-success">Results published</span> : null}</div>, csv: (a) => a.status },
        ]}
        fields={[
          { name: "title", label: "Test title", required: true, wide: true },
          { name: "courseId", label: "Course", type: "select", options: L.courseOptions, required: true },
          { name: "levelId", label: "Course level", type: "select", options: (v) => L.levelOptions(S(v, "courseId")), emptyLabel: "All levels", hidden: (v) => L.levelOptions(S(v, "courseId")).length === 0 },
          { name: "batchId", label: "Batch", type: "select", options: (v) => L.batchOptions(S(v, "courseId")), emptyLabel: "All batches of the course" },
          { name: "subject", label: "Subject" },
          ...(kind === "final" ? [{ name: "format", label: "Exam format", type: "select" as const, options: opts(FORMATS), required: true }] : []),
          { name: "duration", label: "Duration (minutes)", type: "number", required: true },
          { name: "passingMarks", label: "Passing marks", type: "number", required: true },
          { name: "startAt", label: "Start date and time", type: "datetime-local", required: true },
          { name: "endAt", label: "End date and time", type: "datetime-local", required: true },
          { name: "maxAttempts", label: "Number of attempts", type: "number", required: true },
          { name: "negativeMarks", label: "Negative marks per wrong answer", type: "number", help: "Leave 0 for no negative marking." },
          { name: "status", label: "Status", type: "select", options: [{ value: "Draft", label: "Draft (hidden from students)" }, { value: "Published", label: "Published" }, { value: "Closed", label: "Closed" }], required: true },
          { name: "randomize", label: "Randomize question order", type: "switch" },
          { name: "immediateResults", label: "Show results right after submission", type: "switch", help: "Off: students see results only after you publish them." },
          { name: "description", label: "Description / instructions", type: "textarea" },
        ]}
        blank={() => ({ title: "", courseId: "", levelId: "", batchId: "", subject: "", format: kind === "final" ? "Written exam" : "MCQ exam", duration: kind === "mock" ? 30 : 60, passingMarks: 0, startAt: "", endAt: "", maxAttempts: 1, negativeMarks: 0, status: "Draft", randomize: false, immediateResults: kind === "mock", description: "" })}
        toValues={(a) => ({ ...a, questions: null })}
        onSave={(v, existing) => {
          if (S(v, "endAt") <= S(v, "startAt")) return "The end time must be after the start time.";
          if (N(v, "duration") < 1) return "Duration must be at least 1 minute.";
          if (N(v, "maxAttempts") < 1) return "Allow at least 1 attempt.";
          if (S(v, "status") === "Published" && (existing?.questions.length ?? 0) === 0) return "Save the test as a Draft first, add questions, then publish it.";
          if (existing && N(v, "passingMarks") > totalMarks(existing)) return `Passing marks cannot be more than the total marks (${totalMarks(existing)}).`;
          const data = { title: S(v, "title").trim(), courseId: S(v, "courseId"), levelId: S(v, "levelId"), batchId: S(v, "batchId"), subject: S(v, "subject"), format: S(v, "format") || "MCQ exam", duration: N(v, "duration"), passingMarks: N(v, "passingMarks"), startAt: S(v, "startAt"), endAt: S(v, "endAt"), maxAttempts: N(v, "maxAttempts"), negativeMarks: N(v, "negativeMarks"), status: S(v, "status") as Assessment["status"], randomize: B(v, "randomize"), immediateResults: B(v, "immediateResults"), description: S(v, "description") };
          const ok = updateDB((d) => {
            const a = existing ? d.assessments.find((x) => x.id === existing.id) : undefined;
            if (a) Object.assign(a, data);
            else d.assessments.push({ id: uid(), kind, resultsPublished: false, publishedAt: "", questions: [], ...data });
          });
          return ok ? undefined : "Could not save.";
        }}
        deleteText="The test, its questions and every student attempt will be removed permanently."
        onDelete={(a) => { updateDB((d) => { d.assessments = d.assessments.filter((x) => x.id !== a.id); d.attempts = d.attempts.filter((x) => x.assessmentId !== a.id); }); return undefined; }}
        rowActions={(a) => (
          <>
            <Button variant="ghost" size="icon" aria-label={`Questions of ${a.title}`} title="Questions" onClick={() => setQuestionsId(a.id)}><ListChecks /></Button>
            <Button variant="ghost" size="icon" aria-label={`Preview ${a.title}`} title="Preview" onClick={() => setPreviewId(a.id)}><Eye /></Button>
            <Button variant="ghost" size="icon" aria-label={`Attempts of ${a.title}`} title="Attempts and evaluation" onClick={() => setAttemptsId(a.id)}><Users /></Button>
            <Button variant="ghost" size="icon" aria-label={a.resultsPublished ? `Unpublish results of ${a.title}` : `Publish results of ${a.title}`} title={a.resultsPublished ? "Hide results" : "Publish results"} onClick={() => publishResults(a, !a.resultsPublished)}><Send className={a.resultsPublished ? "text-success" : ""} /></Button>
          </>
        )}
      />
      <QuestionsDialog assessment={find(questionsId)} onClose={() => setQuestionsId(null)} />
      <PreviewDialog assessment={find(previewId)} onClose={() => setPreviewId(null)} />
      <Dialog open={viewing !== undefined} onOpenChange={(o) => { if (!o) setAttemptsId(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader><DialogTitle>Attempts · {viewing?.title}</DialogTitle><DialogDescription>Review answers and mark written questions. Publish results when evaluation is complete.</DialogDescription></DialogHeader>
          {viewing && attempts(viewing).length === 0 ? <p className="text-sm text-muted-foreground">No student has attempted this test yet.</p> : null}
          <ul className="space-y-3">
            {viewing ? attempts(viewing).map((t) => <AttemptCard key={t.id} attempt={t} assessment={viewing} name={L.studentName(t.studentId)} />) : null}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
