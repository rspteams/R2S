import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useStudent } from "@/components/lms/student";
import { PageHeader, Panel, StatCard } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { attendanceFor } from "@/lib/lms/logic";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/student/attendance")({
  head: () => portalHead("My Attendance"),
  component: StudentAttendance,
});

const TONE: Record<string, string> = { Present: "bg-success text-white", Late: "bg-brand text-brand-foreground", Absent: "bg-destructive text-destructive-foreground" };

function StudentAttendance() {
  const { sessions, studentId } = useStudent();
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const a = attendanceFor(studentId, sessions);
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const days = new Date(year, month + 1, 0).getDate();
  const offset = cursor.getDay();
  const key = (d: number) => `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const statusOn = (d: number) => sessions.find((s) => s.date === key(d))?.records[studentId];
  return (
    <div className="space-y-4">
      <PageHeader title="My Attendance" text="Your class attendance record." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Total classes" value={a.total} />
        <StatCard label="Attended" value={a.present + a.late} tone="green" />
        <StatCard label="Absent" value={a.absent} tone="red" />
        <StatCard label="Late entries" value={a.late} tone="orange" />
        <StatCard label="Attendance" value={`${a.percent}%`} />
      </div>
      <Panel title={cursor.toLocaleDateString("en-IN", { month: "long", year: "numeric" })} action={
        <div className="flex gap-1">
          <Button variant="outline" size="icon" aria-label="Previous month" onClick={() => setCursor(new Date(year, month - 1, 1))}><ChevronLeft /></Button>
          <Button variant="outline" size="icon" aria-label="Next month" onClick={() => setCursor(new Date(year, month + 1, 1))}><ChevronRight /></Button>
        </div>
      }>
        <div className="grid grid-cols-7 gap-1 text-center text-xs sm:gap-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d} className="py-1 font-semibold text-muted-foreground">{d}</div>)}
          {Array.from({ length: offset }, (_, i) => <div key={`e${i}`} />)}
          {Array.from({ length: days }, (_, i) => {
            const rec = statusOn(i + 1);
            return (
              <div key={i} title={rec ? `${rec.status}${rec.remarks ? ` – ${rec.remarks}` : ""}` : undefined} className={`flex aspect-square flex-col items-center justify-center rounded-lg text-sm font-medium ${rec ? TONE[rec.status] : "bg-muted text-muted-foreground"}`}>
                {i + 1}
                {rec ? <span className="hidden text-[10px] font-normal sm:block">{rec.status}</span> : null}
              </div>
            );
          })}
        </div>
        <ul className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
          <li className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-success" /> Present</li>
          <li className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-brand" /> Late</li>
          <li className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-destructive" /> Absent</li>
          <li className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-muted" /> No class marked</li>
        </ul>
      </Panel>
    </div>
  );
}
