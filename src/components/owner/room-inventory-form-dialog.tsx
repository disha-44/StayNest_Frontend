"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2 } from "lucide-react";
import { Controller, useForm, useWatch, type FieldErrors } from "react-hook-form";
import { FormField } from "@/components/forms/form-field";
import { Badge } from "@/components/ui/badge";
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
import {
  ownerRoomFormSchema,
  type OwnerRoomFormValues,
} from "@/lib/validations/room-inventory";
import { roomCatalogService } from "@/modules/rooms";
import type {
  DynamicMasterOptionDto,
  OwnerPhysicalRoomDto,
  OwnerRoomCategoryOptionDto,
  RoomListingStatus,
} from "@/types/entities";

export interface RoomInventoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyId: string;
  propertyName: string;
  editingRoom?: OwnerPhysicalRoomDto | null;
  roomCategories: OwnerRoomCategoryOptionDto[];
  roomTypeOptions: DynamicMasterOptionDto[];
  sharingOptions: DynamicMasterOptionDto[];
  coolingOptions: DynamicMasterOptionDto[];
  onSaved: (room: OwnerPhysicalRoomDto, mode: "create" | "edit") => void;
}

const FIELD_ORDER: (keyof OwnerRoomFormValues)[] = [
  "roomNo",
  "floorLabel",
  "roomCategoryId",
  "roomTypeCode",
  "sharingCode",
  "coolingCode",
  "totalBeds",
  "monthlyRent",
  "listingStatus",
  "description",
];

