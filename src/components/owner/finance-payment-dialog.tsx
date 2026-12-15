"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, IndianRupee, Info, Loader2 } from "lucide-react";
import { Controller, useForm, useWatch, type FieldErrors } from "react-hook-form";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatMoney } from "@/lib/utils/format";
import { getTodayIsoDate } from "@/lib/validations/public-search";
import {
  financeService,
  recordOwnerPaymentSchema,
  type DynamicMasterOptionDto,
  type OwnerBookingDto,
  type OwnerPaymentCategoryCode,
  type OwnerPaymentModeCode,
  type OwnerPaymentRecordDto,
  type OwnerRentObligationDto,
  type RecordOwnerPaymentValues,
} from "@/modules/finance";

export interface FinancePaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyId: string;
  propertyName: string;
  bookings: OwnerBookingDto[];
  obligations: OwnerRentObligationDto[];
  paymentCategories: DynamicMasterOptionDto[];
  paymentModes: DynamicMasterOptionDto[];
  preselectedObligation?: OwnerRentObligationDto | null;
  onRecorded: (payment: OwnerPaymentRecordDto) => void;
}

const FIELD_ORDER: (keyof RecordOwnerPaymentValues)[] = [
  "bookingId",
  "payerName",
  "categoryCode",
  "amount",
  "paymentDate",
  "paymentModeCode",
  "externalReference",
  "notes",
];

