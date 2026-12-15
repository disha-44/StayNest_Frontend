export {
  deriveStockStatus,
  getInventoryUnitMeta,
  getStockOutPurposeLabel,
  INVENTORY_UNITS,
  STOCK_OUT_PURPOSES,
} from "@/lib/constants/inventory";
export {
  ownerInventoryItemSchema,
  stockAdjustmentSchema,
  stockInSchema,
  stockOutSchema,
  type OwnerInventoryItemFormValues,
  type StockAdjustmentFormValues,
  type StockInFormValues,
  type StockOutFormValues,
} from "@/lib/validations/inventory";
export { inventoryService } from "@/mock/services/portal-services";
export type {
  DynamicMasterOptionDto,
  InventoryItemStatus,
  InventoryStockOutPurpose,
  InventoryStockStatus,
  InventoryTransactionType,
  InventoryUnitCode,
  OwnerInventoryItemDto,
  OwnerInventoryListResultDto,
  OwnerInventoryQueryParams,
  OwnerInventorySortOption,
  OwnerInventorySummaryDto,
  OwnerInventoryTransactionDto,
  RecordStockAdjustmentInput,
  RecordStockInInput,
  RecordStockOutInput,
  SaveOwnerInventoryItemInput,
} from "@/types/entities";

export type StockMovementType =
  | "OPENING"
  | "STOCK_IN"
  | "STOCK_OUT"
  | "ADJUSTMENT";

export const INVENTORY_MODULE = {
  key: "inventory",
  label: "Inventory & Stock",
  permissions: ["stock.issue"] as const,
} as const;
