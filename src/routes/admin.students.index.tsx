import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Eye, MoreHorizontal, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type Column } from "@/components/lms/DataTable";
import { F, FormDialog, N, S, type Field, type Values } from "@/components/lms/FormDialog";
import { ConfirmDialog, Initials, lookups, PageHeader, StatusBadge } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { addEnrollment, addPayment } from "@/lib/lms/actions";
import { finalFee, formatDate, nextCode, todayISO } from "@/lib/lms/logic";
import { logAudit, uid, updateDB, useDB, useSessionUser } from "@/lib/lms/store";
import type { AccountStatus, Student } from "@/lib/lms/types";
import { courseLabel, fullName, primaryEnrollment, studentFee } from "@/lib/lms/views";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/students/")({
  head: () => portalHead("Students"),
  component: StudentsPage,
});

const STATUS = ["Active", "Inactive", "Suspended"].map((s) => ({ value: s, label: s }));

function tempPassword() {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (b) => chars[b % chars.length] ?? "x").join("");
}

function StudentsPage() {
  const db = useDB();
  const me = useSessionUser();
  const actor = me?.name ?? "Admin";
  const L = lookups(db);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState<Student | null>(null);

  const personal: Field[] = [
    { name: "h1", label: "Student information", type: "heading" },
    { name: "code", label: "Student ID", readOnly: true, help: "Generated automatically" },
    { name: "photo", label: "Profile photo", type: "image" },
    { name: "firstName", label: "First name", required: true },
    { name: "lastName", label: "Last name", required: true },
    { name: "dob", label: "Date of birth", type: "date" },
    { name: "gender", label: "Gender", type: "select", options: ["Female", "Male", "Other"].map((g) => ({ value: g, label: g })) },
    { name: "mobile", label: "Mobile number", type: "tel", required: true },
    { name: "whatsapp", label: "WhatsApp number", type: "tel" },
    { name: "email", label: "Email address", type: "email", required: true },
    { name: "qualification", label: "Qualification" },
    { name: "college", label: "College name" },
    { name: "address", label: "Address", wide: true },
    { name: "city", label: "City" },
    { name: "state", label: "State" },
    { name: "pincode", label: "PIN code" },
  ];
  const enrollment: Field[] = [
    { name: "h2", label: "Enrollment information", type: "heading" },
    { name: "courseId", label: "Course", type: "select", options: L.courseOptions, emptyLabel: "Enroll later" },
    { name: "levelId", label: "Course level", type: "select", options: (v) => L.levelOptions(S(v, "courseId")), hidden: (v) => L.levelOptions(S(v, "courseId")).length === 0 },
    { name: "batchId", label: "Batch", type: "select", options: (v) => L.batchOptions(S(v, "courseId")), emptyLabel: "No batch yet", hidden: (v) => !S(v, "courseId") },
    { name: "admissionDate", label: "Admission date", type: "date", required: true },
    { name: "startDate", label: "Course start date", type: "date", hidden: (v) => !S(v, "courseId") },
    { name: "endDate", label: "Course end date", type: "date", hidden: (v) => !S(v, "courseId") },
    { name: "h3", label: "Fee information", type: "heading", hidden: (v) => !S(v, "courseId") },
    { name: "totalFee", label: "Total course fee (₹)", type: "number", hidden: (v) => !S(v, "courseId") },
    { name: "discount", label: "Discount (₹)", type: "number", hidden: (v) => !S(v, "courseId") },
    { name: "finalFee", label: "Final fee (₹)", readOnly: true, hidden: (v) => !S(v, "courseId") },
    { name: "initialPayment", label: "Initial payment (₹)", type: "number", hidden: (v) => !S(v, "courseId") },
    { name: "balance", label: "Remaining balance (₹)", readOnly: true, hidden: (v) => !S(v, "courseId") },
    { name: "paymentMode", label: "Payment mode", type: "select", options: db.settings.paymentModes.map((m) => ({ value: m, label: m })), hidden: (v) => N(v, "initialPayment") <= 0 },
    { name: "paymentPlan", label: "Payment plan", placeholder: "e.g. Two instalments", hidden: (v) => !S(v, "courseId") },
  ];
  const account: Field[] = [
    { name: "h4", label: "Account information", type: "heading" },
    { name: "username", label: "Username", required: true },
    { name: "password", label: "Temporary password", required: true, help: "The student must choose a new password at first login." },
    { name: "accountStatus", label: "Account status", type: "select", options: STATUS, required: true },
  ];

  const blank = (): Values => ({
    code: nextCode(db.settings.studentPrefix, db.students.map((s) => s.code)), photo: null, firstName: "", lastName: "", dob: "", gender: "", mobile: "", whatsapp: "", email: "",
    qualification: "", college: "", address: "", city: "", state: "", pincode: "", courseId: "", levelId: "", batchId: "", admissionDate: todayISO(), startDate: "", endDate: "",
    totalFee: 0, discount: 0, finalFee: 0, initialPayment: 0, balance: 0, paymentMode: db.settings.paymentModes[0] ?? "Cash", paymentPlan: "", username: "", password: tempPassword(), accountStatus: "Active",
  });
  const fromStudent = (s: Student): Values => ({ ...s, photo: s.photo ? { name: "Current photo", data: s.photo, size: 0 } : null });

  const onFieldChange = (v: Values, name: string): Values => {
    const next = { ...v };
    if (name === "courseId" || name === "levelId") {
      const c = L.course(S(v, "courseId"));
      if (name === "courseId") { next["levelId"] = c?.levels[0]?.id ?? ""; next["batchId"] = ""; }
      const lvl = c?.levels.find((l) => l.id === S(next, "levelId"));
      next["totalFee"] = lvl?.fee ?? c?.fee ?? 0;
    }
    if (name === "batchId") {
      const b = L.batch(S(v, "batchId"));
      if (b) { next["startDate"] = b.startDate; next["endDate"] = b.endDate; }
    }
    if (name === "email" && !editing) next["username"] = S(v, "email").split("@")[0] ?? "";
    const fin = finalFee(N(next, "totalFee"), N(next, "discount"));
    next["finalFee"] = fin;
    next["balance"] = Math.max(0, fin - N(next, "initialPayment"));
    return next;
  };

  const save = (v: Values): string | void => {
    const email = S(v, "email").trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) return "Enter a valid email address.";
    if (!/^[0-9+\s-]{10,15}$/.test(S(v, "mobile").trim())) return "Enter a valid mobile number.";
    const person = {
      firstName: S(v, "firstName").trim(), lastName: S(v, "lastName").trim(), photo: F(v, "photo")?.data ?? "", dob: S(v, "dob"), gender: S(v, "gender"), mobile: S(v, "mobile").trim(),
      whatsapp: S(v, "whatsapp").trim(), email, address: S(v, "address"), city: S(v, "city"), state: S(v, "state"), pincode: S(v, "pincode"), qualification: S(v, "qualification"), college: S(v, "college"),
    };
    if (editing) {
      if (db.users.some((u) => u.email.toLowerCase() === email && u.studentId !== editing.id)) return "Another account already uses this email.";
      const ok = updateDB((d) => {
        const s = d.students.find((x) => x.id === editing.id);
        if (!s) return;
        const was = s.accountStatus;
        Object.assign(s, person, { admissionDate: S(v, "admissionDate"), accountStatus: S(v, "accountStatus") as AccountStatus });
        const u = d.users.find((x) => x.studentId === s.id);
        if (u) { u.email = email; u.name = fullName(s); }
        if (was !== s.accountStatus) logAudit(d, actor, "Account status changed", `${s.code}: ${was} → ${s.accountStatus}`);
      });
      if (!ok) return "Could not save.";
      toast.success("Student updated");
      return;
    }
    const username = S(v, "username").trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === email)) return "An account already uses this email.";
    if (db.users.some((u) => u.username.toLowerCase() === username)) return "This username is already taken.";
    if (S(v, "password").length < 6) return "The temporary password needs at least 6 characters.";
    const courseId = S(v, "courseId");
    const fin = finalFee(N(v, "totalFee"), N(v, "discount"));
    if (courseId && N(v, "discount") > N(v, "totalFee")) return "Discount cannot be more than the total fee.";
    if (courseId && N(v, "initialPayment") > fin) return "Initial payment cannot be more than the final fee.";
    const ok = updateDB((d) => {
      const s: Student = { id: uid(), code: nextCode(d.settings.studentPrefix, d.students.map((x) => x.code)), ...person, admissionDate: S(v, "admissionDate"), accountStatus: S(v, "accountStatus") as AccountStatus };
      d.students.push(s);
      d.users.push({ id: uid(), role: "student", name: fullName(s), email, username, password: S(v, "password"), mustChangePassword: true, studentId: s.id });
      logAudit(d, actor, "Student added", `${s.code} ${fullName(s)}`);
      if (courseId) {
        const e = addEnrollment(d, { studentId: s.id, courseId, levelId: S(v, "levelId"), batchId: S(v, "batchId"), admissionDate: S(v, "admissionDate"), startDate: S(v, "startDate"), endDate: S(v, "endDate"), totalFee: N(v, "totalFee"), discount: N(v, "discount"), paymentPlan: S(v, "paymentPlan"), status: "Active" }, actor);
        if (N(v, "initialPayment") > 0) addPayment(d, { enrollmentId: e.id, amount: N(v, "initialPayment"), date: S(v, "admissionDate"), mode: S(v, "paymentMode"), reference: "", remarks: "Initial payment" }, actor);
      }
    });
    if (!ok) return "Could not save.";
    toast.success("Student added", { description: `Login: ${username} · Temporary password: ${S(v, "password")}`, duration: 15000 });
  };

  const setStatus = (s: Student, status: AccountStatus) => {
    updateDB((d) => {
      const x = d.students.find((y) => y.id === s.id);
      if (x) { x.accountStatus = status; logAudit(d, actor, "Account status changed", `${s.code}: ${s.accountStatus} → ${status}`); }
    });
    toast.success(`${fullName(s)} is now ${status.toLowerCase()}`);
  };
  const resetPassword = (s: Student) => {
    const pw = tempPassword();
    updateDB((d) => {
      const u = d.users.find((x) => x.studentId === s.id);
      if (u) { u.password = pw; u.mustChangePassword = true; logAudit(d, actor, "Password reset", s.code); }
    });
    toast.success(`Temporary password for ${fullName(s)}`, { description: pw, duration: 20000 });
  };
  const remove = (s: Student) => {
    updateDB((d) => {
      const enr = d.enrollments.filter((e) => e.studentId === s.id).map((e) => e.id);
      d.students = d.students.filter((x) => x.id !== s.id);
      d.users = d.users.filter((x) => x.studentId !== s.id);
      d.enrollments = d.enrollments.filter((e) => e.studentId !== s.id);
      d.payments = d.payments.filter((p) => !enr.includes(p.enrollmentId));
      d.submissions = d.submissions.filter((x) => x.studentId !== s.id);
      d.attempts = d.attempts.filter((x) => x.studentId !== s.id);
      for (const a of d.attendance) delete a.records[s.id];
      logAudit(d, actor, "Student deleted", `${s.code} ${fullName(s)}`);
    });
    toast.success("Student deleted");
  };

  const columns: Column<Student>[] = [
    { header: "Student ID", cell: (s) => <span className="whitespace-nowrap font-medium">{s.code}</span>, csv: (s) => s.code },
    { header: "Student Name", cell: (s) => (
      <Link to="/admin/students/$id" params={{ id: s.id }} className="flex items-center gap-2 font-medium text-primary hover:underline">
        <Initials name={fullName(s)} photo={s.photo} className="size-8" /> <span className="whitespace-nowrap">{fullName(s)}</span>
      </Link>
    ), csv: (s) => fullName(s) },
    { header: "Mobile", cell: (s) => s.mobile, csv: (s) => s.mobile },
    { header: "Email", cell: (s) => s.email, csv: (s) => s.email },
    { header: "Course", cell: (s) => { const e = primaryEnrollment(db, s.id); return e ? courseLabel(db, e.courseId, e.levelId) : "—"; }, csv: (s) => { const e = primaryEnrollment(db, s.id); return e ? courseLabel(db, e.courseId, e.levelId) : ""; } },
    { header: "Batch", cell: (s) => L.batchName(primaryEnrollment(db, s.id)?.batchId ?? ""), csv: (s) => L.batchName(primaryEnrollment(db, s.id)?.batchId ?? "") },
    { header: "Admission Date", cell: (s) => <span className="whitespace-nowrap">{formatDate(s.admissionDate)}</span>, csv: (s) => s.admissionDate },
    { header: "Fee Status", cell: (s) => { const f = studentFee(db, s.id).status; return f === "—" ? "—" : <StatusBadge status={f} />; }, csv: (s) => studentFee(db, s.id).status },
    { header: "Account", cell: (s) => <StatusBadge status={s.accountStatus} />, csv: (s) => s.accountStatus },
    { header: "Actions", className: "text-right", cell: (s) => (
      <div className="flex justify-end gap-1">
        <Button asChild variant="ghost" size="icon" aria-label={`View ${fullName(s)}`}><Link to="/admin/students/$id" params={{ id: s.id }}><Eye /></Link></Button>
        <Button variant="ghost" size="icon" aria-label={`Edit ${fullName(s)}`} onClick={() => { setEditing(s); setOpen(true); }}><Pencil /></Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`More actions for ${fullName(s)}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {s.accountStatus === "Active" ? <DropdownMenuItem onSelect={() => setStatus(s, "Inactive")}>Deactivate account</DropdownMenuItem> : <DropdownMenuItem onSelect={() => setStatus(s, "Active")}>Activate account</DropdownMenuItem>}
            {s.accountStatus !== "Suspended" ? <DropdownMenuItem onSelect={() => setStatus(s, "Suspended")}>Suspend account</DropdownMenuItem> : null}
            <DropdownMenuItem onSelect={() => resetPassword(s)}>Reset password</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive" onSelect={() => setDeleting(s)}>Delete student</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    ) },
  ];

  return (
    <div>
      <PageHeader title="Students" text="Add, review and manage every student record.">
        <Button variant="brand" onClick={() => { setEditing(null); setOpen(true); }}><Plus /> Add student</Button>
      </PageHeader>
      <DataTable
        rows={db.students}
        columns={columns}
        rowKey={(s) => s.id}
        search={(s) => `${fullName(s)} ${s.code} ${s.email} ${s.mobile}`}
        searchPlaceholder="Search by name, ID, email or mobile"
        exportName="students"
        emptyTitle="No students yet"
        emptyText="Add your first student to get started."
        filters={[
          { label: "Courses", options: L.courseOptions, match: (s, v) => db.enrollments.some((e) => e.studentId === s.id && e.courseId === v) },
          { label: "Batches", options: L.batchOptions(), match: (s, v) => db.enrollments.some((e) => e.studentId === s.id && e.batchId === v) },
          { label: "Fee status", options: ["Paid", "Partial", "Pending"].map((x) => ({ value: x, label: x })), match: (s, v) => studentFee(db, s.id).status === v },
          { label: "Account status", options: STATUS, match: (s, v) => s.accountStatus === v },
        ]}
      />
      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? `Edit ${fullName(editing)}` : "Add new student"}
        fields={editing ? [...personal, { name: "admissionDate", label: "Admission date", type: "date", required: true }, { name: "accountStatus", label: "Account status", type: "select", options: STATUS, required: true }] : [...personal, ...enrollment, ...account]}
        initial={editing ? fromStudent(editing) : blank()}
        onSubmit={save}
        onFieldChange={onFieldChange}
        submitLabel={editing ? "Save changes" : "Add student"}
      />
      <ConfirmDialog open={deleting !== null} onOpenChange={(o) => { if (!o) setDeleting(null); }} title="Delete this student?" text={`${deleting ? fullName(deleting) : ""} and all of their enrollments, payments, submissions and test attempts will be removed permanently. To keep the history, deactivate the account instead.`} onConfirm={() => { if (deleting) remove(deleting); setDeleting(null); }} />
    </div>
  );
}
