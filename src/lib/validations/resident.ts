import { z } from "zod";
import {
  emailSchema,
  indianPhoneSchema,
  nonEmptyStringSchema,
} from "@/lib/validations/common";
import { isValidCalendarIsoDate } from "@/lib/validations/public-search";
import type { OwnerResidentStatus } from "@/types/entities";

/**
 * Validated lifecycle transitions for resident records.
 * Kept intentionally separate from booking status transitions (`OwnerBookingStatus`).
 * Notice that `MOVED_OUT`, `CANCELLED`, and `INACTIVE` preserve historical auditability.
 */
export const ALLOWED_RESIDENT_TRANSITIONS: Record<
  OwnerResidentStatus,
  OwnerResidentStatus[]
> = {
  RESERVED: ["ACTIVE", "CANCELLED", "INACTIVE"],
  ACTIVE: ["NOTICE_PERIOD", "MOVED_OUT"],
  NOTICE_PERIOD: ["MOVED_OUT", "ACTIVE"],
  MOVED_OUT: ["INACTIVE"],
  CANCELLED: ["INACTIVE"],
  INACTIVE: [],
};

export function getAllowedResidentTransitions(
  status: OwnerResidentStatus,
): OwnerResidentStatus[] {
  return ALLOWED_RESIDENT_TRANSITIONS[status] ?? [];
}

export const ownerResidentFormSchema = z
  .object({
    fullName: nonEmptyStringSchema("Resident full name", 100),
    phone: indianPhoneSchema,
    email: z
      .string()
      .trim()
      .refine((val) => !val || emailSchema.safeParse(val).success, {
        message: "Enter a valid email address",
      })
      .optional(),
    dateOfBirth: z
      .string()
      .trim()
      .refine((val) => !val || isValidCalendarIsoDate(val), {
        message: "Enter a valid date of birth (YYYY-MM-DD)",
      })
      .optional(),
    permanentAddress: z
      .string()
      .trim()
      .max(280, "Address must be at most 280 characters")
      .optional(),
    emergencyContactName: nonEmptyStringSchema("Emergency contact name", 100),
    emergencyContactPhone: indianPhoneSchema,
    emergencyContactRelation: z
      .string()
      .trim()
      .max(50, "Relationship must be at most 50 characters")
      .optional(),
    roomCategoryId: nonEmptyStringSchema("Room category", 80),
    assignedRoomId: z.string().trim().optional(),
    assignedBedId: z.string().trim().optional(),
    moveInDate: z
      .string()
      .trim()
      .min(1, "Move-in date is required")
      .refine((val) => isValidCalendarIsoDate(val), {
        message: "Enter a valid move-in date (YYYY-MM-DD)",
      }),
    expectedMoveOutDate: z
      .string()
      .trim()
      .refine((val) => !val || isValidCalendarIsoDate(val), {
        message: "Enter a valid expected move-out date (YYYY-MM-DD)",
      })
      .optional(),
    monthlyRent: z.coerce
      .number({ error: "Monthly rent must be a valid number" })
      .finite("Enter a valid monthly rent")
      .min(1, "Monthly rent must be greater than ₹0")
      .max(500000, "Monthly rent cannot exceed ₹5,00,000"),
    securityDeposit: z.coerce
      .number({ error: "Security deposit must be a valid number" })
      .finite("Enter a valid security deposit")
      .min(0, "Security deposit cannot be negative")
      .max(1000000, "Security deposit cannot exceed ₹10,00,000")
      .optional(),
    initialStatus: z.enum(["RESERVED", "ACTIVE"]),
    notes: z
      .string()
      .trim()
      .max(500, "Notes must be at most 500 characters")
      .optional(),
    simulateFailure: z.boolean().optional(),
  })
  .superRefine((values, ctx) => {
    const outDate = values.expectedMoveOutDate?.trim();
    if (
      outDate &&
      isValidCalendarIsoDate(outDate) &&
      isValidCalendarIsoDate(values.moveInDate) &&
      outDate <= values.moveInDate
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["expectedMoveOutDate"],
        message: "Expected move-out date must be strictly after move-in date.",
      });
    }
    if (values.phone.trim() === values.emergencyContactPhone.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["emergencyContactPhone"],
        message: "Emergency contact mobile should differ from the resident's number.",
      });
    }
  });

export type OwnerResidentFormValues = z.infer<typeof ownerResidentFormSchema>;

export const residentMoveOutNoticeSchema = z.object({
  expectedMoveOutDate: z
    .string()
    .trim()
    .min(1, "Planned move-out date is required")
    .refine((val) => isValidCalendarIsoDate(val), {
      message: "Enter a valid calendar date (YYYY-MM-DD)",
    }),
  noticeDate: z
    .string()
    .trim()
    .refine((val) => !val || isValidCalendarIsoDate(val), {
      message: "Enter a valid notice date (YYYY-MM-DD)",
    })
    .optional(),
  noticeReason: z
    .string()
    .trim()
    .max(300, "Notice reason must be at most 300 characters")
    .optional(),
  simulateFailure: z.boolean().optional(),
});

export type ResidentMoveOutNoticeValues = z.infer<typeof residentMoveOutNoticeSchema>;
