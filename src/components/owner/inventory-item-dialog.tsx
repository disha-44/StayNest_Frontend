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
import { Textarea } from "@/components/ui/textarea";
import {
  INVENTORY_UNITS,
  inventoryService,
  ownerInventoryItemSchema,
  type DynamicMasterOptionDto,
  type InventoryItemStatus,
  type InventoryUnitCode,
  type OwnerInventoryItemDto,
  type OwnerInventoryItemFormValues,
} from "@/modules/inventory";
import type { PropertySummaryDto } from "@/types/entities";

export interface InventoryItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activePropertyId: string;
  properties: PropertySummaryDto[];
  categoryOptions: DynamicMasterOptionDto[];
  existingItemsCount: number;
  editingItem?: OwnerInventoryItemDto | null;
  onSaved: (item: OwnerInventoryItemDto, mode: "create" | "edit") => void;
}

const FIELD_ORDER: (keyof OwnerInventoryItemFormValues)[] = [
  "name",
  "sku",
  "categoryCode",
  "propertyId",
  "unitCode",
  "openingStock",
  "reorderLevel",
  "unitCost",
  "supplierReference",
  "itemStatus",
  "description",
];

function createAttemptKey(mode: "create" | "edit"): string {
  return `inv_${mode}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function buildSuggestedSku(propertyId: string, existingCount: number): string {
  const prefix = propertyId === "prop_newtown_02" ? "INV-NWT-" : "INV-SLK-";
  return `${prefix}${String(existingCount + 1).padStart(3, "0")}`;
}

function buildInitialValues({
  activePropertyId,
  categoryOptions,
  existingItemsCount,
  editingItem,
}: {
  activePropertyId: string;
  categoryOptions: DynamicMasterOptionDto[];
  existingItemsCount: number;
  editingItem?: OwnerInventoryItemDto | null;
}): OwnerInventoryItemFormValues {
  if (editingItem) {
    return {
      sku: editingItem.sku,
      name: editingItem.name,
      categoryCode: editingItem.categoryCode,
      description: editingItem.description ?? "",
      propertyId: editingItem.propertyId,
      unitCode: editingItem.unitCode,
      openingStock: editingItem.currentStock,
      reorderLevel: editingItem.reorderLevel,
      unitCost: editingItem.unitCost ?? "",
      supplierReference: editingItem.supplierReference ?? "",
      itemStatus: editingItem.itemStatus,
      simulateFailure: false,
    };
  }

  return {
    sku: buildSuggestedSku(activePropertyId, existingItemsCount),
    name: "",
    categoryCode: categoryOptions[0]?.code ?? "HOUSEKEEPING",
    description: "",
    propertyId: activePropertyId,
    unitCode: "PIECES",
    openingStock: 0,
    reorderLevel: 5,
    unitCost: "",
    supplierReference: "",
    itemStatus: "ACTIVE",
    simulateFailure: false,
  };
}

export function InventoryItemDialog({
  open,
  onOpenChange,
  activePropertyId,
  properties,
  categoryOptions,
  existingItemsCount,
  editingItem,
  onSaved,
}: InventoryItemDialogProps) {
  const mode: "create" | "edit" = editingItem ? "edit" : "create";
  const dialogKey = `${activePropertyId}_${mode}_${editingItem?.id ?? "new"}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {mode === "edit"
              ? `Edit item · ${editingItem?.sku}`
              : "Add inventory item"}
          </DialogTitle>
          <DialogDescription>
            {mode === "edit"
              ? "Update item metadata, reorder threshold, unit cost, or active status. Use Stock In, Stock Out, or Adjustment for quantity changes."
              : "Register a property-scoped inventory item and record its initial opening balance transaction."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <InventoryItemFormBody
            key={dialogKey}
            mode={mode}
            activePropertyId={activePropertyId}
            properties={properties}
            categoryOptions={categoryOptions}
            existingItemsCount={existingItemsCount}
            editingItem={editingItem}
            onCancel={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface InventoryItemFormBodyProps {
  mode: "create" | "edit";
  activePropertyId: string;
  properties: PropertySummaryDto[];
  categoryOptions: DynamicMasterOptionDto[];
  existingItemsCount: number;
  editingItem?: OwnerInventoryItemDto | null;
  onCancel: () => void;
  onSaved: (item: OwnerInventoryItemDto, mode: "create" | "edit") => void;
}

function InventoryItemFormBody({
  mode,
  activePropertyId,
  properties,
  categoryOptions,
  existingItemsCount,
  editingItem,
  onCancel,
  onSaved,
}: InventoryItemFormBodyProps) {
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [attemptKey, setAttemptKey] = React.useState(() => createAttemptKey(mode));

  const form = useForm<OwnerInventoryItemFormValues>({
    resolver: zodResolver(ownerInventoryItemSchema) as never,
    defaultValues: buildInitialValues({
      activePropertyId,
      categoryOptions,
      existingItemsCount,
      editingItem,
    }),
    mode: "onBlur",
  });

  const watchedUnitCode = useWatch({
    control: form.control,
    name: "unitCode",
  });

  const unitLocked = mode === "edit" && Boolean(editingItem?.hasMovements);

  const focusFirstInvalid = (errors: FieldErrors<OwnerInventoryItemFormValues>) => {
    for (const key of FIELD_ORDER) {
      if (errors[key]) {
        form.setFocus(key);
        return;
      }
    }
  };

  const onSubmit = async (values: OwnerInventoryItemFormValues) => {
    if (isSaving) return;
    setSubmitError(null);
    setIsSaving(true);

    try {
      const parsedCost =
        values.unitCost === "" || values.unitCost === undefined
          ? undefined
          : Number(values.unitCost);

      const response = await inventoryService.saveOwnerInventoryItem({
        id: editingItem?.id,
        propertyId: values.propertyId,
        sku: values.sku,
        name: values.name,
        categoryCode: values.categoryCode,
        description: values.description || undefined,
        unitCode: values.unitCode as InventoryUnitCode,
        openingStock: mode === "create" ? values.openingStock : undefined,
        reorderLevel: values.reorderLevel,
        unitCost: parsedCost,
        supplierReference: values.supplierReference || undefined,
        itemStatus: values.itemStatus as InventoryItemStatus,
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
              form.setError(field as keyof OwnerInventoryItemFormValues, {
                message: firstMsg,
              });
              if (!focused) {
                form.setFocus(field as keyof OwnerInventoryItemFormValues);
                focused = true;
              }
            }
          }
        }
        setSubmitError(
          response.error?.message ?? "Unable to save inventory item right now.",
        );
        return;
      }

      if (!response.data) {
        setSubmitError("Unable to save inventory item right now.");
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
      <div className="flex items-start gap-2 rounded-[14px] border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p>
          {mode === "edit"
            ? `Current stock (${editingItem?.currentStock} ${editingItem?.unitShortLabel}) cannot be edited here. Use Stock In, Stock Out, or Stock Adjustment to preserve ledger reconciliation.${unitLocked ? " Unit of measurement is locked because transaction history exists." : ""}`
            : "Opening stock creates an append-only OPENING transaction so stock balance always reconciles with transaction history."}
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

      <div className="grid gap-3.5 sm:grid-cols-2">
        <FormField
          id="inv-name"
          label="Item name"
          required
          error={errors.name?.message}
        >
          <Input
            id="inv-name"
            placeholder="e.g., Phenyl Floor Cleaner 5L"
            {...form.register("name")}
          />
        </FormField>

        <FormField
          id="inv-sku"
          label="SKU / Reference"
          required
          error={errors.sku?.message}
        >
          <Input
            id="inv-sku"
            disabled={mode === "edit"}
            placeholder="e.g., INV-SLK-007"
            {...form.register("sku")}
          />
        </FormField>

        <FormField
          id="inv-category"
          label="Category"
          required
          error={errors.categoryCode?.message}
        >
          <Controller
            control={form.control}
            name="categoryCode"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="inv-category" aria-label="Inventory category">
                  <SelectValue placeholder="Choose category" />
                </SelectTrigger>
                <SelectContent>
                  {categoryOptions.map((cat) => (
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
          id="inv-property"
          label="Assigned property"
          required
          error={errors.propertyId?.message}
        >
          <Controller
            control={form.control}
            name="propertyId"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={mode === "edit"}
              >
                <SelectTrigger id="inv-property" aria-label="Assigned property">
                  <SelectValue placeholder="Select property" />
                </SelectTrigger>
                <SelectContent>
                  {properties.map((prop) => (
                    <SelectItem key={prop.id} value={prop.id}>
                      {prop.name} ({prop.locality})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField
          id="inv-unit"
          label="Unit of measurement"
          required
          error={errors.unitCode?.message}
        >
          <Controller
            control={form.control}
            name="unitCode"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={unitLocked}
              >
                <SelectTrigger id="inv-unit" aria-label="Unit of measurement">
                  <SelectValue placeholder="Choose unit" />
                </SelectTrigger>
                <SelectContent>
                  {INVENTORY_UNITS.map((unit) => (
                    <SelectItem key={unit.code} value={unit.code}>
                      {unit.label} ({unit.shortLabel})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        {mode === "create" ? (
          <FormField
            id="inv-opening-stock"
            label={`Opening stock (${INVENTORY_UNITS.find((u) => u.code === watchedUnitCode)?.shortLabel ?? "units"})`}
            required
            error={errors.openingStock?.message}
          >
            <Input
              id="inv-opening-stock"
              type="number"
              min={0}
              {...form.register("openingStock", { valueAsNumber: true })}
            />
          </FormField>
        ) : (
          <FormField id="inv-current-ro" label="Current stock (ledger-backed)">
            <Input
              id="inv-current-ro"
              disabled
              value={`${editingItem?.currentStock ?? 0} ${editingItem?.unitShortLabel ?? ""}`}
            />
          </FormField>
        )}

        <FormField
          id="inv-reorder"
          label="Reorder level"
          required
          error={errors.reorderLevel?.message}
        >
          <Input
            id="inv-reorder"
            type="number"
            min={0}
            {...form.register("reorderLevel", { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          id="inv-unit-cost"
          label="Unit cost (INR, optional)"
          error={errors.unitCost?.message}
        >
          <Input
            id="inv-unit-cost"
            type="number"
            min={0}
            placeholder="Optional demo cost per unit"
            {...form.register("unitCost")}
          />
        </FormField>

        <FormField
          id="inv-supplier"
          label="Supplier reference (optional)"
          error={errors.supplierReference?.message}
        >
          <Input
            id="inv-supplier"
            placeholder="e.g., SUP-CLEAN-KOL"
            {...form.register("supplierReference")}
          />
        </FormField>

        <FormField
          id="inv-status"
          label="Item status"
          required
          error={errors.itemStatus?.message}
        >
          <Controller
            control={form.control}
            name="itemStatus"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(v) => field.onChange(v as InventoryItemStatus)}
              >
                <SelectTrigger id="inv-status" aria-label="Item status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="INACTIVE">Inactive</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      </div>

      <FormField
        id="inv-description"
        label="Description (optional)"
        error={errors.description?.message}
      >
        <Textarea
          id="inv-description"
          rows={2}
          placeholder="Optional storage location, pack specs, or usage instructions..."
          {...form.register("description")}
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
            <span>
              Simulate save failure (verifies entered item values stay intact for retry)
            </span>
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
              : "Save item updates"
            : isSaving
              ? "Saving item..."
              : "Save item"}
        </Button>
      </DialogFooter>
    </form>
  );
}
