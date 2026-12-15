"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ErrorState } from "@/components/feedback/error-state";
import { Skeleton } from "@/components/feedback/skeleton";
import {
  ActiveFilterChips,
  countActiveFilters,
} from "@/components/public/active-filter-chips";
import { PropertyFilters } from "@/components/public/property-filters";
import { PropertyPagination } from "@/components/public/property-pagination";
import { PropertyResultsGrid } from "@/components/public/property-results-grid";
import { PropertyResultsToolbar } from "@/components/public/property-results-toolbar";
import { Badge } from "@/components/ui/badge";
import { formatDateLabel } from "@/lib/utils/format";
import {
  buildPropertiesSearchUrl,
  DEFAULT_PUBLIC_SEARCH_VALUES,
  parsePropertiesQuery,
  toPropertySearchParams,
  type PublicPropertySearchValues,
} from "@/lib/validations/public-search";
import { publicPropertyService } from "@/mock/services/public-property.service";
import type { PaginationMeta } from "@/types/common";
import type {
  PublicFeaturedPropertyDto,
  PublicPropertySortOption,
  PublicSearchFilterOptionsDto,
} from "@/types/entities";

const PAGE_SIZE = 6;

export interface PropertyListingViewProps {
  initialFilterOptions?: PublicSearchFilterOptionsDto;
  initialProperties?: PublicFeaturedPropertyDto[];
  initialPagination?: PaginationMeta;
}

