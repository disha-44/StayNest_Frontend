"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Info, Loader2 } from "lucide-react";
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
import { getTodayIsoDate } from "@/lib/validations/public-search";
import {
  financeService,
  ownerExpenseSchema,
  type DynamicMasterOptionDto,
  type OwnerExpenseFormValues,
  type OwnerExpenseRecordDto,
  type OwnerExpenseStatus,
  type OwnerPaymentModeCode,
} from "@/modules/finance";

export interface FinanceExpenseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyId: string;
  propertyName: string;
  expenseCategories: DynamicMasterOptionDto[];
  paymentModes: DynamicMasterOptionDto[];
  editingExpense?: OwnerExpenseRecordDto | null;
  onSaved: (expense: OwnerExpenseRecordDto, mode: "create" | "edit") => void;
}

const FIELD_ORDER: (keyof OwnerExpenseFormValues)[] = [
  "description",
  "categoryCode",
  "amount",
  "expenseDate",
  "expenseStatus",
  "paymentModeCode",
  "supplierOrPayee",
  "referenceNo",
  "notes",
];

function createAttemptKey(mode: "create" | "edit"): string {
  return `exp_${mode}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function buildInitialValues({
  expenseCategories,
  paymentModes,
  editingExpense,
}: {
  expenseCategories: DynamicMasterOptionDto[];
  paymentModes: DynamicMasterOptionDto[];
  editingExpense?: OwnerExpenseRecordDto | null;
}): OwnerExpenseFormValues {
  if (editingExpense) {
    return {
      description: editingExpense.description,
      categoryCode: editingExpense.categoryCode,
      amount: editingExpense.amount,
      expenseDate: editingExpense.expenseDate,
      expenseStatus: editingExpense.expenseStatus,
      paymentModeCode: editingExpense.paymentModeCode ?? "NONE",
      supplierOrPayee: editingExpense.supplierOrPayee ?? "",
      referenceNo: editingExpense.referenceNo ?? "",
      notes: editingExpense.notes ?? "",
      simulateFailure: false,
    };
  }

  return {
    description: "",
    categoryCode: expenseCategories[0]?.code ?? "UTILITIES",
    amount: 500,
    expenseDate: getTodayIsoDate(),
    expenseStatus: "PAID",
    paymentModeCode:
      (paymentModes[0]?.code as OwnerPaymentModeCode | undefined) ?? "UPI",
    supplierOrPayee: "",
    referenceNo: "",
    notes: "",
    simulateFailure: false,
  };
}

export function FinanceExpenseDialog({
  open,
  onOpenChange,
  propertyId,
  propertyName,
  expenseCategories,
  paymentModes,
  editingExpense,
  onSaved,
}: FinanceExpenseDialogProps) {
  const mode: "create" | "edit" = editingExpense ? "edit" : "create";
  const dialogKey = `${propertyId}_${mode}_${editingExpense?.id ?? "new"}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {mode === "edit"
              ? `Edit Expense · ${editingExpense?.expenseReference}`
              : "Record Operating Expense"}
          </DialogTitle>
          <DialogDescription>
            {mode === "edit"
              ? `Update expense details for ${propertyName}.`
              : `Log an operating bill or paid property expense for ${propertyName}.`}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <FinanceExpenseFormBody
            key={dialogKey}
            mode={mode}
            propertyId={propertyId}
            expenseCategories={expenseCategories}
            paymentModes={paymentModes}
            editingExpense={editingExpense}
            onCancel={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function FinanceExpenseFormBody({
  mode,
  propertyId,
  expenseCategories,
  paymentModes,
  editingExpense,
  onCancel,
  onSaved,
}: {
  mode: "create" | "edit";
  propertyId: string;
  expenseCategories: DynamicMasterOptionDto[];
  paymentModes: DynamicMasterOptionDto[];
  editingExpense?: OwnerExpenseRecordDto | null;
  onCancel: () => void;
  onSaved: (expense: OwnerExpenseRecordDto, mode: "create" | "edit") => void;
}) {
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [attemptKey, setAttemptKey] = React.useState(() => createAttemptKey(mode));

  const isPaidImmutable =
    mode === "edit" && editingExpense?.expenseStatus === "PAID";

  const form = useForm<OwnerExpenseFormValues>({
    resolver: zodResolver(ownerExpenseSchema) as never,
    defaultValues: buildInitialValues({
      expenseCategories,
      paymentModes,
      editingExpense,
    }),
    mode: "onBlur",
  });

  const watchedStatus = useWatch({
    control: form.control,
    name: "expenseStatus",
  });

  const focusFirstInvalid = (errors: FieldErrors<OwnerExpenseFormValues>) => {
    for (const key of FIELD_ORDER) {
      if (errors[key]) {
        form.setFocus(key);
        return;
      }
    }
  };

  const onSubmit = async (values: OwnerExpenseFormValues) => {
    if (isSaving) return;
    setSubmitError(null);
    setIsSaving(true);

    try {
      const modeCode =
        values.paymentModeCode && values.paymentModeCode !== "NONE"
          ? (values.paymentModeCode as OwnerPaymentModeCode)
          : undefined;

      const response = await financeService.saveOwnerExpense({
        id: editingExpense?.id,
        propertyId,
        categoryCode: values.categoryCode,
        description: values.description,
        amount: values.amount,
        expenseDate: values.expenseDate,
        expenseStatus: values.expenseStatus as OwnerExpenseStatus,
        paymentModeCode: modeCode,
        supplierOrPayee: values.supplierOrPayee || undefined,
        referenceNo: values.referenceNo || undefined,
        notes: values.notes || undefined,
        simulateFailure: values.simulateFailure,
        idempotencyKey: attemptKey,
      });

      if (!response.success) {
        setAttemptKey(createAttemptKey(mode));
        if (response.error?.fieldErrors) {
          let focused = false;
          for (const [field, messages] of Object.entries(response.error.fieldErrors)) {
            const firstMsg = messages?.[0];
            if (firstMsg) {
              form.setError(field as keyof OwnerExpenseFormValues, {
                message: firstMsg,
              });
              if (!focused) {
                form.setFocus(field as keyof OwnerExpenseFormValues);
                focused = true;
              }
            }
          }
        }
        setSubmitError(
          response.error?.message ?? "Unable to save expense right now.",
        );
        return;
      }

      if (!response.data) {
        setSubmitError("Unable to save expense right now.");
        return;
      }

      onSaved(response.data, mode);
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
      {isPaidImmutable ? (
        <div className="flex items-start gap-2 rounded-[14px] border border-primary/25 bg-[#EEECFF]/65 p-3 text-xs text-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p>
            Amount, expense date, payment mode, and Paid status on{" "}
            <strong>{editingExpense?.expenseReference}</strong> are locked after
            settlement to preserve report accuracy. Description, category, payee,
            and notes remain editable.
          </p>
        </div>
      ) : (
        <div className="flex items-start gap-2 rounded-[14px] border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p>
            Only <strong>Paid</strong> expenses count toward Total Expenses and
            Net Operating Balance. <strong>Pending</strong> bills remain tracked
            separately until paid.
          </p>
        </div>
      )}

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
        id="exp-desc"
        label="Description"
        required
        error={errors.description?.message}
      >
        <Input
          id="exp-desc"
          placeholder="e.g., Water purifier filter cartridge replacement"
          {...form.register("description")}
        />
      </FormField>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormField
          id="exp-category"
          label="Expense category"
          required
          error={errors.categoryCode?.message}
        >
          <Controller
            control={form.control}
            name="categoryCode"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="exp-category" aria-label="Expense category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {expenseCategories.map((cat) => (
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
          id="exp-amount"
          label="Amount (INR)"
          required
          error={errors.amount?.message}
        >
          <Input
            id="exp-amount"
            type="number"
            min={1}
            disabled={isPaidImmutable}
            {...form.register("amount", { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          id="exp-date"
          label="Expense date"
          required
          error={errors.expenseDate?.message}
        >
          <Input
            id="exp-date"
            type="date"
            disabled={isPaidImmutable}
            {...form.register("expenseDate")}
          />
        </FormField>

        <FormField
          id="exp-status"
          label="Settlement status"
          required
          error={errors.expenseStatus?.message}
        >
          <Controller
            control={form.control}
            name="expenseStatus"
            render={({ field }) => (
              <Select
                value={field.value}
                disabled={isPaidImmutable}
                onValueChange={(v) => {
                  field.onChange(v as OwnerExpenseStatus);
                  if (v === "PENDING") {
                    form.setValue("paymentModeCode", "NONE");
                  } else if (
                    !form.getValues("paymentModeCode") ||
                    form.getValues("paymentModeCode") === "NONE"
                  ) {
                    form.setValue(
                      "paymentModeCode",
                      (paymentModes[0]?.code as OwnerPaymentModeCode) ?? "UPI",
                    );
                  }
                }}
              >
                <SelectTrigger id="exp-status" aria-label="Expense status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PAID">Paid</SelectItem>
                  <SelectItem value="PENDING">Pending (unpaid)</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField
          id="exp-mode"
          label="Payment mode"
          required={watchedStatus === "PAID"}
          error={errors.paymentModeCode?.message}
        >
          <Controller
            control={form.control}
            name="paymentModeCode"
            render={({ field }) => (
              <Select
                value={field.value ?? "NONE"}
                disabled={isPaidImmutable || watchedStatus === "PENDING"}
                onValueChange={field.onChange}
              >
                <SelectTrigger id="exp-mode" aria-label="Payment mode">
                  <SelectValue placeholder="Not paid yet" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Not paid yet</SelectItem>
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
          id="exp-payee"
          label="Supplier / Payee (optional)"
          error={errors.supplierOrPayee?.message}
        >
          <Input
            id="exp-payee"
            placeholder="e.g., Bengal Aqua Services"
            {...form.register("supplierOrPayee")}
          />
        </FormField>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormField
          id="exp-ref"
          label="Bill / Reference No (optional)"
          error={errors.referenceNo?.message}
        >
          <Input
            id="exp-ref"
            placeholder="e.g., BILL-9012"
            {...form.register("referenceNo")}
          />
        </FormField>

        <FormField
          id="exp-notes"
          label="Notes (optional)"
          error={errors.notes?.message}
        >
          <Input
            id="exp-notes"
            placeholder="Optional operational note..."
            {...form.register("notes")}
          />
        </FormField>
      </div>

      <Controller
        control={form.control}
        name="simulateFailure"
        render={({ field }) => (
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            <Checkbox
              checked={Boolean(field.value)}
              onCheckedChange={(checked) => field.onChange(checked === true)}
            />
            <span>Simulate save failure (verify entered expense values remain)</span>
          </label>
        )}
      />

      <DialogFooter className="pt-1">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {mode === "edit"
            ? isSaving
              ? "Saving changes..."
              : "Save expense updates"
            : isSaving
              ? "Recording..."
              : "Save expense"}
        </Button>
      </DialogFooter>
    </form>
  );
}
