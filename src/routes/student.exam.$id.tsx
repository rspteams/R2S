import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Clock, Flag } from "lucide-react";
import { toast } from "sonner";
import { useStudent } from "@/components/lms/student";
import { Confirm, EmptyState } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { submitAttempt } from "@/lib/lms/actions";
import { attemptDeadline } from "@/lib/lms/logic";
import { updateDB } from "@/lib/lms/store";
import type { Answer } from "@/lib/lms/types";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/student/exam/$id")({
  head: () => portalHead("Examination"),
  component: ExamPage,
});

const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${h > 0 ? `${h}:` : ""}${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

function ExamPage() {
  const { id } = Route.useParams();
  const st = useStudent();
  const navigate = useNavigate();
  const assessment = st.assessments.find((a) => a.id === id);
  const attempt = st.attempts.find((t) => t.assessmentId === id && t.status === "In Progress");
  const [index, setIndex] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const attemptId = attempt?.id;
  // Written answers typed but not yet saved; flushed on a short pause and before submitting.
  const drafts = useRef<Record<string, string>>({});
  const flush = () => {
    const pending = drafts.current;
    if (!attemptId || Object.keys(pending).length === 0) return;
    drafts.current = {};
    updateDB((d) => { const t = d.attempts.find((x) => x.id === attemptId); if (t && t.status === "In Progress") Object.assign(t.responses, pending); });
  };
  const flushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draft = (qid: string, value: string) => {
    drafts.current[qid] = value;
    if (flushTimer.current) clearTimeout(flushTimer.current);
    flushTimer.current = setTimeout(flush, 600);
  };
  const deadline = assessment && attempt ? attemptDeadline(assessment, attempt) : 0;

  useEffect(() => {
    if (!attemptId) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [attemptId]);

  const finish = (auto: boolean) => {
    if (!attemptId) return;
    flush();
    updateDB((d) => submitAttempt(d, attemptId));
    toast.success(auto ? "Time is up. Your test was submitted automatically." : "Test submitted");
    void navigate({ to: assessment?.kind === "final" ? "/student/final-tests" : "/student/mock-tests", replace: true });
  };

  useEffect(() => {
    if (attemptId && deadline > 0 && now >= deadline) finish(true);
    // Runs on each clock tick; finish() is safe to call once per attempt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, deadline, attemptId]);

  if (!assessment || !attempt) {
    return (
      <EmptyState title="No test in progress" text="Start the test from the tests page. A submitted test cannot be reopened.">
        <Button asChild variant="brand"><Link to="/student/mock-tests">Go to tests</Link></Button>
      </EmptyState>
    );
  }

  const questions = attempt.order.map((qid) => assessment.questions.find((q) => q.id === qid)).filter((q) => q !== undefined);
  const q = questions[Math.min(index, questions.length - 1)];
  if (!q) return <EmptyState title="This test has no questions" />;
  const answer = attempt.responses[q.id];
  const answered = (a: Answer | undefined) => (Array.isArray(a) ? a.length > 0 : typeof a === "string" && a.trim() !== "");
  const save = (value: Answer) => {
    updateDB((d) => { const t = d.attempts.find((x) => x.id === attempt.id); if (t && t.status === "In Progress") t.responses[q.id] = value; });
  };
  const toggleReview = () => {
    updateDB((d) => { const t = d.attempts.find((x) => x.id === attempt.id); if (t) t.review = t.review.includes(q.id) ? t.review.filter((x) => x !== q.id) : [...t.review, q.id]; });
  };
  const left = deadline - now;
  const count = questions.filter((x) => answered(attempt.responses[x.id])).length;
  const picked = Array.isArray(answer) ? answer : [];

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="sticky top-16 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-3 shadow-card">
        <div className="min-w-0"><h1 className="truncate text-base font-semibold text-primary">{assessment.title}</h1><p className="text-xs text-muted-foreground">{count} of {questions.length} answered · attempt {attempt.attemptNo}</p></div>
        <div role="timer" aria-label="Time remaining" className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-lg font-bold tabular-nums ${left < 60_000 ? "bg-danger-soft text-destructive" : "bg-info-soft text-primary"}`}><Clock className="size-5" /> {clock(left)}</div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_16rem]">
        <section className="rounded-xl border bg-card p-4 shadow-card sm:p-6">
          <div className="flex items-center justify-between gap-2 text-sm"><span className="font-semibold text-brand-strong">Question {index + 1} of {questions.length}</span><span className="text-muted-foreground">{q.marks} marks</span></div>
          <p className="mt-3 whitespace-pre-line text-base font-medium">{q.text}</p>
          <div className="mt-4 space-y-2">
            {q.type === "short" ? (
              <Textarea aria-label="Your answer" rows={8} maxLength={5000} defaultValue={typeof answer === "string" ? answer : ""} key={q.id} onBlur={flush} onChange={(e) => draft(q.id, e.target.value)} placeholder="Type your answer here" />
            ) : q.options.map((o, oi) => {
              const on = picked.includes(oi);
              return (
                <label key={oi} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm ${on ? "border-brand bg-accent font-medium" : "hover:bg-muted"}`}>
                  {q.type === "multi" ? <Checkbox checked={on} onCheckedChange={(c) => save(c === true ? [...picked, oi] : picked.filter((x) => x !== oi))} /> : <input type="radio" name={q.id} checked={on} onChange={() => save([oi])} className="size-4 accent-[var(--brand)]" />}
                  <span className="font-semibold">{String.fromCharCode(65 + oi)}.</span> {o}
                </label>
              );
            })}
            {q.type === "multi" ? <p className="text-xs text-muted-foreground">Select every correct option.</p> : null}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <Button variant="outline" disabled={index === 0} onClick={() => setIndex(index - 1)}>Previous</Button>
            <Button variant="outline" onClick={toggleReview}><Flag className={attempt.review.includes(q.id) ? "fill-current text-brand-strong" : ""} /> {attempt.review.includes(q.id) ? "Unmark review" : "Mark for Review"}</Button>
            {answered(answer) && q.type !== "short" ? <Button variant="ghost" onClick={() => save([])}>Clear answer</Button> : null}
            <Button variant="brand" className="ml-auto" disabled={index >= questions.length - 1} onClick={() => { toast.success("Answer saved", { duration: 1200 }); setIndex(index + 1); }}>Save &amp; Next</Button>
          </div>
        </section>
        <aside className="space-y-3 rounded-xl border bg-card p-4 shadow-card">
          <h2 className="text-sm font-semibold">Questions</h2>
          <div className="grid grid-cols-6 gap-1.5 lg:grid-cols-5">
            {questions.map((x, i) => {
              const done = answered(attempt.responses[x.id]);
              const flagged = attempt.review.includes(x.id);
              return <button key={x.id} type="button" aria-label={`Question ${i + 1}${done ? ", answered" : ", not answered"}${flagged ? ", marked for review" : ""}`} aria-current={i === index} onClick={() => setIndex(i)} className={`aspect-square rounded-md text-xs font-semibold ${flagged ? "bg-brand text-brand-foreground" : done ? "bg-success text-white" : "bg-muted text-muted-foreground"} ${i === index ? "ring-2 ring-primary ring-offset-1" : ""}`}>{i + 1}</button>;
            })}
          </div>
          <ul className="space-y-1 text-xs text-muted-foreground">
            <li className="flex items-center gap-2"><span className="size-3 rounded-sm bg-success" /> Answered</li>
            <li className="flex items-center gap-2"><span className="size-3 rounded-sm bg-brand" /> Marked for review</li>
            <li className="flex items-center gap-2"><span className="size-3 rounded-sm bg-muted" /> Not answered</li>
          </ul>
          <Confirm trigger={<Button variant="brand" className="w-full">Submit Test</Button>} title="Submit your test?" text={`You have answered ${count} of ${questions.length} questions. After submitting you cannot change your answers.`} actionLabel="Submit test" onConfirm={() => finish(false)} />
        </aside>
      </div>
    </div>
  );
}
