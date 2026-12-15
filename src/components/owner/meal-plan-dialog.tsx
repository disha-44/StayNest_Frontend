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
  MEAL_DIET_OPTIONS,
  mealPlanSchema,
  mealsService,
  type DynamicMasterOptionDto,
  type MealDietType,
  type MealPlanFormValues,
  type MealSlotCode,
  type OwnerMealPlanBillingInterval,
  type OwnerMealPlanDto,
  type OwnerMealPlanStatus,
} from "@/modules/meals";

export interface MealPlanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyId: string;
  propertyName: string;
  slotOptions: DynamicMasterOptionDto[];
  editingPlan?: OwnerMealPlanDto | null;
  onSaved: (saved: OwnerMealPlanDto, mode: "create" | "edit") => void;
}

const FIELD_ORDER: (keyof MealPlanFormValues)[] = [
  "name",
  "description",
  "includedSlots",
  "dietType",
  "monthlyPrice",
  "billingInterval",
  "status",
];

function createAttemptKey(): string {
  return `mpln_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function MealPlanFormBody({
  propertyId,
  propertyName,
  slotOptions,
  editingPlan,
  onSaved,
  onClose,
}: MealPlanDialogProps & { onClose: () => void }) {
  const mode: "create" | "edit" = editingPlan ? "edit" : "create";
  const [attemptKey] = React.useState<string>(() => createAttemptKey());
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<MealPlanFormValues>({
    resolver: zodResolver(mealPlanSchema),
    mode: "onBlur",
    defaultValues: editingPlan
      ? {
          name: editingPlan.name,
          description: editingPlan.description,
          includedSlots: editingPlan.includedSlots,
          dietType: editingPlan.dietType,
          monthlyPrice: editingPlan.monthlyPrice,
          billingInterval: editingPlan.billingInterval,
          status: editingPlan.status,
          simulateFailure: false,
        }
      : {
          name: "",
          description: "",
          includedSlots: ["BREAKFAST", "DINNER"],
          dietType: "VEG",
          monthlyPrice: 2800,
          billingInterval: "MONTHLY",
          status: "ACTIVE",
          simulateFailure: false,
        },
  });

  const watchedSlots = useWatch({ control, name: "includedSlots" }) ?? [];

  const toggleSlot = (slotCode: MealSlotCode, checked: boolean) => {
    const next = checked
      ? Array.from(new Set([...watchedSlots, slotCode]))
      : watchedSlots.filter((s) => s !== slotCode);
    setValue("includedSlots", next as MealSlotCode[], { shouldValidate: true });
  };

  const focusFirstError = (fieldErrors: FieldErrors<MealPlanFormValues>) => {
    for (const key of FIELD_ORDER) {
      if (fieldErrors[key]) {
        setFocus(key);
        break;
      }
    }
  };

  const onValidSubmit = async (values: MealPlanFormValues) => {
    if (isSaving) return;
    setIsSaving(true);
    setSubmitError(null);
    try {
      const res = await mealsService.saveOwnerMealPlan({
        propertyId,
        planId: editingPlan?.id,
        name: values.name.trim(),
        description: values.description.trim(),
        includedSlots: values.includedSlots,
        dietType: values.dietType as MealDietType,
        monthlyPrice: Number(values.monthlyPrice),
        billingInterval: values.billingInterval as OwnerMealPlanBillingInterval,
        status: values.status as OwnerMealPlanStatus,
        simulateFailure: Boolean(values.simulateFailure),
        idempotencyKey: attemptKey,
      });

      if (!res.success) {
        if (res.error.fieldErrors) {
          for (const [field, messages] of Object.entries(
            res.error.fieldErrors,
          )) {
            if (messages?.[0]) {
              setError(field as keyof MealPlanFormValues, {
                type: "server",
                message: messages[0],
              });
            }
          }
        }
        setSubmitError(res.error.message);
        return;
      }

      if (res.data) {
        onSaved(res.data, mode);
        onClose();
      }
    } catch {
      setSubmitError("Unable to save meal plan right now. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onValidSubmit, focusFirstError)}
      className="space-y-4"
      noValidate
    >
      {submitError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p>{submitError}</p>
        </div>
      ) : null}

      <FormField
        id="mplan-name"
        label="Plan name"
        required
        error={errors.name?.message}
      >
        <Input
          id="mplan-name"
          placeholder="e.g. Executive Veg + Protein Plan"
          {...register("name")}
        />
      </FormField>

      <FormField
        id="mplan-desc"
        label="Plan description"
        required
        error={errors.description?.message}
      >
        <Textarea
          id="mplan-desc"
          rows={2}
          placeholder="Explain included servings, tiffin policy, or dining eligibility..."
          {...register("description")}
        />
      </FormField>

      <div className="space-y-2">
        <p className="text-xs font-medium text-[#191B32]">
          Included meal slots <span className="text-rose-600">*</span>
        </p>
        <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3">
          {slotOptions.map((slot) => {
            const slotCode = slot.code as MealSlotCode;
            const checked = watchedSlots.includes(slotCode);
            return (
              <label
                key={slot.code}
                className="flex cursor-pointer items-center gap-2 text-xs text-[#191B32]"
              >
                <Checkbox
                  checked={checked}
                  onCheckedChange={(val) => toggleSlot(slotCode, Boolean(val))}
                />
                <span>{slot.label}</span>
              </label>
            );
          })}
        </div>
        {errors.includedSlots?.message ? (
          <p role="alert" className="text-xs font-medium text-rose-600">
            {errors.includedSlots.message}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="mplan-price"
          label="Plan fee (INR)"
          required
          error={errors.monthlyPrice?.message}
        >
          <Input
            id="mplan-price"
            type="number"
            min={0}
            step={50}
            {...register("monthlyPrice", { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          id="mplan-interval"
          label="Billing interval"
          required
          error={errors.billingInterval?.message}
        >
          <Controller
            name="billingInterval"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="mplan-interval">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MONTHLY">Monthly</SelectItem>
                  <SelectItem value="WEEKLY">Weekly</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="mplan-diet"
          label="Dietary classification"
          required
          error={errors.dietType?.message}
        >
          <Controller
            name="dietType"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="mplan-diet">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MEAL_DIET_OPTIONS.map((opt) => (
                    <SelectItem key={opt.code} value={opt.code}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField
          id="mplan-status"
          label="Plan status"
          required
          error={errors.status?.message}
        >
          <Controller
            name="status"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="mplan-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Active (selectable)</SelectItem>
                  <SelectItem value="INACTIVE">
                    Inactive (hidden for new enrollments)
                  </SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3">
        <Controller
          name="simulateFailure"
          control={control}
          render={({ field }) => (
            <Checkbox
              id="mplan-simulate-failure"
              checked={Boolean(field.value)}
              onCheckedChange={(checked) => field.onChange(Boolean(checked))}
              className="mt-0.5"
            />
          )}
        />
        <label
          htmlFor="mplan-simulate-failure"
          className="cursor-pointer text-xs leading-relaxed text-[#5B6074]"
        >
          <span className="font-medium text-[#191B32]">
            Simulate save error (QA check)
          </span>{" "}
          — forces a mock 500 error while retaining form input for retry.
        </label>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-2 text-[11px] text-indigo-900">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4138C2]" />
        <span>
          Meal plans define pricing references only for {propertyName}; they never auto-create rent invoices or payment records.
        </span>
      </div>

      <DialogFooter className="pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isSaving}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving Plan...
            </>
          ) : editingPlan ? (
            "Save Meal Plan"
          ) : (
            "Create Meal Plan"
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function MealPlanDialog(props: MealPlanDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {props.editingPlan
              ? `Edit Meal Plan · ${props.editingPlan.planReference}`
              : "Create Meal Plan"}
          </DialogTitle>
          <DialogDescription>
            Configure included dining slots and demo fee structure for{" "}
            {props.propertyName}.
          </DialogDescription>
        </DialogHeader>
        {props.open ? (
          <MealPlanFormBody
            key={`${props.propertyId}_${props.editingPlan?.id ?? "new"}`}
            {...props}
            onClose={() => props.onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
