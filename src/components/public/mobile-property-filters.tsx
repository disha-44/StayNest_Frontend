"use client";

import * as React from "react";
import { SlidersHorizontal } from "lucide-react";
import { PropertyFiltersForm } from "@/components/public/property-filters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import type { PublicPropertySearchValues } from "@/lib/validations/public-search";
import type { PublicSearchFilterOptionsDto } from "@/types/entities";

export interface MobilePropertyFiltersProps {
  options: PublicSearchFilterOptionsDto;
  values: PublicPropertySearchValues;
  activeCount: number;
  onApply: (values: PublicPropertySearchValues) => void;
  onReset: () => void;
}

export function MobilePropertyFilters({
  options,
  values,
  activeCount,
  onApply,
  onReset,
}: MobilePropertyFiltersProps) {
  const [open, setOpen] = React.useState(false);

  const handleApply = (nextValues: PublicPropertySearchValues) => {
    onApply(nextValues);
    setOpen(false);
  };

  const handleReset = () => {
    onReset();
    setOpen(false);
  };

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <Button variant="outline" size="sm" className="lg:hidden">
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          Filters
          {activeCount > 0 && (
            <Badge variant="lilac" className="ml-0.5 px-2 py-0.5 text-[11px]">
              {activeCount}
            </Badge>
          )}
        </Button>
      </DrawerTrigger>

      <DrawerContent side="bottom">
        <DrawerHeader>
          <DrawerTitle>Filter accommodations</DrawerTitle>
          <DrawerDescription>
            Refine properties by locality, monthly budget, sharing, cooling, and amenities.
          </DrawerDescription>
        </DrawerHeader>

        <PropertyFiltersForm
          options={options}
          values={values}
          onApply={handleApply}
          onReset={handleReset}
          idPrefix="mobile-filter"
          submitLabel="Apply Filters"
        />
      </DrawerContent>
    </Drawer>
  );
}
