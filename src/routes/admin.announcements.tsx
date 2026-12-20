import { createFileRoute } from "@tanstack/react-router";
import { CrudPage, opts } from "@/components/lms/CrudPage";
import { F, S } from "@/components/lms/FormDialog";
import { lookups, StatusBadge } from "@/components/lms/ui";
import { formatDate, todayISO } from "@/lib/lms/logic";
import { uid, updateDB, useDB } from "@/lib/lms/store";
import type { Announcement } from "@/lib/lms/types";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/announcements")({
  head: () => portalHead("Announcements"),
  component: AnnouncementsAdmin,
});

const TARGETS = [{ value: "All", label: "All students" }, { value: "Course", label: "A selected course" }, { value: "Batch", label: "A selected batch" }, { value: "Student", label: "An individual student" }];

function AnnouncementsAdmin() {
  const db = useDB();
  const L = lookups(db);
  const audience = (a: Announcement) => (a.target === "All" ? "All students" : a.target === "Course" ? L.courseName(a.courseId) : a.target === "Batch" ? L.batchName(a.batchId) : L.studentName(a.studentId));
  return (
    <CrudPage<Announcement>
      title="Announcements"
      text="Publish notices that appear in the student portal."
      noun="announcement"
      rows={db.announcements}
      rowKey={(a) => a.id}
      rowName={(a) => a.title}
      exportName="announcements"
      search={(a) => `${a.title} ${a.description}`}
      filters={[{ label: "Status", options: opts(["Draft", "Published"]), match: (a, v) => a.status === v }]}
      columns={[
        { header: "Title", cell: (a) => <span className="font-medium">{a.title}</span>, csv: (a) => a.title },
        { header: "Audience", cell: audience, csv: audience },
        { header: "Publish Date", cell: (a) => <span className="whitespace-nowrap">{formatDate(a.publishDate)}</span>, csv: (a) => a.publishDate },
        { header: "Expiry Date", cell: (a) => <span className="whitespace-nowrap">{formatDate(a.expiryDate)}</span>, csv: (a) => a.expiryDate },
        { header: "Read by", cell: (a) => a.readBy.length, csv: (a) => a.readBy.length },
        { header: "Status", cell: (a) => <StatusBadge status={a.status} />, csv: (a) => a.status },
      ]}
      fields={[
        { name: "title", label: "Title", required: true, wide: true },
        { name: "description", label: "Description", type: "textarea", required: true },
        { name: "target", label: "Target audience", type: "select", options: TARGETS, required: true },
        { name: "courseId", label: "Course", type: "select", options: L.courseOptions, hidden: (v) => S(v, "target") !== "Course" },
        { name: "batchId", label: "Batch", type: "select", options: L.batchOptions(), hidden: (v) => S(v, "target") !== "Batch" },
        { name: "studentId", label: "Student", type: "select", options: L.studentOptions, hidden: (v) => S(v, "target") !== "Student" },
        { name: "publishDate", label: "Publish date", type: "date", required: true },
        { name: "expiryDate", label: "Expiry date", type: "date" },
        { name: "status", label: "Status", type: "select", options: opts(["Draft", "Published"]), required: true },
        { name: "attachment", label: "Attachment", type: "file" },
      ]}
      blank={() => ({ title: "", description: "", target: "All", courseId: "", batchId: "", studentId: "", publishDate: todayISO(), expiryDate: "", status: "Published", attachment: null })}
      toValues={(a) => ({ ...a, readBy: null })}
      onSave={(v, existing) => {
        const target = S(v, "target") as Announcement["target"];
        if (target === "Course" && !S(v, "courseId")) return "Choose the course.";
        if (target === "Batch" && !S(v, "batchId")) return "Choose the batch.";
        if (target === "Student" && !S(v, "studentId")) return "Choose the student.";
        if (S(v, "expiryDate") && S(v, "expiryDate") < S(v, "publishDate")) return "The expiry date cannot be before the publish date.";
        const data = { title: S(v, "title").trim(), description: S(v, "description").trim(), target, courseId: target === "Course" ? S(v, "courseId") : "", batchId: target === "Batch" ? S(v, "batchId") : "", studentId: target === "Student" ? S(v, "studentId") : "", publishDate: S(v, "publishDate"), expiryDate: S(v, "expiryDate"), status: S(v, "status") as Announcement["status"], attachment: F(v, "attachment") };
        const ok = updateDB((d) => {
          const a = existing ? d.announcements.find((x) => x.id === existing.id) : undefined;
          if (a) Object.assign(a, data);
          else d.announcements.push({ id: uid(), readBy: [], ...data });
        });
        return ok ? undefined : "Could not save.";
      }}
      onDelete={(a) => { updateDB((d) => { d.announcements = d.announcements.filter((x) => x.id !== a.id); }); return undefined; }}
    />
  );
}
