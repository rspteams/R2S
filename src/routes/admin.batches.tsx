import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Users } from "lucide-react";
import { toast } from "sonner";
import { CrudPage, opts } from "@/components/lms/CrudPage";
import { N, S } from "@/components/lms/FormDialog";
import { lookups, Sel, StatusBadge } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDate, nextCode } from "@/lib/lms/logic";
import { uid, updateDB, useDB } from "@/lib/lms/store";
import type { Batch } from "@/lib/lms/types";
import { courseLabel, fullName } from "@/lib/lms/views";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/batches")({
  head: () => portalHead("Batches"),
  component: BatchesAdmin,
});

const STATUSES = ["Upcoming", "Active", "Completed", "Cancelled"] as const;

function BatchesAdmin() {
  const db = useDB();
  const L = lookups(db);
  const [viewId, setViewId] = useState<string | null>(null);
  const viewing = db.batches.find((b) => b.id === viewId) ?? null;
  const members = (b: Batch) => db.enrollments.filter((e) => e.batchId === b.id && e.status !== "Cancelled");
  const transfer = (enrollmentId: string, to: string) => {
    updateDB((d) => {
      const e = d.enrollments.find((x) => x.id === enrollmentId);
      const target = d.batches.find((b) => b.id === to);
      if (!e || !target) return;
      e.history.push({ at: new Date().toISOString(), note: `Transferred from ${d.batches.find((b) => b.id === e.batchId)?.name ?? "no batch"} to ${target.name}` });
      e.batchId = to;
    });
    toast.success("Student transferred");
  };
  return (
    <>
      <CrudPage<Batch>
        title="Batches"
        text="Group students, assign trainers and set class timings."
        noun="batch"
        rows={db.batches}
        rowKey={(b) => b.id}
        rowName={(b) => b.name}
        exportName="batches"
        search={(b) => `${b.name} ${b.code} ${L.courseName(b.courseId)}`}
        filters={[
          { label: "Courses", options: L.courseOptions, match: (b, v) => b.courseId === v },
          { label: "Status", options: opts(STATUSES), match: (b, v) => b.status === v },
        ]}
        columns={[
          { header: "Batch ID", cell: (b) => <span className="whitespace-nowrap font-medium">{b.code}</span>, csv: (b) => b.code },
          { header: "Batch", cell: (b) => <span className="font-medium">{b.name}</span>, csv: (b) => b.name },
          { header: "Course", cell: (b) => courseLabel(db, b.courseId, b.levelId), csv: (b) => courseLabel(db, b.courseId, b.levelId) },
          { header: "Trainer", cell: (b) => L.trainerName(b.trainerId), csv: (b) => L.trainerName(b.trainerId) },
          { header: "Dates", cell: (b) => <span className="whitespace-nowrap">{formatDate(b.startDate)} – {formatDate(b.endDate)}</span>, csv: (b) => `${b.startDate} to ${b.endDate}` },
          { header: "Timing", cell: (b) => <span className="whitespace-nowrap">{b.classDays} · {b.classTime}</span>, csv: (b) => `${b.classDays} ${b.classTime}` },
          { header: "Students", cell: (b) => `${members(b).length} / ${b.maxStudents}`, csv: (b) => members(b).length },
          { header: "Status", cell: (b) => <StatusBadge status={b.status} />, csv: (b) => b.status },
        ]}
        fields={[
          { name: "name", label: "Batch name", required: true, wide: true },
          { name: "courseId", label: "Course", type: "select", options: L.courseOptions, required: true },
          { name: "levelId", label: "Course level", type: "select", options: (v) => L.levelOptions(S(v, "courseId")), hidden: (v) => L.levelOptions(S(v, "courseId")).length === 0 },
          { name: "trainerId", label: "Trainer", type: "select", options: L.trainerOptions, emptyLabel: "Not assigned" },
          { name: "status", label: "Batch status", type: "select", options: opts(STATUSES), required: true },
          { name: "startDate", label: "Start date", type: "date", required: true },
          { name: "endDate", label: "End date", type: "date", required: true },
          { name: "classTime", label: "Class timing", placeholder: "e.g. 9:00 AM – 11:00 AM" },
          { name: "classDays", label: "Class days", placeholder: "e.g. Mon–Sat" },
          { name: "maxStudents", label: "Maximum students", type: "number", required: true },
        ]}
        blank={() => ({ name: "", courseId: "", levelId: "", trainerId: "", status: "Upcoming", startDate: "", endDate: "", classTime: "", classDays: "", maxStudents: 30 })}
        toValues={(b) => ({ ...b })}
        onFieldChange={(v, name) => (name === "courseId" ? { ...v, levelId: L.levelOptions(S(v, "courseId"))[0]?.value ?? "" } : v)}
        onSave={(v, existing) => {
          if (S(v, "endDate") < S(v, "startDate")) return "End date cannot be before the start date.";
          if (N(v, "maxStudents") < 1) return "Maximum students must be at least 1.";
          const data = { name: S(v, "name").trim(), courseId: S(v, "courseId"), levelId: S(v, "levelId"), trainerId: S(v, "trainerId"), status: S(v, "status") as Batch["status"], startDate: S(v, "startDate"), endDate: S(v, "endDate"), classTime: S(v, "classTime"), classDays: S(v, "classDays"), maxStudents: N(v, "maxStudents") };
          const ok = updateDB((d) => {
            const b = existing ? d.batches.find((x) => x.id === existing.id) : undefined;
            if (b) Object.assign(b, data);
            else d.batches.push({ id: uid(), code: nextCode("R2S-BAT-", d.batches.map((x) => x.code)), ...data });
          });
          return ok ? undefined : "Could not save.";
        }}
        onDelete={(b) => {
          if (members(b).length > 0) return "This batch has students. Transfer them or mark the batch Completed instead.";
          updateDB((d) => { d.batches = d.batches.filter((x) => x.id !== b.id); });
          return undefined;
        }}
        rowActions={(b) => <Button variant="ghost" size="icon" aria-label={`Students in ${b.name}`} title="Students and timetable" onClick={() => setViewId(b.id)}><Users /></Button>}
      />
      <Dialog open={viewing !== null} onOpenChange={(o) => { if (!o) setViewId(null); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{viewing?.name}</DialogTitle>
            <DialogDescription>
              Timetable: {viewing?.classDays || "days not set"} · {viewing?.classTime || "time not set"} · {formatDate(viewing?.startDate ?? "")} to {formatDate(viewing?.endDate ?? "")}
            </DialogDescription>
          </DialogHeader>
          {viewing && members(viewing).length === 0 ? <p className="text-sm text-muted-foreground">No students yet. Enroll students from the <Link to="/admin/enrollments" className="font-medium text-primary underline">Enrollments</Link> page.</p> : null}
          <ul className="divide-y">
            {viewing ? members(viewing).map((e) => {
              const s = L.student(e.studentId);
              const others = db.batches.filter((b) => b.id !== viewing.id && b.courseId === viewing.courseId).map((b) => ({ value: b.id, label: b.name }));
              return (
                <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{fullName(s)}</p>
                    <p className="truncate text-xs text-muted-foreground">{s?.code} · {e.status}</p>
                  </div>
                  {others.length > 0 ? <Sel value="" onChange={(v) => transfer(e.id, v)} options={others} placeholder="Transfer to…" className="w-44" /> : <span className="text-xs text-muted-foreground">No other batch for this course</span>}
                </li>
              );
            }) : null}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
