import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { History, Pencil, Receipt } from "lucide-react";
import { toast } from "sonner";
import { DataTable } from "@/components/lms/DataTable";
import { FormDialog, N, S } from "@/components/lms/FormDialog";
import { ReceiptDialog } from "@/components/lms/Receipt";
import { PageHeader } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { feeSummary, formatDate, formatDateTime, formatINR, paymentError } from "@/lib/lms/logic";
import { logAudit, updateDB, useDB, useSessionUser } from "@/lib/lms/store";
import type { Payment } from "@/lib/lms/types";
import { courseLabel, fullName } from "@/lib/lms/views";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/payments")({
  head: () => portalHead("Payment History"),
  component: PaymentsAdmin,
});

function PaymentsAdmin() {
  const db = useDB();
  const actor = useSessionUser()?.name ?? "Admin";
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const [editing, setEditing] = useState<Payment | null>(null);
  const [history, setHistory] = useState<Payment | null>(null);
  const info = (p: Payment) => {
    const e = db.enrollments.find((x) => x.id === p.enrollmentId);
    const s = db.students.find((x) => x.id === e?.studentId);
    return { name: fullName(s), code: s?.code ?? "—", course: e ? courseLabel(db, e.courseId, e.levelId) : "—" };
  };
  const rows = db.payments.filter((p) => (!from || p.date >= from) && (!to || p.date <= to)).sort((a, b) => (a.date < b.date ? 1 : -1));
  const total = rows.reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-4">
      <PageHeader title="Payment History" text="Every payment recorded, with receipts and an edit history.">
        <Button asChild variant="brand"><Link to="/admin/fees">Record payment</Link></Button>
      </PageHeader>
      <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-3 shadow-card">
        <div className="space-y-1"><Label htmlFor="pay-from">From</Label><Input id="pay-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" /></div>
        <div className="space-y-1"><Label htmlFor="pay-to">To</Label><Input id="pay-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" /></div>
        {from || to ? <Button variant="ghost" size="sm" onClick={() => { setFrom(""); setTo(""); }}>Clear dates</Button> : null}
        <p className="ml-auto text-sm">{rows.length} payments · <span className="font-semibold">{formatINR(total)}</span></p>
      </div>
      <DataTable
        rows={rows}
        rowKey={(p) => p.id}
        search={(p) => `${info(p).name} ${info(p).code} ${p.receiptNo} ${p.reference}`}
        searchPlaceholder="Search by student or receipt"
        exportName="payments"
        emptyTitle="No payments recorded"
        filters={[{ label: "Modes", options: db.settings.paymentModes.map((m) => ({ value: m, label: m })), match: (p, v) => p.mode === v }]}
        columns={[
          { header: "Date", cell: (p) => <span className="whitespace-nowrap">{formatDate(p.date)}</span>, csv: (p) => p.date },
          { header: "Receipt No.", cell: (p) => <span className="font-medium">{p.receiptNo}</span>, csv: (p) => p.receiptNo },
          { header: "Student", cell: (p) => <span>{info(p).name}<br /><span className="text-xs text-muted-foreground">{info(p).code}</span></span>, csv: (p) => `${info(p).name} (${info(p).code})` },
          { header: "Course", cell: (p) => info(p).course, csv: (p) => info(p).course },
          { header: "Mode", cell: (p) => p.mode, csv: (p) => p.mode },
          { header: "Reference", cell: (p) => p.reference || "—", csv: (p) => p.reference },
          { header: "Amount", cell: (p) => <span className="font-semibold">{formatINR(p.amount)}</span>, csv: (p) => p.amount },
          { header: "Actions", className: "text-right", cell: (p) => (
            <div className="flex justify-end gap-1">
              <Button variant="ghost" size="icon" aria-label={`Receipt ${p.receiptNo}`} title="Receipt" onClick={() => setReceipt(p)}><Receipt /></Button>
              <Button variant="ghost" size="icon" aria-label={`Edit ${p.receiptNo}`} title="Edit" onClick={() => setEditing(p)}><Pencil /></Button>
              {p.edits.length > 0 ? <Button variant="ghost" size="icon" aria-label={`Edit history of ${p.receiptNo}`} title="Edit history" onClick={() => setHistory(p)}><History /></Button> : null}
            </div>
          ) },
        ]}
      />
      <ReceiptDialog db={db} payment={receipt} onClose={() => setReceipt(null)} />
      <FormDialog
        open={editing !== null}
        onOpenChange={(o) => { if (!o) setEditing(null); }}
        title={`Edit payment ${editing?.receiptNo ?? ""}`}
        description="Corrections are kept in the payment's edit history. A reason is required."
        initial={editing ? { amount: editing.amount, date: editing.date, mode: editing.mode, reference: editing.reference, remarks: editing.remarks, reason: "" } : {}}
        fields={[
          { name: "amount", label: "Payment amount (₹)", type: "number", required: true },
          { name: "date", label: "Payment date", type: "date", required: true },
          { name: "mode", label: "Payment mode", type: "select", options: db.settings.paymentModes.map((m) => ({ value: m, label: m })), required: true },
          { name: "reference", label: "Transaction reference" },
          { name: "remarks", label: "Remarks", type: "textarea" },
          { name: "reason", label: "Reason for this correction", required: true, wide: true },
        ]}
        onSubmit={(v) => {
          if (!editing) return undefined;
          const e = db.enrollments.find((x) => x.id === editing.enrollmentId);
          if (!e) return "The enrollment for this payment no longer exists.";
          const err = paymentError(N(v, "amount"), feeSummary(e, db.payments).balance + editing.amount);
          if (err) return err;
          const ok = updateDB((d) => {
            const p = d.payments.find((x) => x.id === editing.id);
            if (!p) return;
            const note = `${actor}: amount ${formatINR(p.amount)} → ${formatINR(N(v, "amount"))}, mode ${p.mode} → ${S(v, "mode")}, date ${p.date} → ${S(v, "date")}. Reason: ${S(v, "reason").trim()}`;
            p.edits.push({ at: new Date().toISOString(), note });
            Object.assign(p, { amount: N(v, "amount"), date: S(v, "date"), mode: S(v, "mode"), reference: S(v, "reference").trim(), remarks: S(v, "remarks").trim() });
            logAudit(d, actor, "Payment edited", `${p.receiptNo} · ${note}`);
          });
          if (!ok) return "Could not save.";
          toast.success("Payment updated");
          return undefined;
        }}
      />
      <Dialog open={history !== null} onOpenChange={(o) => { if (!o) setHistory(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit history · {history?.receiptNo}</DialogTitle><DialogDescription>Every correction made to this payment.</DialogDescription></DialogHeader>
          <ol className="space-y-2 text-sm">
            {history?.edits.map((h, i) => <li key={i} className="rounded-md bg-muted px-3 py-2">{h.note}<br /><span className="text-xs text-muted-foreground">{formatDateTime(h.at)}</span></li>)}
          </ol>
        </DialogContent>
      </Dialog>
    </div>
  );
}
