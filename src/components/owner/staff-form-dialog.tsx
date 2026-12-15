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
  getAllowedStaffTransitions,
  ownerStaffFormSchema,
  type OwnerStaffFormValues,
} from "@/lib/validations/staff";
import {
  staffService,
  type DynamicMasterOptionDto,
  type OwnerStaffMemberDto,
  type OwnerStaffRoleCode,
  type OwnerStaffStatus,
} from "@/modules/staff";
import type { PropertySummaryDto } from "@/types/entities";

export interface StaffFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activePropertyId: string;
  properties: PropertySummaryDto[];
  roleOptions: DynamicMasterOptionDto[];
  editingStaff?: OwnerStaffMemberDto | null;
  onSaved: (staff: OwnerStaffMemberDto, mode: "create" | "edit") => void;
}

const FIELD_ORDER: (keyof OwnerStaffFormValues)[] = [
  "fullName",
  "phone",
  "email",
  "roleCode",
  "jobTitle",
  "propertyId",
  "joiningDate",
  "employmentStatus",
  "responsibilities",
];

function createAttemptKey(mode: "create" | "edit"): string {
  return `stf_${mode}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function buildInitialValues({
  activePropertyId,
  roleOptions,
  editingStaff,
}: {
  activePropertyId: string;
  roleOptions: DynamicMasterOptionDto[];
  editingStaff?: OwnerStaffMemberDto | null;
}): OwnerStaffFormValues {
  if (editingStaff) {
    return {
      fullName: editingStaff.fullName,
      phone: editingStaff.phone,
      email: editingStaff.email ?? "",
      roleCode: editingStaff.roleCode,
      jobTitle: editingStaff.jobTitle,
      responsibilities: editingStaff.responsibilities ?? "",
      propertyId: editingStaff.propertyId,
      joiningDate: editingStaff.joiningDate,
      employmentStatus: editingStaff.employmentStatus,
      simulateFailure: false,
    };
  }

  return {
    fullName: "",
    phone: "",
    email: "",
    roleCode: roleOptions[0]?.code ?? "PROPERTY_MANAGER",
    jobTitle: "",
    responsibilities: "",
    propertyId: activePropertyId,
    joiningDate: getTodayIsoDate(),
    employmentStatus: "ACTIVE",
    simulateFailure: false,
  };
}

export function StaffFormDialog({
  open,
  onOpenChange,
  activePropertyId,
  properties,
  roleOptions,
  editingStaff,
  onSaved,
}: StaffFormDialogProps) {
  const mode: "create" | "edit" = editingStaff ? "edit" : "create";
  const dialogKey = `${activePropertyId}_${mode}_${editingStaff?.id ?? "new"}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {mode === "edit"
              ? `Edit staff · ${editingStaff?.staffReference}`
              : "Add staff member"}
          </DialogTitle>
          <DialogDescription>
            {mode === "edit"
              ? `Update role, assignment, contact info, or status for ${editingStaff?.fullName}.`
              : "Create an internal owner-managed staff employment record. Staff login accounts and RBAC permissions are managed separately."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <StaffFormBody
            key={dialogKey}
            mode={mode}
            activePropertyId={activePropertyId}
            properties={properties}
            roleOptions={roleOptions}
            editingStaff={editingStaff}
            onCancel={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface StaffFormBodyProps {
  mode: "create" | "edit";
  activePropertyId: string;
  properties: PropertySummaryDto[];
  roleOptions: DynamicMasterOptionDto[];
  editingStaff?: OwnerStaffMemberDto | null;
  onCancel: () => void;
  onSaved: (staff: OwnerStaffMemberDto, mode: "create" | "edit") => void;
}

function StaffFormBody({
  mode,
  activePropertyId,
  properties,
  roleOptions,
  editingStaff,
  onCancel,
  onSaved,
}: StaffFormBodyProps) {
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [attemptKey, setAttemptKey] = React.useState(() => createAttemptKey(mode));

  const form = useForm<OwnerStaffFormValues>({
    resolver: zodResolver(ownerStaffFormSchema) as never,
    defaultValues: buildInitialValues({
      activePropertyId,
      roleOptions,
      editingStaff,
    }),
    mode: "onBlur",
  });

  const allowedEditStatuses: OwnerStaffStatus[] = editingStaff
    ? [
        editingStaff.employmentStatus,
        ...getAllowedStaffTransitions(editingStaff.employmentStatus),
      ]
    : ["ACTIVE", "ON_LEAVE", "INACTIVE"];

  const focusFirstInvalid = (errors: FieldErrors<OwnerStaffFormValues>) => {
    for (const key of FIELD_ORDER) {
      if (errors[key]) {
        form.setFocus(key);
        return;
      }
    }
  };

  const onSubmit = async (values: OwnerStaffFormValues) => {
    if (isSaving) return;
    setSubmitError(null);
    setIsSaving(true);

    try {
      const response = await staffService.saveOwnerStaff({
        id: editingStaff?.id,
        propertyId: values.propertyId,
        fullName: values.fullName,
        phone: values.phone,
        email: values.email || undefined,
        roleCode: values.roleCode as OwnerStaffRoleCode,
        jobTitle: values.jobTitle,
        responsibilities: values.responsibilities || undefined,
        joiningDate: values.joiningDate,
        employmentStatus: values.employmentStatus,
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
              form.setError(field as keyof OwnerStaffFormValues, {
                message: firstMsg,
              });
              if (!focused) {
                form.setFocus(field as keyof OwnerStaffFormValues);
                focused = true;
              }
            }
          }
        }
        setSubmitError(
          response.error?.message ?? "Unable to save staff record right now.",
        );
        return;
      }

      if (!response.data) {
        setSubmitError("Unable to save staff record right now.");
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
            ? `Staff identity reference ${editingStaff?.staffReference} is immutable across updates.`
            : "Staff references (STF-2026-...) are generated automatically. Each staff member belongs to a single assigned property."}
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
          id="stf-fullname"
          label="Full name"
          required
          error={errors.fullName?.message}
        >
          <Input
            id="stf-fullname"
            placeholder="e.g., Aniruddha Roy"
            {...form.register("fullName")}
          />
        </FormField>

        <FormField
          id="stf-phone"
          label="Mobile number"
          required
          error={errors.phone?.message}
        >
          <Input
            id="stf-phone"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            placeholder="10-digit Indian mobile"
            {...form.register("phone")}
          />
        </FormField>

        <FormField
          id="stf-email"
          label="Email address"
          error={errors.email?.message}
        >
          <Input
            id="stf-email"
            type="email"
            placeholder="Optional (e.g., name@example.test)"
            {...form.register("email")}
          />
        </FormField>

        <FormField
          id="stf-role"
          label="Staff role"
          required
          error={errors.roleCode?.message}
        >
          <Controller
            control={form.control}
            name="roleCode"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="stf-role" aria-label="Staff role">
                  <SelectValue placeholder="Choose role" />
                </SelectTrigger>
                <SelectContent>
                  {roleOptions.map((role) => (
                    <SelectItem key={role.code} value={role.code}>
                      {role.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField
          id="stf-jobtitle"
          label="Job title"
          required
          error={errors.jobTitle?.message}
        >
          <Input
            id="stf-jobtitle"
            placeholder="e.g., Night Shift Warden"
            {...form.register("jobTitle")}
          />
        </FormField>

        <FormField
          id="stf-property"
          label="Assigned property"
          required
          error={errors.propertyId?.message}
        >
          <Controller
            control={form.control}
            name="propertyId"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="stf-property" aria-label="Assigned property">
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
          id="stf-joining"
          label="Joining date"
          required
          error={errors.joiningDate?.message}
        >
          <Input id="stf-joining" type="date" {...form.register("joiningDate")} />
        </FormField>

        <FormField
          id="stf-status"
          label="Employment status"
          required
          error={errors.employmentStatus?.message}
        >
          <Controller
            control={form.control}
            name="employmentStatus"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(v) => field.onChange(v as OwnerStaffStatus)}
              >
                <SelectTrigger id="stf-status" aria-label="Employment status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {allowedEditStatuses.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status === "ACTIVE"
                        ? "Active"
                        : status === "ON_LEAVE"
                          ? "On leave"
                          : "Inactive"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      </div>

      <FormField
        id="stf-responsibilities"
        label="Operational responsibilities"
        error={errors.responsibilities?.message}
      >
        <Textarea
          id="stf-responsibilities"
          rows={3}
          placeholder="Optional summary of assigned duties, shift areas, or upkeep focus..."
          {...form.register("responsibilities")}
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
              Simulate save failure (verifies entered staff form values stay intact for retry)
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
              ? "Saving updates..."
              : "Save staff updates"
            : isSaving
              ? "Saving staff..."
              : "Save staff member"}
        </Button>
      </DialogFooter>
    </form>
  );
}