export function PropertyListingView({
  initialFilterOptions,
  initialProperties,
  initialPagination,
}: PropertyListingViewProps = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const initialHasNoQuery = searchParams.toString() === "";

  const [filterOptions, setFilterOptions] =
    React.useState<PublicSearchFilterOptionsDto | null>(
      initialFilterOptions ?? null,
    );
  const [optionsError, setOptionsError] = React.useState<string | null>(null);

  const [properties, setProperties] = React.useState<PublicFeaturedPropertyDto[]>(
    initialHasNoQuery && initialProperties ? initialProperties : [],
  );
  const [pagination, setPagination] = React.useState<PaginationMeta | undefined>(
    initialHasNoQuery ? initialPagination : undefined,
  );
  const [isLoading, setIsLoading] = React.useState<boolean>(
    !(initialHasNoQuery && initialProperties),
  );
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);
  const [refreshTick, setRefreshTick] = React.useState<number>(0);

  // 1. Load configurable filter options from repository/service when not SSR-provided
  React.useEffect(() => {
    if (initialFilterOptions && refreshTick === 0) return;
    let active = true;

    async function loadFilterOptions() {
      const res = await publicPropertyService.getSearchFilterOptions();
      if (!active) return;

      if (!res.success) {
        setOptionsError(res.error.message);
        setIsLoading(false);
        return;
      }

      setOptionsError(null);
      setFilterOptions(res.data);
    }

    void loadFilterOptions();
    return () => {
      active = false;
    };
  }, [initialFilterOptions, refreshTick]);

  // 2. Parse & sanitize URL query parameters safely against active master options
  const parsedQuery = React.useMemo(() => {
    if (!filterOptions) {
      return parsePropertiesQuery(searchParams);
    }
    return parsePropertiesQuery(searchParams, {
      locations: filterOptions.locations.map((l) => l.value),
      budgets: filterOptions.budgets.map((b) => b.value),
      accommodationTypes: filterOptions.accommodationTypes.map((a) => a.code),
      sharing: filterOptions.sharingTypes.map((s) => s.code),
      cooling: filterOptions.coolingTypes.map((c) => c.code),
      amenities: filterOptions.amenities.map((a) => a.code),
    });
  }, [searchParams, filterOptions]);

  // 3. Query repository/service whenever parsed URL state changes
  React.useEffect(() => {
    if (!filterOptions) return;

    let active = true;

    async function fetchResults() {
      const res = await publicPropertyService.searchProperties(
        toPropertySearchParams(parsedQuery, PAGE_SIZE),
      );
      if (!active) return;

      if (!res.success) {
        setErrorMessage(res.error.message);
        setRequestId(res.requestId);
        setIsLoading(false);
        return;
      }

      setErrorMessage(null);
      setProperties(res.data);
      setPagination(res.meta.pagination);
      setRequestId(res.requestId);
      setIsLoading(false);
    }

    void fetchResults();
    return () => {
      active = false;
    };
  }, [filterOptions, parsedQuery, refreshTick]);

  const navigateWithState = React.useCallback(
    (
      nextFilters: PublicPropertySearchValues,
      nextSort: PublicPropertySortOption,
      nextPage: number,
    ) => {
      setIsLoading(true);
      const url = buildPropertiesSearchUrl(nextFilters, {
        sort: nextSort,
        page: nextPage,
      });
      // Preserve pathname safety while pushing URL state for back/forward and refresh
      const target = url.startsWith("/properties")
        ? url.replace("/properties", pathname || "/properties")
        : url;
      router.push(target, { scroll: false });
    },
    [pathname, router],
  );

  const handleApplyFilters = (nextValues: PublicPropertySearchValues) => {
    navigateWithState(nextValues, parsedQuery.sort, 1);
  };

  const handleResetFilters = () => {
    navigateWithState(DEFAULT_PUBLIC_SEARCH_VALUES, "recommended", 1);
  };

  const handleClearAll = () => {
    navigateWithState(DEFAULT_PUBLIC_SEARCH_VALUES, "recommended", 1);
  };

  const handleSortChange = (nextSort: PublicPropertySortOption) => {
    if (!nextSort || nextSort === parsedQuery.sort) return;
    navigateWithState(parsedQuery.filters, nextSort, 1);
  };

  const handlePageChange = (nextPage: number) => {
    navigateWithState(parsedQuery.filters, parsedQuery.sort, nextPage);
  };

  const retryLoad = () => {
    setIsLoading(true);
    setErrorMessage(null);
    setOptionsError(null);
    setRefreshTick((t) => t + 1);
  };

  if (optionsError) {
    return <ErrorState message={optionsError} onRetry={retryLoad} />;
  }

  if (!filterOptions) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading property directory">
        <Skeleton className="h-24 w-full rounded-[20px]" />
        <Skeleton className="h-44 w-full rounded-[20px]" />
        <Skeleton className="h-16 w-full rounded-[16px]" />
      </div>
    );
  }

  const totalItems = pagination?.totalItems ?? properties.length;
  const activeFilterCount = countActiveFilters(parsedQuery.filters);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Page Introduction */}
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">
            STAYNEST DIRECTORY · DEMO CATALOG
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Find your next comfortable stay
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Explore PGs, hostels, and co-living spaces that match your location, budget,
            and lifestyle.
          </p>
        </div>

        <Badge variant="lilac" className="staynest-money px-3.5 py-1.5 text-sm">
          {isLoading
            ? "Loading…"
            : `${totalItems} matching ${totalItems === 1 ? "property" : "properties"}`}
        </Badge>
      </section>

      {/* Desktop Inline Filters */}
      <PropertyFilters
        options={filterOptions}
        values={parsedQuery.filters}
        onApply={handleApplyFilters}
        onReset={handleResetFilters}
      />

      {/* Results Toolbar + Active Filter Chips */}
      <div className="space-y-3">
        <PropertyResultsToolbar
          totalItems={totalItems}
          pagination={pagination}
          isLoading={isLoading}
          sort={parsedQuery.sort}
          onSortChange={handleSortChange}
          filterOptions={filterOptions}
          filterValues={parsedQuery.filters}
          activeFilterCount={activeFilterCount}
          onApplyFilters={handleApplyFilters}
          onResetFilters={handleResetFilters}
        />

        <ActiveFilterChips
          values={parsedQuery.filters}
          options={filterOptions}
          onChange={handleApplyFilters}
          onClearAll={handleClearAll}
        />

        {parsedQuery.filters.moveInDate && (
          <p
            data-testid="listing-move-in-context"
            className="rounded-[14px] border border-primary/20 bg-secondary/45 px-4 py-2.5 text-xs leading-relaxed text-foreground/90 sm:text-sm"
          >
            Searching with preferred move-in context:{" "}
            <strong className="font-semibold text-primary">
              {formatDateLabel(parsedQuery.filters.moveInDate)}
            </strong>
            . Matching catalog cards reflect property attributes; live bed availability is
            confirmed on inquiry.
          </p>
        )}
      </div>

      {/* Results Grid / Loading / Empty / Error */}
      <section aria-labelledby="listing-results-heading">
        <h2 id="listing-results-heading" className="sr-only">
          Matching properties
        </h2>
        <PropertyResultsGrid
          properties={properties}
          amenities={filterOptions.amenities}
          moveInDate={parsedQuery.filters.moveInDate || undefined}
          isLoading={isLoading}
          errorMessage={errorMessage}
          requestId={requestId}
          onRetry={retryLoad}
          onClearFilters={handleClearAll}
        />
      </section>

      {/* Pagination */}
      {!isLoading && !errorMessage && totalItems > 0 && (
        <PropertyPagination meta={pagination} onPageChange={handlePageChange} />
      )}
    </div>
  );
}
