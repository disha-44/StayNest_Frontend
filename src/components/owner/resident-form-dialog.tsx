"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Info, Loader2 } from "lucide-react";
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
import { formatDateLabel, formatMoney } from "@/lib/utils/format";
import { getTodayIsoDate } from "@/lib/validations/public-search";
import {
  ownerResidentFormSchema,
  type OwnerResidentFormValues,
} from "@/lib/validations/resident";
import { residentService } from "@/modules/residents";
import { roomCatalogService, type OwnerPhysicalRoomDto } from "@/modules/rooms";
import type {
  OwnerBookingDto,
  OwnerResidentDto,
  OwnerRoomCategoryOptionDto,
} from "@/types/entities";

export interface ResidentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyId: string;
  propertyName: string;
  roomCategories: OwnerRoomCategoryOptionDto[];
  onboardingBooking?: OwnerBookingDto | null;
  editingResident?: OwnerResidentDto | null;
  onSaved: (resident: OwnerResidentDto, mode: "onboarding" | "create" | "edit") => void;
}

const FIELD_ORDER: (keyof OwnerResidentFormValues)[] = [
  "fullName",
  "phone",
  "email",
  "dateOfBirth",
  "permanentAddress",
  "emergencyContactName",
  "emergencyContactPhone",
  "emergencyContactRelation",
  "roomCategoryId",
  "assignedRoomId",
  "assignedBedId",
  "moveInDate",
  "expectedMoveOutDate",
  "monthlyRent",
  "securityDeposit",
  "initialStatus",
  "notes",
];

