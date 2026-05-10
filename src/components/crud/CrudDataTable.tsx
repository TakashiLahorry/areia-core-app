import {
  ArrowUpDown,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  MoreVertical,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type {
  CrudColumnAlign,
  CrudColumnSchema,
  CrudDataTableProps,
  PromoCellValue,
} from "./crud-table.types";

export type {
  CrudColumnFormat,
  CrudColumnSchema,
  CrudDataTableProps,
  CrudTableAction,
  PromoCellValue,
} from "./crud-table.types";

const sortIcon = "h-3 w-3 shrink-0 opacity-60";

function alignTextClass(align: CrudColumnAlign | undefined) {
  if (align === "center") return "text-center";
  if (align === "right") return "text-right";
  return "text-left";
}

function headerFlexJustify(align: CrudColumnAlign | undefined) {
  if (align === "center") return "justify-center";
  if (align === "right") return "justify-end";
  return "justify-start";
}

function headerPaddingClass(index: number) {
  if (index === 0) return "pl-5 pr-4";
  return "pl-4 pr-4";
}

function bodyPaddingClass(schemaIndex: number, schemaLen: number, hasActions: boolean) {
  if (schemaIndex === 0) return "pl-5 pr-4";
  if (schemaIndex === schemaLen - 1 && hasActions) return "pl-4 pr-2";
  if (schemaIndex === schemaLen - 1 && !hasActions) return "pl-4 pr-5";
  return "px-4";
}

function headerCellClass(
  sortable: boolean | undefined,
  align: CrudColumnAlign | undefined,
  schemaIndex: number,
) {
  return cn(
    headerPaddingClass(schemaIndex),
    "py-3 bg-muted/30 backdrop-blur supports-[backdrop-filter]:bg-muted/40 font-semibold uppercase tracking-wide text-[10px] text-muted-foreground align-middle whitespace-nowrap",
    alignTextClass(align),
    sortable && "cursor-pointer select-none hover:text-foreground",
    !sortable && "cursor-default",
  );
}

function bodyCellClass(
  rowIndex: number,
  align: CrudColumnAlign | undefined,
  schemaIndex: number,
  schemaLen: number,
  hasActions: boolean,
) {
  return cn(
    bodyPaddingClass(schemaIndex, schemaLen, hasActions),
    "py-3.5 text-[13px] leading-snug align-middle border-b border-border/40 transition-colors",
    alignTextClass(align),
    rowIndex % 2 === 0 ? "bg-card" : "bg-muted/15",
  );
}

function compareBySchema<T>(
  col: CrudColumnSchema<T>,
  a: T,
  b: T,
): number {
  const va = col.access(a);
  const vb = col.access(b);
  if (col.format === "promo") {
    const pa = va as PromoCellValue;
    const pb = vb as PromoCellValue;
    const da = pa?.isPromo ? Number(pa.discount) : -1;
    const db = pb?.isPromo ? Number(pb.discount) : -1;
    if (da !== db) return da - db;
    return Number(pb?.isPromo) - Number(pa?.isPromo);
  }
  return String(va ?? "").localeCompare(String(vb ?? ""), "pt", {
    numeric: true,
    sensitivity: "base",
  });
}

function SchemaCell<T>({ col, row }: { col: CrudColumnSchema<T>; row: T }) {
  const value = col.access(row);
  switch (col.format) {
    case "plain":
      return (
        <span className="font-sans text-foreground">
          {value == null ? "" : String(value)}
        </span>
      );
    case "strong":
      return (
        <span className="font-sans font-semibold text-foreground">
          {value == null ? "" : String(value)}
        </span>
      );
    case "mutedId":
      return (
        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
          {value == null ? "" : String(value)}
        </span>
      );
    case "tabular":
      return (
        <span className="font-mono text-[13px] font-medium tabular-nums text-foreground">
          {value == null ? "" : String(value)}
        </span>
      );
    case "promo": {
      const v = value as PromoCellValue;
      if (!v?.isPromo) {
        return <span className="text-muted-foreground">—</span>;
      }
      return (
        <span className="inline-block rounded-full border border-coral/30 bg-coral/10 px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-coral">
          -{v.discount}%
        </span>
      );
    }
    case "custom":
      return <>{col.render ? col.render(row) : null}</>;
    default:
      return null;
  }
}

export function CrudDataTable<T>({
  data,
  schema,
  getRowId,
  getActions,
  emptyMessage = "Nenhum registro encontrado",
  loadingMessage = "Carregando…",
  isLoading = false,
  pageSize = 10,
  embedded = true,
}: CrudDataTableProps<T>) {
  const [sort, setSort] = useState<{
    columnId: string;
    dir: "asc" | "desc";
  } | null>(null);
  const [page, setPage] = useState(1);

  const hasActions = Boolean(getActions);
  const colCount = schema.length + (hasActions ? 1 : 0);

  useEffect(() => {
    setPage(1);
  }, [data]);

  const sortedData = useMemo(() => {
    if (isLoading || !sort) return data;
    const col = schema.find((c) => c.id === sort.columnId);
    if (!col?.sortable) return data;
    const copy = [...data];
    copy.sort((a, b) => {
      const cmp = compareBySchema(col, a, b);
      return sort.dir === "desc" ? -cmp : cmp;
    });
    return copy;
  }, [data, schema, sort, isLoading]);

  const toggleSort = (columnId: string) => {
    const col = schema.find((c) => c.id === columnId);
    if (!col?.sortable) return;
    setSort((prev) => {
      if (prev?.columnId === columnId) {
        return { columnId, dir: prev.dir === "asc" ? "desc" : "asc" };
      }
      return { columnId, dir: "asc" };
    });
  };

  const totalRows = sortedData.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize) || 1);
  useEffect(() => {
    setPage((p) => Math.min(Math.max(1, p), totalPages));
  }, [totalPages]);

  const safePage = Math.min(page, totalPages);
  const from = totalRows === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const to = Math.min(safePage * pageSize, totalRows);

  const pageRows = sortedData.slice((safePage - 1) * pageSize, safePage * pageSize);

  const wrapClass = cn(
    embedded ? "rounded-none border-0 shadow-none bg-transparent overflow-hidden" : "rounded-bento border border-border/60 bg-card shadow-card overflow-hidden",
  );

  return (
    <div className={wrapClass}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-border/70 sticky top-0 z-[1]">
              {schema.map((col, index) => (
                <th
                  key={col.id}
                  scope="col"
                  className={headerCellClass(col.sortable, col.align, index)}
                  aria-sort={
                    !col.sortable
                      ? undefined
                      : sort?.columnId === col.id
                        ? sort.dir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                  }
                  onClick={() => col.sortable && toggleSort(col.id)}
                  onKeyDown={(e) => {
                    if (!col.sortable) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleSort(col.id);
                    }
                  }}
                  tabIndex={col.sortable ? 0 : undefined}
                  role={col.sortable ? "button" : undefined}
                >
                  <span
                    className={cn(
                      "inline-flex w-full items-center gap-1.5 font-sans",
                      headerFlexJustify(col.align),
                    )}
                  >
                    {col.header}
                    {col.sortable ? (
                      sort?.columnId === col.id ? (
                        sort.dir === "asc" ? (
                          <ChevronUp className={sortIcon} aria-hidden />
                        ) : (
                          <ChevronDown className={sortIcon} aria-hidden />
                        )
                      ) : (
                        <ArrowUpDown className={sortIcon} aria-hidden />
                      )
                    ) : null}
                  </span>
                </th>
              ))}
              {hasActions ? (
                <th
                  className="w-[52px] py-3 pl-2 pr-5 text-center bg-muted/30 backdrop-blur supports-[backdrop-filter]:bg-muted/40 font-semibold uppercase tracking-wide text-[10px] text-muted-foreground"
                  scope="col"
                  aria-hidden
                />
              ) : null}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr className="bg-card">
                <td colSpan={colCount} className="py-14 text-center">
                  <p className="font-sans text-sm text-muted-foreground">{loadingMessage}</p>
                </td>
              </tr>
            ) : totalRows === 0 ? (
              <tr className="bg-card">
                <td colSpan={colCount} className="py-14 text-center">
                  <p className="font-sans text-sm text-muted-foreground">{emptyMessage}</p>
                </td>
              </tr>
            ) : (
              pageRows.map((row, rowIdx) => {
                const displayIndex = (safePage - 1) * pageSize + rowIdx;
                return (
                  <tr
                    key={getRowId(row)}
                    className="group hover:[&>td]:bg-muted/35"
                  >
                    {schema.map((col, index) => (
                      <td
                        key={col.id}
                        className={bodyCellClass(
                          displayIndex,
                          col.align,
                          index,
                          schema.length,
                          hasActions ?? false,
                        )}
                      >
                        <SchemaCell col={col} row={row} />
                      </td>
                    ))}
                    {hasActions && getActions ? (
                      <td
                        className={cn(
                          "py-3.5 pl-2 pr-5 text-center align-middle border-b border-border/40 transition-colors",
                          displayIndex % 2 === 0 ? "bg-card" : "bg-muted/15",
                        )}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {getActions(row).map((action) => (
                              <DropdownMenuItem
                                key={action.label}
                                className={
                                  action.destructive ? "text-destructive" : undefined
                                }
                                onClick={() => action.onClick(row)}
                              >
                                {action.label}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    ) : null}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {!isLoading && totalRows > 0 && (
        <div className="flex flex-col gap-3 border-t border-border/60 bg-muted/20 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-sans text-xs text-muted-foreground tabular-nums">
            Mostrando <span className="font-mono text-foreground">{from}</span>–
            <span className="font-mono text-foreground">{to}</span> de{" "}
            <span className="font-mono text-foreground">{totalRows}</span>
          </p>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-full"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Página anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="min-w-[4.5rem] text-center font-mono text-xs tabular-nums text-muted-foreground">
              {safePage} / {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-full"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Próxima página"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
