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
import {
  dynamicMasterValueSchema,
  MASTER_GROUP_METADATA,
  settingsService,
  type DynamicMasterOptionDto,
  type DynamicMasterValueFormValues,
  type MasterGroupType,
  type OwnerDynamicMasterRecordDto,
} from "@/modules/settings";

export interface SettingsMasterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultGroup?: MasterGroupType;
  editingMaster?: OwnerDynamicMasterRecordDto | null;
  onSaved: (saved: DynamicMasterOptionDto, mode: "create" | "edit") => void;
}

const FIELD_ORDER: (keyof DynamicMasterValueFormValues)[] = [
  "group",
  "code",
  "label",
  "sortOrder",
  "reason",
];

function createAttemptKey(): string {
  return `mst_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function MasterDialogBody({
  defaultGroup,
  editingMaster,
  onSaved,
  onClose,
}: SettingsMasterDialogProps & { onClose: () => void }) {
  const mode: "create" | "edit" = editingMaster ? "edit" : "create";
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
  } = useForm<DynamicMasterValueFormValues>({
    resolver: zodResolver(dynamicMasterValueSchema),
    mode: "onBlur",
    defaultValues: editingMaster
      ? {
          group: editingMaster.group,
          code: editingMaster.code,
          label: editingMaster.label,
          sortOrder: editingMaster.sortOrder,
          isActive: editingMaster.isActive,
          reason: "",
          simulateFailure: false,
        }
      : {
          group: defaultGroup ?? "SERVICE_CATEGORY",
          code: "",
          label: "",
          sortOrder: 10,
          isActive: true,
          reason: "",
          simulateFailure: false,
        },
  });

  const focusFirstError = (
    fieldErrors: FieldErrors<DynamicMasterValueFormValues>,
  ) => {
    for (const key of FIELD_ORDER) {
      if (fieldErrors[key]) {
        setFocus(key);
        break;
      }
    }
  };

  const onValidSubmit = async (values: DynamicMasterValueFormValues) => {
    if (isSaving) return;
    setIsSaving(true);
    setSubmitError(null);
    try {
      const res = await settingsService.saveDynamicMasterOption({
        masterId: editingMaster?.id,
        group: values.group as MasterGroupType,
        code: values.code.trim().toUpperCase(),
        label: values.label.trim(),
        sortOrder: Number(values.sortOrder),
        isActive: values.isActive,
        reason: values.reason?.trim() || undefined,
        simulateFailure: Boolean(values.simulateFailure),
        idempotencyKey: attemptKey,
      });

      if (!res.success) {
        if (res.error.fieldErrors) {
          for (const [field, messages] of Object.entries(
            res.error.fieldErrors,
          )) {
            if (messages?.[0]) {
              setError(field as keyof DynamicMasterValueFormValues, {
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
      setSubmitError("Unable to save Dynamic Master right now. Please retry.");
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

      {editingMaster && editingMaster.referenceCount > 0 ? (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-xs text-amber-950">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>
            <strong>Reference protection:</strong> {editingMaster.referenceSummary}. Its code (<code>{editingMaster.code}</code>) stays immutable, existing historical records remain readable with their captured labels, and deactivating hides it only from future dropdown selections.
          </p>
        </div>
      ) : null}

      <FormField
        id="mst-group"
        label="Master category"
        required
        error={errors.group?.message}
      >
        <Controller
          name="group"
          control={control}
          render={({ field }) => (
            <Select
              value={field.value}
              onValueChange={field.onChange}
              disabled={Boolean(editingMaster)}
            >
              <SelectTrigger id="mst-group">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MASTER_GROUP_METADATA.map((g) => (
                  <SelectItem key={g.group} value={g.group}>
                    {g.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="mst-code"
          label="Option code (immutable)"
          required
          error={errors.code?.message}
          hint={
            editingMaster
              ? "Codes cannot change once created."
              : "Uppercase letters, numbers, and underscores only."
          }
        >
          <Input
            id="mst-code"
            placeholder="e.g. PEST_CONTROL"
            disabled={Boolean(editingMaster)}
            {...register("code")}
          />
        </FormField>

        <FormField
          id="mst-sort"
          label="Sort order"
          required
          error={errors.sortOrder?.message}
        >
          <Input
            id="mst-sort"
            type="number"
            min={1}
            max={999}
            {...register("sortOrder", { valueAsNumber: true })}
          />
        </FormField>
      </div>

      <FormField
        id="mst-label"
        label="Display label"
        required
        error={errors.label?.message}
      >
        <Input
          id="mst-label"
          placeholder="e.g. Pest Control"
          {...register("label")}
        />
      </FormField>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3">
        <Controller
          name="isActive"
          control={control}
          render={({ field }) => (
            <Checkbox
              id="mst-active"
              checked={Boolean(field.value)}
              onCheckedChange={(checked) => field.onChange(Boolean(checked))}
              className="mt-0.5"
            />
          )}
        />
        <label
          htmlFor="mst-active"
          className="cursor-pointer text-xs leading-relaxed text-[#5B6074]"
        >
          <span className="font-medium text-[#191B32]">Active option</span> —
          available in module creation forms; uncheck to deactivate safely while preserving historical records.
        </label>
      </div>

      <FormField
        id="mst-reason"
        label="Change note (optional)"
        error={errors.reason?.message}
      >
        <Input
          id="mst-reason"
          placeholder="Audit note explaining addition or label update..."
          {...register("reason")}
        />
      </FormField>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3">
        <Controller
          name="simulateFailure"
          control={control}
          render={({ field }) => (
            <Checkbox
              id="mst-simulate-failure"
              checked={Boolean(field.value)}
              onCheckedChange={(checked) => field.onChange(Boolean(checked))}
              className="mt-0.5"
            />
          )}
        />
        <label
          htmlFor="mst-simulate-failure"
          className="cursor-pointer text-xs leading-relaxed text-[#5B6074]"
        >
          <span className="font-medium text-[#191B32]">
            Simulate save error (QA check)
          </span>{" "}
          — forces a mock 500 error while retaining entered values for retry.
        </label>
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
          ) : editingMaster ? (
            "Save Master Changes"
          ) : (
            "Add Master Value"
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function SettingsMasterDialog(props: SettingsMasterDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {props.editingMaster
              ? `Edit Dynamic Master · ${props.editingMaster.code}`
              : "Add Dynamic Master Value"}
          </DialogTitle>
          <DialogDescription>
            Manage organization-wide configurable dropdown values without altering historical references.
          </DialogDescription>
        </DialogHeader>
        {props.open ? (
          <MasterDialogBody
            key={`${props.editingMaster?.id ?? "new"}_${props.defaultGroup ?? "SERVICE_CATEGORY"}`}
            {...props}
            onClose={() => props.onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
