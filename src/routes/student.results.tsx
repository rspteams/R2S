import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { DataTable } from "@/components/lms/DataTable";
import { useStudent } from "@/components/lms/student";
import { PageHeader, StatusBadge } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate, markQuestion } from "@/lib/lms/logic";
import { resultRows, type ResultRow } from "@/lib/lms/views";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/student/results")({
  head: () => portalHead("My Results"),
  component: StudentResults,
});

const KINDS = ["Assignment", "Mock Test", "Final Test"] as const;

function StudentResults() {
  const st = useStudent();
  const [detail, setDetail] = useState<ResultRow | null>(null);
  // Only published results are ever shown to a student.
  const rows = resultRows(st.db).filter((r) => r.studentId === st.studentId && r.published);
  const attempt = detail && detail.kind !== "Assignment" ? st.attempts.find((t) => t.id === detail.id) : undefined;
  const assessment = attempt ? st.db.assessments.find((a) => a.id === attempt.assessmentId) : undefined;
  return (
    <div>
      <PageHeader title="My Results" text="Results appear here once they are published." />
      <Tabs defaultValue="Assignment">
        <TabsList>{KINDS.map((k) => <TabsTrigger key={k} value={k}>{k} Results</TabsTrigger>)}</TabsList>
        {KINDS.map((k) => (
          <TabsContent key={k} value={k}>
            <DataTable
              rows={rows.filter((r) => r.kind === k)}
              rowKey={(r) => r.id}
              emptyTitle={`No published ${k.toLowerCase()} results yet`}
              columns={[
                { header: "Assessment", cell: (r) => <span className="font-medium">{r.assessment}</span> },
                { header: "Course", cell: (r) => r.course },
                { header: "Subject", cell: (r) => r.subject || "—" },
                { header: "Total", cell: (r) => r.total },
                { header: "Obtained", cell: (r) => r.obtained },
                { header: "%", cell: (r) => `${r.percent}%` },
                { header: "Grade", cell: (r) => r.grade },
                { header: "Result", cell: (r) => <StatusBadge status={r.status} /> },
                { header: "Published", cell: (r) => <span className="whitespace-nowrap">{formatDate(r.date)}</span> },
                { header: "Details", className: "text-right", cell: (r) => <Button size="sm" variant="outline" onClick={() => setDetail(r)}>View</Button> },
              ]}
            />
          </TabsContent>
        ))}
      </Tabs>
      <Dialog open={detail !== null} onOpenChange={(o) => { if (!o) setDetail(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader><DialogTitle>{detail?.assessment}</DialogTitle><DialogDescription>{detail?.kind} · {detail?.course}</DialogDescription></DialogHeader>
          {detail ? (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted p-3 text-center">
                <div><p className="text-xs text-muted-foreground">Score</p><p className="text-lg font-bold text-primary">{detail.obtained} / {detail.total}</p></div>
                <div><p className="text-xs text-muted-foreground">Percentage</p><p className="text-lg font-bold text-primary">{detail.percent}%</p></div>
                <div><p className="text-xs text-muted-foreground">Grade</p><p className="text-lg font-bold text-primary">{detail.grade}</p></div>
              </div>
              <p><span className="font-semibold">Performance summary: </span>{detail.percent >= 80 ? "Excellent work. Keep it up." : detail.percent >= 60 ? "Good effort. Review the questions you missed." : detail.percent >= 50 ? "You passed the halfway mark. More practice will help." : "This needs more practice. Revisit the course materials and ask your trainer for help."}</p>
              {detail.feedback ? <div className="rounded-md border-l-4 border-brand bg-accent p-3"><p className="font-semibold">Trainer feedback</p><p className="whitespace-pre-line">{detail.feedback}</p></div> : null}
              {attempt && assessment ? (
                <ol className="space-y-2">
                  {assessment.questions.map((q, i) => {
                    const ans = attempt.responses[q.id];
                    const got = markQuestion(q, ans, assessment.negativeMarks, attempt.manualMarks[q.id]);
                    return (
                      <li key={q.id} className="rounded-md border p-3">
                        <p className="font-medium">{i + 1}. {q.text}</p>
                        {q.type === "short" ? <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{typeof ans === "string" && ans ? ans : "No answer given."}</p> : (
                          <>
                            <p className="mt-1">Your answer: {Array.isArray(ans) && ans.length ? ans.map((x) => q.options[x] ?? "?").join(", ") : "Not answered"}</p>
                            <p className="text-success">Correct answer: {q.correct.map((x) => q.options[x] ?? "?").join(", ")}</p>
                          </>
                        )}
                        {q.explanation ? <p className="mt-1 text-xs text-muted-foreground">{q.explanation}</p> : null}
                        <p className={`mt-1 text-xs font-semibold ${got > 0 ? "text-success" : "text-destructive"}`}>{got} / {q.marks} marks</p>
                      </li>
                    );
                  })}
                </ol>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
