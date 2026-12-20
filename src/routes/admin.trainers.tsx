import { createFileRoute } from "@tanstack/react-router";
import { CrudPage, opts } from "@/components/lms/CrudPage";
import { F, N, S } from "@/components/lms/FormDialog";
import { Initials, StatusBadge } from "@/components/lms/ui";
import { nextCode } from "@/lib/lms/logic";
import { uid, updateDB, useDB } from "@/lib/lms/store";
import type { Trainer } from "@/lib/lms/types";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/trainers")({
  head: () => portalHead("Trainers"),
  component: TrainersAdmin,
});

function TrainersAdmin() {
  const db = useDB();
  const batches = (t: Trainer) => db.batches.filter((b) => b.trainerId === t.id);
  const students = (t: Trainer) => db.enrollments.filter((e) => e.status === "Active" && batches(t).some((b) => b.id === e.batchId)).length;
  return (
    <CrudPage<Trainer>
      title="Trainers"
      text="Trainer profiles, availability and assigned batches. Assign a trainer to a batch from the Batches page."
      noun="trainer"
      rows={db.trainers}
      rowKey={(t) => t.id}
      rowName={(t) => t.name}
      exportName="trainers"
      search={(t) => `${t.name} ${t.code} ${t.email} ${t.specialization}`}
      filters={[{ label: "Status", options: opts(["Active", "Inactive"]), match: (t, v) => t.status === v }]}
      columns={[
        { header: "Trainer ID", cell: (t) => <span className="whitespace-nowrap font-medium">{t.code}</span>, csv: (t) => t.code },
        { header: "Name", cell: (t) => <span className="flex items-center gap-2 font-medium"><Initials name={t.name} photo={t.photo} className="size-8" /> <span className="whitespace-nowrap">{t.name}</span></span>, csv: (t) => t.name },
        { header: "Contact", cell: (t) => <span className="text-xs">{t.mobile}<br />{t.email}</span>, csv: (t) => `${t.mobile} ${t.email}` },
        { header: "Specialization", cell: (t) => t.specialization, csv: (t) => t.specialization },
        { header: "Experience", cell: (t) => `${t.experience} yrs`, csv: (t) => t.experience },
        { header: "Assigned Batches", cell: (t) => batches(t).map((b) => b.name).join(", ") || "—", csv: (t) => batches(t).map((b) => b.name).join("; ") },
        { header: "Students", cell: students, csv: students },
        { header: "Status", cell: (t) => <StatusBadge status={t.status} />, csv: (t) => t.status },
      ]}
      fields={[
        { name: "name", label: "Full name", required: true },
        { name: "photo", label: "Profile photo", type: "image" },
        { name: "email", label: "Email", type: "email", required: true },
        { name: "mobile", label: "Mobile number", type: "tel", required: true },
        { name: "qualification", label: "Qualification" },
        { name: "specialization", label: "Specialization" },
        { name: "experience", label: "Experience (years)", type: "number" },
        { name: "availability", label: "Availability", placeholder: "e.g. Mon–Fri, evenings" },
        { name: "status", label: "Account status", type: "select", options: opts(["Active", "Inactive"]), required: true },
      ]}
      blank={() => ({ name: "", photo: null, email: "", mobile: "", qualification: "", specialization: "", experience: 0, availability: "", status: "Active" })}
      toValues={(t) => ({ ...t, photo: t.photo ? { name: "Current photo", data: t.photo, size: 0 } : null })}
      onSave={(v, existing) => {
        const data = { name: S(v, "name").trim(), photo: F(v, "photo")?.data ?? "", email: S(v, "email").trim(), mobile: S(v, "mobile").trim(), qualification: S(v, "qualification"), specialization: S(v, "specialization"), experience: N(v, "experience"), availability: S(v, "availability"), status: S(v, "status") as Trainer["status"] };
        const ok = updateDB((d) => {
          const t = existing ? d.trainers.find((x) => x.id === existing.id) : undefined;
          if (t) Object.assign(t, data);
          else d.trainers.push({ id: uid(), code: nextCode("R2S-TRN-", d.trainers.map((x) => x.code)), ...data });
        });
        return ok ? undefined : "Could not save.";
      }}
      onDelete={(t) => {
        if (batches(t).length > 0) return "This trainer is assigned to a batch. Reassign the batch first.";
        updateDB((d) => { d.trainers = d.trainers.filter((x) => x.id !== t.id); });
        return undefined;
      }}
    />
  );
}
