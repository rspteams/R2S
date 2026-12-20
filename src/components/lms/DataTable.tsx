import { useMemo, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Download, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { downloadText, toCSV } from "@/lib/lms/csv";
import { EmptyState, Sel, type Option } from "./ui";

export type Column<T> = { header: string; cell: (row: T) => ReactNode; csv?: (row: T) => string | number; className?: string };
export type Filter<T> = { label: string; options: Option[]; match: (row: T, value: string) => boolean };

type Props<T> = {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  search?: (row: T) => string;
  searchPlaceholder?: string;
  filters?: Filter<T>[];
  exportName?: string;
  emptyTitle?: string;
  emptyText?: string;
  pageSize?: number;
  toolbar?: ReactNode;
};

export function DataTable<T>({ rows, columns, rowKey, search, searchPlaceholder = "Search", filters = [], exportName, emptyTitle = "Nothing here yet", emptyText, pageSize = 10, toolbar }: Props<T>) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [fv, setFv] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (needle && search && !search(r).toLowerCase().includes(needle)) return false;
      return filters.every((f, i) => {
        const v = fv[i] ?? "";
        return v === "" || f.match(r, v);
      });
    });
  }, [rows, q, fv, filters, search]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * pageSize, current * pageSize);
  const csvCols = columns.filter((c) => c.csv);

  return (
    <div className="space-y-3">
      {search || filters.length > 0 || exportName || toolbar ? (
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          {search ? (
            <div className="relative w-full lg:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label={searchPlaceholder} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={searchPlaceholder} className="bg-card pl-9" />
            </div>
          ) : null}
          {filters.length > 0 ? (
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {filters.map((f, i) => (
                <Sel
                  key={f.label}
                  value={fv[i] ?? ""}
                  onChange={(v) => { setFv((prev) => { const n = [...prev]; n[i] = v; return n; }); setPage(1); }}
                  options={f.options}
                  emptyLabel={`All ${f.label.toLowerCase()}`}
                  placeholder={f.label}
                  className="sm:w-44"
                />
              ))}
            </div>
          ) : null}
          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            {toolbar}
            {exportName && csvCols.length > 0 ? (
              <Button
                variant="outline"
                size="sm"
                disabled={filtered.length === 0}
                onClick={() => downloadText(`${exportName}.csv`, toCSV(csvCols.map((c) => c.header), filtered.map((r) => csvCols.map((c) => c.csv?.(r) ?? ""))))}
              >
                <Download /> Export CSV
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState title={rows.length === 0 ? emptyTitle : "No matching records"} text={rows.length === 0 ? emptyText ?? "" : "Try a different search or filter."} />
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card shadow-card">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/60 hover:bg-muted/60">
                  {columns.map((c) => (
                    <TableHead key={c.header} className={`whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-muted-foreground ${c.className ?? ""}`}>
                      {c.header}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((r) => (
                  <TableRow key={rowKey(r)}>
                    {columns.map((c) => (
                      <TableCell key={c.header} className={`align-middle text-sm ${c.className ?? ""}`}>
                        {c.cell(r)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="flex items-center justify-between gap-2 border-t px-3 py-2 text-xs text-muted-foreground">
            <span>
              {(current - 1) * pageSize + 1}–{Math.min(current * pageSize, filtered.length)} of {filtered.length}
            </span>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" aria-label="Previous page" disabled={current <= 1} onClick={() => setPage(current - 1)}>
                <ChevronLeft />
              </Button>
              <span>Page {current} of {pages}</span>
              <Button variant="ghost" size="icon" aria-label="Next page" disabled={current >= pages} onClick={() => setPage(current + 1)}>
                <ChevronRight />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
