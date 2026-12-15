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
import { getTodayIsoDate } from "@/lib/validations/public-search";
import {
  MEAL_DIET_OPTIONS,
  mealScheduleSchema,
  mealsService,
  type DynamicMasterOptionDto,
  type MealDietType,
  type MealPublishStatus,
  type MealScheduleFormValues,
  type MealSlotCode,
  type OwnerMealScheduleEntryDto,
} from "@/modules/meals";

export interface MealScheduleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyId: string;
  propertyName: string;
  slotOptions: DynamicMasterOptionDto[];
  editingEntry?: OwnerMealScheduleEntryDto | null;
  onSaved: (saved: OwnerMealScheduleEntryDto, mode: "create" | "edit") => void;
}

const FIELD_ORDER: (keyof MealScheduleFormValues)[] = [
  "scheduleDate",
  "slotCode",
  "mealName",
  "dietType",
  "publishStatus",
  "description",
];

function createAttemptKey(): string {
  return `msch_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function ScheduleFormBody({
  propertyId,
  propertyName,
  slotOptions,
  editingEntry,
  onSaved,
  onClose,
}: MealScheduleDialogProps & { onClose: () => void }) {
  const mode: "create" | "edit" = editingEntry ? "edit" : "create";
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
  } = useForm<MealScheduleFormValues>({
    resolver: zodResolver(mealScheduleSchema),
    mode: "onBlur",
    defaultValues: editingEntry
      ? {
          scheduleDate: editingEntry.scheduleDate,
          slotCode: editingEntry.slotCode,
          mealName: editingEntry.mealName,
          description: editingEntry.description,
          dietType: editingEntry.dietType,
          publishStatus: editingEntry.publishStatus,
          simulateFailure: false,
        }
      : {
          scheduleDate: getTodayIsoDate(),
          slotCode:
            (slotOptions[0]?.code as MealSlotCode | undefined) ?? "BREAKFAST",
          mealName: "",
          description: "",
          dietType: "VEG",
          publishStatus: "PUBLISHED",
          simulateFailure: false,
        },
  });

  const focusFirstError = (fieldErrors: FieldErrors<MealScheduleFormValues>) => {
    for (const key of FIELD_ORDER) {
      if (fieldErrors[key]) {
        setFocus(key);
        break;
      }
    }
  };

  const onValidSubmit = async (values: MealScheduleFormValues) => {
    if (isSaving) return;
    setIsSaving(true);
    setSubmitError(null);
    try {
      const res = await mealsService.saveMealScheduleEntry({
        propertyId,
        scheduleId: editingEntry?.id,
        scheduleDate: values.scheduleDate.trim(),
        slotCode: values.slotCode,
        mealName: values.mealName.trim(),
        description: values.description.trim(),
        dietType: values.dietType as MealDietType,
        publishStatus: values.publishStatus as MealPublishStatus,
        simulateFailure: Boolean(values.simulateFailure),
        idempotencyKey: attemptKey,
      });

      if (!res.success) {
        if (res.error.fieldErrors) {
          for (const [field, messages] of Object.entries(
            res.error.fieldErrors,
          )) {
            if (messages?.[0]) {
              setError(field as keyof MealScheduleFormValues, {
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
      setSubmitError("Unable to save menu schedule right now. Please try again.");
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

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="msch-date"
          label="Schedule date"
          required
          error={errors.scheduleDate?.message}
        >
          <Input id="msch-date" type="date" {...register("scheduleDate")} />
        </FormField>

        <FormField
          id="msch-slot"
          label="Meal slot (Dynamic Master)"
          required
          error={errors.slotCode?.message}
        >
          <Controller
            name="slotCode"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="msch-slot">
                  <SelectValue placeholder="Select meal slot" />
                </SelectTrigger>
                <SelectContent>
                  {slotOptions.map((opt) => (
                    <SelectItem key={opt.code} value={opt.code}>
                      {opt.label}
                      {opt.metadata?.timeWindow
                        ? ` (${opt.metadata.timeWindow})`
                        : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      </div>

      <FormField
        id="msch-name"
        label="Meal / Dish title"
        required
        error={errors.mealName?.message}
      >
        <Input
          id="msch-name"
          placeholder="e.g. Chole Bhature & Sweet Lassi"
          {...register("mealName")}
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="msch-diet"
          label="Dietary classification"
          required
          error={errors.dietType?.message}
        >
          <Controller
            name="dietType"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="msch-diet">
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
          id="msch-status"
          label="Publish status"
          required
          error={errors.publishStatus?.message}
        >
          <Controller
            name="publishStatus"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="msch-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PUBLISHED">
                    Published (visible on public /menu)
                  </SelectItem>
                  <SelectItem value="DRAFT">
                    Draft (owner preview only)
                  </SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      </div>

      <FormField
        id="msch-description"
        label="Menu items & preparation summary"
        required
        error={errors.description?.message}
      >
        <Textarea
          id="msch-description"
          rows={3}
          placeholder="List sides, accompaniments, or optional protein servings..."
          {...register("description")}
        />
      </FormField>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3">
        <Controller
          name="simulateFailure"
          control={control}
          render={({ field }) => (
            <Checkbox
              id="msch-simulate-failure"
              checked={Boolean(field.value)}
              onCheckedChange={(checked) => field.onChange(Boolean(checked))}
              className="mt-0.5"
            />
          )}
        />
        <label
          htmlFor="msch-simulate-failure"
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
          Only <strong>Published</strong> menu items appear on the public{" "}
          <code>/menu</code> weekly overview for {propertyName}; Draft entries and internal pricing remain owner-only.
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
              Saving...
            </>
          ) : editingEntry ? (
            "Save Menu Changes"
          ) : (
            "Add Menu Entry"
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function MealScheduleDialog(props: MealScheduleDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {props.editingEntry
              ? `Edit Menu Entry · ${props.editingEntry.scheduleReference}`
              : "Schedule Daily Meal"}
          </DialogTitle>
          <DialogDescription>
            Configure dining date, slot, dishes, and publish visibility for{" "}
            {props.propertyName}.
          </DialogDescription>
        </DialogHeader>
        {props.open ? (
          <ScheduleFormBody
            key={`${props.propertyId}_${props.editingEntry?.id ?? "new"}`}
            {...props}
            onClose={() => props.onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
