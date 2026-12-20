import { Printer } from "lucide-react";
import logo from "@/assets/logo.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { feeSummary, formatDate, formatINR } from "@/lib/lms/logic";
import type { DB, Payment } from "@/lib/lms/types";
import { courseLabel, fullName } from "@/lib/lms/views";

export function ReceiptDialog({ db, payment, onClose }: { db: DB; payment: Payment | null; onClose: () => void }) {
  const e = payment ? db.enrollments.find((x) => x.id === payment.enrollmentId) : undefined;
  const student = e ? db.students.find((s) => s.id === e.studentId) : undefined;
  const fee = e ? feeSummary(e, db.payments) : null;
  return (
    <Dialog open={payment !== null} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Payment receipt</DialogTitle>
          <DialogDescription>Print it, or choose "Save as PDF" in the print window to download.</DialogDescription>
        </DialogHeader>
        {payment && e ? (
          <div className="print-area rounded-lg border bg-white p-5 text-sm text-black">
            <div className="flex items-center justify-between gap-3 border-b pb-3">
              <div className="flex items-center gap-3">
                <img src={logo.url} alt="" className="size-14 rounded-full object-cover" />
                <div>
                  <p className="text-lg font-bold">{db.settings.orgName}</p>
                  <p className="text-xs">{db.settings.address}</p>
                  <p className="text-xs">{db.settings.phone} · {db.settings.email}</p>
                </div>
              </div>
            </div>
            <div className="mt-3 flex justify-between"><p className="font-semibold">Receipt No: {payment.receiptNo}</p><p>Date: {formatDate(payment.date)}</p></div>
            <dl className="mt-3 grid grid-cols-[9rem_1fr] gap-y-1.5">
              <dt className="text-neutral-600">Student</dt><dd className="font-medium">{fullName(student)} ({student?.code})</dd>
              <dt className="text-neutral-600">Course</dt><dd>{courseLabel(db, e.courseId, e.levelId)}</dd>
              <dt className="text-neutral-600">Payment mode</dt><dd>{payment.mode}</dd>
              {payment.reference ? (<><dt className="text-neutral-600">Reference</dt><dd>{payment.reference}</dd></>) : null}
              {payment.remarks ? (<><dt className="text-neutral-600">Remarks</dt><dd>{payment.remarks}</dd></>) : null}
            </dl>
            <div className="mt-4 rounded-md border p-3">
              <div className="flex justify-between text-base font-bold"><span>Amount received</span><span>{formatINR(payment.amount)}</span></div>
              {fee ? (
                <div className="mt-2 space-y-0.5 text-xs text-neutral-700">
                  <div className="flex justify-between"><span>Final course fee</span><span>{formatINR(fee.final)}</span></div>
                  <div className="flex justify-between"><span>Total paid to date</span><span>{formatINR(fee.paid)}</span></div>
                  <div className="flex justify-between"><span>Balance</span><span>{formatINR(fee.balance)}</span></div>
                </div>
              ) : null}
            </div>
            <p className="mt-4 text-center text-xs text-neutral-600">This is a computer-generated receipt.</p>
          </div>
        ) : null}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button variant="brand" onClick={() => window.print()}><Printer /> Print / Save as PDF</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
