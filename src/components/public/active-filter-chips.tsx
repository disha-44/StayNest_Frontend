import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDateLabel, formatWholeMoney } from "@/lib/utils/format";
import type { PublicPropertySearchValues } from "@/lib/validations/public-search";
import type { PublicSearchFilterOptionsDto } from "@/types/entities";

export interface ActiveFilterChipItem {
  key: string;
  label: string;
  onRemove: () => void;
}

export interface ActiveFilterChipsProps {
  values: PublicPropertySearchValues;
  options: PublicSearchFilterOptionsDto;
  onChange: (nextValues: PublicPropertySearchValues) => void;
  onClearAll: () => void;
}

export function countActiveFilters(values: PublicPropertySearchValues): number {
  let count = 0;
  if (values.location && values.location !== "ALL") count += 1;
  if (values.maxBudget && values.maxBudget !== "ANY") count += 1;
  if (values.accommodationType && values.accommodationType !== "ALL") count += 1;
  if (values.sharing && values.sharing !== "ALL") count += 1;
  if (values.cooling && values.cooling !== "ALL") count += 1;
  if (values.moveInDate) count += 1;
  count += values.amenities.length;
  return count;
}

export function ActiveFilterChips({
  values,
  options,
  onChange,
  onClearAll,
}: ActiveFilterChipsProps) {
  const chips: ActiveFilterChipItem[] = [];

  if (values.location && values.location !== "ALL") {
    const locLabel =
      options.locations.find((l) => l.value === values.location)?.label ?? values.location;
    chips.push({
      key: "location",
      label: `Location: ${locLabel}`,
      onRemove: () => onChange({ ...values, location: "ALL" }),
    });
  }

  if (values.maxBudget && values.maxBudget !== "ANY") {
    const budgetNum = Number(values.maxBudget);
    chips.push({
      key: "maxBudget",
      label: Number.isFinite(budgetNum)
        ? `Max: ${formatWholeMoney(budgetNum)}/mo`
        : `Max: ${values.maxBudget}`,
      onRemove: () => onChange({ ...values, maxBudget: "ANY" }),
    });
  }

  if (values.accommodationType && values.accommodationType !== "ALL") {
    const accLabel =
      options.accommodationTypes.find((a) => a.code === values.accommodationType)
        ?.label ?? values.accommodationType;
    chips.push({
      key: "accommodationType",
      label: `Accommodation: ${accLabel}`,
      onRemove: () => onChange({ ...values, accommodationType: "ALL" }),
    });
  }

  if (values.sharing && values.sharing !== "ALL") {
    const sharingLabel =
      options.sharingTypes.find((s) => s.code === values.sharing)?.label ?? values.sharing;
    chips.push({
      key: "sharing",
      label: `Sharing: ${sharingLabel}`,
      onRemove: () => onChange({ ...values, sharing: "ALL" }),
    });
  }

  if (values.cooling && values.cooling !== "ALL") {
    const coolingLabel =
      options.coolingTypes.find((c) => c.code === values.cooling)?.label ?? values.cooling;
    chips.push({
      key: "cooling",
      label: `Cooling: ${coolingLabel}`,
      onRemove: () => onChange({ ...values, cooling: "ALL" }),
    });
  }

  if (values.moveInDate) {
    chips.push({
      key: "moveInDate",
      label: `Move-in: ${formatDateLabel(values.moveInDate)}`,
      onRemove: () => onChange({ ...values, moveInDate: "" }),
    });
  }

  for (const code of values.amenities) {
    const amenityLabel =
      options.amenities.find((a) => a.code === code)?.label ?? code;
    chips.push({
      key: `amenity-${code}`,
      label: amenityLabel,
      onRemove: () =>
        onChange({
          ...values,
          amenities: values.amenities.filter((item) => item !== code),
        }),
    });
  }

  if (chips.length === 0) return null;

  return (
    <div
      aria-label="Active search filters"
      className="flex flex-wrap items-center gap-2"
    >
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onRemove}
          aria-label={`Remove ${chip.label} filter`}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-primary/25 bg-secondary px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-secondary/80 staynest-focus cursor-pointer"
        >
          <span>{chip.label}</span>
          <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </button>
      ))}

      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onClearAll}
        className="text-xs font-semibold"
      >
        Clear all filters
      </Button>
    </div>
  );
}
