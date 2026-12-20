import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { DataTable } from "@/components/lms/DataTable";
import { EmptyState, lookups, PageHeader, Panel, Sel } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { attendanceFor, todayISO } from "@/lib/lms/logic";
import { uid, updateDB, useDB } from "@/lib/lms/store";
import type { AttendanceStatus } from "@/lib/lms/types";
import { fullName } from "@/lib/lms/views";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/attendance")({
  head: () => portalHead("Attendance"),
  component: AttendanceAdmin,
});

const OPTIONS: AttendanceStatus[] = ["Present", "Absent", "Late"];
type Rec = { status: AttendanceStatus; remarks: string };

function AttendanceAdmin() {
  const db = useDB();
  const L = lookups(db);
  const [courseId, setCourseId] = useState("");
  const [batchId, setBatchId] = useState("");
  const [date, setDate] = useState(todayISO());
  const [month, setMonth] = useState(todayISO().slice(0, 7));
  const [topic, setTopic] = useState("");
  const [records, setRecords] = useState<Record<string, Rec>>({});

  const students = db.enrollments.filter((e) => e.batchId === batchId && e.status === "Active").map((e) => db.students.find((s) => s.id === e.studentId)).filter((s) => s !== undefined);
  const existing = db.attendance.find((a) => a.batchId === batchId && a.date === date);

  useEffect(() => {
    setTopic(existing?.topic ?? "");
    setRecords(existing?.records ?? {});
    // Load the saved sheet whenever the batch or date changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [batchId, date, existing?.id]);

  const get = (id: string): Rec => records[id] ?? { status: "Present", remarks: "" };
  const save = () => {
    const out: Record<string, Rec> = {};
    for (const s of students) out[s.id] = get(s.id);
    const ok = updateDB((d) => {
      const x = d.attendance.find((a) => a.batchId === batchId && a.date === date);
      if (x) { x.topic = topic.trim(); x.records = out; }
      else d.attendance.push({ id: uid(), batchId, date, topic: topic.trim(), records: out });
    });
    if (ok) toast.success("Attendance saved");
  };
  const monthly = db.attendance.filter((a) => a.batchId === batchId && a.date.startsWith(month));

  return (
    <div className="space-y-4">
      <PageHeader title="Attendance" text="Choose a batch and date, then mark each student." />
      <Panel>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1"><Label htmlFor="att-course">Course</Label><Sel id="att-course" value={courseId} onChange={(v) => { setCourseId(v); setBatchId(""); }} options={L.courseOptions} emptyLabel="All courses" /></div>
          <div className="space-y-1"><Label htmlFor="att-batch">Batch</Label><Sel id="att-batch" value={batchId} onChange={setBatchId} options={L.batchOptions(courseId || undefined)} placeholder="Select a batch" /></div>
          <div className="space-y-1"><Label htmlFor="att-date">Date</Label><Input id="att-date" type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} /></div>
          <div className="space-y-1"><Label htmlFor="att-topic">Topic covered</Label><Input id="att-topic" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Optional" /></div>
        </div>
      </Panel>

      {!batchId ? <EmptyState title="Select a batch" text="The student list appears here." /> : students.length === 0 ? <EmptyState title="No active students in this batch" text="Enroll students in this batch first." /> : (
        <Panel title={`${existing ? "Edit" : "Mark"} attendance · ${students.length} students`} action={<Button size="sm" variant="outline" onClick={() => setRecords(Object.fromEntries(students.map((s) => [s.id, { status: "Present" as const, remarks: get(s.id).remarks }])))}>Mark all present</Button>}>
          <ul className="divide-y">
            {students.map((s) => (
              <li key={s.id} className="grid gap-2 py-3 md:grid-cols-[minmax(0,1fr)_auto_14rem] md:items-center">
                <div className="min-w-0"><p className="truncate text-sm font-medium">{fullName(s)}</p><p className="text-xs text-muted-foreground">{s.code}</p></div>
                <div role="radiogroup" aria-label={`Attendance for ${fullName(s)}`} className="flex gap-1">
                  {OPTIONS.map((o) => {
                    const on = get(s.id).status === o;
                    const tone = o === "Present" ? "bg-success text-white" : o === "Absent" ? "bg-destructive text-destructive-foreground" : "bg-brand text-brand-foreground";
                    return <button key={o} type="button" role="radio" aria-checked={on} onClick={() => setRecords((r) => ({ ...r, [s.id]: { ...get(s.id), status: o } }))} className={`rounded-md border px-3 py-1.5 text-xs font-semibold ${on ? `${tone} border-transparent` : "bg-card text-muted-foreground"}`}>{o}</button>;
                  })}
                </div>
                <Input aria-label={`Remarks for ${fullName(s)}`} placeholder="Remarks" value={get(s.id).remarks} onChange={(e) => setRecords((r) => ({ ...r, [s.id]: { ...get(s.id), remarks: e.target.value } }))} />
              </li>
            ))}
          </ul>
          <Button variant="brand" className="mt-3" onClick={save}>Save attendance</Button>
        </Panel>
      )}

      {batchId ? (
        <Panel title="Monthly attendance" action={<Input aria-label="Month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-40" />}>
          <DataTable
            rows={students}
            rowKey={(s) => s.id}
            exportName={`attendance-${L.batchName(batchId)}-${month}`}
            emptyTitle="No students"
            columns={[
              { header: "Student ID", cell: (s) => s.code, csv: (s) => s.code },
              { header: "Student", cell: (s) => fullName(s), csv: (s) => fullName(s) },
              { header: "Classes Held", cell: (s) => attendanceFor(s.id, monthly).total, csv: (s) => attendanceFor(s.id, monthly).total },
              { header: "Present", cell: (s) => attendanceFor(s.id, monthly).present, csv: (s) => attendanceFor(s.id, monthly).present },
              { header: "Late", cell: (s) => attendanceFor(s.id, monthly).late, csv: (s) => attendanceFor(s.id, monthly).late },
              { header: "Absent", cell: (s) => attendanceFor(s.id, monthly).absent, csv: (s) => attendanceFor(s.id, monthly).absent },
              { header: "Attendance %", cell: (s) => `${attendanceFor(s.id, monthly).percent}%`, csv: (s) => attendanceFor(s.id, monthly).percent },
            ]}
          />
        </Panel>
      ) : null}
    </div>
  );
}
