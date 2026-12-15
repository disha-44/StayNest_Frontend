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
  mealAttendanceSchema,
  mealsService,
  type DynamicMasterOptionDto,
  type MealAttendanceFormValues,
  type MealAttendanceStatus,
  type MealResidentOptionDto,
  type MealSlotCode,
  type OwnerMealAttendanceDto,
} from "@/modules/meals";

export interface MealAttendanceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyId: string;
  propertyName: string;
  slotOptions: DynamicMasterOptionDto[];
  attendanceResidents: MealResidentOptionDto[];
  onRecorded: (created: OwnerMealAttendanceDto) => void;
}

const FIELD_ORDER: (keyof MealAttendanceFormValues)[] = [
  "attendanceDate",
  "slotCode",
  "residentId",
  "status",
  "notes",
];

function createAttemptKey(): string {
  return `matt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function AttendanceFormBody({
  propertyId,
  propertyName,
  slotOptions,
  attendanceResidents,
  onRecorded,
  onClose,
}: MealAttendanceDialogProps & { onClose: () => void }) {
  const [attemptKey] = React.useState<string>(() => createAttemptKey());
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const todayIso = getTodayIsoDate();

  const {
    register,
    control,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<MealAttendanceFormValues>({
    resolver: zodResolver(mealAttendanceSchema),
    mode: "onBlur",
    defaultValues: {
      attendanceDate: todayIso,
      slotCode:
        (slotOptions[0]?.code as MealSlotCode | undefined) ?? "BREAKFAST",
      residentId: attendanceResidents[0]?.id ?? "",
      status: "PRESENT",
      notes: "",
      simulateFailure: false,
    },
  });

  const focusFirstError = (
    fieldErrors: FieldErrors<MealAttendanceFormValues>,
  ) => {
    for (const key of FIELD_ORDER) {
      if (fieldErrors[key]) {
        setFocus(key);
        break;
      }
    }
  };

  const onValidSubmit = async (values: MealAttendanceFormValues) => {
    if (isSaving) return;
    setIsSaving(true);
    setSubmitError(null);
    try {
      const res = await mealsService.recordMealAttendance({
        propertyId,
        attendanceDate: values.attendanceDate.trim(),
        slotCode: values.slotCode,
        residentId: values.residentId,
        status: values.status as MealAttendanceStatus,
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
              setError(field as keyof MealAttendanceFormValues, {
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
        onRecorded(res.data);
        onClose();
      }
    } catch {
      setSubmitError(
        "Unable to log meal attendance right now. Please try again.",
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

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="matt-date"
          label="Serving date"
          required
          error={errors.attendanceDate?.message}
        >
          <Input
            id="matt-date"
            type="date"
            max={todayIso}
            {...register("attendanceDate")}
          />
        </FormField>

        <FormField
          id="matt-slot"
          label="Meal slot"
          required
          error={errors.slotCode?.message}
        >
          <Controller
            name="slotCode"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="matt-slot">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {slotOptions.map((opt) => (
                    <SelectItem key={opt.code} value={opt.code}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      </div>

      <FormField
        id="matt-resident"
        label="Checked-in resident"
        required
        error={errors.residentId?.message}
        hint="Only checked-in Active or Notice Period residents in this property."
      >
        <Controller
          name="residentId"
          control={control}
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="matt-resident">
                <SelectValue placeholder="Select resident" />
              </SelectTrigger>
              <SelectContent>
                {attendanceResidents.length === 0 ? (
                  <SelectItem value="NONE" disabled>
                    No checked-in residents available
                  </SelectItem>
                ) : (
                  attendanceResidents.map((res) => (
                    <SelectItem key={res.id} value={res.id}>
                      {res.fullName} ({res.residentReference}
                      {res.assignedRoomNo ? ` • ${res.assignedRoomNo}` : ""})
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      <FormField
        id="matt-status"
        label="Attendance status"
        required
        error={errors.status?.message}
      >
        <Controller
          name="status"
          control={control}
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="matt-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PRESENT">Present (meal served)</SelectItem>
                <SelectItem value="SKIPPED">Skipped / Opted out</SelectItem>
                <SelectItem value="GUEST_MEAL">Guest meal add-on</SelectItem>
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      <FormField
        id="matt-notes"
        label="Notes (optional)"
        error={errors.notes?.message}
      >
        <Textarea
          id="matt-notes"
          rows={2}
          placeholder="Optional dining hall remarks..."
          {...register("notes")}
        />
      </FormField>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3">
        <Controller
          name="simulateFailure"
          control={control}
          render={({ field }) => (
            <Checkbox
              id="matt-simulate-failure"
              checked={Boolean(field.value)}
              onCheckedChange={(checked) => field.onChange(Boolean(checked))}
              className="mt-0.5"
            />
          )}
        />
        <label
          htmlFor="matt-simulate-failure"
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
          Attendance in {propertyName} is strictly separate from active subscriptions and never deducts kitchen inventory stock.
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
        <Button
          type="submit"
          disabled={isSaving || attendanceResidents.length === 0}
        >
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Logging...
            </>
          ) : (
            "Save Attendance Log"
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function MealAttendanceDialog(props: MealAttendanceDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Log Dining Meal Attendance</DialogTitle>
          <DialogDescription>
            Record explicit meal consumption or skip status for{" "}
            {props.propertyName}.
          </DialogDescription>
        </DialogHeader>
        {props.open ? (
          <AttendanceFormBody
            key={`${props.propertyId}_open`}
            {...props}
            onClose={() => props.onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
