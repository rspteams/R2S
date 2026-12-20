import { useRef, useSyncExternalStore, type ReactNode } from "react";
import { Inbox, Paperclip, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { downloadDataUrl } from "@/lib/lms/csv";
import { fileSizeLabel } from "@/lib/lms/logic";
import { readFile } from "@/lib/lms/store";
import type { DB, FileRef } from "@/lib/lms/types";

const noop = () => () => {};
export function useHydrated(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}

export function PageHeader({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold text-foreground sm:text-2xl">{title}</h1>
        {text ? <p className="mt-1 text-sm text-muted-foreground">{text}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  );
}

export function Panel({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-xl border bg-card p-4 shadow-card sm:p-5", className)}>
      {title ? (
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function StatCard({ label, value, hint, icon, tone = "navy" }: { label: string; value: ReactNode; hint?: string; icon?: ReactNode; tone?: "navy" | "orange" | "green" | "red" }) {
  const tones = {
    navy: "bg-info-soft text-primary",
    orange: "bg-accent text-brand-strong",
    green: "bg-success-soft text-success",
    red: "bg-danger-soft text-destructive",
  };
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-card p-4 shadow-card">
      {icon ? <div className={cn("grid size-11 shrink-0 place-items-center rounded-lg [&_svg]:size-5", tones[tone])}>{icon}</div> : null}
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-muted-foreground">{label}</p>
        <p className="truncate text-xl font-semibold text-foreground">{value}</p>
        {hint ? <p className="truncate text-xs text-muted-foreground">{hint}</p> : null}
      </div>
    </div>
  );
}

const GOOD = ["Active", "Paid", "Published", "Present", "Evaluated", "Completed", "Pass", "Available", "Results Published", "Recorded"];
const WARN = ["Partial", "Upcoming", "Late", "Submitted", "Pending", "Draft", "In Progress", "New", "On Leave", "Under Review"];
const BAD = ["Inactive", "Suspended", "Cancelled", "Absent", "Fail", "Overdue", "Resubmission Required", "Closed", "Resigned"];

export function StatusBadge({ status }: { status: string }) {
  const cls = GOOD.includes(status)
    ? "bg-success-soft text-success"
    : BAD.includes(status)
      ? "bg-danger-soft text-destructive"
      : WARN.includes(status)
        ? "bg-warning-soft text-warning"
        : "bg-muted text-muted-foreground";
  return <span className={cn("inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", cls)}>{status}</span>;
}

export function EmptyState({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-card px-4 py-10 text-center">
      <div className="mb-3 grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">
        <Inbox className="size-6" />
      </div>
      <p className="font-medium text-foreground">{title}</p>
      {text ? <p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p> : null}
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}

export type Option = { value: string; label: string };
const NONE = "__none__";

/** Themed dropdown. `emptyLabel` adds an "all / none" choice that maps to an empty value. */
export function Sel({ value, onChange, options, placeholder, emptyLabel, className, id, disabled }: { value: string; onChange: (v: string) => void; options: Option[]; placeholder?: string; emptyLabel?: string; className?: string; id?: string; disabled?: boolean }) {
  return (
    <Select value={value === "" ? (emptyLabel ? NONE : "") : value} onValueChange={(v) => onChange(v === NONE ? "" : v)} disabled={disabled ?? false}>
      <SelectTrigger id={id} className={cn("bg-card", className)}>
        <SelectValue placeholder={placeholder ?? "Select"} />
      </SelectTrigger>
      <SelectContent>
        {emptyLabel ? <SelectItem value={NONE}>{emptyLabel}</SelectItem> : null}
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function Confirm({ trigger, title, text, actionLabel = "Confirm", onConfirm, destructive }: { trigger: ReactNode; title: string; text: string; actionLabel?: string; onConfirm: () => void; destructive?: boolean }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{text}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className={destructive ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : ""}>
            {actionLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function Initials({ name, photo, className }: { name: string; photo?: string; className?: string }) {
  const letters = name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("");
  if (photo) return <img src={photo} alt={name} className={cn("size-9 shrink-0 rounded-full object-cover", className)} />;
  return <span className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground", className)}>{letters || "?"}</span>;
}

export function FileLink({ file }: { file: FileRef }) {
  return (
    <button type="button" onClick={() => downloadDataUrl(file.name, file.data)} className="inline-flex max-w-full items-center gap-1.5 rounded-md border bg-card px-2.5 py-1.5 text-xs font-medium text-primary hover:bg-accent">
      <Paperclip className="size-3.5 shrink-0" />
      <span className="truncate">{file.name}</span>
      <span className="shrink-0 text-muted-foreground">({fileSizeLabel(file.size)})</span>
    </button>
  );
}

export function FilePicker({ files, onChange, multiple, accept, label = "Choose file" }: { files: FileRef[]; onChange: (f: FileRef[]) => void; multiple?: boolean; accept?: string; label?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-2">
      <input
        ref={ref}
        type="file"
        className="hidden"
        multiple={multiple ?? false}
        accept={accept}
        onChange={async (e) => {
          const picked = Array.from(e.target.files ?? []);
          e.target.value = "";
          try {
            const read = await Promise.all(picked.map(readFile));
            onChange(multiple ? [...files, ...read] : read);
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Could not read the file.");
          }
        }}
      />
      <Button type="button" variant="outline" size="sm" onClick={() => ref.current?.click()}>
        <Upload /> {label}
      </Button>
      {files.length > 0 ? (
        <ul className="space-y-1">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-2 rounded-md bg-muted px-2.5 py-1.5 text-xs">
              <span className="min-w-0 truncate">{f.name} · {fileSizeLabel(f.size)}</span>
              <button type="button" aria-label={`Remove ${f.name}`} onClick={() => onChange(files.filter((_, j) => j !== i))} className="shrink-0 text-muted-foreground hover:text-destructive">
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Name lookups used all over the admin and student screens. */
export function lookups(db: DB) {
  const course = (id: string) => db.courses.find((c) => c.id === id);
  const student = (id: string) => db.students.find((s) => s.id === id);
  const batch = (id: string) => db.batches.find((b) => b.id === id);
  return {
    course,
    student,
    batch,
    courseName: (id: string) => course(id)?.name ?? "—",
    levelName: (courseId: string, levelId: string) => course(courseId)?.levels.find((l) => l.id === levelId)?.name ?? "",
    courseLabel: (courseId: string, levelId: string) => {
      const c = course(courseId);
      if (!c) return "—";
      const l = c.levels.find((x) => x.id === levelId);
      return l ? `${c.name} ${l.name}` : c.name;
    },
    batchName: (id: string) => batch(id)?.name ?? "—",
    trainerName: (id: string) => db.trainers.find((t) => t.id === id)?.name ?? "—",
    studentName: (id: string) => {
      const s = student(id);
      return s ? `${s.firstName} ${s.lastName}` : "—";
    },
    courseOptions: db.courses.map((c) => ({ value: c.id, label: c.name })),
    batchOptions: (courseId?: string) => db.batches.filter((b) => !courseId || b.courseId === courseId).map((b) => ({ value: b.id, label: b.name })),
    levelOptions: (courseId: string) => (course(courseId)?.levels ?? []).map((l) => ({ value: l.id, label: l.name })),
    trainerOptions: db.trainers.map((t) => ({ value: t.id, label: t.name })),
    studentOptions: db.students.map((s) => ({ value: s.id, label: `${s.firstName} ${s.lastName} (${s.code})` })),
  };
}

export function ConfirmDialog({ open, onOpenChange, title, text, actionLabel = "Delete", onConfirm }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; text: string; actionLabel?: string; onConfirm: () => void }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{text}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
            {actionLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function KeyValue({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-xs text-muted-foreground">{k}</dt>
          <dd className="break-words text-sm font-medium text-foreground">{v || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
