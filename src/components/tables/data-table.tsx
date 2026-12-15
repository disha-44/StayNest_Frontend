import * as React from "react";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Skeleton } from "@/components/feedback/skeleton";
import { Pagination } from "@/components/tables/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { PaginationMeta } from "@/types/common";

export interface DataTableColumn<TItem> {
  key: string;
  header: string;
  className?: string;
  renderCell: (row: TItem) => React.ReactNode;
}

export interface DataTableProps<TItem> {
  columns: DataTableColumn<TItem>[];
  data: TItem[];
  getRowKey: (row: TItem) => string;
  isLoading?: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  pagination?: PaginationMeta;
  onPageChange?: (page: number) => void;
}

export function DataTable<TItem>({
  columns,
  data,
  getRowKey,
  isLoading = false,
  errorMessage = null,
  onRetry,
  emptyTitle = "No records found",
  emptyDescription = "Records will appear here once added or matched by your filters.",
  emptyAction,
  pagination,
  onPageChange,
}: DataTableProps<TItem>) {
  if (errorMessage) {
    return <ErrorState message={errorMessage} onRetry={onRetry} />;
  }

  if (isLoading) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading table rows"
        className="space-y-2.5 rounded-[20px] border border-border bg-card p-4"
      >
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div>
      <div className="overflow-hidden rounded-[20px] border border-border bg-card staynest-shadow-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {columns.map((col) => (
                <TableHead key={col.key} className={col.className}>
                  {col.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row) => (
              <TableRow key={getRowKey(row)}>
                {columns.map((col) => (
                  <TableCell key={col.key} className={col.className}>
                    {col.renderCell(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {pagination && onPageChange && (
        <Pagination meta={pagination} onPageChange={onPageChange} />
      )}
    </div>
  );
}
