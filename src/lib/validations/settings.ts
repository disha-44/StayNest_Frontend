import { z } from "zod";
import {
  emailSchema,
  indianPhoneSchema,
  nonEmptyStringSchema,
} from "@/lib/validations/common";
import type { MasterGroupType } from "@/types/entities";

export const MASTER_GROUP_METADATA: {
  group: MasterGroupType;
  label: string;
  description: string;
}[] = [
  {
    group: "ACCOMMODATION_TYPE",
    label: "Accommodation Types",
    description: "Ladies PG, Gents PG, and Co-living classifications.",
  },
  {
    group: "ROOM_CATEGORY",
    label: "Sharing / Room Categories",
    description: "Single, Double, Triple sharing occupancy templates.",
  },
  {
    group: "ROOM_TYPE",
    label: "Room Types",
    description: "Standard, Twin, and Studio room physical configurations.",
  },
  {
    group: "COOLING_TYPE",
    label: "Cooling Types",
    description: "AC and Non-AC classification codes.",
  },
  {
    group: "BED_TYPE",
    label: "Bed Types",
    description: "Physical bed frames tracked in room inventory.",
  },
  {
    group: "AMENITY",
    label: "Amenities",
    description: "Property & room amenities synced across listings.",
  },
  {
    group: "MEAL_SLOT",
    label: "Meal Slots & Types",
    description: "Daily mess dining windows used in /admin/meals.",
  },
  {
    group: "STAFF_ROLE",
    label: "Staff Roles",
    description: "Operational job roles assigned in /admin/staff.",
  },
  {
    group: "SERVICE_CATEGORY",
    label: "Service Categories",
    description: "Maintenance & ticket categories in /admin/services.",
  },
  {
    group: "INVENTORY_CATEGORY",
    label: "Inventory Categories",
    description: "Stock & consumables categories in /admin/inventory.",
  },
  {
    group: "PAYMENT_MODE",
    label: "Payment Modes",
    description: "Settlement channels supported in /admin/finance.",
  },
  {
    group: "PAYMENT_CATEGORY",
    label: "Payment Categories",
    description: "Receipt types tracked in /admin/finance.",
  },
  {
    group: "EXPENSE_CATEGORY",
    label: "Expense Categories",
    description: "Operating expense heads tracked in /admin/finance.",
  },
];

export const propertySettingsSchema = z.object({
  name: nonEmptyStringSchema("Property display name", 100),
  propertyTypeCode: z.enum(["PG_COLIVING", "COLIVING", "PG", "HOSTEL"]),
  accommodationType: z.enum(["LADIES", "GENTS", "CO_LIVING"]),
  locality: nonEmptyStringSchema("Locality", 100),
  city: nonEmptyStringSchema("City", 80),
  addressLine: nonEmptyStringSchema("Street address", 200),
  contactPhone: indianPhoneSchema,
  contactEmail: emailSchema,
  shortDescription: nonEmptyStringSchema("Property description", 400).refine(
    (v) => v.trim().length >= 15,
    { message: "Property description must be at least 15 characters" },
  ),
  operatingStatus: z.enum(["ACTIVE", "INACTIVE"]),
  published: z.boolean(),
  reason: z.string().trim().max(200, "Reason cannot exceed 200 characters").optional(),
  simulateFailure: z.boolean().optional(),
});

export type PropertySettingsFormValues = z.infer<typeof propertySettingsSchema>;

export const generalPreferencesSchema = z.object({
  defaultReportPeriod: z.enum([
    "TODAY",
    "LAST_7_DAYS",
    "LAST_30_DAYS",
    "THIS_MONTH",
    "PREVIOUS_MONTH",
  ]),
  dateFormat: z.enum(["DD MMM YYYY", "YYYY-MM-DD", "DD/MM/YYYY"]),
  currencyDisplay: z.enum(["INR_SYMBOL", "INR_CODE"]),
  defaultTablePageSize: z.union([z.literal(4), z.literal(5), z.literal(10)]),
  compactTables: z.boolean(),
  showDemoBadges: z.boolean(),
  simulateFailure: z.boolean().optional(),
});

export type GeneralPreferencesFormValues = z.infer<
  typeof generalPreferencesSchema
>;

export const operationalSettingsSchema = z.object({
  mealsServiceEnabled: z.boolean(),
  mealPolicyNote: nonEmptyStringSchema("Meal policy note", 300),
  defaultBillingDay: z
    .number({ error: "Enter a billing day between 1 and 28" })
    .int("Billing day must be a whole number")
    .min(1, "Billing day must be at least 1")
    .max(28, "Billing day cannot exceed 28"),
  defaultNoticePeriodDays: z.union([
    z.literal(15),
    z.literal(30),
    z.literal(45),
    z.literal(60),
  ]),
  requireNoticeBeforeCheckout: z.boolean(),
  allowPublicVisitRequests: z.boolean(),
  serviceRequestSlaDays: z
    .number({ error: "Enter target SLA days between 1 and 14" })
    .int("SLA days must be a whole number")
    .min(1, "SLA target must be at least 1 day")
    .max(14, "SLA target cannot exceed 14 days"),
  reason: z.string().trim().max(200, "Reason cannot exceed 200 characters").optional(),
  simulateFailure: z.boolean().optional(),
});

export type OperationalSettingsFormValues = z.infer<
  typeof operationalSettingsSchema
>;

export const notificationPreferencesSchema = z.object({
  bookingAlerts: z.boolean(),
  paymentAlerts: z.boolean(),
  serviceRequestAlerts: z.boolean(),
  lowStockAlerts: z.boolean(),
  mealAlerts: z.boolean(),
  simulateFailure: z.boolean().optional(),
});

export type NotificationPreferencesFormValues = z.infer<
  typeof notificationPreferencesSchema
>;

export const dynamicMasterValueSchema = z.object({
  group: nonEmptyStringSchema("Master category", 50),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^[A-Z0-9_]{2,40}$/,
      "Code must be 2–40 uppercase letters, digits, or underscores",
    ),
  label: nonEmptyStringSchema("Display label", 60),
  sortOrder: z
    .number({ error: "Enter a valid sort order" })
    .int("Sort order must be a whole number")
    .min(1, "Sort order must be at least 1")
    .max(999, "Sort order cannot exceed 999"),
  isActive: z.boolean(),
  reason: z.string().trim().max(200, "Reason cannot exceed 200 characters").optional(),
  simulateFailure: z.boolean().optional(),
});

export type DynamicMasterValueFormValues = z.infer<
  typeof dynamicMasterValueSchema
>;
