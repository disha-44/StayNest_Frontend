import { z } from "zod";
import { nonEmptyStringSchema } from "@/lib/validations/common";

export const ROOM_LISTING_STATUS_VALUES = [
  "PUBLISHED",
  "DRAFT",
  "UNLISTED",
] as const;

export const ownerRoomFormSchema = z
  .object({
    roomNo: nonEmptyStringSchema("Room number or identifier", 60),
    floorLabel: z
      .string()
      .trim()
      .max(40, "Floor label must be at most 40 characters")
      .optional(),
    roomCategoryId: nonEmptyStringSchema("Room category", 80),
    roomTypeCode: nonEmptyStringSchema("Room type", 40),
    sharingCode: nonEmptyStringSchema("Sharing type", 40),
    coolingCode: nonEmptyStringSchema("Cooling type", 40),
    totalBeds: z.coerce
      .number({ error: "Total beds must be a valid number" })
      .int("Total beds must be a whole number")
      .min(1, "Total beds must be at least 1")
      .max(20, "Total beds cannot exceed 20"),
    monthlyRent: z.coerce
      .number({ error: "Monthly rent must be a valid number" })
      .finite("Enter a valid monthly rent")
      .min(0, "Monthly rent cannot be negative")
      .max(500000, "Monthly rent cannot exceed ₹5,00,000"),
    listingStatus: z.enum(ROOM_LISTING_STATUS_VALUES, {
      error: "Select a valid listing status",
    }),
    description: z
      .string()
      .trim()
      .max(500, "Description must be at most 500 characters")
      .optional(),
    simulateFailure: z.boolean().optional(),
  })
  .superRefine((values, ctx) => {
    if (values.listingStatus === "PUBLISHED" && values.monthlyRent <= 0) {
      ctx.addIssue({
        code: "custom",
        path: ["monthlyRent"],
        message:
          "Monthly rent must be greater than ₹0 before setting listing status to Published.",
      });
    }
  });

export type OwnerRoomFormValues = z.infer<typeof ownerRoomFormSchema>;
