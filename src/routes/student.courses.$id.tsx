import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { MaterialViewer } from "@/components/lms/MaterialViewer";
import { courseProgress, MaterialCard, useStudent } from "@/components/lms/student";
import { EmptyState, KeyValue, PageHeader, Panel, StatusBadge } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { assignmentStatus, formatDate, formatDateTime, studentExamState, totalMarks } from "@/lib/lms/logic";
import type { Material } from "@/lib/lms/types";
import { courseLabel, resultRows } from "@/lib/lms/views";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/student/courses/$id")({
  head: () => portalHead("Course Details"),
  component: CourseDetails,
});

function CourseDetails() {
  const { id } = Route.useParams();
  const st = useStudent();
  const { db } = st;
  const [viewing, setViewing] = useState<Material | null>(null);
  const e = st.enrollments.find((x) => x.id === id);
  const course = db.courses.find((c) => c.id === e?.courseId);
  if (!e || !course) {
    return <EmptyState title="Course not available" text="You can only open courses from your own active enrollments."><Button asChild variant="brand"><Link to="/student/courses">My courses</Link></Button></EmptyState>;
  }
  const batch = db.batches.find((b) => b.id === e.batchId);
  const materials = st.materials.filter((m) => m.courseId === course.id);
  const assignments = st.assignments.filter((a) => a.courseId === course.id);
  const tests = st.assessments.filter((a) => a.courseId === course.id);
  const results = resultRows(db).filter((r) => r.studentId === st.studentId && r.courseId === course.id && r.published);
  const modules = [...new Set(materials.map((m) => m.module || "General"))];
  const now = new Date();
  const pct = courseProgress(e);
  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="sm"><Link to="/student/courses"><ArrowLeft /> My courses</Link></Button>
      <PageHeader title={courseLabel(db, e.courseId, e.levelId)} text={course.category} />
      <Tabs defaultValue="Overview">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-muted p-1">
          {["Overview", "Syllabus", "Modules", "Learning Materials", "Assignments", "Tests", "Results"].map((t) => <TabsTrigger key={t} value={t} className="text-xs sm:text-sm">{t}</TabsTrigger>)}
        </TabsList>
        <TabsContent value="Overview" className="space-y-4">
          <Panel>
            <p className="text-sm text-muted-foreground">{course.description || "No description added yet."}</p>
            <div className="my-4"><div className="mb-1 flex justify-between text-xs"><span className="text-muted-foreground">Course progress</span><span className="font-semibold">{pct}%</span></div><Progress value={pct} aria-label="Course progress" /></div>
            <KeyValue items={[["Batch", batch?.name ?? "Not assigned"], ["Trainer", db.trainers.find((t) => t.id === batch?.trainerId)?.name ?? "Not assigned"], ["Class timing", batch ? `${batch.classDays} · ${batch.classTime}` : ""], ["Start date", formatDate(e.startDate)], ["End date", formatDate(e.endDate)], ["Duration", course.levels.find((l) => l.id === e.levelId)?.duration ?? course.duration]]} />
          </Panel>
          {course.objectives ? <Panel title="Learning objectives"><p className="whitespace-pre-line text-sm">{course.objectives}</p></Panel> : null}
        </TabsContent>
        <TabsContent value="Syllabus">
          <Panel title="Syllabus">{course.syllabus ? <ul className="list-disc space-y-1.5 pl-5 text-sm">{course.syllabus.split("\n").filter(Boolean).map((l) => <li key={l}>{l}</li>)}</ul> : <p className="text-sm text-muted-foreground">The syllabus has not been added yet.</p>}</Panel>
        </TabsContent>
        <TabsContent value="Modules">
          {modules.length === 0 ? <EmptyState title="No modules yet" text="Modules appear as your trainer adds learning materials." /> : (
            <div className="space-y-3">{modules.map((mod) => <Panel key={mod} title={mod}><ul className="list-disc space-y-1 pl-5 text-sm">{materials.filter((m) => (m.module || "General") === mod).map((m) => <li key={m.id}>{m.title} <span className="text-xs text-muted-foreground">({m.type})</span></li>)}</ul></Panel>)}</div>
          )}
        </TabsContent>
        <TabsContent value="Learning Materials">
          {materials.length === 0 ? <EmptyState title="No materials yet" /> : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{materials.map((m) => <MaterialCard key={m.id} db={db} m={m} onView={setViewing} />)}</div>}
        </TabsContent>
        <TabsContent value="Assignments">
          {assignments.length === 0 ? <EmptyState title="No assignments yet" /> : (
            <ul className="space-y-2">{assignments.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-3 shadow-card">
                <div><p className="font-medium">{a.title}</p><p className="text-xs text-muted-foreground">Due {formatDate(a.dueDate)} · {a.maxMarks} marks</p></div>
                <div className="flex items-center gap-2"><StatusBadge status={assignmentStatus(a, st.submissions.find((s) => s.assignmentId === a.id), now)} /><Button asChild size="sm" variant="outline"><Link to="/student/assignments/$id" params={{ id: a.id }}>Open</Link></Button></div>
              </li>
            ))}</ul>
          )}
        </TabsContent>
        <TabsContent value="Tests">
          {tests.length === 0 ? <EmptyState title="No tests yet" /> : (
            <ul className="space-y-2">{tests.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-3 shadow-card">
                <div><p className="font-medium">{a.title}</p><p className="text-xs text-muted-foreground">{a.kind === "mock" ? "Mock test" : "Final exam"} · {totalMarks(a)} marks · opens {formatDateTime(a.startAt)}</p></div>
                <div className="flex items-center gap-2"><StatusBadge status={studentExamState(a, st.attempts, now).state} /><Button asChild size="sm" variant="outline"><Link to={a.kind === "mock" ? "/student/mock-tests" : "/student/final-tests"}>Go to tests</Link></Button></div>
              </li>
            ))}</ul>
          )}
        </TabsContent>
        <TabsContent value="Results">
          {results.length === 0 ? <EmptyState title="No published results yet" /> : (
            <ul className="space-y-2">{results.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-3 shadow-card">
                <div><p className="font-medium">{r.assessment}</p><p className="text-xs text-muted-foreground">{r.kind}</p></div>
                <p className="text-sm font-semibold">{r.obtained} / {r.total} · {r.percent}% · Grade {r.grade}</p>
              </li>
            ))}</ul>
          )}
        </TabsContent>
      </Tabs>
      <MaterialViewer material={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
