import { z } from "zod";
import {
  emailSchema,
  indianPhoneSchema,
  nonEmptyStringSchema,
} from "@/lib/validations/common";
import {
  getTodayIsoDate,
  isValidCalendarIsoDate,
} from "@/lib/validations/public-search";
import type { OwnerBookingStatus } from "@/types/entities";

export const ALLOWED_BOOKING_TRANSITIONS: Record<
  OwnerBookingStatus,
  OwnerBookingStatus[]
> = {
  INQUIRY: ["PENDING", "REJECTED", "CANCELLED"],
  PENDING: ["CONFIRMED", "REJECTED", "CANCELLED"],
  CONFIRMED: ["CHECKED_IN", "CANCELLED"],
  CHECKED_IN: ["CHECKED_OUT"],
  CHECKED_OUT: [],
  CANCELLED: [],
  REJECTED: [],
};

export function getAllowedBookingTransitions(
  status: OwnerBookingStatus,
): OwnerBookingStatus[] {
  return ALLOWED_BOOKING_TRANSITIONS[status] ?? [];
}

export const createOwnerBookingSchema = z
  .object({
    guestName: nonEmptyStringSchema("Guest full name", 100),
    guestPhone: indianPhoneSchema,
    guestEmail: z
      .string()
      .trim()
      .refine((val) => !val || emailSchema.safeParse(val).success, {
        message: "Enter a valid email address",
      })
      .optional(),
    roomCategoryId: nonEmptyStringSchema("Room category", 80),
    moveInDate: z
      .string()
      .trim()
      .min(1, "Move-in date is required")
      .refine((val) => isValidCalendarIsoDate(val), {
        message: "Enter a valid calendar date (YYYY-MM-DD)",
      })
      .refine((val) => val >= getTodayIsoDate(), {
        message: "Move-in date cannot be in the past",
      }),
    expectedMoveOutDate: z
      .string()
      .trim()
      .refine((val) => !val || isValidCalendarIsoDate(val), {
        message: "Enter a valid expected move-out date (YYYY-MM-DD)",
      })
      .optional(),
    assignedRoomId: z.string().trim().optional(),
    assignedBedId: z.string().trim().optional(),
    monthlyRent: z.coerce
      .number({ error: "Monthly rent must be a valid number" })
      .finite("Enter a valid monthly rent")
      .min(1, "Monthly rent must be greater than ₹0")
      .max(500000, "Monthly rent cannot exceed ₹5,00,000"),
    securityDeposit: z.coerce
      .number({ error: "Security deposit must be a valid number" })
      .finite("Enter a valid security deposit")
      .min(0, "Security deposit cannot be negative")
      .max(1000000, "Security deposit cannot exceed ₹10,00,000"),
    initialStatus: z.enum(["PENDING", "CONFIRMED"]),
    notes: z
      .string()
      .trim()
      .max(500, "Notes must be at most 500 characters")
      .optional(),
    simulateFailure: z.boolean().optional(),
  })
  .superRefine((values, ctx) => {
    const outDate = values.expectedMoveOutDate?.trim();
    if (outDate && isValidCalendarIsoDate(outDate) && outDate <= values.moveInDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["expectedMoveOutDate"],
        message: "Expected move-out date must be strictly after move-in date.",
      });
    }
  });

export type CreateOwnerBookingValues = z.infer<typeof createOwnerBookingSchema>;