function createAttemptKey(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function buildInitialValues({
  roomCategories,
  onboardingBooking,
  editingResident,
}: {
  roomCategories: OwnerRoomCategoryOptionDto[];
  onboardingBooking?: OwnerBookingDto | null;
  editingResident?: OwnerResidentDto | null;
}): OwnerResidentFormValues {
  if (editingResident) {
    return {
      fullName: editingResident.fullName,
      phone: editingResident.phone,
      email: editingResident.email ?? "",
      dateOfBirth: editingResident.dateOfBirth ?? "",
      permanentAddress: editingResident.permanentAddress ?? "",
      emergencyContactName: editingResident.emergencyContact.name,
      emergencyContactPhone: editingResident.emergencyContact.phone,
      emergencyContactRelation: editingResident.emergencyContact.relation ?? "",
      roomCategoryId: editingResident.roomCategoryId,
      assignedRoomId: editingResident.assignedRoomId ?? "UNASSIGNED",
      assignedBedId: editingResident.assignedBedId ?? "UNASSIGNED",
      moveInDate: editingResident.moveInDate,
      expectedMoveOutDate: editingResident.expectedMoveOutDate ?? "",
      monthlyRent: editingResident.monthlyRent,
      securityDeposit: editingResident.securityDeposit ?? 0,
      initialStatus: editingResident.residentStatus === "ACTIVE" ? "ACTIVE" : "RESERVED",
      notes: editingResident.notes ?? "",
      simulateFailure: false,
    };
  }

  if (onboardingBooking) {
    return {
      fullName: onboardingBooking.guestName,
      phone: onboardingBooking.guestPhone,
      email: onboardingBooking.guestEmail ?? "",
      dateOfBirth: "",
      permanentAddress: "",
      emergencyContactName: "",
      emergencyContactPhone: "",
      emergencyContactRelation: "",
      roomCategoryId: onboardingBooking.roomCategoryId,
      assignedRoomId: onboardingBooking.assignedRoomId ?? "UNASSIGNED",
      assignedBedId: onboardingBooking.assignedBedId ?? "UNASSIGNED",
      moveInDate: onboardingBooking.moveInDate,
      expectedMoveOutDate: onboardingBooking.expectedMoveOutDate ?? "",
      monthlyRent: onboardingBooking.pricing.monthlyRent,
      securityDeposit: onboardingBooking.pricing.securityDeposit,
      initialStatus:
        onboardingBooking.bookingStatus === "CHECKED_IN" ? "ACTIVE" : "RESERVED",
      notes: onboardingBooking.notes ?? "",
      simulateFailure: false,
    };
  }

  const defaultCat = roomCategories[0];
  return {
    fullName: "",
    phone: "",
    email: "",
    dateOfBirth: "",
    permanentAddress: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    emergencyContactRelation: "",
    roomCategoryId: defaultCat?.id ?? "",
    assignedRoomId: "UNASSIGNED",
    assignedBedId: "UNASSIGNED",
    moveInDate: getTodayIsoDate(),
    expectedMoveOutDate: "",
    monthlyRent: defaultCat?.monthlyRent ?? 6500,
    securityDeposit: defaultCat?.securityDeposit ?? 6500,
    initialStatus: "RESERVED",
    notes: "",
    simulateFailure: false,
  };
}

export function ResidentFormDialog({
  open,
  onOpenChange,
  propertyId,
  propertyName,
  roomCategories,
  onboardingBooking,
  editingResident,
  onSaved,
}: ResidentFormDialogProps) {
  const mode: "onboarding" | "create" | "edit" = editingResident
    ? "edit"
    : onboardingBooking
      ? "onboarding"
      : "create";

  const dialogKey = `${propertyId}_${mode}_${editingResident?.id ?? onboardingBooking?.id ?? "new"}`;

  const headerTitle =
    mode === "onboarding"
      ? `Onboard resident · ${onboardingBooking?.bookingReference}`
      : mode === "edit"
        ? `Edit resident · ${editingResident?.residentReference}`
        : "Add manual resident";

  const headerDescription =
    mode === "onboarding"
      ? `Review guest details from confirmed booking ${onboardingBooking?.bookingReference} at ${propertyName} and complete emergency contact details.`
      : mode === "edit"
        ? `Update profile and stay details for ${editingResident?.fullName} at ${propertyName}.`
        : `Create a manual resident record for ${propertyName} without a booking reference.`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{headerTitle}</DialogTitle>
          <DialogDescription>{headerDescription}</DialogDescription>
        </DialogHeader>
        {open && (
          <ResidentFormBody
            key={dialogKey}
            mode={mode}
            propertyId={propertyId}
            roomCategories={roomCategories}
            onboardingBooking={onboardingBooking}
            editingResident={editingResident}
            onCancel={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

interface ResidentFormBodyProps {
  mode: "onboarding" | "create" | "edit";
  propertyId: string;
  roomCategories: OwnerRoomCategoryOptionDto[];
  onboardingBooking?: OwnerBookingDto | null;
  editingResident?: OwnerResidentDto | null;
  onCancel: () => void;
  onSaved: (resident: OwnerResidentDto, mode: "onboarding" | "create" | "edit") => void;
}

function ResidentFormBody({
  mode,
  propertyId,
  roomCategories,
  onboardingBooking,
  editingResident,
  onCancel,
  onSaved,
}: ResidentFormBodyProps) {
  const [rooms, setRooms] = React.useState<OwnerPhysicalRoomDto[]>([]);
  const [roomsLoaded, setRoomsLoaded] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [attemptKey, setAttemptKey] = React.useState(() => createAttemptKey(mode));

  const isBookingLinkedEdit = mode === "edit" && editingResident?.origin === "BOOKING";
  const isAllocationLocked =
    mode === "onboarding" ||
    isBookingLinkedEdit ||
    (mode === "edit" &&
      editingResident !== null &&
      editingResident !== undefined &&
      (editingResident.residentStatus === "MOVED_OUT" ||
        editingResident.residentStatus === "CANCELLED" ||
        editingResident.residentStatus === "INACTIVE"));

  const form = useForm<OwnerResidentFormValues>({
    resolver: zodResolver(ownerResidentFormSchema) as never,
    defaultValues: buildInitialValues({
      roomCategories,
      onboardingBooking,
      editingResident,
    }),
    mode: "onBlur",
  });

  const watchedCategoryId = useWatch({
    control: form.control,
    name: "roomCategoryId",
  });
  const watchedRoomId = useWatch({
    control: form.control,
    name: "assignedRoomId",
  });

  React.useEffect(() => {
    let active = true;
    roomCatalogService
      .listOwnerRooms({
        propertyId,
        sort: "room_asc",
        page: 1,
        pageSize: 50,
      })
      .then((res) => {
        if (!active) return;
        if (res.success && res.data) {
          setRooms(res.data.items);
        }
        setRoomsLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [propertyId]);

  const activeCategory = React.useMemo(
    () => roomCategories.find((c) => c.id === watchedCategoryId) ?? roomCategories[0],
    [roomCategories, watchedCategoryId],
  );

  const matchingRooms = React.useMemo(
    () =>
      rooms.filter(
        (r) => !watchedCategoryId || r.roomCategoryId === watchedCategoryId,
      ),
    [rooms, watchedCategoryId],
  );

  const selectedRoomObj = React.useMemo(
    () => matchingRooms.find((r) => r.id === watchedRoomId),
    [matchingRooms, watchedRoomId],
  );

  const isBedAvailableForManualSelection = React.useCallback(
    (bedId: string, state: string, roomId: string) => {
      if (
        mode === "edit" &&
        editingResident?.assignedRoomId === roomId &&
        editingResident?.assignedBedId === bedId
      ) {
        return true;
      }
      return state === "AVAILABLE";
    },
    [editingResident, mode],
  );

  const handleCategoryChange = (nextCatId: string) => {
    form.setValue("roomCategoryId", nextCatId, { shouldValidate: true });
    form.setValue("assignedRoomId", "UNASSIGNED");
    form.setValue("assignedBedId", "UNASSIGNED");
    const matched = roomCategories.find((c) => c.id === nextCatId);
    if (matched && mode === "create") {
      form.setValue("monthlyRent", matched.monthlyRent, { shouldValidate: true });
      form.setValue("securityDeposit", matched.securityDeposit, {
        shouldValidate: true,
      });
    }
    setSubmitError(null);
  };

  const handleRoomChange = (nextRoomId: string) => {
    form.setValue("assignedRoomId", nextRoomId, { shouldValidate: true });
    if (nextRoomId === "UNASSIGNED") {
      form.setValue("assignedBedId", "UNASSIGNED");
    } else {
      const rm = matchingRooms.find((r) => r.id === nextRoomId);
      const firstAvail = rm?.beds.find((b) =>
        isBedAvailableForManualSelection(b.id, b.state, rm.id),
      );
      form.setValue("assignedBedId", firstAvail?.id ?? "UNASSIGNED", {
        shouldValidate: true,
      });
    }
    setSubmitError(null);
  };

  const focusFirstInvalid = (errors: FieldErrors<OwnerResidentFormValues>) => {
    for (const key of FIELD_ORDER) {
      if (errors[key]) {
        form.setFocus(key);
        return;
      }
    }
  };

  const onSubmit = async (values: OwnerResidentFormValues) => {
    if (isSaving) return;
    setSubmitError(null);
    setIsSaving(true);

    try {
      let response;
      if (mode === "onboarding" && onboardingBooking) {
        response = await residentService.onboardResidentFromBooking({
          propertyId,
          bookingId: onboardingBooking.id,
          fullName: values.fullName,
          phone: values.phone,
          email: values.email || undefined,
          dateOfBirth: values.dateOfBirth || undefined,
          permanentAddress: values.permanentAddress || undefined,
          emergencyContactName: values.emergencyContactName,
          emergencyContactPhone: values.emergencyContactPhone,
          emergencyContactRelation: values.emergencyContactRelation || undefined,
          expectedMoveOutDate: values.expectedMoveOutDate || undefined,
          notes: values.notes || undefined,
          simulateFailure: values.simulateFailure,
          idempotencyKey: attemptKey,
        });
      } else {
        const chosenRoomId =
          values.assignedRoomId && values.assignedRoomId !== "UNASSIGNED"
            ? values.assignedRoomId
            : undefined;
        const chosenBedId =
          chosenRoomId &&
          values.assignedBedId &&
          values.assignedBedId !== "UNASSIGNED"
            ? values.assignedBedId
            : undefined;

        response = await residentService.saveOwnerResident({
          id: editingResident?.id,
          propertyId,
          fullName: values.fullName,
          phone: values.phone,
          email: values.email || undefined,
          dateOfBirth: values.dateOfBirth || undefined,
          permanentAddress: values.permanentAddress || undefined,
          emergencyContactName: values.emergencyContactName,
          emergencyContactPhone: values.emergencyContactPhone,
          emergencyContactRelation: values.emergencyContactRelation || undefined,
          roomCategoryId: values.roomCategoryId,
          assignedRoomId: chosenRoomId,
          assignedBedId: chosenBedId,
          moveInDate: values.moveInDate,
          expectedMoveOutDate: values.expectedMoveOutDate || undefined,
          monthlyRent: values.monthlyRent,
          securityDeposit: values.securityDeposit,
          initialStatus: values.initialStatus,
          notes: values.notes || undefined,
          simulateFailure: values.simulateFailure,
          idempotencyKey: attemptKey,
        });
      }

      if (!response.success) {
        setAttemptKey(createAttemptKey(mode));
        if (response.error?.fieldErrors) {
          let focused = false;
          for (const [field, messages] of Object.entries(response.error.fieldErrors)) {
            const firstMsg = messages?.[0];
            if (firstMsg) {
              form.setError(field as keyof OwnerResidentFormValues, {
                message: firstMsg,
              });
              if (!focused) {
                form.setFocus(field as keyof OwnerResidentFormValues);
                focused = true;
              }
            }
          }
        }
        setSubmitError(
          response.error?.message ?? "Unable to save resident record right now.",
        );
        return;
      }

      if (!response.data) {
        setSubmitError("Unable to save resident record right now.");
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
      className="space-y-5"
    >
      {/* Origin / Booking Preservation Notice */}
      {mode === "onboarding" && onboardingBooking && (
        <div className="rounded-[14px] border border-primary/25 bg-[#EEECFF]/65 p-3.5 text-xs text-foreground">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-[#282277]">
              Linked booking: {onboardingBooking.bookingReference}
            </span>
            <Badge variant="lilac">
              Initial resident status:{" "}
              {onboardingBooking.bookingStatus === "CHECKED_IN"
                ? "Active"
                : "Reserved (until Check-In)"}
            </Badge>
          </div>
          <p className="mt-1.5 text-[#5B6074]">
            {onboardingBooking.roomCategoryName} ·{" "}
            {onboardingBooking.assignedRoomNo
              ? `${onboardingBooking.assignedRoomNo}${onboardingBooking.assignedBedLabel ? ` · ${onboardingBooking.assignedBedLabel}` : ""}`
              : "Room assignment pending"}{" "}
            · Move-in {formatDateLabel(onboardingBooking.moveInDate)} ·{" "}
            {formatMoney(onboardingBooking.pricing.monthlyRent)} / mo
          </p>
        </div>
      )}

      {isBookingLinkedEdit && editingResident && (
        <div className="flex items-start gap-2 rounded-[14px] border border-primary/25 bg-[#EEECFF]/65 p-3 text-xs text-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p>
            Linked to booking{" "}
            <strong>{editingResident.sourceBookingReference}</strong>. Historical booking
            room assignment, move-in date, and rent amounts remain locked to preserve
            booking audit integrity.
          </p>
        </div>
      )}

      {mode === "create" && (
        <div className="flex items-start gap-2 rounded-[14px] border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p>
            Manual resident records are explicitly labelled <strong>Manual entry</strong>{" "}
            without a booking reference. Use the Onboarding Queue to convert confirmed
            bookings.
          </p>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-[14px] border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{submitError}</p>
        </div>
      )}

      {/* Section 1: Personal Information */}
      <div className="space-y-3 rounded-[16px] border border-border bg-card p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Personal Information
        </p>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormField
            label="Resident full name"
            id="res-fullname"
            required
            error={errors.fullName?.message}
          >
            <Input
              id="res-fullname"
              placeholder="e.g., Sohini Sen"
              {...form.register("fullName")}
            />
          </FormField>

          <FormField
            label="Mobile number"
            id="res-phone"
            required
            error={errors.phone?.message}
          >
            <Input
              id="res-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="10-digit Indian mobile"
              {...form.register("phone")}
            />
          </FormField>

          <FormField
            label="Email address"
            id="res-email"
            error={errors.email?.message}
          >
            <Input
              id="res-email"
              type="email"
              placeholder="Optional (e.g., name@example.test)"
              {...form.register("email")}
            />
          </FormField>

          <FormField
            label="Date of birth"
            id="res-dob"
            error={errors.dateOfBirth?.message}
          >
            <Input id="res-dob" type="date" {...form.register("dateOfBirth")} />
          </FormField>
        </div>

        <FormField
          label="Permanent home address"
          id="res-address"
          error={errors.permanentAddress?.message}
        >
          <Input
            id="res-address"
            placeholder="Optional hometown address for owner verification records"
            {...form.register("permanentAddress")}
          />
        </FormField>
      </div>

      {/* Section 2: Emergency Contact */}
      <div className="space-y-3 rounded-[16px] border border-border bg-card p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Emergency Contact
        </p>
        <div className="grid gap-3.5 sm:grid-cols-3">
          <FormField
            label="Contact name"
            id="res-emg-name"
            required
            error={errors.emergencyContactName?.message}
          >
            <Input
              id="res-emg-name"
              placeholder="Parent or guardian name"
              {...form.register("emergencyContactName")}
            />
          </FormField>

          <FormField
            label="Contact mobile"
            id="res-emg-phone"
            required
            error={errors.emergencyContactPhone?.message}
          >
            <Input
              id="res-emg-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="10-digit mobile"
              {...form.register("emergencyContactPhone")}
            />
          </FormField>

          <FormField
            label="Relationship"
            id="res-emg-relation"
            error={errors.emergencyContactRelation?.message}
          >
            <Input
              id="res-emg-relation"
              placeholder="e.g., Mother, Father"
              {...form.register("emergencyContactRelation")}
            />
          </FormField>
        </div>
      </div>

      {/* Section 3: Stay Information */}
      <div className="space-y-3 rounded-[16px] border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Stay & Room Allocation
          </p>
          {activeCategory && (
            <Badge variant="neutral">
              {activeCategory.occupancyMode === "EXCLUSIVE_ROOM"
                ? "Exclusive room pricing"
                : "Per-bed pricing"}
            </Badge>
          )}
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormField
            label="Room category"
            id="res-category"
            required
            error={errors.roomCategoryId?.message}
          >
            <Controller
              control={form.control}
              name="roomCategoryId"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={handleCategoryChange}
                  disabled={isAllocationLocked}
                >
                  <SelectTrigger id="res-category" aria-label="Room category">
                    <SelectValue placeholder="Choose room category" />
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

          {mode === "create" && (
            <FormField
              label="Initial resident status"
              id="res-initial-status"
              required
              error={errors.initialStatus?.message}
            >
              <Controller
                control={form.control}
                name="initialStatus"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) =>
                      field.onChange(v as "RESERVED" | "ACTIVE")
                    }
                  >
                    <SelectTrigger
                      id="res-initial-status"
                      aria-label="Initial resident status"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="RESERVED">
                        Reserved (pre-arrival)
                      </SelectItem>
                      <SelectItem value="ACTIVE">
                        Active (checked in now)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
          )}

          {mode !== "create" && (
            <FormField
              label="Move-in date"
              id="res-movein"
              required
              error={errors.moveInDate?.message}
            >
              <Input
                id="res-movein"
                type="date"
                disabled={isAllocationLocked || mode === "edit"}
                {...form.register("moveInDate")}
              />
            </FormField>
          )}
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          <FormField
            label="Assigned physical room"
            id="res-room"
            error={errors.assignedRoomId?.message}
          >
            <Controller
              control={form.control}
              name="assignedRoomId"
              render={({ field }) => (
                <Select
                  value={field.value ?? "UNASSIGNED"}
                  onValueChange={handleRoomChange}
                  disabled={isAllocationLocked || !roomsLoaded}
                >
                  <SelectTrigger id="res-room" aria-label="Assigned physical room">
                    <SelectValue
                      placeholder={
                        roomsLoaded ? "Unassigned / Pending" : "Loading rooms..."
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UNASSIGNED">
                      Unassigned (assign later)
                    </SelectItem>
                    {matchingRooms.map((room) => (
                      <SelectItem key={room.id} value={room.id}>
                        {room.roomNo} ({room.bedSummary.availableBeds} of{" "}
                        {room.beds.length} available)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

          {activeCategory?.occupancyMode !== "EXCLUSIVE_ROOM" && (
            <FormField
              label="Assigned bed"
              id="res-bed"
              error={errors.assignedBedId?.message}
            >
              <Controller
                control={form.control}
                name="assignedBedId"
                render={({ field }) => (
                  <Select
                    value={field.value ?? "UNASSIGNED"}
                    onValueChange={(v) => field.onChange(v)}
                    disabled={
                      isAllocationLocked ||
                      !selectedRoomObj ||
                      watchedRoomId === "UNASSIGNED"
                    }
                  >
                    <SelectTrigger id="res-bed" aria-label="Assigned bed">
                      <SelectValue placeholder="Choose bed" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UNASSIGNED">Unassigned</SelectItem>
                      {(selectedRoomObj?.beds ?? []).map((bed) => {
                        const usable =
                          selectedRoomObj &&
                          isBedAvailableForManualSelection(
                            bed.id,
                            bed.state,
                            selectedRoomObj.id,
                          );
                        return (
                          <SelectItem
                            key={bed.id}
                            value={bed.id}
                            disabled={!isAllocationLocked && !usable}
                          >
                            {bed.bedLabel} ({bed.bedCode}) — {bed.state}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
          )}
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          {mode === "create" && (
            <FormField
              label="Move-in date"
              id="res-movein"
              required
              error={errors.moveInDate?.message}
            >
              <Input id="res-movein" type="date" {...form.register("moveInDate")} />
            </FormField>
          )}

          <FormField
            label="Expected move-out date"
            id="res-moveout"
            error={errors.expectedMoveOutDate?.message}
          >
            <Input
              id="res-moveout"
              type="date"
              {...form.register("expectedMoveOutDate")}
            />
          </FormField>

          <FormField
            label="Monthly rent (INR)"
            id="res-rent"
            required
            error={errors.monthlyRent?.message}
          >
            <Input
              id="res-rent"
              type="number"
              min={1}
              disabled={mode === "onboarding" || isBookingLinkedEdit}
              {...form.register("monthlyRent", { valueAsNumber: true })}
            />
          </FormField>

          <FormField
            label="Security deposit (INR)"
            id="res-deposit"
            error={errors.securityDeposit?.message}
          >
            <Input
              id="res-deposit"
              type="number"
              min={0}
              disabled={mode === "onboarding" || isBookingLinkedEdit}
              {...form.register("securityDeposit", { valueAsNumber: true })}
            />
          </FormField>
        </div>
      </div>

      {/* Section 4: Notes & Demo Error Simulation */}
      <div className="space-y-3 rounded-[16px] border border-border bg-card p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Additional Notes
        </p>
        <FormField
          label="Owner operational notes"
          id="res-notes"
          error={errors.notes?.message}
        >
          <Textarea
            id="res-notes"
            rows={2}
            placeholder="Optional dietary preferences, workstation hours, or handover notes..."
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
              <span>
                Simulate save failure (verifies entered resident data is preserved for retry)
              </span>
            </label>
          )}
        />
      </div>

      <DialogFooter className="pt-1">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {mode === "onboarding"
            ? isSaving
              ? "Onboarding resident..."
              : "Complete onboarding"
            : mode === "edit"
              ? isSaving
                ? "Saving changes..."
                : "Save resident updates"
              : isSaving
                ? "Saving resident..."
                : "Save resident"}
        </Button>
      </DialogFooter>
    </form>
  );
}
