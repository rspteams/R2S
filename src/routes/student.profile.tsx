import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { useStudent } from "@/components/lms/student";
import { FilePicker, Initials, KeyValue, PageHeader, Panel, StatusBadge } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate } from "@/lib/lms/logic";
import { updateDB } from "@/lib/lms/store";
import { courseLabel, fullName } from "@/lib/lms/views";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/student/profile")({
  head: () => portalHead("My Profile"),
  component: StudentProfile,
});

function StudentProfile() {
  const { db, student, allEnrollments } = useStudent();
  const [form, setForm] = useState({ mobile: student?.mobile ?? "", whatsapp: student?.whatsapp ?? "", address: student?.address ?? "", city: student?.city ?? "", state: student?.state ?? "", pincode: student?.pincode ?? "" });
  if (!student) return null;
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!/^[0-9+\s-]{10,15}$/.test(form.mobile.trim())) { toast.error("Enter a valid mobile number."); return; }
    if (updateDB((d) => { const s = d.students.find((x) => x.id === student.id); if (s) Object.assign(s, { mobile: form.mobile.trim(), whatsapp: form.whatsapp.trim(), address: form.address.trim(), city: form.city.trim(), state: form.state.trim(), pincode: form.pincode.trim() }); })) toast.success("Profile updated");
  };
  const field = (k: keyof typeof form, label: string, type = "text") => (
    <div className="space-y-1.5"><Label htmlFor={`p-${k}`}>{label}</Label><Input id={`p-${k}`} type={type} maxLength={200} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></div>
  );
  return (
    <div className="space-y-4">
      <PageHeader title="My Profile" text="Your personal and academic details." />
      <Panel>
        <div className="flex flex-wrap items-center gap-4">
          <Initials name={fullName(student)} photo={student.photo} className="size-20 text-xl" />
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold">{fullName(student)}</p>
            <p className="text-sm text-muted-foreground">{student.code} · {student.email}</p>
          </div>
          <FilePicker files={[]} accept="image/*" label="Change photo" onChange={(f) => { const data = f[0]?.data; if (data && updateDB((d) => { const s = d.students.find((x) => x.id === student.id); if (s) s.photo = data; })) toast.success("Photo updated"); }} />
        </div>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Personal information">
          <KeyValue items={[["Student ID", student.code], ["Full name", fullName(student)], ["Date of birth", formatDate(student.dob)], ["Gender", student.gender], ["Email", student.email], ["Qualification", student.qualification]]} />
          <form onSubmit={save} className="mt-5 grid gap-4 border-t pt-4 sm:grid-cols-2">
            <p className="text-sm font-semibold sm:col-span-2">Details you can update</p>
            {field("mobile", "Mobile number", "tel")}
            {field("whatsapp", "WhatsApp number", "tel")}
            <div className="sm:col-span-2">{field("address", "Address")}</div>
            {field("city", "City")}
            {field("state", "State")}
            {field("pincode", "PIN code")}
            <div className="sm:col-span-2"><Button type="submit" variant="brand">Save changes</Button></div>
          </form>
        </Panel>
        <Panel title="Academic information">
          {allEnrollments.length === 0 ? <p className="text-sm text-muted-foreground">You are not enrolled in a course yet.</p> : (
            <ul className="space-y-4">
              {allEnrollments.map((e) => {
                const batch = db.batches.find((b) => b.id === e.batchId);
                return (
                  <li key={e.id} className="rounded-lg border p-3">
                    <div className="mb-2 flex items-center justify-between gap-2"><p className="font-semibold text-primary">{courseLabel(db, e.courseId, e.levelId)}</p><StatusBadge status={e.status} /></div>
                    <KeyValue items={[["Batch", batch?.name ?? "Not assigned"], ["Trainer", db.trainers.find((t) => t.id === batch?.trainerId)?.name ?? "Not assigned"], ["Admission date", formatDate(e.admissionDate)]]} />
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-4 text-xs text-muted-foreground">Course, batch, fee and enrollment details can only be changed by the office.</p>
        </Panel>
      </div>
    </div>
  );
}
