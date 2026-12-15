"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Info, Loader2 } from "lucide-react";
import { Controller, useForm, type FieldErrors } from "react-hook-form";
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
  mealsService,
  mealSubscriptionSchema,
  type MealResidentOptionDto,
  type MealSubscriptionFormValues,
  type OwnerMealPlanDto,
  type OwnerMealSubscriptionDto,
} from "@/modules/meals";

export interface MealSubscriptionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyId: string;
  propertyName: string;
  eligibleResidents: MealResidentOptionDto[];
  activePlans: OwnerMealPlanDto[];
  onCreated: (created: OwnerMealSubscriptionDto) => void;
}

const FIELD_ORDER: (keyof MealSubscriptionFormValues)[] = [
  "residentId",
  "mealPlanId",
  "startDate",
  "endDate",
  "notes",
];

function createAttemptKey(): string {
  return `msub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function SubscriptionFormBody({
  propertyId,
  propertyName,
  eligibleResidents,
  activePlans,
  onCreated,
  onClose,
}: MealSubscriptionDialogProps & { onClose: () => void }) {
  const [attemptKey] = React.useState<string>(() => createAttemptKey());
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const {
    register,
    control,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<MealSubscriptionFormValues>({
    resolver: zodResolver(mealSubscriptionSchema),
    mode: "onBlur",
    defaultValues: {
      residentId: eligibleResidents[0]?.id ?? "",
      mealPlanId: activePlans[0]?.id ?? "",
      startDate: getTodayIsoDate(),
      endDate: "",
      notes: "",
      simulateFailure: false,
    },
  });

  const focusFirstError = (
    fieldErrors: FieldErrors<MealSubscriptionFormValues>,
  ) => {
    for (const key of FIELD_ORDER) {
      if (fieldErrors[key]) {
        setFocus(key);
        break;
      }
    }
  };

  const onValidSubmit = async (values: MealSubscriptionFormValues) => {
    if (isSaving) return;
    setIsSaving(true);
    setSubmitError(null);
    try {
      const res = await mealsService.createOwnerMealSubscription({
        propertyId,
        residentId: values.residentId,
        mealPlanId: values.mealPlanId,
        startDate: values.startDate.trim(),
        endDate: values.endDate?.trim() || undefined,
        notes: values.notes?.trim() || undefined,
        simulateFailure: Boolean(values.simulateFailure),
        idempotencyKey: attemptKey,
      });

      if (!res.success) {
        if (res.error.fieldErrors) {
          for (const [field, messages] of Object.entries(
            res.error.fieldErrors,
          )) {
            if (messages?.[0]) {
              setError(field as keyof MealSubscriptionFormValues, {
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
        onCreated(res.data);
        onClose();
      }
    } catch {
      setSubmitError(
        "Unable to enroll resident subscription right now. Please try again.",
      );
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
        id="msub-resident"
        label="Eligible resident"
        required
        error={errors.residentId?.message}
        hint="Only active, notice-period, or reserved residents belonging to this property."
      >
        <Controller
          name="residentId"
          control={control}
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="msub-resident">
                <SelectValue placeholder="Select resident" />
              </SelectTrigger>
              <SelectContent>
                {eligibleResidents.map((res) => (
                  <SelectItem key={res.id} value={res.id}>
                    {res.fullName} ({res.residentReference}
                    {res.assignedRoomNo ? ` • ${res.assignedRoomNo}` : ""})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      <FormField
        id="msub-plan"
        label="Active meal plan"
        required
        error={errors.mealPlanId?.message}
      >
        <Controller
          name="mealPlanId"
          control={control}
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="msub-plan">
                <SelectValue placeholder="Select meal plan" />
              </SelectTrigger>
              <SelectContent>
                {activePlans.map((plan) => (
                  <SelectItem key={plan.id} value={plan.id}>
                    {plan.name} — {formatMoney(plan.monthlyPrice)} /{" "}
                    {plan.billingInterval === "WEEKLY" ? "wk" : "mo"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="msub-start"
          label="Start date"
          required
          error={errors.startDate?.message}
        >
          <Input id="msub-start" type="date" {...register("startDate")} />
        </FormField>

        <FormField
          id="msub-end"
          label="End date (optional)"
          error={errors.endDate?.message}
          hint="Leave blank for open-ended monthly subscription."
        >
          <Input id="msub-end" type="date" {...register("endDate")} />
        </FormField>
      </div>

      <FormField
        id="msub-notes"
        label="Dietary or operational notes (optional)"
        error={errors.notes?.message}
      >
        <Textarea
          id="msub-notes"
          rows={2}
          placeholder="e.g. No onion/garlic preference or tiffin timing request..."
          {...register("notes")}
        />
      </FormField>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3">
        <Controller
          name="simulateFailure"
          control={control}
          render={({ field }) => (
            <Checkbox
              id="msub-simulate-failure"
              checked={Boolean(field.value)}
              onCheckedChange={(checked) => field.onChange(Boolean(checked))}
              className="mt-0.5"
            />
          )}
        />
        <label
          htmlFor="msub-simulate-failure"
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
          Creating a meal subscription in {propertyName} never alters booking status, bed allocation, stay status, or finance invoices.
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
        <Button type="submit" disabled={isSaving || activePlans.length === 0}>
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Enrolling...
            </>
          ) : (
            "Create Subscription"
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function MealSubscriptionDialog(props: MealSubscriptionDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Enroll Resident in Meal Plan</DialogTitle>
          <DialogDescription>
            Assign a property-scoped active meal plan for {props.propertyName}.
          </DialogDescription>
        </DialogHeader>
        {props.open ? (
          <SubscriptionFormBody
            key={`${props.propertyId}_open`}
            {...props}
            onClose={() => props.onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
