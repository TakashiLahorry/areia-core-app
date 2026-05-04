import {
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  MoreVertical,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type {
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

const theadRow =
  "text-left text-xs text-muted-foreground border-b border-border bg-muted/30";
const thBase = "font-medium py-2.5 align-middle";
const bodyRow =
  "border-b border-border last:border-0 hover:bg-muted/30 transition-colors";
const sortIcon = "h-3 w-3 shrink-0 opacity-60";

function headerCellClass(index: number, sortable?: boolean) {
  return cn(thBase, index === 0 ? "pl-5 pr-3" : "px-3", sortable && "cursor-pointer select-none hover:text-foreground");
}

function bodyCellClass(index: number) {
  return cn(index === 0 ? "pl-5 pr-3 py-3" : "px-3 py-3");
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
        <span className="text-foreground">
          {value == null ? "" : String(value)}
        </span>
      );
    case "strong":
      return (
        <span className="font-medium text-foreground">
          {value == null ? "" : String(value)}
        </span>
      );
    case "mutedId":
      return (
        <span className="text-xs text-muted-foreground">
          {value == null ? "" : String(value)}
        </span>
      );
    case "promo": {
      const v = value as PromoCellValue;
      if (!v?.isPromo) {
        return <span className="text-muted-foreground">—</span>;
      }
      return (
        <span className="inline-block rounded px-2 py-0.5 text-xs font-medium bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400">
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
}: CrudDataTableProps<T>) {
  const [sort, setSort] = useState<{
    columnId: string;
    dir: "asc" | "desc";
  } | null>(null);

  const hasActions = Boolean(getActions);
  const colCount = schema.length + (hasActions ? 1 : 0);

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

  const rows = sortedData;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className={theadRow}>
            {schema.map((col, index) => (
              <th
                key={col.id}
                scope="col"
                className={headerCellClass(index, col.sortable)}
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
                <span className="inline-flex items-center gap-1.5" >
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
              <th className={cn(thBase, "w-8 px-3")} scope="col" />
            ) : null}
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <tr>
              <td colSpan={colCount} className="p-8 text-center">
                <p className="text-sm text-muted-foreground">{loadingMessage}</p>
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={colCount} className="p-8 text-center">
                <p className="text-sm text-muted-foreground">{emptyMessage}</p>
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={getRowId(row)} className={bodyRow}>
                {schema.map((col, index) => (
                  <td key={col.id} className={bodyCellClass(index)}>
                    <SchemaCell col={col} row={row} />
                  </td>
                ))}
                {hasActions && getActions ? (
                  <td className="px-3 py-3">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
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
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
