import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Receipt } from "lucide-react";
import { DataTable } from "@/components/lms/DataTable";
import { ReceiptDialog } from "@/components/lms/Receipt";
import { useStudent } from "@/components/lms/student";
import { PageHeader, Panel, StatCard, StatusBadge } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { feeSummary, formatDate, formatINR } from "@/lib/lms/logic";
import type { Payment } from "@/lib/lms/types";
import { courseLabel, studentFee } from "@/lib/lms/views";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/student/fees")({
  head: () => portalHead("My Fees"),
  component: StudentFees,
});

function StudentFees() {
  const { db, studentId, allEnrollments } = useStudent();
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const fee = studentFee(db, studentId);
  const payments = db.payments.filter((p) => allEnrollments.some((e) => e.id === p.enrollmentId)).sort((a, b) => (a.date < b.date ? 1 : -1));
  return (
    <div className="space-y-4">
      <PageHeader title="My Fees" text="Your fee breakdown and payment history.">{fee.status !== "—" ? <StatusBadge status={fee.status} /> : null}</PageHeader>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Total Course Fee" value={formatINR(fee.total)} />
        <StatCard label="Discount" value={formatINR(fee.discount)} tone="orange" />
        <StatCard label="Final Course Fee" value={formatINR(fee.final)} />
        <StatCard label="Total Paid" value={formatINR(fee.paid)} tone="green" />
        <StatCard label="Outstanding Balance" value={formatINR(fee.balance)} tone="red" />
      </div>
      {allEnrollments.length > 1 ? (
        <Panel title="By course">
          <ul className="divide-y text-sm">{allEnrollments.map((e) => { const f = feeSummary(e, db.payments); return <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span className="font-medium">{courseLabel(db, e.courseId, e.levelId)}</span><span className="flex items-center gap-2">{formatINR(f.paid)} of {formatINR(f.final)} <StatusBadge status={f.status} /></span></li>; })}</ul>
        </Panel>
      ) : null}
      <h2 className="text-base font-semibold">Payment history</h2>
      <DataTable
        rows={payments}
        rowKey={(p) => p.id}
        emptyTitle="No payments recorded yet"
        columns={[
          { header: "Date", cell: (p) => <span className="whitespace-nowrap">{formatDate(p.date)}</span> },
          { header: "Receipt No.", cell: (p) => <span className="font-medium">{p.receiptNo}</span> },
          { header: "Payment Mode", cell: (p) => p.mode },
          { header: "Amount", cell: (p) => formatINR(p.amount) },
          { header: "Status", cell: () => <StatusBadge status="Recorded" /> },
          { header: "Receipt", className: "text-right", cell: (p) => <Button size="sm" variant="outline" onClick={() => setReceipt(p)}><Receipt /> Receipt</Button> },
        ]}
      />
      <Panel>
        <p className="text-sm text-muted-foreground">Something not matching your records? Contact the office at <a href={`tel:${db.settings.phone.replace(/\s/g, "")}`} className="font-semibold text-primary">{db.settings.phone}</a> or <a href={`mailto:${db.settings.email}`} className="font-semibold text-primary">{db.settings.email}</a>.</p>
      </Panel>
      <ReceiptDialog db={db} payment={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}