function createAttemptKey(): string {
  return `room_save_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function buildDefaultValues({
  editingRoom,
  roomCategories,
  roomTypeOptions,
  sharingOptions,
  coolingOptions,
}: {
  editingRoom?: OwnerPhysicalRoomDto | null;
  roomCategories: OwnerRoomCategoryOptionDto[];
  roomTypeOptions: DynamicMasterOptionDto[];
  sharingOptions: DynamicMasterOptionDto[];
  coolingOptions: DynamicMasterOptionDto[];
}): OwnerRoomFormValues {
  if (editingRoom) {
    return {
      roomNo: editingRoom.roomNo,
      floorLabel: editingRoom.floorLabel,
      roomCategoryId: editingRoom.roomCategoryId,
      roomTypeCode: editingRoom.roomTypeCode,
      sharingCode: editingRoom.sharingCode,
      coolingCode: editingRoom.coolingCode,
      totalBeds: editingRoom.bedSummary.totalBeds,
      monthlyRent: editingRoom.monthlyRent,
      listingStatus: editingRoom.listingStatus,
      description: editingRoom.description,
      simulateFailure: false,
    };
  }

  const firstCat = roomCategories[0];
  return {
    roomNo: "",
    floorLabel: "",
    roomCategoryId: firstCat?.id ?? "",
    roomTypeCode: roomTypeOptions[0]?.code ?? "STANDARD",
    sharingCode: firstCat?.sharingCode ?? sharingOptions[0]?.code ?? "DOUBLE",
    coolingCode: firstCat?.coolingCode ?? coolingOptions[0]?.code ?? "AC",
    totalBeds:
      firstCat?.sharingCode === "SINGLE"
        ? 1
        : firstCat?.sharingCode === "TRIPLE"
          ? 3
          : 2,
    monthlyRent: firstCat?.monthlyRent ?? 6500,
    listingStatus: "DRAFT",
    description: "",
    simulateFailure: false,
  };
}

function RoomInventoryFormBody({
  propertyId,
  propertyName,
  editingRoom,
  roomCategories,
  roomTypeOptions,
  sharingOptions,
  coolingOptions,
  onSaved,
  onBusyChange,
  onRequestClose,
}: Omit<RoomInventoryFormDialogProps, "open" | "onOpenChange"> & {
  onBusyChange: (busy: boolean) => void;
  onRequestClose: () => void;
}) {
  const mode: "create" | "edit" = editingRoom ? "edit" : "create";
  const [attemptKey, setAttemptKey] = React.useState<string>(createAttemptKey);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [errorRequestId, setErrorRequestId] = React.useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = React.useState(false);

  const defaultValues = buildDefaultValues({
    editingRoom,
    roomCategories,
    roomTypeOptions,
    sharingOptions,
    coolingOptions,
  });

  const {
    control,
    register,
    handleSubmit,
    setValue,
    setError,
    setFocus,
    clearErrors,
    formState: { errors },
  } = useForm<OwnerRoomFormValues>({
    resolver: zodResolver(ownerRoomFormSchema) as never,
    mode: "onBlur",
    reValidateMode: "onChange",
    shouldFocusError: true,
    defaultValues,
  });

  const watchedCategoryId = useWatch({
    control,
    name: "roomCategoryId",
  });
  const selectedCategory =
    roomCategories.find((c) => c.id === watchedCategoryId) ?? roomCategories[0];

  const allocatedBedCount = editingRoom
    ? editingRoom.bedSummary.occupiedBeds +
      editingRoom.bedSummary.heldBeds +
      editingRoom.bedSummary.blockedBeds
    : 0;

  const handleCategorySelection = (nextCategoryId: string) => {
    setValue("roomCategoryId", nextCategoryId, { shouldValidate: true });
    const found = roomCategories.find((c) => c.id === nextCategoryId);
    if (found && mode === "create") {
      setValue("sharingCode", found.sharingCode, { shouldValidate: true });
      setValue("coolingCode", found.coolingCode, { shouldValidate: true });
      setValue("monthlyRent", found.monthlyRent, { shouldValidate: true });
      const suggestedBeds =
        found.sharingCode === "SINGLE"
          ? 1
          : found.sharingCode === "TRIPLE"
            ? 3
            : 2;
      setValue("totalBeds", suggestedBeds, { shouldValidate: true });
    }
  };

  const focusFirstError = (fieldErrors: FieldErrors<OwnerRoomFormValues>) => {
    for (const key of FIELD_ORDER) {
      if (fieldErrors[key]) {
        try {
          setFocus(key);
        } catch {
          // Select triggers are controlled outside native ref registration
        }
        break;
      }
    }
  };

  const onSubmit = async (values: OwnerRoomFormValues) => {
    if (isSaving) return;
    setIsSaving(true);
    onBusyChange(true);
    setSubmitError(null);
    setErrorRequestId(undefined);

    try {
      const payload = {
        propertyId,
        roomNo: values.roomNo,
        floorLabel: values.floorLabel,
        roomCategoryId: values.roomCategoryId,
        roomTypeCode: values.roomTypeCode,
        sharingCode: values.sharingCode,
        coolingCode: values.coolingCode,
        totalBeds: values.totalBeds,
        monthlyRent: values.monthlyRent,
        listingStatus: values.listingStatus as RoomListingStatus,
        description: values.description,
        simulateFailure: Boolean(values.simulateFailure),
        idempotencyKey: attemptKey,
      };

      const res =
        mode === "edit" && editingRoom
          ? await roomCatalogService.updateOwnerRoom({
              ...payload,
              roomId: editingRoom.id,
            })
          : await roomCatalogService.createOwnerRoom(payload);

      if (!res.success) {
        setSubmitError(res.error.message);
        setErrorRequestId(res.requestId);
        setAttemptKey(createAttemptKey());
        if (res.error.fieldErrors) {
          for (const [fieldKey, messages] of Object.entries(res.error.fieldErrors)) {
            const firstMsg = messages[0];
            if (firstMsg && FIELD_ORDER.includes(fieldKey as keyof OwnerRoomFormValues)) {
              setError(fieldKey as keyof OwnerRoomFormValues, {
                type: "server",
                message: firstMsg,
              });
            }
          }
          focusFirstError(
            res.error.fieldErrors as unknown as FieldErrors<OwnerRoomFormValues>,
          );
        }
        return;
      }

      onSaved(res.data, mode);
      onRequestClose();
    } finally {
      setIsSaving(false);
      onBusyChange(false);
    }
  };

  return (
    <>
      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[14px] border border-danger/30 bg-danger-surface/60 p-3.5 text-sm text-foreground"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-danger"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-foreground">{submitError}</p>
            {errorRequestId && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                Reference: <span className="font-mono">{errorRequestId}</span>
              </p>
            )}
          </div>
        </div>
      )}

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit, focusFirstError)}
        className="space-y-4"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            id="room-no-input"
            label="Room number / identifier"
            required
            error={errors.roomNo?.message}
            hint={`Must be unique within ${propertyName}`}
          >
            <Input
              id="room-no-input"
              placeholder="e.g. Room 302 or Suite 405"
              disabled={isSaving}
              aria-invalid={Boolean(errors.roomNo)}
              {...register("roomNo", {
                onChange: () => clearErrors("roomNo"),
              })}
            />
          </FormField>

          <FormField
            id="floor-label-input"
            label="Floor"
            error={errors.floorLabel?.message}
            hint="Optional (e.g. 2nd floor)"
          >
            <Input
              id="floor-label-input"
              placeholder="e.g. 2nd floor"
              disabled={isSaving}
              aria-invalid={Boolean(errors.floorLabel)}
              {...register("floorLabel")}
            />
          </FormField>
        </div>

        <FormField
          id="room-category-select"
          label="Room category (Bookable offering)"
          required
          error={errors.roomCategoryId?.message}
        >
          <Controller
            control={control}
            name="roomCategoryId"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={handleCategorySelection}
                disabled={isSaving}
              >
                <SelectTrigger
                  id="room-category-select"
                  aria-invalid={Boolean(errors.roomCategoryId)}
                >
                  <SelectValue placeholder="Select room category" />
                </SelectTrigger>
                <SelectContent>
                  {roomCategories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name} ({cat.sharingLabel} · {cat.coolingLabel})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>

        {selectedCategory && (
          <div className="rounded-[14px] border border-primary/20 bg-secondary/40 p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-foreground">
                Category rate reference: {formatMoney(selectedCategory.monthlyRent)} /{" "}
                {selectedCategory.occupancyMode === "EXCLUSIVE_ROOM" ? "room" : "bed"} / month
              </span>
              <Badge variant="lilac">
                {selectedCategory.occupancyMode === "EXCLUSIVE_ROOM"
                  ? "Exclusive room"
                  : "Per bed"}
              </Badge>
            </div>
            <p className="mt-1 leading-relaxed text-muted-foreground">
              Pricing tiers are defined at the Room Category level. Keep room rent aligned
              with the category reference so public listings never show conflicting prices.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField
            id="room-type-select"
            label="Room type"
            required
            error={errors.roomTypeCode?.message}
          >
            <Controller
              control={control}
              name="roomTypeCode"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isSaving}
                >
                  <SelectTrigger
                    id="room-type-select"
                    aria-invalid={Boolean(errors.roomTypeCode)}
                  >
                    <SelectValue placeholder="Select room type" />
                  </SelectTrigger>
                  <SelectContent>
                    {roomTypeOptions.map((opt) => (
                      <SelectItem key={opt.id} value={opt.code}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

          <FormField
            id="sharing-type-select"
            label="Sharing type"
            required
            error={errors.sharingCode?.message}
          >
            <Controller
              control={control}
              name="sharingCode"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isSaving}
                >
                  <SelectTrigger
                    id="sharing-type-select"
                    aria-invalid={Boolean(errors.sharingCode)}
                  >
                    <SelectValue placeholder="Select sharing" />
                  </SelectTrigger>
                  <SelectContent>
                    {sharingOptions.map((opt) => (
                      <SelectItem key={opt.id} value={opt.code}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

          <FormField
            id="cooling-type-select"
            label="AC / Non-AC"
            required
            error={errors.coolingCode?.message}
          >
            <Controller
              control={control}
              name="coolingCode"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isSaving}
                >
                  <SelectTrigger
                    id="cooling-type-select"
                    aria-invalid={Boolean(errors.coolingCode)}
                  >
                    <SelectValue placeholder="Select cooling" />
                  </SelectTrigger>
                  <SelectContent>
                    {coolingOptions.map((opt) => (
                      <SelectItem key={opt.id} value={opt.code}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField
            id="total-beds-input"
            label="Total beds"
            required
            error={errors.totalBeds?.message}
            hint={
              allocatedBedCount > 0
                ? `Minimum ${allocatedBedCount} (${allocatedBedCount} occupied/held/blocked)`
                : "Between 1 and 20 beds"
            }
          >
            <Input
              id="total-beds-input"
              type="number"
              min={1}
              max={20}
              step={1}
              disabled={isSaving}
              aria-invalid={Boolean(errors.totalBeds)}
              {...register("totalBeds", {
                onChange: () => clearErrors("totalBeds"),
              })}
            />
          </FormField>

          <FormField
            id="monthly-rent-input"
            label="Monthly rent ref (INR)"
            required
            error={errors.monthlyRent?.message}
            hint="Category-aligned rent"
          >
            <Input
              id="monthly-rent-input"
              type="number"
              min={0}
              step={100}
              disabled={isSaving}
              aria-invalid={Boolean(errors.monthlyRent)}
              {...register("monthlyRent", {
                onChange: () => clearErrors("monthlyRent"),
              })}
            />
          </FormField>

          <FormField
            id="listing-status-select"
            label="Listing status"
            required
            error={errors.listingStatus?.message}
          >
            <Controller
              control={control}
              name="listingStatus"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(val) => {
                    field.onChange(val);
                    clearErrors("monthlyRent");
                  }}
                  disabled={isSaving}
                >
                  <SelectTrigger
                    id="listing-status-select"
                    aria-invalid={Boolean(errors.listingStatus)}
                  >
                    <SelectValue placeholder="Select listing status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PUBLISHED">Published</SelectItem>
                    <SelectItem value="DRAFT">Draft</SelectItem>
                    <SelectItem value="UNLISTED">Unlisted</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
        </div>

        <FormField
          id="room-description-input"
          label="Room notes / description"
          error={errors.description?.message}
          hint="Public-safe physical configuration notes (no resident data)"
        >
          <Textarea
            id="room-description-input"
            rows={3}
            placeholder="Ventilation, attached washroom, study desk, or wing notes..."
            disabled={isSaving}
            aria-invalid={Boolean(errors.description)}
            {...register("description")}
          />
        </FormField>

        <div className="flex items-start gap-2.5 rounded-[12px] border border-border bg-muted/40 p-3">
          <Controller
            control={control}
            name="simulateFailure"
            render={({ field }) => (
              <Checkbox
                id="simulate-save-failure"
                checked={Boolean(field.value)}
                onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                disabled={isSaving}
              />
            )}
          />
          <label
            htmlFor="simulate-save-failure"
            className="cursor-pointer text-xs leading-relaxed text-muted-foreground"
          >
            Simulate save failure (demo QA toggle to confirm form values are preserved on API
            errors)
          </label>
        </div>

        <DialogFooter className="border-t border-border pt-4">
          <Button
            type="button"
            variant="outline"
            disabled={isSaving}
            onClick={onRequestClose}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {isSaving
              ? "Saving room…"
              : mode === "edit"
                ? "Save room changes"
                : "Create room"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

export function RoomInventoryFormDialog({
  open,
  onOpenChange,
  propertyId,
  propertyName,
  editingRoom,
  roomCategories,
  roomTypeOptions,
  sharingOptions,
  coolingOptions,
  onSaved,
}: RoomInventoryFormDialogProps) {
  const [isBusy, setIsBusy] = React.useState(false);
  const mode: "create" | "edit" = editingRoom ? "edit" : "create";

  const handleOpenChange = (nextOpen: boolean) => {
    if (isBusy && !nextOpen) return;
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[640px]">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="lilac">{propertyName}</Badge>
            <Badge variant="neutral">Demo mock inventory</Badge>
          </div>
          <DialogTitle>
            {mode === "edit" ? `Edit ${editingRoom?.roomNo}` : "Add physical room"}
          </DialogTitle>
          <DialogDescription>
            {mode === "edit"
              ? "Update room attributes, category mapping, bed capacity, or listing visibility within this property."
              : "Create a physical room mapped to a configured Room Category. Bed slots are generated automatically as privacy-safe Available beds."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <RoomInventoryFormBody
            key={`${propertyId}-${editingRoom?.id ?? "create"}`}
            propertyId={propertyId}
            propertyName={propertyName}
            editingRoom={editingRoom}
            roomCategories={roomCategories}
            roomTypeOptions={roomTypeOptions}
            sharingOptions={sharingOptions}
            coolingOptions={coolingOptions}
            onSaved={onSaved}
            onBusyChange={setIsBusy}
            onRequestClose={() => handleOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
