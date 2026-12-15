"use client";

import * as React from "react";
import { ArrowUpDown } from "lucide-react";
import { MobilePropertyFilters } from "@/components/public/mobile-property-filters";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  PUBLIC_SORT_OPTIONS,
  type PublicPropertySearchValues,
} from "@/lib/validations/public-search";
import type { PaginationMeta } from "@/types/common";
import type {
  PublicPropertySortOption,
  PublicSearchFilterOptionsDto,
} from "@/types/entities";

export interface PropertyResultsToolbarProps {
  totalItems: number;
  pagination?: PaginationMeta;
  isLoading: boolean;
  sort: PublicPropertySortOption;
  onSortChange: (sort: PublicPropertySortOption) => void;
  filterOptions: PublicSearchFilterOptionsDto;
  filterValues: PublicPropertySearchValues;
  activeFilterCount: number;
  onApplyFilters: (values: PublicPropertySearchValues) => void;
  onResetFilters: () => void;
}

export function PropertyResultsToolbar({
  totalItems,
  pagination,
  isLoading,
  sort,
  onSortChange,
  filterOptions,
  filterValues,
  activeFilterCount,
  onApplyFilters,
  onResetFilters,
}: PropertyResultsToolbarProps) {
  const rangeText = React.useMemo(() => {
    if (isLoading) return "Updating property results…";
    if (totalItems === 0) return "0 matching properties";
    if (!pagination) {
      return `${totalItems} matching ${totalItems === 1 ? "property" : "properties"}`;
    }
    const start = (pagination.page - 1) * pagination.pageSize + 1;
    const end = Math.min(pagination.page * pagination.pageSize, totalItems);
    return `Showing ${start}–${end} of ${totalItems} ${totalItems === 1 ? "property" : "properties"}`;
  }, [isLoading, pagination, totalItems]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-border bg-card px-4 py-3 staynest-shadow-card">
      <div className="flex flex-wrap items-center gap-3">
        <MobilePropertyFilters
          options={filterOptions}
          values={filterValues}
          activeCount={activeFilterCount}
          onApply={onApplyFilters}
          onReset={onResetFilters}
        />

        <p className="staynest-money text-sm font-semibold text-foreground">
          {rangeText}
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        <span className="hidden items-center gap-1.5 text-xs font-semibold text-muted-foreground sm:inline-flex">
          <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
          Sort by
        </span>
        <div className="w-[195px]">
          <Select
            value={sort}
            onValueChange={(val) => {
              if (val) onSortChange(val as PublicPropertySortOption);
            }}
          >
            <SelectTrigger aria-label="Sort properties" className="min-h-[44px] text-sm">
              <SelectValue placeholder="Recommended" />
            </SelectTrigger>
            <SelectContent>
              {PUBLIC_SORT_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
