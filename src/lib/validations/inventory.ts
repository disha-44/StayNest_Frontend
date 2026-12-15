import { z } from "zod";
import { nonEmptyStringSchema } from "@/lib/validations/common";
import { isValidCalendarIsoDate } from "@/lib/validations/public-search";

export const ownerInventoryItemSchema = z.object({
  sku: z
    .string()
    .trim()
    .min(2, "SKU / Reference must be at least 2 characters")
    .max(32, "SKU / Reference must be at most 32 characters")
    .regex(
      /^[A-Za-z0-9-]+$/,
      "SKU may only contain letters, numbers, and hyphens",
    ),
  name: nonEmptyStringSchema("Item name", 100),
  categoryCode: nonEmptyStringSchema("Inventory category", 60),
  description: z
    .string()
    .trim()
    .max(300, "Description must be at most 300 characters")
    .optional(),
  propertyId: nonEmptyStringSchema("Assigned property", 80),
  unitCode: z.enum([
    "PIECES",
    "PACKS",
    "KILOGRAMS",
    "LITRES",
    "BOTTLES",
    "BOXES",
  ]),
  openingStock: z.coerce
    .number({ error: "Opening stock must be a valid number" })
    .finite("Enter a valid opening stock quantity")
    .min(0, "Opening stock cannot be negative")
    .max(100000, "Opening stock cannot exceed 1,00,000"),
  reorderLevel: z.coerce
    .number({ error: "Reorder level must be a valid number" })
    .finite("Enter a valid reorder level")
    .min(0, "Reorder level cannot be negative")
    .max(100000, "Reorder level cannot exceed 1,00,000"),
  unitCost: z
    .union([z.literal(""), z.coerce.number().finite().min(0, "Unit cost cannot be negative").max(1000000)])
    .optional(),
  supplierReference: z
    .string()
    .trim()
    .max(80, "Supplier reference must be at most 80 characters")
    .optional(),
  itemStatus: z.enum(["ACTIVE", "INACTIVE"]),
  simulateFailure: z.boolean().optional(),
});

export type OwnerInventoryItemFormValues = z.infer<
  typeof ownerInventoryItemSchema
>;

export const stockInSchema = z.object({
  itemId: nonEmptyStringSchema("Inventory item", 80),
  quantity: z.coerce
    .number({ error: "Quantity must be a valid number" })
    .finite("Enter a valid quantity")
    .gt(0, "Stock-in quantity must be greater than zero")
    .max(100000, "Quantity cannot exceed 1,00,000"),
  transactionDate: z
    .string()
    .trim()
    .min(1, "Transaction date is required")
    .refine((val) => isValidCalendarIsoDate(val), {
      message: "Enter a valid calendar date (YYYY-MM-DD)",
    }),
  referenceNo: z
    .string()
    .trim()
    .max(60, "Reference / Invoice number must be at most 60 characters")
    .optional(),
  supplierReference: z
    .string()
    .trim()
    .max(80, "Supplier reference must be at most 80 characters")
    .optional(),
  notes: z
    .string()
    .trim()
    .max(300, "Notes must be at most 300 characters")
    .optional(),
  simulateFailure: z.boolean().optional(),
});

export type StockInFormValues = z.infer<typeof stockInSchema>;

export const stockOutSchema = z.object({
  itemId: nonEmptyStringSchema("Inventory item", 80),
  quantity: z.coerce
    .number({ error: "Quantity must be a valid number" })
    .finite("Enter a valid quantity")
    .gt(0, "Stock-out quantity must be greater than zero")
    .max(100000, "Quantity cannot exceed 1,00,000"),
  transactionDate: z
    .string()
    .trim()
    .min(1, "Transaction date is required")
    .refine((val) => isValidCalendarIsoDate(val), {
      message: "Enter a valid calendar date (YYYY-MM-DD)",
    }),
  purposeCode: z.enum([
    "HOUSEKEEPING",
    "MAINTENANCE",
    "KITCHEN",
    "RESIDENT_USE",
    "GENERAL_OPERATIONS",
    "OTHER",
  ]),
  referenceNo: z
    .string()
    .trim()
    .max(60, "Reference must be at most 60 characters")
    .optional(),
  notes: z
    .string()
    .trim()
    .max(300, "Notes must be at most 300 characters")
    .optional(),
  simulateFailure: z.boolean().optional(),
});

export type StockOutFormValues = z.infer<typeof stockOutSchema>;

export const stockAdjustmentSchema = z.object({
  itemId: nonEmptyStringSchema("Inventory item", 80),
  correctedQuantity: z.coerce
    .number({ error: "Corrected quantity must be a valid number" })
    .finite("Enter a valid stock count")
    .min(0, "Final stock balance cannot be negative")
    .max(100000, "Stock balance cannot exceed 1,00,000"),
  transactionDate: z
    .string()
    .trim()
    .min(1, "Adjustment date is required")
    .refine((val) => isValidCalendarIsoDate(val), {
      message: "Enter a valid calendar date (YYYY-MM-DD)",
    }),
  reason: nonEmptyStringSchema("Adjustment reason", 200),
  notes: z
    .string()
    .trim()
    .max(300, "Notes must be at most 300 characters")
    .optional(),
  simulateFailure: z.boolean().optional(),
});

export type StockAdjustmentFormValues = z.infer<typeof stockAdjustmentSchema>;
