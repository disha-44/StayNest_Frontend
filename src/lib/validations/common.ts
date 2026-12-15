import { z } from "zod";

export const nonEmptyStringSchema = (label: string, max = 191) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email address is required")
  .email("Enter a valid email address");

export const indianPhoneSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number");

export const positiveMoneySchema = (label = "Amount") =>
  z.coerce
    .number({ error: `${label} must be a valid number` })
    .min(0, `${label} cannot be negative`);

export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date (YYYY-MM-DD)");

export const loginFormSchema = z.object({
  identifier: nonEmptyStringSchema("Email or mobile number", 120),
  password: z.string().min(6, "Password must be at least 6 characters"),
  portal: z.enum(["owner", "resident", "staff"]),
  rememberDevice: z.boolean(),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;

export const publicInquirySchema = z.object({
  fullName: nonEmptyStringSchema("Full name", 100),
  phone: indianPhoneSchema,
  preferredPropertyId: nonEmptyStringSchema("Property"),
  categoryCode: nonEmptyStringSchema("Room category"),
  moveInDate: isoDateSchema,
  notes: z.string().trim().max(500, "Notes must be under 500 characters").optional(),
});

export type PublicInquiryValues = z.infer<typeof publicInquirySchema>;

export const publicContactSchema = z.object({
  fullName: nonEmptyStringSchema("Full name", 100),
  phone: indianPhoneSchema,
  email: z
    .string()
    .trim()
    .refine(
      (val) => !val || emailSchema.safeParse(val).success,
      { message: "Enter a valid email address" },
    )
    .optional(),
  subject: nonEmptyStringSchema("Subject", 120),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters")
    .max(1000, "Message must be at most 1000 characters"),
});

export type PublicContactValues = z.infer<typeof publicContactSchema>;

export const OWNER_PROPERTY_TYPE_VALUES = [
  "PG",
  "HOSTEL",
  "CO_LIVING",
  "OTHER",
] as const;

export const OWNER_ACCOMMODATION_TYPE_VALUES = [
  "LADIES",
  "GENTS",
  "CO_LIVING",
  "OTHER",
] as const;

export const publicOwnerLeadSchema = z.object({
  fullName: nonEmptyStringSchema("Full name", 100),
  phone: indianPhoneSchema,
  email: z
    .string()
    .trim()
    .refine(
      (val) => !val || emailSchema.safeParse(val).success,
      { message: "Enter a valid email address" },
    )
    .optional(),
  propertyName: nonEmptyStringSchema("Property name", 120),
  city: nonEmptyStringSchema("Property city", 80),
  locality: nonEmptyStringSchema("Locality or area", 120),
  propertyType: z.enum(OWNER_PROPERTY_TYPE_VALUES, {
    error: "Select a property type",
  }),
  accommodationType: z.enum(OWNER_ACCOMMODATION_TYPE_VALUES, {
    error: "Select an accommodation type",
  }),
  approximateRooms: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        if (!/^\d+$/.test(val)) return false;
        const parsed = Number.parseInt(val, 10);
        return Number.isInteger(parsed) && parsed >= 1 && parsed <= 5000;
      },
      { message: "Enter a positive whole number of rooms (1–5000)" },
    )
    .optional(),
  notes: z
    .string()
    .trim()
    .max(500, "Additional message must be at most 500 characters")
    .optional(),
});

export type PublicOwnerLeadValues = z.infer<typeof publicOwnerLeadSchema>;
