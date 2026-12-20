import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { activeEnrollments, announcementVisible, assessmentVisible, assignmentVisible, formatDate, materialVisible, todayISO } from "@/lib/lms/logic";
import { useDB, useSessionUser } from "@/lib/lms/store";
import type { DB, Enrollment, Material } from "@/lib/lms/types";
import { courseLabel } from "@/lib/lms/views";
import { FileLink } from "./ui";

/** Everything the signed-in student is allowed to see. */
export function useStudent() {
  const db = useDB();
  const user = useSessionUser();
  const studentId = user?.studentId ?? "";
  const student = db.students.find((s) => s.id === studentId);
  const enrollments = activeEnrollments(db, studentId);
  const today = todayISO();
  return {
    db,
    user,
    studentId,
    student,
    enrollments,
    allEnrollments: db.enrollments.filter((e) => e.studentId === studentId && e.status !== "Cancelled"),
    materials: db.materials.filter((m) => materialVisible(m, enrollments, today)),
    assignments: db.assignments.filter((a) => assignmentVisible(a, enrollments)),
    assessments: db.assessments.filter((a) => assessmentVisible(a, enrollments)),
    attempts: db.attempts.filter((t) => t.studentId === studentId),
    submissions: db.submissions.filter((s) => s.studentId === studentId),
    announcements: db.announcements.filter((a) => announcementVisible(a, studentId, enrollments, today)).sort((a, b) => (a.publishDate < b.publishDate ? 1 : -1)),
    sessions: db.attendance.filter((a) => enrollments.some((e) => e.batchId === a.batchId)),
  };
}

/** Share of the course period that has passed, 0–100. */
export function courseProgress(e: Enrollment, now: Date = new Date()): number {
  if (e.status === "Completed") return 100;
  const start = new Date(e.startDate).getTime();
  const end = new Date(e.endDate).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0;
  return Math.round(Math.min(1, Math.max(0, (now.getTime() - start) / (end - start))) * 100);
}

export function CourseCard({ db, e }: { db: DB; e: Enrollment }) {
  const course = db.courses.find((c) => c.id === e.courseId);
  const batch = db.batches.find((b) => b.id === e.batchId);
  const trainer = db.trainers.find((t) => t.id === batch?.trainerId);
  const pct = courseProgress(e);
  return (
    <article className="overflow-hidden rounded-xl border bg-card shadow-card">
      {course?.thumbnail ? <img src={course.thumbnail} alt="" className="h-32 w-full object-cover" /> : (
        <div className="flex h-24 items-end bg-hero p-4"><span className="rounded-md bg-brand px-2 py-0.5 text-xs font-bold text-brand-foreground">{course?.code}</span></div>
      )}
      <div className="space-y-3 p-4">
        <h3 className="text-lg font-semibold text-primary">{courseLabel(db, e.courseId, e.levelId)}</h3>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div><dt className="text-xs text-muted-foreground">Batch</dt><dd className="font-medium">{batch?.name ?? "Not assigned"}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Trainer</dt><dd className="font-medium">{trainer?.name ?? "Not assigned"}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Start date</dt><dd className="font-medium">{formatDate(e.startDate)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">End date</dt><dd className="font-medium">{formatDate(e.endDate)}</dd></div>
        </dl>
        <div>
          <div className="mb-1 flex justify-between text-xs"><span className="text-muted-foreground">Course progress</span><span className="font-semibold">{pct}%</span></div>
          <Progress value={pct} aria-label="Course progress" />
        </div>
        <Button asChild variant="brand" className="w-full"><Link to="/student/courses/$id" params={{ id: e.id }}>Continue Learning</Link></Button>
      </div>
    </article>
  );
}

export function MaterialCard({ db, m, onView }: { db: DB; m: Material; onView: (m: Material) => void }) {
  const viewable = m.file !== null && (m.file.data.startsWith("data:application/pdf") || m.file.data.startsWith("data:image/") || m.file.data.startsWith("data:video/"));
  const youtube = /youtu\.?be/.test(m.link);
  return (
    <article className="flex flex-col rounded-xl border bg-card p-4 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-semibold text-brand-strong">{m.type}</span>
        <span className="text-xs text-muted-foreground">{formatDate(m.publishDate)}</span>
      </div>
      <h3 className="mt-2 font-semibold text-foreground">{m.title}</h3>
      <p className="text-xs text-muted-foreground">{[courseLabel(db, m.courseId, m.levelId), m.subject, m.module].filter(Boolean).join(" · ")}</p>
      {m.description ? <p className="mt-2 flex-1 text-sm text-muted-foreground">{m.description}</p> : <div className="flex-1" />}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {viewable || youtube ? <Button size="sm" variant="brand" onClick={() => onView(m)}>View</Button> : null}
        {m.file ? <FileLink file={m.file} /> : null}
        {m.link ? <Button asChild size="sm" variant="outline"><a href={m.link} target="_blank" rel="noreferrer"><ExternalLink /> Open link</a></Button> : null}
      </div>
    </article>
  );
}

export function youtubeEmbed(url: string): string | null {
  const m = /(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/.exec(url);
  return m?.[1] ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}
