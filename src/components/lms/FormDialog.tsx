import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { FileRef } from "@/lib/lms/types";
import { FilePicker, Sel, type Option } from "./ui";

export type FieldValue = string | number | boolean | FileRef | null;
export type Values = Record<string, FieldValue>;

export type Field = {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "number" | "date" | "datetime-local" | "password" | "textarea" | "select" | "switch" | "file" | "image" | "heading";
  options?: Option[] | ((v: Values) => Option[]);
  required?: boolean;
  wide?: boolean;
  placeholder?: string;
  help?: string;
  hidden?: (v: Values) => boolean;
  readOnly?: boolean;
  emptyLabel?: string;
  accept?: string;
};

export const S = (v: Values, k: string): string => {
  const x = v[k];
  return typeof x === "string" ? x : typeof x === "number" ? String(x) : "";
};
export const N = (v: Values, k: string): number => {
  const n = Number(v[k]);
  return Number.isFinite(n) ? n : 0;
};
export const B = (v: Values, k: string): boolean => v[k] === true;
export const F = (v: Values, k: string): FileRef | null => {
  const x = v[k];
  return x && typeof x === "object" ? x : null;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  fields: Field[];
  initial: Values;
  /** Return a message to show an error and keep the form open. */
  onSubmit: (v: Values) => string | void;
  /** Lets a page fill in dependent fields (for example the fee when a course is picked). */
  onFieldChange?: (v: Values, name: string) => Values;
  submitLabel?: string;
};

export function FormDialog({ open, onOpenChange, title, description, fields, initial, onSubmit, onFieldChange, submitLabel = "Save" }: Props) {
  const [values, setValues] = useState<Values>(initial);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setValues(initial);
      setError("");
    }
    // Reset only when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = (name: string, value: FieldValue) => {
    setValues((prev) => {
      const next = { ...prev, [name]: value };
      return onFieldChange ? onFieldChange(next, name) : next;
    });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    for (const f of fields) {
      if (f.type === "heading" || f.hidden?.(values) || !f.required) continue;
      const x = values[f.name];
      if (x === "" || x === null || x === undefined) {
        setError(`${f.label} is required.`);
        return;
      }
    }
    const msg = onSubmit(values);
    if (typeof msg === "string") {
      setError(msg);
      return;
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description ?? "Fields marked * are required."}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((f) => {
              if (f.hidden?.(values)) return null;
              const id = `f-${f.name}`;
              if (f.type === "heading")
                return (
                  <h3 key={f.name} className="border-b pb-1 text-sm font-semibold text-primary sm:col-span-2">
                    {f.label}
                  </h3>
                );
              const wide = f.wide || f.type === "textarea";
              const opts = typeof f.options === "function" ? f.options(values) : (f.options ?? []);
              const file = F(values, f.name);
              return (
                <div key={f.name} className={`space-y-1.5 ${wide ? "sm:col-span-2" : ""}`}>
                  <Label htmlFor={id}>
                    {f.label}
                    {f.required ? <span className="text-destructive"> *</span> : null}
                  </Label>
                  {f.type === "textarea" ? (
                    <Textarea id={id} value={S(values, f.name)} onChange={(e) => set(f.name, e.target.value)} placeholder={f.placeholder} rows={3} />
                  ) : f.type === "select" ? (
                    <Sel id={id} value={S(values, f.name)} onChange={(v) => set(f.name, v)} options={opts} {...(f.emptyLabel ? { emptyLabel: f.emptyLabel } : {})} {...(f.placeholder ? { placeholder: f.placeholder } : {})} disabled={f.readOnly ?? false} />
                  ) : f.type === "switch" ? (
                    <div className="flex h-9 items-center">
                      <Switch id={id} checked={B(values, f.name)} onCheckedChange={(c) => set(f.name, c)} />
                    </div>
                  ) : f.type === "file" || f.type === "image" ? (
                    <FilePicker
                      files={file ? [file] : []}
                      onChange={(fs) => set(f.name, fs[0] ?? null)}
                      {...(f.type === "image" ? { accept: "image/*" } : f.accept ? { accept: f.accept } : {})}
                      label={f.type === "image" ? "Choose photo" : "Choose file"}
                    />
                  ) : (
                    <Input
                      id={id}
                      type={f.type ?? "text"}
                      value={S(values, f.name)}
                      onChange={(e) => set(f.name, e.target.value)}
                      placeholder={f.placeholder}
                      readOnly={f.readOnly ?? false}
                      className={f.readOnly ? "bg-muted" : ""}
                      {...(f.type === "number" ? { min: 0, step: "any" } : {})}
                    />
                  )}
                  {f.help ? <p className="text-xs text-muted-foreground">{f.help}</p> : null}
                </div>
              );
            })}
          </div>
          {error ? (
            <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="brand">
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