function createAttemptKey(): string {
  return `pay_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function buildInitialValues({
  paymentCategories,
  paymentModes,
  preselectedObligation,
}: {
  paymentCategories: DynamicMasterOptionDto[];
  paymentModes: DynamicMasterOptionDto[];
  preselectedObligation?: OwnerRentObligationDto | null;
}): RecordOwnerPaymentValues {
  return {
    bookingId: preselectedObligation?.bookingId ?? "UNLINKED",
    payerName: preselectedObligation?.guestName ?? "",
    categoryCode:
      (preselectedObligation
        ? "RENT"
        : (paymentCategories[0]?.code as OwnerPaymentCategoryCode | undefined)) ??
      "RENT",
    amount: preselectedObligation?.outstandingAmount || 1000,
    paymentDate: getTodayIsoDate(),
    paymentModeCode:
      (paymentModes[0]?.code as OwnerPaymentModeCode | undefined) ?? "UPI",
    externalReference: "",
    notes: "",
    simulateFailure: false,
  };
}

export function FinancePaymentDialog({
  open,
  onOpenChange,
  propertyId,
  propertyName,
  bookings,
  obligations,
  paymentCategories,
  paymentModes,
  preselectedObligation,
  onRecorded,
}: FinancePaymentDialogProps) {
  const dialogKey = `${propertyId}_${preselectedObligation?.bookingId ?? "unlinked"}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IndianRupee className="h-4 w-4 text-primary" aria-hidden="true" />
            Record Payment Receipt
          </DialogTitle>
          <DialogDescription>
            Log an owner-verified payment received for <strong>{propertyName}</strong>.
          </DialogDescription>
        </DialogHeader>

        {open && (
          <FinancePaymentFormBody
            key={dialogKey}
            propertyId={propertyId}
            bookings={bookings}
            obligations={obligations}
            paymentCategories={paymentCategories}
            paymentModes={paymentModes}
            preselectedObligation={preselectedObligation}
            onCancel={() => onOpenChange(false)}
            onRecorded={onRecorded}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function FinancePaymentFormBody({
  propertyId,
  bookings,
  obligations,
  paymentCategories,
  paymentModes,
  preselectedObligation,
  onCancel,
  onRecorded,
}: {
  propertyId: string;
  bookings: OwnerBookingDto[];
  obligations: OwnerRentObligationDto[];
  paymentCategories: DynamicMasterOptionDto[];
  paymentModes: DynamicMasterOptionDto[];
  preselectedObligation?: OwnerRentObligationDto | null;
  onCancel: () => void;
  onRecorded: (payment: OwnerPaymentRecordDto) => void;
}) {
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [attemptKey, setAttemptKey] = React.useState(() => createAttemptKey());

  const form = useForm<RecordOwnerPaymentValues>({
    resolver: zodResolver(recordOwnerPaymentSchema) as never,
    defaultValues: buildInitialValues({
      paymentCategories,
      paymentModes,
      preselectedObligation,
    }),
    mode: "onBlur",
  });

  const watchedBookingId = useWatch({
    control: form.control,
    name: "bookingId",
  });

  const selectedObligation = React.useMemo(
    () =>
      watchedBookingId && watchedBookingId !== "UNLINKED"
        ? obligations.find((o) => o.bookingId === watchedBookingId)
        : undefined,
    [obligations, watchedBookingId],
  );

  const handleBookingChange = (nextId: string) => {
    form.setValue("bookingId", nextId, { shouldValidate: true });
    setSubmitError(null);
    if (nextId !== "UNLINKED") {
      const ob = obligations.find((o) => o.bookingId === nextId);
      const bk = bookings.find((b) => b.id === nextId);
      if (ob) {
        form.setValue("payerName", ob.guestName, { shouldValidate: true });
        if (ob.outstandingAmount > 0) {
          form.setValue("amount", ob.outstandingAmount, { shouldValidate: true });
        }
      } else if (bk) {
        form.setValue("payerName", bk.guestName, { shouldValidate: true });
      }
    }
  };

  const focusFirstInvalid = (errors: FieldErrors<RecordOwnerPaymentValues>) => {
    for (const key of FIELD_ORDER) {
      if (errors[key]) {
        form.setFocus(key);
        return;
      }
    }
  };

  const onSubmit = async (values: RecordOwnerPaymentValues) => {
    if (isSaving) return;
    setSubmitError(null);
    setIsSaving(true);

    try {
      const linkedId =
        values.bookingId && values.bookingId !== "UNLINKED"
          ? values.bookingId
          : undefined;

      const response = await financeService.recordOwnerPayment({
        propertyId,
        bookingId: linkedId,
        payerName: values.payerName,
        categoryCode: values.categoryCode as OwnerPaymentCategoryCode,
        amount: values.amount,
        paymentDate: values.paymentDate,
        paymentModeCode: values.paymentModeCode as OwnerPaymentModeCode,
        externalReference: values.externalReference || undefined,
        notes: values.notes || undefined,
        simulateFailure: values.simulateFailure,
        idempotencyKey: attemptKey,
      });

      if (!response.success) {
        setAttemptKey(createAttemptKey());
        if (response.error?.fieldErrors) {
          let focused = false;
          for (const [field, messages] of Object.entries(response.error.fieldErrors)) {
            const firstMsg = messages?.[0];
            if (firstMsg) {
              form.setError(field as keyof RecordOwnerPaymentValues, {
                message: firstMsg,
              });
              if (!focused) {
                form.setFocus(field as keyof RecordOwnerPaymentValues);
                focused = true;
              }
            }
          }
        }
        setSubmitError(
          response.error?.message ?? "Unable to record payment right now.",
        );
        return;
      }

      if (!response.data) {
        setSubmitError("Unable to record payment right now.");
        return;
      }

      onRecorded(response.data);
    } finally {
      setIsSaving(false);
    }
  };

  const errors = form.formState.errors;

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit, focusFirstInvalid)}
      noValidate
      className="space-y-4"
    >
      <div className="flex items-start gap-2 rounded-[14px] border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p>
          Records an immutable owner-entered receipt. No payment gateway or real
          money transfer runs, and booking check-in status remains unchanged.
        </p>
      </div>

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[14px] border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{submitError}</p>
        </div>
      )}

      <FormField
        id="pay-booking"
        label="Linked Booking / Obligation"
        error={errors.bookingId?.message}
      >
        <Controller
          control={form.control}
          name="bookingId"
          render={({ field }) => (
            <Select value={field.value ?? "UNLINKED"} onValueChange={handleBookingChange}>
              <SelectTrigger id="pay-booking" aria-label="Linked booking">
                <SelectValue placeholder="Choose booking or non-booking income" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="UNLINKED">
                  Non-booking / General property receipt
                </SelectItem>
                {obligations.map((ob) => (
                  <SelectItem key={ob.bookingId} value={ob.bookingId}>
                    {ob.bookingReference} · {ob.guestName} (Due:{" "}
                    {formatMoney(ob.outstandingAmount)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      {selectedObligation && (
        <div className="grid grid-cols-3 gap-2 rounded-[12px] border border-primary/20 bg-[#EEECFF]/60 p-3 text-xs">
          <div>
            <p className="text-muted-foreground">Payable</p>
            <p className="staynest-money font-bold text-foreground">
              {formatMoney(selectedObligation.payableAmount)}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Paid so far</p>
            <p className="staynest-money font-bold text-emerald-700">
              {formatMoney(selectedObligation.paidAmount)}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground">Remaining</p>
            <p className="staynest-money font-bold text-primary">
              {formatMoney(selectedObligation.outstandingAmount)}
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormField
          id="pay-payer"
          label="Payer / Resident name"
          required
          error={errors.payerName?.message}
        >
          <Input
            id="pay-payer"
            placeholder="e.g., Tanvi Kulkarni"
            {...form.register("payerName")}
          />
        </FormField>

        <FormField
          id="pay-category"
          label="Payment category"
          required
          error={errors.categoryCode?.message}
        >
          <Controller
            control={form.control}
            name="categoryCode"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="pay-category" aria-label="Payment category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {paymentCategories.map((cat) => (
                    <SelectItem key={cat.code} value={cat.code}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField
          id="pay-amount"
          label="Amount received (INR)"
          required
          error={errors.amount?.message}
        >
          <Input
            id="pay-amount"
            type="number"
            min={1}
            {...form.register("amount", { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          id="pay-date"
          label="Payment date"
          required
          error={errors.paymentDate?.message}
        >
          <Input id="pay-date" type="date" {...form.register("paymentDate")} />
        </FormField>

        <FormField
          id="pay-mode"
          label="Payment mode"
          required
          error={errors.paymentModeCode?.message}
        >
          <Controller
            control={form.control}
            name="paymentModeCode"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="pay-mode" aria-label="Payment mode">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {paymentModes.map((mode) => (
                    <SelectItem key={mode.code} value={mode.code}>
                      {mode.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField
          id="pay-ext-ref"
          label="External reference (optional)"
          error={errors.externalReference?.message}
        >
          <Input
            id="pay-ext-ref"
            placeholder="e.g., UPI-43451092"
            {...form.register("externalReference")}
          />
        </FormField>
      </div>

      <FormField id="pay-notes" label="Notes (optional)" error={errors.notes?.message}>
        <Textarea
          id="pay-notes"
          rows={2}
          placeholder="Optional settlement remark..."
          {...form.register("notes")}
        />
      </FormField>

      <Controller
        control={form.control}
        name="simulateFailure"
        render={({ field }) => (
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            <Checkbox
              checked={Boolean(field.value)}
              onCheckedChange={(checked) => field.onChange(checked === true)}
            />
            <span>Simulate save failure (verify entered payment details remain)</span>
          </label>
        )}
      />

      <DialogFooter className="pt-1">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {isSaving ? "Recording..." : "Save payment receipt"}
        </Button>
      </DialogFooter>
    </form>
  );
}
