import { z } from "zod";
import { emailSchema, indianPhoneSchema, nonEmptyStringSchema } from "@/lib/validations/common";
import { getTodayIsoDate, isValidCalendarIsoDate } from "@/lib/validations/public-search";

export const residentMoveOutRequestSchema = z.object({
  expectedMoveOutDate: z
    .string()
    .trim()
    .refine(isValidCalendarIsoDate, { message: "Enter a valid calendar date (YYYY-MM-DD)." })
    .refine((d) => d >= getTodayIsoDate(), {
      message: "Expected move-out date cannot be in the past.",
    }),
  reason: z
    .string()
    .trim()
    .min(10, "Please provide a brief reason (at least 10 characters).")
    .max(300, "Reason must be at most 300 characters."),
});

export type ResidentMoveOutRequestFormValues = z.infer<typeof residentMoveOutRequestSchema>;

export const residentServiceRequestFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Issue title must be at least 5 characters.")
    .max(120, "Issue title must be at most 120 characters."),
  categoryCode: nonEmptyStringSchema("Service category", 50),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
  description: z
    .string()
    .trim()
    .min(12, "Describe the issue cleanly in at least 12 characters.")
    .max(600, "Description must be at most 600 characters."),
});

export type ResidentServiceRequestFormValues = z.infer<typeof residentServiceRequestFormSchema>;

export const residentServiceFollowUpSchema = z.object({
  noteText: z
    .string()
    .trim()
    .min(5, "Follow-up note must be at least 5 characters.")
    .max(400, "Follow-up note must be at most 400 characters."),
});

export type ResidentServiceFollowUpFormValues = z.infer<typeof residentServiceFollowUpSchema>;

export const residentMealRequestFormSchema = z
  .object({
    requestType: z.enum(["ENROLL", "PAUSE", "RESUME", "CANCEL"]),
    mealPlanId: z.string().trim().optional(),
    preferredStartDate: z.string().trim().optional(),
    dietaryPreference: z
      .string()
      .trim()
      .max(120, "Dietary preference must be at most 120 characters.")
      .optional(),
    reason: z
      .string()
      .trim()
      .min(8, "Please include a brief note (at least 8 characters).")
      .max(300, "Note must be at most 300 characters."),
  })
  .superRefine((vals, ctx) => {
    if (vals.requestType === "ENROLL" && !vals.mealPlanId?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["mealPlanId"],
        message: "Select a meal plan to request.",
      });
    }
    if (vals.preferredStartDate?.trim()) {
      if (!isValidCalendarIsoDate(vals.preferredStartDate.trim())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["preferredStartDate"],
          message: "Enter a valid start date (YYYY-MM-DD).",
        });
      } else if (vals.preferredStartDate.trim() < getTodayIsoDate()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["preferredStartDate"],
          message: "Preferred start date cannot be in the past.",
        });
      }
    }
  });

export type ResidentMealRequestFormValues = z.infer<typeof residentMealRequestFormSchema>;

export const residentProfileFormSchema = z.object({
  phone: indianPhoneSchema,
  email: z
    .string()
    .trim()
    .refine((v) => !v || emailSchema.safeParse(v).success, {
      message: "Enter a valid email address.",
    }),
  permanentAddress: z
    .string()
    .trim()
    .max(240, "Permanent address must be at most 240 characters."),
});

export type ResidentProfileFormValues = z.infer<typeof residentProfileFormSchema>;
