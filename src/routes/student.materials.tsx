import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { MaterialViewer } from "@/components/lms/MaterialViewer";
import { MaterialCard, useStudent } from "@/components/lms/student";
import { EmptyState, PageHeader, Sel } from "@/components/lms/ui";
import { Input } from "@/components/ui/input";
import type { Material } from "@/lib/lms/types";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/student/materials")({
  head: () => portalHead("Course Materials"),
  component: StudentMaterials,
});

const uniq = (list: string[]) => [...new Set(list.filter(Boolean))].map((x) => ({ value: x, label: x }));

function StudentMaterials() {
  const { db, materials } = useStudent();
  const [q, setQ] = useState("");
  const [course, setCourse] = useState("");
  const [subject, setSubject] = useState("");
  const [module, setModule] = useState("");
  const [type, setType] = useState("");
  const [from, setFrom] = useState("");
  const [viewing, setViewing] = useState<Material | null>(null);
  const shown = materials
    .filter((m) => (!q.trim() || `${m.title} ${m.description}`.toLowerCase().includes(q.trim().toLowerCase())) && (!course || m.courseId === course) && (!subject || m.subject === subject) && (!module || m.module === module) && (!type || m.type === type) && (!from || m.publishDate >= from))
    .sort((a, b) => (a.publishDate < b.publishDate ? 1 : -1));
  return (
    <div className="space-y-4">
      <PageHeader title="Course Materials" text="Notes, documents and videos shared for your courses." />
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-1"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Search materials" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="bg-card pl-9" /></div>
        <Sel value={course} onChange={setCourse} options={uniq(materials.map((m) => m.courseId)).map((o) => ({ value: o.value, label: db.courses.find((c) => c.id === o.value)?.name ?? "" }))} emptyLabel="All courses" placeholder="Course" />
        <Sel value={subject} onChange={setSubject} options={uniq(materials.map((m) => m.subject))} emptyLabel="All subjects" placeholder="Subject" />
        <Sel value={module} onChange={setModule} options={uniq(materials.map((m) => m.module))} emptyLabel="All modules" placeholder="Module" />
        <Sel value={type} onChange={setType} options={uniq(materials.map((m) => m.type))} emptyLabel="All types" placeholder="Type" />
        <Input aria-label="Published from date" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="bg-card" />
      </div>
      {shown.length === 0 ? <EmptyState title={materials.length === 0 ? "No materials yet" : "No matching materials"} text={materials.length === 0 ? "Materials appear here when your trainer publishes them." : "Try clearing the filters."} /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{shown.map((m) => <MaterialCard key={m.id} db={db} m={m} onView={setViewing} />)}</div>
      )}
      <MaterialViewer material={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
