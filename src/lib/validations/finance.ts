import { z } from "zod";
import { nonEmptyStringSchema } from "@/lib/validations/common";
import { isValidCalendarIsoDate } from "@/lib/validations/public-search";

export const recordOwnerPaymentSchema = z.object({
  bookingId: z.string().trim().optional(),
  payerName: nonEmptyStringSchema("Payer name", 100),
  categoryCode: z.enum([
    "RENT",
    "SECURITY_DEPOSIT",
    "MAINTENANCE_CHARGE",
    "OTHER",
  ]),
  amount: z.coerce
    .number({ error: "Amount must be a valid number" })
    .finite("Enter a valid payment amount")
    .gt(0, "Payment amount must be greater than ₹0")
    .max(5000000, "Amount cannot exceed ₹50,00,000"),
  paymentDate: z
    .string()
    .trim()
    .min(1, "Payment date is required")
    .refine((val) => isValidCalendarIsoDate(val), {
      message: "Enter a valid calendar date (YYYY-MM-DD)",
    }),
  paymentModeCode: z.enum(["UPI", "BANK_TRANSFER", "CARD", "CASH", "CHEQUE"]),
  externalReference: z
    .string()
    .trim()
    .max(80, "External reference must be at most 80 characters")
    .optional(),
  notes: z
    .string()
    .trim()
    .max(300, "Notes must be at most 300 characters")
    .optional(),
  simulateFailure: z.boolean().optional(),
});

export type RecordOwnerPaymentValues = z.infer<typeof recordOwnerPaymentSchema>;

export const ownerExpenseSchema = z
  .object({
    description: nonEmptyStringSchema("Expense description", 140),
    categoryCode: nonEmptyStringSchema("Expense category", 60),
    amount: z.coerce
      .number({ error: "Amount must be a valid number" })
      .finite("Enter a valid expense amount")
      .gt(0, "Expense amount must be greater than ₹0")
      .max(5000000, "Expense amount cannot exceed ₹50,00,000"),
    expenseDate: z
      .string()
      .trim()
      .min(1, "Expense date is required")
      .refine((val) => isValidCalendarIsoDate(val), {
        message: "Enter a valid calendar date (YYYY-MM-DD)",
      }),
    expenseStatus: z.enum(["PAID", "PENDING"]),
    paymentModeCode: z
      .enum(["NONE", "UPI", "BANK_TRANSFER", "CARD", "CASH", "CHEQUE"])
      .optional(),
    supplierOrPayee: z
      .string()
      .trim()
      .max(100, "Supplier or payee name must be at most 100 characters")
      .optional(),
    referenceNo: z
      .string()
      .trim()
      .max(60, "Reference number must be at most 60 characters")
      .optional(),
    notes: z
      .string()
      .trim()
      .max(300, "Notes must be at most 300 characters")
      .optional(),
    simulateFailure: z.boolean().optional(),
  })
  .superRefine((values, ctx) => {
    if (
      values.expenseStatus === "PAID" &&
      (!values.paymentModeCode || values.paymentModeCode === "NONE")
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["paymentModeCode"],
        message: "Select the payment mode used for a Paid expense.",
      });
    }
  });

export type OwnerExpenseFormValues = z.infer<typeof ownerExpenseSchema>;
