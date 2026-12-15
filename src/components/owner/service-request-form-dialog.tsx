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
import { getTodayIsoDate } from "@/lib/validations/public-search";
import {
  createServiceRequestSchema,
  SERVICE_REQUEST_PRIORITIES,
  serviceRequestService,
  type CreateServiceRequestFormValues,
  type DynamicMasterOptionDto,
  type OwnerServiceRequestDto,
  type ServiceRequestResidentOptionDto,
  type ServiceRequestRoomOptionDto,
  type ServiceRequestStaffOptionDto,
} from "@/modules/services";

export interface ServiceRequestFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyId: string;
  propertyName: string;
  categoryOptions: DynamicMasterOptionDto[];
  residentOptions: ServiceRequestResidentOptionDto[];
  roomOptions: ServiceRequestRoomOptionDto[];
  eligibleStaffOptions: ServiceRequestStaffOptionDto[];
  onCreated: (created: OwnerServiceRequestDto) => void;
}

const FIELD_ORDER: (keyof CreateServiceRequestFormValues)[] = [
  "title",
  "categoryCode",
  "priority",
  "residentId",
  "roomId",
  "assignedStaffId",
  "targetResolutionDate",
  "description",
];

function createAttemptKey(): string {
  return `sr_create_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

interface InnerFormProps extends ServiceRequestFormDialogProps {
  onClose: () => void;
}

function ServiceRequestFormBody({
  propertyId,
  propertyName,
  categoryOptions,
  residentOptions,
  roomOptions,
  eligibleStaffOptions,
  onCreated,
  onClose,
}: InnerFormProps) {
  const [attemptKey] = React.useState<string>(() => createAttemptKey());
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const todayIso = getTodayIsoDate();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<CreateServiceRequestFormValues>({
    resolver: zodResolver(createServiceRequestSchema),
    mode: "onBlur",
    defaultValues: {
      title: "",
      description: "",
      categoryCode: categoryOptions[0]?.code ?? "PLUMBING",
      priority: "MEDIUM",
      residentId: "NONE",
      roomId: "NONE",
      assignedStaffId: "UNASSIGNED",
      targetResolutionDate: "",
      simulateFailure: false,
    },
  });

  const selectedResidentId = useWatch({ control, name: "residentId" });
  const selectedStaffId = useWatch({ control, name: "assignedStaffId" });

  const selectedResident = residentOptions.find(
    (res) => res.id === selectedResidentId,
  );

  const handleResidentChange = (nextResidentId: string, onFieldChange: (val: string) => void) => {
    onFieldChange(nextResidentId);
    if (nextResidentId !== "NONE") {
      const match = residentOptions.find((res) => res.id === nextResidentId);
      if (match?.assignedRoomId) {
        setValue("roomId", match.assignedRoomId, { shouldValidate: true });
      }
    }
  };

  const focusFirstError = (fieldErrors: FieldErrors<CreateServiceRequestFormValues>) => {
    for (const key of FIELD_ORDER) {
      if (fieldErrors[key]) {
        setFocus(key);
        break;
      }
    }
  };

  const onValidSubmit = async (values: CreateServiceRequestFormValues) => {
    if (isSaving) return;
    setIsSaving(true);
    setSubmitError(null);

    try {
      const response = await serviceRequestService.createOwnerServiceRequest({
        propertyId,
        title: values.title.trim(),
        description: values.description.trim(),
        categoryCode: values.categoryCode,
        priority: values.priority,
        residentId:
          values.residentId && values.residentId !== "NONE"
            ? values.residentId
            : undefined,
        roomId:
          values.roomId && values.roomId !== "NONE" ? values.roomId : undefined,
        assignedStaffId:
          values.assignedStaffId && values.assignedStaffId !== "UNASSIGNED"
            ? values.assignedStaffId
            : undefined,
        targetResolutionDate: values.targetResolutionDate?.trim() || undefined,
        simulateFailure: Boolean(values.simulateFailure),
        idempotencyKey: attemptKey,
      });

      if (!response.success) {
        if (response.error.fieldErrors) {
          for (const [field, messages] of Object.entries(
            response.error.fieldErrors,
          )) {
            if (messages?.[0]) {
              setError(field as keyof CreateServiceRequestFormValues, {
                type: "server",
                message: messages[0],
              });
            }
          }
        }
        setSubmitError(response.error.message);
        setIsSaving(false);
        return;
      }

      if (response.data) {
        onCreated(response.data);
        onClose();
      }
    } catch {
      setSubmitError(
        "Unable to save service request right now. Please try again.",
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
      <div className="rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] px-3.5 py-2.5 text-xs text-[#5B6074]">
        Logging manual request for <strong className="text-[#191B32]">{propertyName}</strong>.
        Status is set to <strong className="text-[#191B32]">{selectedStaffId && selectedStaffId !== "UNASSIGNED" ? "Assigned" : "New"}</strong> on creation.
      </div>

      {submitError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p>{submitError}</p>
        </div>
      ) : null}

      <FormField
        id="sr-title"
        label="Request title"
        required
        error={errors.title?.message}
      >
        <Input
          id="sr-title"
          placeholder="e.g. AC water drain line blockage in Room 202"
          {...register("title")}
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="sr-category"
          label="Service category"
          required
          error={errors.categoryCode?.message}
        >
          <Controller
            name="categoryCode"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="sr-category">
                  <SelectValue placeholder="Select category" />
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
          id="sr-priority"
          label="Priority"
          required
          error={errors.priority?.message}
        >
          <Controller
            name="priority"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="sr-priority">
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>
                <SelectContent>
                  {SERVICE_REQUEST_PRIORITIES.map((item) => (
                    <SelectItem key={item.code} value={item.code}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="sr-resident"
          label="Resident (optional)"
          error={errors.residentId?.message}
          hint="Only active/upcoming residents in this property (privacy-safe reference)."
        >
          <Controller
            name="residentId"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value ?? "NONE"}
                onValueChange={(val) =>
                  handleResidentChange(val, field.onChange)
                }
              >
                <SelectTrigger id="sr-resident">
                  <SelectValue placeholder="None (Property-level)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">None (Property-level)</SelectItem>
                  {residentOptions.map((res) => (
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
          id="sr-room"
          label="Physical room (optional)"
          error={errors.roomId?.message}
          hint={
            selectedResident?.assignedRoomNo
              ? `Auto-matched to ${selectedResident.fullName}'s room (${selectedResident.assignedRoomNo}).`
              : "Leave blank for common area / corridor maintenance."
          }
        >
          <Controller
            name="roomId"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value ?? "NONE"}
                onValueChange={field.onChange}
              >
                <SelectTrigger id="sr-room">
                  <SelectValue placeholder="Common area / None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Common area / None</SelectItem>
                  {roomOptions.map((room) => (
                    <SelectItem key={room.id} value={room.id}>
                      {room.roomNo} ({room.floorLabel})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="sr-staff"
          label="Assign active staff (optional)"
          error={errors.assignedStaffId?.message}
          hint="Only ACTIVE staff members for this property are eligible."
        >
          <Controller
            name="assignedStaffId"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value ?? "UNASSIGNED"}
                onValueChange={field.onChange}
              >
                <SelectTrigger id="sr-staff">
                  <SelectValue placeholder="Leave unassigned (Status: New)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UNASSIGNED">
                    Leave unassigned (Status: New)
                  </SelectItem>
                  {eligibleStaffOptions.map((stf) => (
                    <SelectItem key={stf.id} value={stf.id}>
                      {stf.fullName} — {stf.roleLabel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        <FormField
          id="sr-target-date"
          label="Target resolution date (optional)"
          error={errors.targetResolutionDate?.message}
          hint="Leave empty if no target SLA date is committed."
        >
          <Input
            id="sr-target-date"
            type="date"
            min={todayIso}
            {...register("targetResolutionDate")}
          />
        </FormField>
      </div>

      <FormField
        id="sr-description"
        label="Issue description"
        required
        error={errors.description?.message}
      >
        <Textarea
          id="sr-description"
          rows={3}
          placeholder="Describe symptoms, location details, and access instructions..."
          {...register("description")}
        />
      </FormField>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#E4E3EA] bg-[#F7F6F2] p-3">
        <Controller
          name="simulateFailure"
          control={control}
          render={({ field }) => (
            <Checkbox
              id="sr-simulate-failure"
              checked={Boolean(field.value)}
              onCheckedChange={(checked) => field.onChange(Boolean(checked))}
              className="mt-0.5"
            />
          )}
        />
        <label
          htmlFor="sr-simulate-failure"
          className="cursor-pointer text-xs leading-relaxed text-[#5B6074]"
        >
          <span className="font-medium text-[#191B32]">
            Simulate save error (QA check)
          </span>{" "}
          — forces a mock 500 failure so you can verify entered fields are preserved for retry.
        </label>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-2 text-[11px] text-indigo-900">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4138C2]" />
        <span>
          Creating a service request never alters room/bed availability, resident stay status, inventory stock, or finance ledgers.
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
              Logging Request...
            </>
          ) : (
            "Create Service Request"
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ServiceRequestFormDialog(
  props: ServiceRequestFormDialogProps,
) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Service Request</DialogTitle>
          <DialogDescription>
            Log a resident or property maintenance request in {props.propertyName}.
          </DialogDescription>
        </DialogHeader>
        {props.open ? (
          <ServiceRequestFormBody
            key={`${props.propertyId}_open`}
            {...props}
            onClose={() => props.onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
