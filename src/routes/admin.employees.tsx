import { createFileRoute } from "@tanstack/react-router";
import { CrudPage, opts } from "@/components/lms/CrudPage";
import { F, N, S } from "@/components/lms/FormDialog";
import { Initials, StatusBadge } from "@/components/lms/ui";
import { formatDate, formatINR, nextCode } from "@/lib/lms/logic";
import { uid, updateDB, useDB } from "@/lib/lms/store";
import type { Employee } from "@/lib/lms/types";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/employees")({
  head: () => portalHead("Employees"),
  component: EmployeesAdmin,
});

const STATUSES = ["Active", "On Leave", "Resigned"] as const;

function EmployeesAdmin() {
  const db = useDB();
  return (
    <CrudPage<Employee>
      title="Employees"
      text="Office staff records, kept separately from trainers."
      noun="employee"
      rows={db.employees}
      rowKey={(e) => e.id}
      rowName={(e) => e.name}
      exportName="employees"
      search={(e) => `${e.name} ${e.code} ${e.department} ${e.designation}`}
      filters={[{ label: "Status", options: opts(STATUSES), match: (e, v) => e.status === v }]}
      columns={[
        { header: "Employee ID", cell: (e) => <span className="whitespace-nowrap font-medium">{e.code}</span>, csv: (e) => e.code },
        { header: "Name", cell: (e) => <span className="flex items-center gap-2 font-medium"><Initials name={e.name} photo={e.photo} className="size-8" /> <span className="whitespace-nowrap">{e.name}</span></span>, csv: (e) => e.name },
        { header: "Department", cell: (e) => e.department, csv: (e) => e.department },
        { header: "Designation", cell: (e) => e.designation, csv: (e) => e.designation },
        { header: "Contact", cell: (e) => <span className="text-xs">{e.mobile}<br />{e.email}</span>, csv: (e) => `${e.mobile} ${e.email}` },
        { header: "Joining Date", cell: (e) => formatDate(e.joiningDate), csv: (e) => e.joiningDate },
        { header: "Salary", cell: (e) => (e.salary ? formatINR(e.salary) : "—"), csv: (e) => e.salary },
        { header: "Status", cell: (e) => <StatusBadge status={e.status} />, csv: (e) => e.status },
      ]}
      fields={[
        { name: "name", label: "Employee name", required: true },
        { name: "photo", label: "Profile photo", type: "image" },
        { name: "department", label: "Department", required: true },
        { name: "designation", label: "Designation", required: true },
        { name: "email", label: "Email", type: "email" },
        { name: "mobile", label: "Mobile number", type: "tel", required: true },
        { name: "joiningDate", label: "Joining date", type: "date" },
        { name: "salary", label: "Salary (₹, optional)", type: "number" },
        { name: "status", label: "Employment status", type: "select", options: opts(STATUSES), required: true },
      ]}
      blank={() => ({ name: "", photo: null, department: "", designation: "", email: "", mobile: "", joiningDate: "", salary: 0, status: "Active" })}
      toValues={(e) => ({ ...e, photo: e.photo ? { name: "Current photo", data: e.photo, size: 0 } : null })}
      onSave={(v, existing) => {
        const data = { name: S(v, "name").trim(), photo: F(v, "photo")?.data ?? "", department: S(v, "department"), designation: S(v, "designation"), email: S(v, "email").trim(), mobile: S(v, "mobile").trim(), joiningDate: S(v, "joiningDate"), salary: N(v, "salary"), status: S(v, "status") as Employee["status"] };
        const ok = updateDB((d) => {
          const e = existing ? d.employees.find((x) => x.id === existing.id) : undefined;
          if (e) Object.assign(e, data);
          else d.employees.push({ id: uid(), code: nextCode("R2S-EMP-", d.employees.map((x) => x.code)), ...data });
        });
        return ok ? undefined : "Could not save.";
      }}
      onDelete={(e) => { updateDB((d) => { d.employees = d.employees.filter((x) => x.id !== e.id); }); return undefined; }}
    />
  );
}
