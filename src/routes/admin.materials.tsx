import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { CrudPage, opts } from "@/components/lms/CrudPage";
import { F, S } from "@/components/lms/FormDialog";
import { FileLink, lookups, StatusBadge } from "@/components/lms/ui";
import { formatDate, todayISO } from "@/lib/lms/logic";
import { uid, updateDB, useDB } from "@/lib/lms/store";
import type { Material } from "@/lib/lms/types";
import { courseLabel } from "@/lib/lms/views";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/materials")({
  head: () => portalHead("Course Materials"),
  component: MaterialsAdmin,
});

const TYPES = ["PDF Notes", "Word Document", "PowerPoint", "Video", "Image", "ZIP File", "External Link"];
const VIS = [{ value: "Course", label: "All enrolled students in the course" }, { value: "Batch", label: "Selected batch only" }, { value: "Draft", label: "Draft / unpublished" }];
const needsLink = (t: string) => t === "External Link" || t === "Video";

function MaterialsAdmin() {
  const db = useDB();
  const L = lookups(db);
  return (
    <CrudPage<Material>
      title="Course Materials"
      text="Upload notes and share links. Files are kept in this browser, so each file can be up to 1 MB; use a link for videos and large files."
      noun="material"
      rows={db.materials}
      rowKey={(m) => m.id}
      rowName={(m) => m.title}
      exportName="materials"
      search={(m) => `${m.title} ${m.subject} ${m.module}`}
      filters={[
        { label: "Courses", options: L.courseOptions, match: (m, v) => m.courseId === v },
        { label: "Types", options: opts(TYPES), match: (m, v) => m.type === v },
      ]}
      columns={[
        { header: "Title", cell: (m) => <span className="font-medium">{m.title}</span>, csv: (m) => m.title },
        { header: "Course", cell: (m) => courseLabel(db, m.courseId, m.levelId), csv: (m) => courseLabel(db, m.courseId, m.levelId) },
        { header: "Subject / Module", cell: (m) => [m.subject, m.module].filter(Boolean).join(" · ") || "—", csv: (m) => `${m.subject} ${m.module}` },
        { header: "Type", cell: (m) => m.type, csv: (m) => m.type },
        { header: "File / Link", cell: (m) => (m.file ? <FileLink file={m.file} /> : m.link ? <a href={m.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline"><ExternalLink className="size-3.5" /> Open link</a> : "—") },
        { header: "Visible to", cell: (m) => (m.visibility === "Draft" ? <StatusBadge status="Draft" /> : m.visibility === "Batch" ? L.batchName(m.batchId) : "Whole course"), csv: (m) => m.visibility },
        { header: "Publish Date", cell: (m) => <span className="whitespace-nowrap">{formatDate(m.publishDate)}</span>, csv: (m) => m.publishDate },
      ]}
      fields={[
        { name: "title", label: "Material title", required: true, wide: true },
        { name: "courseId", label: "Course", type: "select", options: L.courseOptions, required: true },
        { name: "levelId", label: "Course level", type: "select", options: (v) => L.levelOptions(S(v, "courseId")), emptyLabel: "All levels", hidden: (v) => L.levelOptions(S(v, "courseId")).length === 0 },
        { name: "subject", label: "Subject" },
        { name: "module", label: "Module" },
        { name: "type", label: "Material type", type: "select", options: opts(TYPES), required: true },
        { name: "visibility", label: "Visibility", type: "select", options: VIS, required: true },
        { name: "batchId", label: "Batch", type: "select", options: (v) => L.batchOptions(S(v, "courseId")), hidden: (v) => S(v, "visibility") !== "Batch" },
        { name: "publishDate", label: "Publish date", type: "date", required: true },
        { name: "link", label: "Link (URL)", placeholder: "https://", wide: true, hidden: (v) => !needsLink(S(v, "type")), help: "Paste a YouTube, Google Drive or other link." },
        { name: "file", label: "Upload file", type: "file", hidden: (v) => S(v, "type") === "External Link" },
        { name: "description", label: "Description", type: "textarea" },
      ]}
      blank={() => ({ title: "", courseId: "", levelId: "", subject: "", module: "", type: "PDF Notes", visibility: "Course", batchId: "", publishDate: todayISO(), link: "", file: null, description: "" })}
      toValues={(m) => ({ ...m })}
      onSave={(v, existing) => {
        const type = S(v, "type");
        const link = S(v, "link").trim();
        const file = type === "External Link" ? null : F(v, "file");
        if (link && !/^https?:\/\//i.test(link)) return "The link must start with http:// or https://";
        if (type === "External Link" && !link) return "Add the link.";
        if (!file && !link) return "Upload a file or add a link.";
        if (S(v, "visibility") === "Batch" && !S(v, "batchId")) return "Choose the batch.";
        const data = { title: S(v, "title").trim(), courseId: S(v, "courseId"), levelId: S(v, "levelId"), subject: S(v, "subject"), module: S(v, "module"), type, visibility: S(v, "visibility") as Material["visibility"], batchId: S(v, "visibility") === "Batch" ? S(v, "batchId") : "", publishDate: S(v, "publishDate"), link: needsLink(type) ? link : "", file, description: S(v, "description") };
        const ok = updateDB((d) => {
          const m = existing ? d.materials.find((x) => x.id === existing.id) : undefined;
          if (m) Object.assign(m, data);
          else d.materials.push({ id: uid(), ...data });
        });
        return ok ? undefined : "Could not save. The file may be too large for this browser's storage.";
      }}
      onDelete={(m) => { updateDB((d) => { d.materials = d.materials.filter((x) => x.id !== m.id); }); return undefined; }}
    />
  );
}
