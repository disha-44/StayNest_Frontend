import type {
  InventoryStockOutPurpose,
  InventoryStockStatus,
  InventoryUnitCode,
} from "@/types/entities";

export interface InventoryUnitMeta {
  code: InventoryUnitCode;
  label: string;
  shortLabel: string;
}

export const INVENTORY_UNITS: InventoryUnitMeta[] = [
  { code: "PIECES", label: "Pieces", shortLabel: "pcs" },
  { code: "PACKS", label: "Packs", shortLabel: "packs" },
  { code: "KILOGRAMS", label: "Kilograms", shortLabel: "kg" },
  { code: "LITRES", label: "Litres", shortLabel: "L" },
  { code: "BOTTLES", label: "Bottles", shortLabel: "bottles" },
  { code: "BOXES", label: "Boxes", shortLabel: "boxes" },
];

export function getInventoryUnitMeta(code: string): InventoryUnitMeta {
  return (
    INVENTORY_UNITS.find((u) => u.code === code) ?? {
      code: "PIECES",
      label: "Pieces",
      shortLabel: "pcs",
    }
  );
}

export interface StockOutPurposeOption {
  code: InventoryStockOutPurpose;
  label: string;
}

export const STOCK_OUT_PURPOSES: StockOutPurposeOption[] = [
  { code: "HOUSEKEEPING", label: "Housekeeping" },
  { code: "MAINTENANCE", label: "Maintenance" },
  { code: "KITCHEN", label: "Kitchen" },
  { code: "RESIDENT_USE", label: "Resident Use" },
  { code: "GENERAL_OPERATIONS", label: "General Operations" },
  { code: "OTHER", label: "Other" },
];

export function getStockOutPurposeLabel(code: string): string {
  return STOCK_OUT_PURPOSES.find((p) => p.code === code)?.label ?? "General Operations";
}

export function deriveStockStatus(
  currentStock: number,
  reorderLevel: number,
): InventoryStockStatus {
  if (currentStock <= 0) return "OUT_OF_STOCK";
  if (currentStock <= reorderLevel) return "LOW_STOCK";
  return "IN_STOCK";
}
