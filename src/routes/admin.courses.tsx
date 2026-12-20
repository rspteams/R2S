import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ListTree, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { CrudPage, opts } from "@/components/lms/CrudPage";
import { F, N, S } from "@/components/lms/FormDialog";
import { StatusBadge } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatINR } from "@/lib/lms/logic";
import { uid, updateDB, useDB } from "@/lib/lms/store";
import type { Course, CourseLevel } from "@/lib/lms/types";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/courses")({
  head: () => portalHead("Courses"),
  component: CoursesAdmin,
});

function LevelsDialog({ course, onClose }: { course: Course | null; onClose: () => void }) {
  const [levels, setLevels] = useState<CourseLevel[]>([]);
  useEffect(() => { if (course) setLevels(course.levels); }, [course]);
  const patch = (i: number, change: Partial<CourseLevel>) => setLevels((prev) => prev.map((l, j) => (j === i ? { ...l, ...change } : l)));
  return (
    <Dialog open={course !== null} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Levels of {course?.name}</DialogTitle>
          <DialogDescription>Each level has its own duration and fee, for example A1, A2, B1.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {levels.length === 0 ? <p className="text-sm text-muted-foreground">This course has no levels. Students enroll in the course directly.</p> : null}
          {levels.map((l, i) => (
            <div key={l.id} className="grid grid-cols-[1fr_1fr_6rem_auto] items-center gap-2">
              <Input aria-label="Level name" value={l.name} onChange={(e) => patch(i, { name: e.target.value })} placeholder="Level" />
              <Input aria-label="Duration" value={l.duration} onChange={(e) => patch(i, { duration: e.target.value })} placeholder="Duration" />
              <Input aria-label="Fee" type="number" min={0} value={l.fee} onChange={(e) => patch(i, { fee: Number(e.target.value) || 0 })} />
              <Button variant="ghost" size="icon" aria-label={`Remove level ${l.name}`} onClick={() => setLevels((prev) => prev.filter((_, j) => j !== i))}><Trash2 className="text-destructive" /></Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => setLevels((prev) => [...prev, { id: uid(), name: "", duration: "", fee: 0 }])}><Plus /> Add level</Button>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button variant="brand" onClick={() => {
            if (!course) return;
            if (levels.some((l) => !l.name.trim())) { toast.error("Every level needs a name."); return; }
            updateDB((d) => { const c = d.courses.find((x) => x.id === course.id); if (c) c.levels = levels; });
            toast.success("Levels saved");
            onClose();
          }}>Save levels</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CoursesAdmin() {
  const db = useDB();
  const [levelsFor, setLevelsFor] = useState<Course | null>(null);
  const count = (c: Course) => db.enrollments.filter((e) => e.courseId === c.id && e.status !== "Cancelled").length;
  return (
    <>
      <CrudPage<Course>
        title="Courses"
        text="Create courses and change fees, durations and descriptions at any time."
        noun="course"
        rows={db.courses}
        rowKey={(c) => c.id}
        rowName={(c) => c.name}
        exportName="courses"
        search={(c) => `${c.name} ${c.code} ${c.category}`}
        filters={[
          { label: "Categories", options: opts(db.settings.categories), match: (c, v) => c.category === v },
          { label: "Status", options: opts(["Active", "Inactive"]), match: (c, v) => c.status === v },
        ]}
        columns={[
          { header: "Code", cell: (c) => <span className="font-medium">{c.code}</span>, csv: (c) => c.code },
          { header: "Course", cell: (c) => (
            <div className="flex items-center gap-2.5">
              {c.thumbnail ? <img src={c.thumbnail} alt="" className="size-9 rounded-md object-cover" /> : <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary text-xs font-bold text-primary-foreground">{c.code.slice(0, 2)}</span>}
              <span className="min-w-40 font-medium">{c.name}</span>
            </div>
          ), csv: (c) => c.name },
          { header: "Category", cell: (c) => c.category, csv: (c) => c.category },
          { header: "Duration", cell: (c) => c.duration, csv: (c) => c.duration },
          { header: "Fee", cell: (c) => (c.levels.length ? `${c.levels.length} levels` : c.fee ? formatINR(c.fee) : "Not set"), csv: (c) => c.fee },
          { header: "Students", cell: count, csv: count },
          { header: "Status", cell: (c) => <StatusBadge status={c.status} />, csv: (c) => c.status },
        ]}
        fields={[
          { name: "name", label: "Course name", required: true },
          { name: "code", label: "Course code", required: true },
          { name: "category", label: "Category", type: "select", options: opts(db.settings.categories), required: true },
          { name: "status", label: "Status", type: "select", options: opts(["Active", "Inactive"]), required: true },
          { name: "duration", label: "Duration", placeholder: "e.g. 4 months" },
          { name: "fee", label: "Course fee (₹)", type: "number", help: "Used when the course has no levels." },
          { name: "thumbnail", label: "Course thumbnail", type: "image" },
          { name: "description", label: "Description", type: "textarea" },
          { name: "syllabus", label: "Syllabus", type: "textarea", help: "One topic per line." },
          { name: "objectives", label: "Learning objectives", type: "textarea" },
        ]}
        blank={() => ({ name: "", code: "", category: db.settings.categories[0] ?? "", status: "Active", duration: "", fee: 0, thumbnail: null, description: "", syllabus: "", objectives: "" })}
        toValues={(c) => ({ ...c, levels: null, thumbnail: c.thumbnail ? { name: "Current image", data: c.thumbnail, size: 0 } : null })}
        onSave={(v, existing) => {
          const code = S(v, "code").trim().toUpperCase();
          if (db.courses.some((c) => c.code.toUpperCase() === code && c.id !== existing?.id)) return "Another course already uses this code.";
          const data = { name: S(v, "name").trim(), code, category: S(v, "category"), status: S(v, "status") as Course["status"], duration: S(v, "duration"), fee: N(v, "fee"), thumbnail: F(v, "thumbnail")?.data ?? "", description: S(v, "description"), syllabus: S(v, "syllabus"), objectives: S(v, "objectives") };
          const ok = updateDB((d) => {
            const c = existing ? d.courses.find((x) => x.id === existing.id) : undefined;
            if (c) Object.assign(c, data);
            else d.courses.push({ id: uid(), levels: [], ...data });
          });
          return ok ? undefined : "Could not save.";
        }}
        onDelete={(c) => {
          if (db.enrollments.some((e) => e.courseId === c.id)) return "This course has enrollments. Set it to Inactive instead.";
          updateDB((d) => { d.courses = d.courses.filter((x) => x.id !== c.id); });
          return undefined;
        }}
        rowActions={(c) => <Button variant="ghost" size="icon" aria-label={`Levels of ${c.name}`} title="Levels and fees" onClick={() => setLevelsFor(c)}><ListTree /></Button>}
      />
      <LevelsDialog course={levelsFor} onClose={() => setLevelsFor(null)} />
    </>
  );
}
