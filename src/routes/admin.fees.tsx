import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, IndianRupee, PieChart, Plus, Wallet } from "lucide-react";
import { toast } from "sonner";
import { DataTable } from "@/components/lms/DataTable";
import { FormDialog, N, S, type Values } from "@/components/lms/FormDialog";
import { ReceiptDialog } from "@/components/lms/Receipt";
import { lookups, PageHeader, StatCard, StatusBadge } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { addPayment } from "@/lib/lms/actions";
import { formatINR, todayISO } from "@/lib/lms/logic";
import { updateDB, useDB, useSessionUser } from "@/lib/lms/store";
import type { Payment } from "@/lib/lms/types";
import { enrollmentRows } from "@/lib/lms/views";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/fees")({
  head: () => portalHead("Fees & Payments"),
  component: FeesAdmin,
});

function FeesAdmin() {
  const db = useDB();
  const L = lookups(db);
  const actor = useSessionUser()?.name ?? "Admin";
  const rows = enrollmentRows(db).filter((r) => r.e.status !== "Cancelled");
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState<{ studentId: string; enrollmentId: string }>({ studentId: "", enrollmentId: "" });
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const today = todayISO();
  const sum = (f: (r: (typeof rows)[number]) => number) => rows.reduce((s, r) => s + f(r), 0);
  const overdue = rows.filter((r) => r.fee.balance > 0 && r.e.endDate !== "" && r.e.endDate < today).length;
  const enrollmentOptions = (studentId: string) => rows.filter((r) => r.e.studentId === studentId).map((r) => ({ value: r.id, label: `${r.course} · balance ${formatINR(r.fee.balance)}` }));
  const balanceOf = (id: string) => rows.find((r) => r.id === id)?.fee;

  const initial: Values = { studentId: preset.studentId, enrollmentId: preset.enrollmentId, finalFee: balanceOf(preset.enrollmentId)?.final ?? 0, balance: balanceOf(preset.enrollmentId)?.balance ?? 0, amount: "", date: today, mode: db.settings.paymentModes[0] ?? "Cash", reference: "", remarks: "" };

  return (
    <div className="space-y-5">
      <PageHeader title="Fees & Payments" text="Record payments received and track outstanding balances.">
        <Button variant="brand" onClick={() => { setPreset({ studentId: "", enrollmentId: "" }); setOpen(true); }}><Plus /> Record payment</Button>
      </PageHeader>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Total Course Fees" value={formatINR(sum((r) => r.fee.final))} icon={<IndianRupee />} />
        <StatCard label="Total Amount Collected" value={formatINR(sum((r) => r.fee.paid))} icon={<Wallet />} tone="green" />
        <StatCard label="Total Outstanding" value={formatINR(sum((r) => r.fee.balance))} icon={<AlertTriangle />} tone="red" />
        <StatCard label="Partial Payments" value={rows.filter((r) => r.fee.status === "Partial").length} icon={<PieChart />} tone="orange" />
        <StatCard label="Fully Paid Students" value={rows.filter((r) => r.fee.status === "Paid").length} icon={<CheckCircle2 />} tone="green" />
        <StatCard label="Overdue Payments" value={overdue} hint="Balance due after the course end date" icon={<AlertTriangle />} tone="red" />
      </div>
      <DataTable
        rows={rows}
        rowKey={(r) => r.id}
        search={(r) => `${r.studentName} ${r.studentCode} ${r.course}`}
        searchPlaceholder="Search by student"
        exportName="fee-status"
        emptyTitle="No enrollments yet"
        emptyText="Fees appear here once a student is enrolled in a course."
        filters={[
          { label: "Courses", options: L.courseOptions, match: (r, v) => r.e.courseId === v },
          { label: "Fee status", options: ["Paid", "Partial", "Pending"].map((x) => ({ value: x, label: x })), match: (r, v) => r.fee.status === v },
        ]}
        columns={[
          { header: "Student ID", cell: (r) => <span className="whitespace-nowrap font-medium">{r.studentCode}</span>, csv: (r) => r.studentCode },
          { header: "Student Name", cell: (r) => r.studentName, csv: (r) => r.studentName },
          { header: "Course", cell: (r) => r.course, csv: (r) => r.course },
          { header: "Total Fee", cell: (r) => formatINR(r.fee.total), csv: (r) => r.fee.total },
          { header: "Discount", cell: (r) => formatINR(r.fee.discount), csv: (r) => r.fee.discount },
          { header: "Final Fee", cell: (r) => formatINR(r.fee.final), csv: (r) => r.fee.final },
          { header: "Paid", cell: (r) => formatINR(r.fee.paid), csv: (r) => r.fee.paid },
          { header: "Balance", cell: (r) => <span className={r.fee.balance > 0 ? "font-semibold text-destructive" : ""}>{formatINR(r.fee.balance)}</span>, csv: (r) => r.fee.balance },
          { header: "Status", cell: (r) => <StatusBadge status={r.fee.status} />, csv: (r) => r.fee.status },
          { header: "Action", className: "text-right", cell: (r) => (
            <Button size="sm" variant="outline" disabled={r.fee.balance <= 0} onClick={() => { setPreset({ studentId: r.e.studentId, enrollmentId: r.id }); setOpen(true); }}>Add payment</Button>
          ) },
        ]}
      />
      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="Record payment"
        description="For payments received in cash, UPI, bank transfer or card. The receipt number is created automatically."
        submitLabel="Save payment"
        initial={initial}
        fields={[
          { name: "studentId", label: "Student", type: "select", options: L.studentOptions.filter((o) => rows.some((r) => r.e.studentId === o.value)), required: true, wide: true },
          { name: "enrollmentId", label: "Enrollment", type: "select", options: (v) => enrollmentOptions(S(v, "studentId")), required: true, wide: true },
          { name: "finalFee", label: "Final course fee (₹)", readOnly: true },
          { name: "balance", label: "Outstanding balance (₹)", readOnly: true },
          { name: "amount", label: "Payment amount (₹)", type: "number", required: true },
          { name: "date", label: "Payment date", type: "date", required: true },
          { name: "mode", label: "Payment mode", type: "select", options: db.settings.paymentModes.map((m) => ({ value: m, label: m })), required: true },
          { name: "reference", label: "Transaction reference" },
          { name: "remarks", label: "Remarks", type: "textarea" },
        ]}
        onFieldChange={(v, name) => {
          const next = { ...v };
          if (name === "studentId") next["enrollmentId"] = enrollmentOptions(S(v, "studentId"))[0]?.value ?? "";
          if (name === "studentId" || name === "enrollmentId") {
            const f = balanceOf(S(next, "enrollmentId"));
            next["finalFee"] = f?.final ?? 0;
            next["balance"] = f?.balance ?? 0;
          }
          return next;
        }}
        onSubmit={(v) => {
          let result: string | Payment = "Could not save.";
          const ok = updateDB((d) => {
            result = addPayment(d, { enrollmentId: S(v, "enrollmentId"), amount: N(v, "amount"), date: S(v, "date"), mode: S(v, "mode"), reference: S(v, "reference").trim(), remarks: S(v, "remarks").trim() }, actor);
          });
          if (typeof result === "string") return result;
          if (!ok) return "Could not save.";
          toast.success("Payment recorded");
          setReceipt(result);
          return undefined;
        }}
      />
      <ReceiptDialog db={db} payment={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}
