import { useState, type ReactNode } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DataTable, type Column, type Filter } from "./DataTable";
import { FormDialog, type Field, type Values } from "./FormDialog";
import { ConfirmDialog, PageHeader } from "./ui";

type Props<T> = {
  title: string;
  text: string;
  noun: string;
  rows: T[];
  rowKey: (r: T) => string;
  rowName: (r: T) => string;
  columns: Column<T>[];
  fields: Field[];
  search: (r: T) => string;
  filters?: Filter<T>[];
  exportName: string;
  blank: () => Values;
  toValues: (r: T) => Values;
  /** Save a new (existing = null) or edited record. Return a message to reject. */
  onSave: (v: Values, existing: T | null) => string | void;
  onDelete?: (r: T) => string | void;
  onFieldChange?: (v: Values, name: string) => Values;
  rowActions?: (r: T) => ReactNode;
  headerActions?: ReactNode;
  deleteText?: string;
};

/** A list screen with search, filters, export and an add / edit / delete form. */
export function CrudPage<T>(p: Props<T>) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [deleting, setDeleting] = useState<T | null>(null);

  const columns: Column<T>[] = [
    ...p.columns,
    {
      header: "Actions",
      className: "text-right",
      cell: (r) => (
        <div className="flex justify-end gap-1">
          {p.rowActions?.(r)}
          <Button variant="ghost" size="icon" aria-label={`Edit ${p.rowName(r)}`} onClick={() => { setEditing(r); setOpen(true); }}><Pencil /></Button>
          {p.onDelete ? <Button variant="ghost" size="icon" aria-label={`Delete ${p.rowName(r)}`} onClick={() => setDeleting(r)}><Trash2 className="text-destructive" /></Button> : null}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title={p.title} text={p.text}>
        {p.headerActions}
        <Button variant="brand" onClick={() => { setEditing(null); setOpen(true); }}><Plus /> Add {p.noun}</Button>
      </PageHeader>
      <DataTable rows={p.rows} columns={columns} rowKey={p.rowKey} search={p.search} searchPlaceholder={`Search ${p.title.toLowerCase()}`} exportName={p.exportName} emptyTitle={`No ${p.title.toLowerCase()} yet`} emptyText={`Use "Add ${p.noun}" to create the first one.`} {...(p.filters ? { filters: p.filters } : {})} />
      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? `Edit ${p.noun}` : `Add ${p.noun}`}
        fields={p.fields}
        initial={editing ? p.toValues(editing) : p.blank()}
        onSubmit={(v) => {
          const msg = p.onSave(v, editing);
          if (typeof msg === "string") return msg;
          toast.success(editing ? "Changes saved" : `${p.noun[0]?.toUpperCase() ?? ""}${p.noun.slice(1)} added`);
          return undefined;
        }}
        {...(p.onFieldChange ? { onFieldChange: p.onFieldChange } : {})}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => { if (!o) setDeleting(null); }}
        title={`Delete this ${p.noun}?`}
        text={p.deleteText ?? `"${deleting ? p.rowName(deleting) : ""}" will be removed permanently.`}
        onConfirm={() => {
          if (deleting && p.onDelete) {
            const msg = p.onDelete(deleting);
            if (typeof msg === "string") toast.error(msg);
            else toast.success("Deleted");
          }
          setDeleting(null);
        }}
      />
    </div>
  );
}

export const opts = (list: readonly string[]) => list.map((x) => ({ value: x, label: x }));
