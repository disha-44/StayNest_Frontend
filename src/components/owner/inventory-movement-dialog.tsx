"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowDownLeft, ArrowUpRight, Info, Loader2, SlidersHorizontal } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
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
import { getTodayIsoDate } from "@/lib/validations/public-search";
import {
  inventoryService,
  STOCK_OUT_PURPOSES,
  stockAdjustmentSchema,
  stockInSchema,
  stockOutSchema,
  type InventoryStockOutPurpose,
  type OwnerInventoryItemDto,
  type OwnerInventoryTransactionDto,
  type StockAdjustmentFormValues,
  type StockInFormValues,
  type StockOutFormValues,
} from "@/modules/inventory";

export type StockMovementDialogMode = "STOCK_IN" | "STOCK_OUT" | "ADJUSTMENT";

export interface InventoryMovementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: StockMovementDialogMode;
  propertyId: string;
  propertyName: string;
  activeItems: OwnerInventoryItemDto[];
  preselectedItemId?: string | null;
  onCompleted: (result: {
    item: OwnerInventoryItemDto;
    transaction: OwnerInventoryTransactionDto;
    mode: StockMovementDialogMode;
  }) => void;
}

export function InventoryMovementDialog({
  open,
  onOpenChange,
  mode,
  propertyId,
  propertyName,
  activeItems,
  preselectedItemId,
  onCompleted,
}: InventoryMovementDialogProps) {
  const defaultItemId =
    (preselectedItemId &&
      activeItems.find((i) => i.id === preselectedItemId)?.id) ??
    activeItems[0]?.id ??
    "";

  const dialogKey = `${propertyId}_${mode}_${defaultItemId}`;

  const title =
    mode === "STOCK_IN"
      ? "Record Stock In"
      : mode === "STOCK_OUT"
        ? "Record Stock Out"
        : "Controlled Stock Adjustment";

  const description =
    mode === "STOCK_IN"
      ? `Add received quantities for an active inventory item at ${propertyName}.`
      : mode === "STOCK_OUT"
        ? `Issue available stock to property operations at ${propertyName}.`
        : `Correct a physical stock discrepancy via an append-only audit adjustment at ${propertyName}.`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {mode === "STOCK_IN" ? (
              <ArrowDownLeft className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            ) : mode === "STOCK_OUT" ? (
              <ArrowUpRight className="h-4 w-4 text-amber-600" aria-hidden="true" />
            ) : (
              <SlidersHorizontal className="h-4 w-4 text-primary" aria-hidden="true" />
            )}
            {title}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {open && activeItems.length === 0 ? (
          <div className="space-y-4">
            <p className="rounded-[14px] border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
              No active inventory items exist for {propertyName}. Add or activate an
              item first before recording stock movements.
            </p>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
            </DialogFooter>
          </div>
        ) : open && mode === "STOCK_IN" ? (
          <StockInFormBody
            key={dialogKey}
            propertyId={propertyId}
            activeItems={activeItems}
            defaultItemId={defaultItemId}
            onCancel={() => onOpenChange(false)}
            onCompleted={onCompleted}
          />
        ) : open && mode === "STOCK_OUT" ? (
          <StockOutFormBody
            key={dialogKey}
            propertyId={propertyId}
            activeItems={activeItems}
            defaultItemId={defaultItemId}
            onCancel={() => onOpenChange(false)}
            onCompleted={onCompleted}
          />
        ) : open ? (
          <StockAdjustmentFormBody
            key={dialogKey}
            propertyId={propertyId}
            activeItems={activeItems}
            defaultItemId={defaultItemId}
            onCancel={() => onOpenChange(false)}
            onCompleted={onCompleted}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function createTxAttemptKey(mode: StockMovementDialogMode): string {
  return `tx_${mode.toLowerCase()}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function StockInFormBody({
  propertyId,
  activeItems,
  defaultItemId,
  onCancel,
  onCompleted,
}: {
  propertyId: string;
  activeItems: OwnerInventoryItemDto[];
  defaultItemId: string;
  onCancel: () => void;
  onCompleted: InventoryMovementDialogProps["onCompleted"];
}) {
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [attemptKey, setAttemptKey] = React.useState(() =>
    createTxAttemptKey("STOCK_IN"),
  );

  const form = useForm<StockInFormValues>({
    resolver: zodResolver(stockInSchema) as never,
    defaultValues: {
      itemId: defaultItemId,
      quantity: 1,
      transactionDate: getTodayIsoDate(),
      referenceNo: "",
      supplierReference: "",
      notes: "",
      simulateFailure: false,
    },
    mode: "onBlur",
  });

  const watchedItemId = useWatch({ control: form.control, name: "itemId" });
  const selectedItem = activeItems.find((i) => i.id === watchedItemId);

  const onSubmit = async (values: StockInFormValues) => {
    if (isSaving) return;
    setSubmitError(null);
    setIsSaving(true);
    try {
      const response = await inventoryService.recordStockIn({
        propertyId,
        itemId: values.itemId,
        quantity: values.quantity,
        transactionDate: values.transactionDate,
        referenceNo: values.referenceNo || undefined,
        supplierReference: values.supplierReference || undefined,
        notes: values.notes || undefined,
        simulateFailure: values.simulateFailure,
        idempotencyKey: attemptKey,
      });

      if (!response.success) {
        setAttemptKey(createTxAttemptKey("STOCK_IN"));
        if (response.error?.fieldErrors) {
          for (const [field, messages] of Object.entries(response.error.fieldErrors)) {
            if (messages?.[0]) {
              form.setError(field as keyof StockInFormValues, {
                message: messages[0],
              });
            }
          }
        }
        setSubmitError(response.error?.message ?? "Unable to record stock in.");
        return;
      }

      if (!response.data) {
        setSubmitError("Unable to record stock in.");
        return;
      }

      onCompleted({
        item: response.data.item,
        transaction: response.data.transaction,
        mode: "STOCK_IN",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div className="flex items-start gap-2 rounded-[14px] border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p>
          Recording stock in updates the ledger balance cleanly without creating
          purchase orders or supplier payment postings.
        </p>
      </div>

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[12px] border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{submitError}</p>
        </div>
      )}

      <FormField
        id="tx-in-item"
        label="Inventory item"
        required
        error={form.formState.errors.itemId?.message}
      >
        <Controller
          control={form.control}
          name="itemId"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="tx-in-item" aria-label="Inventory item">
                <SelectValue placeholder="Choose item" />
              </SelectTrigger>
              <SelectContent>
                {activeItems.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name} ({item.sku}) — {item.currentStock} {item.unitShortLabel}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormField
          id="tx-in-qty"
          label={`Quantity received (${selectedItem?.unitShortLabel ?? "units"})`}
          required
          error={form.formState.errors.quantity?.message}
        >
          <Input
            id="tx-in-qty"
            type="number"
            min={1}
            {...form.register("quantity", { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          id="tx-in-date"
          label="Transaction date"
          required
          error={form.formState.errors.transactionDate?.message}
        >
          <Input id="tx-in-date" type="date" {...form.register("transactionDate")} />
        </FormField>

        <FormField
          id="tx-in-ref"
          label="Reference / Invoice No (optional)"
          error={form.formState.errors.referenceNo?.message}
        >
          <Input
            id="tx-in-ref"
            placeholder="e.g., CHLN-1092"
            {...form.register("referenceNo")}
          />
        </FormField>

        <FormField
          id="tx-in-supplier"
          label="Supplier reference (optional)"
          error={form.formState.errors.supplierReference?.message}
        >
          <Input
            id="tx-in-supplier"
            placeholder={selectedItem?.supplierReference ?? "e.g., SUP-CLEAN-KOL"}
            {...form.register("supplierReference")}
          />
        </FormField>
      </div>

      <FormField
        id="tx-in-notes"
        label="Notes (optional)"
        error={form.formState.errors.notes?.message}
      >
        <Textarea
          id="tx-in-notes"
          rows={2}
          placeholder="Optional delivery inspection or shelf note..."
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
            <span>Simulate save error (verify entered values remain)</span>
          </label>
        )}
      />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {isSaving ? "Recording..." : "Save Stock In"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function StockOutFormBody({
  propertyId,
  activeItems,
  defaultItemId,
  onCancel,
  onCompleted,
}: {
  propertyId: string;
  activeItems: OwnerInventoryItemDto[];
  defaultItemId: string;
  onCancel: () => void;
  onCompleted: InventoryMovementDialogProps["onCompleted"];
}) {
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [attemptKey, setAttemptKey] = React.useState(() =>
    createTxAttemptKey("STOCK_OUT"),
  );

  const form = useForm<StockOutFormValues>({
    resolver: zodResolver(stockOutSchema) as never,
    defaultValues: {
      itemId: defaultItemId,
      quantity: 1,
      transactionDate: getTodayIsoDate(),
      purposeCode: "HOUSEKEEPING",
      referenceNo: "",
      notes: "",
      simulateFailure: false,
    },
    mode: "onBlur",
  });

  const watchedItemId = useWatch({ control: form.control, name: "itemId" });
  const selectedItem = activeItems.find((i) => i.id === watchedItemId);

  const onSubmit = async (values: StockOutFormValues) => {
    if (isSaving) return;
    setSubmitError(null);
    setIsSaving(true);
    try {
      const response = await inventoryService.recordStockOut({
        propertyId,
        itemId: values.itemId,
        quantity: values.quantity,
        transactionDate: values.transactionDate,
        purposeCode: values.purposeCode as InventoryStockOutPurpose,
        referenceNo: values.referenceNo || undefined,
        notes: values.notes || undefined,
        simulateFailure: values.simulateFailure,
        idempotencyKey: attemptKey,
      });

      if (!response.success) {
        setAttemptKey(createTxAttemptKey("STOCK_OUT"));
        if (response.error?.fieldErrors) {
          for (const [field, messages] of Object.entries(response.error.fieldErrors)) {
            if (messages?.[0]) {
              form.setError(field as keyof StockOutFormValues, {
                message: messages[0],
              });
            }
          }
        }
        setSubmitError(response.error?.message ?? "Unable to record stock out.");
        return;
      }

      if (!response.data) {
        setSubmitError("Unable to record stock out.");
        return;
      }

      onCompleted({
        item: response.data.item,
        transaction: response.data.transaction,
        mode: "STOCK_OUT",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[12px] border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{submitError}</p>
        </div>
      )}

      <FormField
        id="tx-out-item"
        label="Inventory item"
        required
        error={form.formState.errors.itemId?.message}
      >
        <Controller
          control={form.control}
          name="itemId"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="tx-out-item" aria-label="Inventory item">
                <SelectValue placeholder="Choose item" />
              </SelectTrigger>
              <SelectContent>
                {activeItems.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name} ({item.sku}) — Avail: {item.currentStock}{" "}
                    {item.unitShortLabel}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      {selectedItem && (
        <p className="rounded-[12px] bg-muted/40 px-3 py-2 text-xs text-foreground">
          Available stock:{" "}
          <strong>
            {selectedItem.currentStock} {selectedItem.unitShortLabel}
          </strong>{" "}
          (Reorder level: {selectedItem.reorderLevel} {selectedItem.unitShortLabel})
        </p>
      )}

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormField
          id="tx-out-qty"
          label={`Quantity issued (${selectedItem?.unitShortLabel ?? "units"})`}
          required
          error={form.formState.errors.quantity?.message}
        >
          <Input
            id="tx-out-qty"
            type="number"
            min={1}
            {...form.register("quantity", { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          id="tx-out-date"
          label="Transaction date"
          required
          error={form.formState.errors.transactionDate?.message}
        >
          <Input id="tx-out-date" type="date" {...form.register("transactionDate")} />
        </FormField>

        <FormField
          id="tx-out-purpose"
          label="Usage / Purpose"
          required
          error={form.formState.errors.purposeCode?.message}
        >
          <Controller
            control={form.control}
            name="purposeCode"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(v) =>
                  field.onChange(v as InventoryStockOutPurpose)
                }
              >
                <SelectTrigger id="tx-out-purpose" aria-label="Usage purpose">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STOCK_OUT_PURPOSES.map((p) => (
                    <SelectItem key={p.code} value={p.code}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField
          id="tx-out-ref"
          label="Task / Issue Reference (optional)"
          error={form.formState.errors.referenceNo?.message}
        >
          <Input
            id="tx-out-ref"
            placeholder="e.g., HK-FLOOR2"
            {...form.register("referenceNo")}
          />
        </FormField>
      </div>

      <FormField
        id="tx-out-notes"
        label="Notes (optional)"
        error={form.formState.errors.notes?.message}
      >
        <Textarea
          id="tx-out-notes"
          rows={2}
          placeholder="Optional wing/room or staff usage note..."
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
            <span>Simulate save error (verify entered values remain)</span>
          </label>
        )}
      />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {isSaving ? "Issuing stock..." : "Save Stock Out"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function StockAdjustmentFormBody({
  propertyId,
  activeItems,
  defaultItemId,
  onCancel,
  onCompleted,
}: {
  propertyId: string;
  activeItems: OwnerInventoryItemDto[];
  defaultItemId: string;
  onCancel: () => void;
  onCompleted: InventoryMovementDialogProps["onCompleted"];
}) {
  const defaultItem = activeItems.find((i) => i.id === defaultItemId) ?? activeItems[0];
  const [confirmStep, setConfirmStep] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [attemptKey, setAttemptKey] = React.useState(() =>
    createTxAttemptKey("ADJUSTMENT"),
  );

  const form = useForm<StockAdjustmentFormValues>({
    resolver: zodResolver(stockAdjustmentSchema) as never,
    defaultValues: {
      itemId: defaultItem?.id ?? "",
      correctedQuantity: defaultItem?.currentStock ?? 0,
      transactionDate: getTodayIsoDate(),
      reason: "",
      notes: "",
      simulateFailure: false,
    },
    mode: "onBlur",
  });

  const watchedItemId = useWatch({ control: form.control, name: "itemId" });
  const watchedCorrected = useWatch({
    control: form.control,
    name: "correctedQuantity",
  });
  const selectedItem = activeItems.find((i) => i.id === watchedItemId);
  const currentQty = selectedItem?.currentStock ?? 0;
  const correctedNum = Number.isFinite(Number(watchedCorrected))
    ? Math.round(Number(watchedCorrected))
    : currentQty;
  const delta = correctedNum - currentQty;

  const handleReviewStep = form.handleSubmit(() => {
    setSubmitError(null);
    if (delta === 0) {
      form.setError("correctedQuantity", {
        message: `Enter a corrected balance different from current stock (${currentQty}).`,
      });
      return;
    }
    setConfirmStep(true);
  });

  const handleConfirmApply = async () => {
    if (isSaving) return;
    const values = form.getValues();
    setSubmitError(null);
    setIsSaving(true);
    try {
      const response = await inventoryService.recordStockAdjustment({
        propertyId,
        itemId: values.itemId,
        correctedQuantity: values.correctedQuantity,
        transactionDate: values.transactionDate,
        reason: values.reason,
        notes: values.notes || undefined,
        simulateFailure: values.simulateFailure,
        idempotencyKey: attemptKey,
      });

      if (!response.success) {
        setAttemptKey(createTxAttemptKey("ADJUSTMENT"));
        setConfirmStep(false);
        if (response.error?.fieldErrors) {
          for (const [field, messages] of Object.entries(response.error.fieldErrors)) {
            if (messages?.[0]) {
              form.setError(field as keyof StockAdjustmentFormValues, {
                message: messages[0],
              });
            }
          }
        }
        setSubmitError(
          response.error?.message ?? "Unable to record stock adjustment.",
        );
        return;
      }

      if (!response.data) {
        setConfirmStep(false);
        setSubmitError("Unable to record stock adjustment.");
        return;
      }

      onCompleted({
        item: response.data.item,
        transaction: response.data.transaction,
        mode: "ADJUSTMENT",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (confirmStep && selectedItem) {
    const values = form.getValues();
    return (
      <div className="space-y-4">
        <div className="rounded-[16px] border border-primary/25 bg-[#EEECFF]/65 p-4 text-xs space-y-2">
          <p className="font-bold text-[#282277]">
            Confirm Append-Only Stock Adjustment
          </p>
          <p className="text-foreground">
            Item: <strong>{selectedItem.name}</strong> ({selectedItem.sku})
          </p>
          <div className="grid grid-cols-3 gap-2 rounded-[12px] bg-card p-3">
            <div>
              <p className="text-muted-foreground">Previous</p>
              <p className="font-bold text-foreground">
                {currentQty} {selectedItem.unitShortLabel}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Adjustment</p>
              <p className="font-bold text-primary">
                {delta > 0 ? `+${delta}` : delta} {selectedItem.unitShortLabel}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Final balance</p>
              <p className="font-bold text-foreground">
                {correctedNum} {selectedItem.unitShortLabel}
              </p>
            </div>
          </div>
          <p className="text-muted-foreground">
            Reason: <span className="font-medium text-foreground">{values.reason}</span>
          </p>
          <p className="text-[11px] text-muted-foreground">
            Previous transactions remain untouched; this creates a new ADJUSTMENT
            entry in the movement ledger.
          </p>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isSaving}
            onClick={() => setConfirmStep(false)}
          >
            Back to edit
          </Button>
          <Button
            type="button"
            disabled={isSaving}
            onClick={() => void handleConfirmApply()}
          >
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Confirm & apply adjustment
          </Button>
        </DialogFooter>
      </div>
    );
  }

  return (
    <form onSubmit={handleReviewStep} noValidate className="space-y-4">
      <div className="flex items-start gap-2 rounded-[14px] border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p>
          Adjustments record physical audit counts without overwriting historical
          transactions. Confirmation is required before saving.
        </p>
      </div>

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[12px] border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{submitError}</p>
        </div>
      )}

      <FormField
        id="tx-adj-item"
        label="Inventory item"
        required
        error={form.formState.errors.itemId?.message}
      >
        <Controller
          control={form.control}
          name="itemId"
          render={({ field }) => (
            <Select
              value={field.value}
              onValueChange={(nextId) => {
                field.onChange(nextId);
                const nextItem = activeItems.find((i) => i.id === nextId);
                if (nextItem) {
                  form.setValue("correctedQuantity", nextItem.currentStock);
                }
              }}
            >
              <SelectTrigger id="tx-adj-item" aria-label="Inventory item">
                <SelectValue placeholder="Choose item" />
              </SelectTrigger>
              <SelectContent>
                {activeItems.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name} ({item.sku}) — Current: {item.currentStock}{" "}
                    {item.unitShortLabel}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormField
          id="tx-adj-qty"
          label={`Corrected stock balance (${selectedItem?.unitShortLabel ?? "units"})`}
          required
          error={form.formState.errors.correctedQuantity?.message}
        >
          <Input
            id="tx-adj-qty"
            type="number"
            min={0}
            {...form.register("correctedQuantity", { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          id="tx-adj-date"
          label="Adjustment date"
          required
          error={form.formState.errors.transactionDate?.message}
        >
          <Input id="tx-adj-date" type="date" {...form.register("transactionDate")} />
        </FormField>
      </div>

      {selectedItem && (
        <p className="rounded-[12px] bg-muted/40 px-3 py-2 text-xs text-foreground">
          Current balance: <strong>{currentQty}</strong> → Adjustment delta:{" "}
          <strong className={delta === 0 ? "text-muted-foreground" : "text-primary"}>
            {delta > 0 ? `+${delta}` : delta} {selectedItem.unitShortLabel}
          </strong>
        </p>
      )}

      <FormField
        id="tx-adj-reason"
        label="Mandatory audit reason"
        required
        error={form.formState.errors.reason?.message}
      >
        <Input
          id="tx-adj-reason"
          placeholder="e.g., Physical monthly count variance or breakage write-off"
          {...form.register("reason")}
        />
      </FormField>

      <FormField
        id="tx-adj-notes"
        label="Notes (optional)"
        error={form.formState.errors.notes?.message}
      >
        <Textarea
          id="tx-adj-notes"
          rows={2}
          placeholder="Optional audit remarks..."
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
            <span>Simulate save error (verify entered values remain)</span>
          </label>
        )}
      />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Review adjustment</Button>
      </DialogFooter>
    </form>
  );
}
