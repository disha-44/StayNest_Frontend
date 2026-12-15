import { z } from "zod";
import { nonEmptyStringSchema } from "@/lib/validations/common";
import {
  getTodayIsoDate,
  isValidCalendarIsoDate,
} from "@/lib/validations/public-search";
import type {
  MealDayCode,
  MealDietType,
  MealSlotCode,
  MealSubscriptionStatus,
} from "@/types/entities";

export const MEAL_DAY_ORDER: { dayCode: MealDayCode; dayLabel: string }[] = [
  { dayCode: "MON", dayLabel: "Monday" },
  { dayCode: "TUE", dayLabel: "Tuesday" },
  { dayCode: "WED", dayLabel: "Wednesday" },
  { dayCode: "THU", dayLabel: "Thursday" },
  { dayCode: "FRI", dayLabel: "Friday" },
  { dayCode: "SAT", dayLabel: "Saturday" },
  { dayCode: "SUN", dayLabel: "Sunday" },
];

export const MEAL_DIET_OPTIONS: { code: MealDietType; label: string }[] = [
  { code: "VEG", label: "Veg" },
  { code: "VEG_AND_NON_VEG", label: "Veg & Non-Veg Options" },
  { code: "NON_VEG", label: "Non-Veg" },
];

export function getMealDietLabel(dietType: MealDietType): string {
  return (
    MEAL_DIET_OPTIONS.find((item) => item.code === dietType)?.label ?? "Veg"
  );
}

export function resolveIsoWeekday(isoDate: string): {
  dayCode: MealDayCode;
  dayLabel: string;
} {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
  const jsDay = dt.getUTCDay(); // 0=SUN, 1=MON..6=SAT
  const idx = jsDay === 0 ? 6 : jsDay - 1;
  return MEAL_DAY_ORDER[idx] ?? MEAL_DAY_ORDER[0];
}

export const ALLOWED_MEAL_SUBSCRIPTION_TRANSITIONS: Record<
  MealSubscriptionStatus,
  MealSubscriptionStatus[]
> = {
  ACTIVE: ["PAUSED", "CANCELLED", "EXPIRED"],
  PAUSED: ["ACTIVE", "CANCELLED", "EXPIRED"],
  CANCELLED: [],
  EXPIRED: [],
};

export function getAllowedMealSubscriptionTransitions(
  status: MealSubscriptionStatus,
): MealSubscriptionStatus[] {
  return ALLOWED_MEAL_SUBSCRIPTION_TRANSITIONS[status] ?? [];
}

export function isMealSubscriptionOngoing(
  status: MealSubscriptionStatus,
): boolean {
  return status === "ACTIVE" || status === "PAUSED";
}

export function doSubscriptionRangesOverlap(
  aStart: string,
  aEnd: string | undefined,
  bStart: string,
  bEnd: string | undefined,
): boolean {
  const effectiveAEnd = aEnd || "9999-12-31";
  const effectiveBEnd = bEnd || "9999-12-31";
  return aStart <= effectiveBEnd && bStart <= effectiveAEnd;
}

export const mealScheduleSchema = z.object({
  scheduleDate: z
    .string()
    .trim()
    .refine((val) => isValidCalendarIsoDate(val), {
      message: "Enter a valid schedule date (YYYY-MM-DD)",
    }),
  slotCode: z.enum(["BREAKFAST", "LUNCH", "SNACKS", "DINNER"]),
  mealName: nonEmptyStringSchema("Meal name", 120),
  description: nonEmptyStringSchema("Description", 500),
  dietType: z.enum(["VEG", "NON_VEG", "VEG_AND_NON_VEG"]),
  publishStatus: z.enum(["PUBLISHED", "DRAFT"]),
  simulateFailure: z.boolean().optional(),
});

export type MealScheduleFormValues = z.infer<typeof mealScheduleSchema>;

export const mealPlanSchema = z.object({
  name: nonEmptyStringSchema("Plan name", 80),
  description: nonEmptyStringSchema("Plan description", 300),
  includedSlots: z
    .array(z.enum(["BREAKFAST", "LUNCH", "SNACKS", "DINNER"]))
    .min(1, "Select at least one included meal slot"),
  dietType: z.enum(["VEG", "NON_VEG", "VEG_AND_NON_VEG"]),
  monthlyPrice: z
    .number({ error: "Enter a valid price amount" })
    .min(0, "Plan price cannot be negative")
    .max(50000, "Plan price exceeds maximum mock allowance (₹50,000)"),
  billingInterval: z.enum(["MONTHLY", "WEEKLY"]),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  simulateFailure: z.boolean().optional(),
});

export type MealPlanFormValues = z.infer<typeof mealPlanSchema>;

export const mealSubscriptionSchema = z
  .object({
    residentId: nonEmptyStringSchema("Resident", 60),
    mealPlanId: nonEmptyStringSchema("Meal plan", 60),
    startDate: z
      .string()
      .trim()
      .refine((val) => isValidCalendarIsoDate(val), {
        message: "Enter a valid start date (YYYY-MM-DD)",
      }),
    endDate: z
      .string()
      .trim()
      .refine((val) => !val || isValidCalendarIsoDate(val), {
        message: "Enter a valid end date (YYYY-MM-DD)",
      })
      .optional(),
    notes: z.string().trim().max(300, "Notes cannot exceed 300 characters").optional(),
    simulateFailure: z.boolean().optional(),
  })
  .refine(
    (data) => !data.endDate || data.endDate >= data.startDate,
    {
      message: "Subscription end date cannot be earlier than start date",
      path: ["endDate"],
    },
  );

export type MealSubscriptionFormValues = z.infer<
  typeof mealSubscriptionSchema
>;

export const mealAttendanceSchema = z.object({
  attendanceDate: z
    .string()
    .trim()
    .refine((val) => isValidCalendarIsoDate(val), {
      message: "Enter a valid attendance date (YYYY-MM-DD)",
    })
    .refine((val) => val <= getTodayIsoDate(), {
      message: "Attendance cannot be logged for a future date",
    }),
  slotCode: z.enum(["BREAKFAST", "LUNCH", "SNACKS", "DINNER"]),
  residentId: nonEmptyStringSchema("Resident", 60),
  status: z.enum(["PRESENT", "SKIPPED", "GUEST_MEAL"]),
  notes: z.string().trim().max(250, "Notes cannot exceed 250 characters").optional(),
  simulateFailure: z.boolean().optional(),
});

export type MealAttendanceFormValues = z.infer<typeof mealAttendanceSchema>;

export const ALL_MEAL_SLOTS: { code: MealSlotCode; label: string }[] = [
  { code: "BREAKFAST", label: "Breakfast" },
  { code: "LUNCH", label: "Lunch" },
  { code: "SNACKS", label: "Snacks" },
  { code: "DINNER", label: "Dinner" },
];
