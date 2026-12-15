import { z } from "zod";
import {
  emailSchema,
  indianPhoneSchema,
  nonEmptyStringSchema,
} from "@/lib/validations/common";
import { isValidCalendarIsoDate } from "@/lib/validations/public-search";
import type { OwnerStaffStatus } from "@/types/entities";

/**
 * Validated lifecycle transitions for owner-managed staff employment records.
 */
export const ALLOWED_STAFF_TRANSITIONS: Record<
  OwnerStaffStatus,
  OwnerStaffStatus[]
> = {
  ACTIVE: ["ON_LEAVE", "INACTIVE"],
  ON_LEAVE: ["ACTIVE", "INACTIVE"],
  INACTIVE: ["ACTIVE"],
};

export function getAllowedStaffTransitions(
  status: OwnerStaffStatus,
): OwnerStaffStatus[] {
  return ALLOWED_STAFF_TRANSITIONS[status] ?? [];
}

export const ownerStaffFormSchema = z.object({
  fullName: nonEmptyStringSchema("Full name", 100),
  phone: indianPhoneSchema,
  email: z
    .string()
    .trim()
    .refine((val) => !val || emailSchema.safeParse(val).success, {
      message: "Enter a valid email address",
    })
    .optional(),
  roleCode: nonEmptyStringSchema("Staff role", 60),
  jobTitle: nonEmptyStringSchema("Job title", 80),
  responsibilities: z
    .string()
    .trim()
    .max(400, "Responsibilities summary must be at most 400 characters")
    .optional(),
  propertyId: nonEmptyStringSchema("Assigned property", 80),
  joiningDate: z
    .string()
    .trim()
    .min(1, "Joining date is required")
    .refine((val) => isValidCalendarIsoDate(val), {
      message: "Enter a valid calendar joining date (YYYY-MM-DD)",
    }),
  employmentStatus: z.enum(["ACTIVE", "ON_LEAVE", "INACTIVE"]),
  simulateFailure: z.boolean().optional(),
});

export type OwnerStaffFormValues = z.infer<typeof ownerStaffFormSchema>;
