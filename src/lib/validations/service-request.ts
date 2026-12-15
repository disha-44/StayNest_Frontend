import { z } from "zod";
import { nonEmptyStringSchema } from "@/lib/validations/common";
import {
  getTodayIsoDate,
  isValidCalendarIsoDate,
} from "@/lib/validations/public-search";
import type {
  ServiceRequestPriority,
  ServiceRequestStatus,
} from "@/types/entities";

/**
 * Validated status transitions for owner-managed maintenance/service requests.
 * Enforces lifecycle progression, reopening of RESOLVED tickets into IN_PROGRESS,
 * and strict immutability once CLOSED or CANCELLED.
 */
export const ALLOWED_SERVICE_REQUEST_TRANSITIONS: Record<
  ServiceRequestStatus,
  ServiceRequestStatus[]
> = {
  NEW: ["ASSIGNED", "CANCELLED"],
  ASSIGNED: ["IN_PROGRESS", "ON_HOLD", "CANCELLED"],
  IN_PROGRESS: ["ON_HOLD", "RESOLVED", "CANCELLED"],
  ON_HOLD: ["ASSIGNED", "IN_PROGRESS", "CANCELLED"],
  RESOLVED: ["CLOSED", "IN_PROGRESS"],
  CLOSED: [],
  CANCELLED: [],
};

export function getAllowedServiceRequestTransitions(
  status: ServiceRequestStatus,
): ServiceRequestStatus[] {
  return ALLOWED_SERVICE_REQUEST_TRANSITIONS[status] ?? [];
}

export const SERVICE_REQUEST_PRIORITIES: {
  code: ServiceRequestPriority;
  label: string;
  weight: number;
}[] = [
  { code: "LOW", label: "Low", weight: 1 },
  { code: "MEDIUM", label: "Medium", weight: 2 },
  { code: "HIGH", label: "High", weight: 3 },
  { code: "URGENT", label: "Urgent", weight: 4 },
];

export function isServiceRequestUnresolved(status: ServiceRequestStatus): boolean {
  return (
    status === "NEW" ||
    status === "ASSIGNED" ||
    status === "IN_PROGRESS" ||
    status === "ON_HOLD"
  );
}

export function isServiceRequestAssignable(status: ServiceRequestStatus): boolean {
  return (
    status === "NEW" ||
    status === "ASSIGNED" ||
    status === "IN_PROGRESS" ||
    status === "ON_HOLD"
  );
}

export const createServiceRequestSchema = z.object({
  title: nonEmptyStringSchema("Request title", 120),
  description: nonEmptyStringSchema("Description", 600),
  categoryCode: nonEmptyStringSchema("Service category", 60),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
  residentId: z.string().trim().optional(),
  roomId: z.string().trim().optional(),
  assignedStaffId: z.string().trim().optional(),
  targetResolutionDate: z
    .string()
    .trim()
    .refine((val) => !val || isValidCalendarIsoDate(val), {
      message: "Enter a valid target resolution date (YYYY-MM-DD)",
    })
    .refine((val) => !val || val >= getTodayIsoDate(), {
      message: "Target resolution date cannot be earlier than today",
    })
    .optional(),
  simulateFailure: z.boolean().optional(),
});

export type CreateServiceRequestFormValues = z.infer<
  typeof createServiceRequestSchema
>;

export const serviceRequestWorkNoteSchema = z.object({
  noteText: nonEmptyStringSchema("Work progress note", 500),
});

export type ServiceRequestWorkNoteValues = z.infer<
  typeof serviceRequestWorkNoteSchema
>;
