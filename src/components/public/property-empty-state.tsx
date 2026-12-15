import Link from "next/link";
import { RotateCcw, SearchX } from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";

export interface PropertyEmptyStateProps {
  onClearFilters: () => void;
}

export function PropertyEmptyState({ onClearFilters }: PropertyEmptyStateProps) {
  return (
    <EmptyState
      icon={<SearchX className="h-6 w-6" aria-hidden="true" />}
      title="No properties found"
      description="Try changing your location, budget, or selected filters to discover more stays."
      action={
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <Button variant="primary" onClick={onClearFilters}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Clear All Filters
          </Button>
          <Button variant="outline" asChild>
            <Link href="/properties" onClick={onClearFilters}>
              Return to all properties
            </Link>
          </Button>
        </div>
      }
    />
  );
}
