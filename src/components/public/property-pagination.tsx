import { Pagination } from "@/components/tables/pagination";
import type { PaginationMeta } from "@/types/common";

export interface PropertyPaginationProps {
  meta?: PaginationMeta;
  onPageChange: (page: number) => void;
}

export function PropertyPagination({ meta, onPageChange }: PropertyPaginationProps) {
  if (!meta || meta.totalPages <= 1) return null;

  return (
    <div className="rounded-[16px] border border-border bg-card px-4 py-3 staynest-shadow-card">
      <Pagination meta={meta} onPageChange={onPageChange} className="pt-0" />
    </div>
  );
}
