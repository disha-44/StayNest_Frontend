"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Calendar, RotateCcw, Search } from "lucide-react";
import { FormField } from "@/components/forms/form-field";
import { Badge } from "@/components/ui/badge";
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
  buildPropertiesSearchUrl,
  DEFAULT_PUBLIC_SEARCH_VALUES,
  getTodayIsoDate,
  publicPropertySearchSchema,
  type PublicPropertySearchValues,
} from "@/lib/validations/public-search";
import type { PublicSearchFilterOptionsDto } from "@/types/entities";

export interface PropertySearchProps {
  options: PublicSearchFilterOptionsDto;
}

export function PropertySearch({ options }: PropertySearchProps) {
  const router = useRouter();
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
    defaultValues: DEFAULT_PUBLIC_SEARCH_VALUES,
  });

  const selectedAmenities = useWatch({
    control,
    name: "amenities",
    defaultValue: [],
  });

  const toggleAmenity = (code: string) => {
    const exists = selectedAmenities.includes(code);
    const next = exists
      ? selectedAmenities.filter((c) => c !== code)
      : [...selectedAmenities, code];
    setValue("amenities", next, { shouldDirty: true, shouldValidate: true });
  };

  const onSubmit = (values: PublicPropertySearchValues) => {
    const targetUrl = buildPropertiesSearchUrl(values);
    router.push(targetUrl);
  };

  const handleReset = () => {
    reset(DEFAULT_PUBLIC_SEARCH_VALUES);
  };

  return (
    <section aria-labelledby="property-search-heading">
      <Card className="p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="property-search-heading"
              className="text-xl font-bold text-foreground sm:text-2xl"
            >
              Search accommodations
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Filter by locality, monthly budget, sharing setup, cooling, and move-in date.
            </p>
          </div>
          <Badge variant="neutral">Inquiry-ready search</Badge>
        </div>

        <CardContent className="p-0">
          <form
            action="/properties"
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="space-y-5"
          >
            <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FormField
                id="search-location"
                label="Location"
                error={errors.location?.message}
              >
                <Controller
                  control={control}
                  name="location"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="search-location" aria-label="Select location">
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
                id="search-budget"
                label="Monthly budget"
                error={errors.maxBudget?.message}
              >
                <Controller
                  control={control}
                  name="maxBudget"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="search-budget" aria-label="Select monthly budget">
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
                id="search-accommodation"
                label="Accommodation type"
                error={errors.accommodationType?.message}
              >
                <Controller
                  control={control}
                  name="accommodationType"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger
                        id="search-accommodation"
                        aria-label="Select accommodation type"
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
                id="search-sharing"
                label="Sharing type"
                error={errors.sharing?.message}
              >
                <Controller
                  control={control}
                  name="sharing"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="search-sharing" aria-label="Select sharing type">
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
                id="search-cooling"
                label="Cooling"
                error={errors.cooling?.message}
              >
                <Controller
                  control={control}
                  name="cooling"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="search-cooling" aria-label="Select cooling type">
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
                id="search-move-in"
                label="Preferred move-in"
                error={errors.moveInDate?.message}
              >
                <div className="relative">
                  <Calendar
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="search-move-in"
                    type="date"
                    min={minDate || undefined}
                    hasError={Boolean(errors.moveInDate)}
                    className="pl-10"
                    {...register("moveInDate")}
                  />
                </div>
              </FormField>
            </div>

            {/* Dynamic Amenity Toggle Chips */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-foreground">
                  Preferred amenities
                </span>
                {selectedAmenities.length > 0 && (
                  <span className="text-xs font-semibold text-primary">
                    {selectedAmenities.length} selected
                  </span>
                )}
              </div>
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="Filter by amenities"
              >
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
                Live bed availability is confirmed on inquiry submission, not inferred from
                preview cards.
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button type="button" variant="outline" onClick={handleReset}>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Clear filters
                </Button>
                <Button type="submit" size="default">
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Search properties
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
    </section>
  );
}
