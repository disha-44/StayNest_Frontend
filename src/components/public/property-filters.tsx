"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Calendar, RotateCcw, SlidersHorizontal } from "lucide-react";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils/cn";
import {
  DEFAULT_PUBLIC_SEARCH_VALUES,
  getTodayIsoDate,
  publicPropertySearchSchema,
  serializeSearchFilters,
  type PublicPropertySearchValues,
} from "@/lib/validations/public-search";
import type { PublicSearchFilterOptionsDto } from "@/types/entities";

export interface PropertyFiltersFormProps {
  options: PublicSearchFilterOptionsDto;
  values: PublicPropertySearchValues;
  onApply: (values: PublicPropertySearchValues) => void;
  onReset: () => void;
  idPrefix?: string;
  submitLabel?: string;
  className?: string;
}

export function PropertyFiltersForm({
  options,
  values,
  onApply,
  onReset,
  idPrefix = "listing",
  submitLabel = "Apply filters",
  className,
}: PropertyFiltersFormProps) {
  const [minDate, setMinDate] = React.useState<string>("");

  React.useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      setMinDate(getTodayIsoDate());
    });
    return () => cancelAnimationFrame(rafId);
  }, []);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<PublicPropertySearchValues>({
    resolver: zodResolver(publicPropertySearchSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: values,
  });

  // Synchronize form ONLY when the applied URL filter values actually change
  // (e.g. chip removal, reset, or browser navigation), NOT when sort or page changes.
  const incomingFilterKey = serializeSearchFilters(values);
  const prevIncomingKeyRef = React.useRef<string>(incomingFilterKey);

  React.useEffect(() => {
    if (prevIncomingKeyRef.current !== incomingFilterKey) {
      prevIncomingKeyRef.current = incomingFilterKey;
      reset(values);
    }
  }, [incomingFilterKey, values, reset]);

  const selectedAmenities = useWatch({
    control,
    name: "amenities",
    defaultValue: values.amenities,
  });

  const toggleAmenity = (code: string) => {
    const exists = selectedAmenities.includes(code);
    const next = exists
      ? selectedAmenities.filter((c) => c !== code)
      : [...selectedAmenities, code];
    setValue("amenities", next, { shouldDirty: true, shouldValidate: true });
  };

  const handleReset = () => {
    reset(DEFAULT_PUBLIC_SEARCH_VALUES);
    onReset();
  };

  return (
    <form
      onSubmit={handleSubmit(onApply)}
      noValidate
      className={cn("space-y-5", className)}
    >
      <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <FormField
          id={`${idPrefix}-location`}
          label="Location"
          error={errors.location?.message}
        >
          <Controller
            control={control}
            name="location"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(val) => {
                  if (val) field.onChange(val);
                }}
              >
                <SelectTrigger id={`${idPrefix}-location`} aria-label="Filter by location">
                  <SelectValue placeholder="All localities" />
                </SelectTrigger>
                <SelectContent>
                  {options.locations.map((loc) => (
                    <SelectItem key={loc.value} value={loc.value}>
                      {loc.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField
          id={`${idPrefix}-budget`}
          label="Monthly budget"
          error={errors.maxBudget?.message}
        >
          <Controller
            control={control}
            name="maxBudget"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(val) => {
                  if (val) field.onChange(val);
                }}
              >
                <SelectTrigger id={`${idPrefix}-budget`} aria-label="Filter by monthly budget">
                  <SelectValue placeholder="Any budget" />
                </SelectTrigger>
                <SelectContent>
                  {options.budgets.map((budget) => (
                    <SelectItem key={budget.value} value={budget.value}>
                      {budget.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField
          id={`${idPrefix}-accommodation`}
          label="Accommodation type"
          error={errors.accommodationType?.message}
        >
          <Controller
            control={control}
            name="accommodationType"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(val) => {
                  if (val) field.onChange(val);
                }}
              >
                <SelectTrigger
                  id={`${idPrefix}-accommodation`}
                  aria-label="Filter by accommodation type"
                >
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All</SelectItem>
                  {options.accommodationTypes.map((acc) => (
                    <SelectItem key={acc.id} value={acc.code}>
                      {acc.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField
          id={`${idPrefix}-sharing`}
          label="Sharing type"
          error={errors.sharing?.message}
        >
          <Controller
            control={control}
            name="sharing"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(val) => {
                  if (val) field.onChange(val);
                }}
              >
                <SelectTrigger id={`${idPrefix}-sharing`} aria-label="Filter by sharing type">
                  <SelectValue placeholder="All sharing types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All sharing types</SelectItem>
                  {options.sharingTypes.map((st) => (
                    <SelectItem key={st.id} value={st.code}>
                      {st.label} sharing
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField
          id={`${idPrefix}-cooling`}
          label="Cooling"
          error={errors.cooling?.message}
        >
          <Controller
            control={control}
            name="cooling"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(val) => {
                  if (val) field.onChange(val);
                }}
              >
                <SelectTrigger id={`${idPrefix}-cooling`} aria-label="Filter by cooling preference">
                  <SelectValue placeholder="AC & Non-AC" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">AC &amp; Non-AC</SelectItem>
                  {options.coolingTypes.map((ct) => (
                    <SelectItem key={ct.id} value={ct.code}>
                      {ct.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField
          id={`${idPrefix}-move-in`}
          label="Preferred move-in"
          error={errors.moveInDate?.message}
        >
          <div className="relative">
            <Calendar
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id={`${idPrefix}-move-in`}
              type="date"
              min={minDate || undefined}
              hasError={Boolean(errors.moveInDate)}
              className="pl-10"
              {...register("moveInDate")}
            />
          </div>
        </FormField>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-foreground">Amenities</span>
          {selectedAmenities.length > 0 && (
            <span className="text-xs font-semibold text-primary">
              {selectedAmenities.length} selected
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by amenities">
          {options.amenities.map((amenity) => {
            const active = selectedAmenities.includes(amenity.code);
            return (
              <button
                key={amenity.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleAmenity(amenity.code)}
                className={cn(
                  "min-h-[44px] rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors staynest-focus cursor-pointer",
                  active
                    ? "border-primary bg-secondary text-primary"
                    : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                {amenity.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          Filters combine together. Real bed availability is checked on booking inquiry.
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button type="button" variant="outline" onClick={handleReset}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset
          </Button>
          <Button type="submit">
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}

export interface PropertyFiltersProps {
  options: PublicSearchFilterOptionsDto;
  values: PublicPropertySearchValues;
  onApply: (values: PublicPropertySearchValues) => void;
  onReset: () => void;
}

export function PropertyFilters({
  options,
  values,
  onApply,
  onReset,
}: PropertyFiltersProps) {
  return (
    <section aria-label="Search filters" className="hidden lg:block">
      <Card className="p-6">
        <CardContent className="p-0">
          <PropertyFiltersForm
            options={options}
            values={values}
            onApply={onApply}
            onReset={onReset}
            idPrefix="desktop-filter"
          />
        </CardContent>
      </Card>
    </section>
  );
}
