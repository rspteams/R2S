import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { History } from "lucide-react";
import { CrudPage, opts } from "@/components/lms/CrudPage";
import { N, S } from "@/components/lms/FormDialog";
import { lookups, StatusBadge } from "@/components/lms/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { addEnrollment } from "@/lib/lms/actions";
import { feeSummary, finalFee, formatDate, formatDateTime, formatINR, todayISO } from "@/lib/lms/logic";
import { logAudit, updateDB, useDB, useSessionUser } from "@/lib/lms/store";
import type { EnrollmentStatus } from "@/lib/lms/types";
import { enrollmentRows, type EnrollmentRow } from "@/lib/lms/views";
import { portalHead } from "@/lib/seo";

export const Route = createFileRoute("/admin/enrollments")({
  head: () => portalHead("Enrollments"),
  component: EnrollmentsAdmin,
});

const STATUSES = ["Pending", "Active", "Completed", "Cancelled", "Suspended"] as const;

function EnrollmentsAdmin() {
  const db = useDB();
  const L = lookups(db);
  const actor = useSessionUser()?.name ?? "Admin";
  const [historyId, setHistoryId] = useState<string | null>(null);
  const historyOf = db.enrollments.find((e) => e.id === historyId);
  return (
    <>
      <CrudPage<EnrollmentRow>
        title="Enrollments"
        text="Link students to courses and batches. Each enrollment keeps its own fee and progress."
        noun="enrollment"
        rows={enrollmentRows(db)}
        rowKey={(r) => r.id}
        rowName={(r) => `${r.studentName} – ${r.course}`}
        exportName="enrollments"
        search={(r) => `${r.studentName} ${r.studentCode} ${r.course} ${r.batch}`}
        filters={[
          { label: "Courses", options: L.courseOptions, match: (r, v) => r.e.courseId === v },
          { label: "Batches", options: L.batchOptions(), match: (r, v) => r.e.batchId === v },
          { label: "Status", options: opts(STATUSES), match: (r, v) => r.e.status === v },
        ]}
        columns={[
          { header: "Student", cell: (r) => <span><span className="font-medium">{r.studentName}</span><br /><span className="text-xs text-muted-foreground">{r.studentCode}</span></span>, csv: (r) => `${r.studentName} (${r.studentCode})` },
          { header: "Course", cell: (r) => r.course, csv: (r) => r.course },
          { header: "Batch", cell: (r) => r.batch, csv: (r) => r.batch },
          { header: "Enrolled", cell: (r) => <span className="whitespace-nowrap">{formatDate(r.e.admissionDate)}</span>, csv: (r) => r.e.admissionDate },
          { header: "Fee", cell: (r) => formatINR(r.e.totalFee), csv: (r) => r.e.totalFee },
          { header: "Discount", cell: (r) => formatINR(r.e.discount), csv: (r) => r.e.discount },
          { header: "Final Fee", cell: (r) => formatINR(r.fee.final), csv: (r) => r.fee.final },
          { header: "Status", cell: (r) => <StatusBadge status={r.e.status} />, csv: (r) => r.e.status },
        ]}
        fields={[
          { name: "studentId", label: "Student", type: "select", options: L.studentOptions, required: true, wide: true },
          { name: "courseId", label: "Course", type: "select", options: L.courseOptions, required: true },
          { name: "levelId", label: "Course level", type: "select", options: (v) => L.levelOptions(S(v, "courseId")), hidden: (v) => L.levelOptions(S(v, "courseId")).length === 0 },
          { name: "batchId", label: "Batch", type: "select", options: (v) => L.batchOptions(S(v, "courseId")), emptyLabel: "No batch yet", help: "Change the batch here to transfer the student." },
          { name: "status", label: "Enrollment status", type: "select", options: opts(STATUSES), required: true },
          { name: "admissionDate", label: "Enrollment date", type: "date", required: true },
          { name: "startDate", label: "Course start date", type: "date" },
          { name: "endDate", label: "Course end date", type: "date" },
          { name: "totalFee", label: "Course fee (₹)", type: "number", required: true },
          { name: "discount", label: "Discount (₹)", type: "number" },
          { name: "finalFee", label: "Final fee (₹)", readOnly: true },
          { name: "paymentPlan", label: "Payment plan" },
        ]}
        blank={() => ({ studentId: "", courseId: "", levelId: "", batchId: "", status: "Active", admissionDate: todayISO(), startDate: "", endDate: "", totalFee: 0, discount: 0, finalFee: 0, paymentPlan: "" })}
        toValues={(r) => ({ ...r.e, history: null, finalFee: r.fee.final })}
        onFieldChange={(v, name) => {
          const next = { ...v };
          if (name === "courseId" || name === "levelId") {
            const c = L.course(S(v, "courseId"));
            if (name === "courseId") { next["levelId"] = c?.levels[0]?.id ?? ""; next["batchId"] = ""; }
            next["totalFee"] = c?.levels.find((l) => l.id === S(next, "levelId"))?.fee ?? c?.fee ?? 0;
          }
          if (name === "batchId") {
            const b = L.batch(S(v, "batchId"));
            if (b) { next["startDate"] = b.startDate; next["endDate"] = b.endDate; }
          }
          next["finalFee"] = finalFee(N(next, "totalFee"), N(next, "discount"));
          return next;
        }}
        onSave={(v, existing) => {
          if (N(v, "discount") > N(v, "totalFee")) return "Discount cannot be more than the course fee.";
          const data = { studentId: S(v, "studentId"), courseId: S(v, "courseId"), levelId: S(v, "levelId"), batchId: S(v, "batchId"), status: S(v, "status") as EnrollmentStatus, admissionDate: S(v, "admissionDate"), startDate: S(v, "startDate"), endDate: S(v, "endDate"), totalFee: N(v, "totalFee"), discount: N(v, "discount"), paymentPlan: S(v, "paymentPlan") };
          const batch = L.batch(data.batchId);
          if (batch && (!existing || existing.e.batchId !== batch.id) && db.enrollments.filter((e) => e.batchId === batch.id && e.status !== "Cancelled").length >= batch.maxStudents) return `${batch.name} is full.`;
          if (existing) {
            const paid = feeSummary(existing.e, db.payments).paid;
            if (finalFee(data.totalFee, data.discount) < paid) return `The final fee cannot be less than what is already paid (${formatINR(paid)}).`;
          } else if (db.enrollments.some((e) => e.studentId === data.studentId && e.courseId === data.courseId && e.levelId === data.levelId && e.status !== "Cancelled")) return "This student is already enrolled in this course and level.";
          const ok = updateDB((d) => {
            if (!existing) { addEnrollment(d, data, actor); return; }
            const e = d.enrollments.find((x) => x.id === existing.id);
            if (!e) return;
            const at = new Date().toISOString();
            if (e.batchId !== data.batchId) e.history.push({ at, note: `Transferred to ${d.batches.find((b) => b.id === data.batchId)?.name ?? "no batch"}` });
            if (e.status !== data.status) e.history.push({ at, note: `Status changed from ${e.status} to ${data.status}` });
            if (e.totalFee !== data.totalFee || e.discount !== data.discount) {
              e.history.push({ at, note: `Fee changed to ${formatINR(finalFee(data.totalFee, data.discount))}` });
              logAudit(d, actor, "Fee corrected", `${existing.studentCode}: ${formatINR(existing.fee.final)} → ${formatINR(finalFee(data.totalFee, data.discount))}`);
            }
            Object.assign(e, data);
          });
          return ok ? undefined : "Could not save.";
        }}
        onDelete={(r) => {
          if (r.fee.paid > 0) return "Payments are recorded against this enrollment. Mark it Cancelled instead.";
          updateDB((d) => { d.enrollments = d.enrollments.filter((x) => x.id !== r.id); });
          return undefined;
        }}
        rowActions={(r) => <Button variant="ghost" size="icon" aria-label={`History of ${r.studentName}`} title="Enrollment history" onClick={() => setHistoryId(r.id)}><History /></Button>}
      />
      <Dialog open={historyOf !== undefined} onOpenChange={(o) => { if (!o) setHistoryId(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Enrollment history</DialogTitle><DialogDescription>{historyOf ? `${L.studentName(historyOf.studentId)} · ${L.courseLabel(historyOf.courseId, historyOf.levelId)}` : ""}</DialogDescription></DialogHeader>
          <ol className="space-y-2 text-sm">
            {historyOf?.history.map((h, i) => <li key={i} className="rounded-md bg-muted px-3 py-2">{h.note}<br /><span className="text-xs text-muted-foreground">{formatDateTime(h.at)}</span></li>)}
          </ol>
        </DialogContent>
      </Dialog>
    </>
  );
}
