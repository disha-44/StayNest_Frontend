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
import { formatMoney } from "@/lib/utils/format";
import {
  createOwnerBookingSchema,
  type CreateOwnerBookingValues,
} from "@/lib/validations/booking";
import {
  getTodayIsoDate,
  sanitizeUpcomingIsoDate,
} from "@/lib/validations/public-search";
import { bookingService } from "@/modules/bookings";
import { roomCatalogService, type OwnerPhysicalRoomDto } from "@/modules/rooms";
import type {
  OwnerBookingDto,
  OwnerPublicInquiryDto,
  OwnerRoomCategoryOptionDto,
} from "@/types/entities";

export interface BookingFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyId: string;
  propertyName: string;
  roomCategories: OwnerRoomCategoryOptionDto[];
  sourceInquiry?: OwnerPublicInquiryDto | null;
  onCreated: (booking: OwnerBookingDto) => void;
}

const FIELD_ORDER: (keyof CreateOwnerBookingValues)[] = [
  "guestName",
  "guestPhone",
  "guestEmail",
  "roomCategoryId",
  "moveInDate",
  "expectedMoveOutDate",
  "assignedRoomId",
  "assignedBedId",
  "monthlyRent",
  "securityDeposit",
  "initialStatus",
  "notes",
];

function createAttemptKey(): string {
  return `bk_create_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function buildDefaultValues({
  roomCategories,
  sourceInquiry,
}: {
  roomCategories: OwnerRoomCategoryOptionDto[];
  sourceInquiry?: OwnerPublicInquiryDto | null;
}): CreateOwnerBookingValues {
  const matchedCategory =
    (sourceInquiry &&
      roomCategories.find((c) => c.id === sourceInquiry.roomCategoryId)) ??
    roomCategories[0];

  const inquiryMoveIn = sanitizeUpcomingIsoDate(sourceInquiry?.preferredMoveInDate);

  return {
    guestName: sourceInquiry?.fullName ?? "",
    guestPhone: sourceInquiry?.phone ?? "",
    guestEmail: "",
    roomCategoryId: matchedCategory?.id ?? "",
    moveInDate: inquiryMoveIn ?? getTodayIsoDate(),
    expectedMoveOutDate: "",
    assignedRoomId: "UNASSIGNED",
    assignedBedId: "",
    monthlyRent: matchedCategory?.monthlyRent ?? 6500,
    securityDeposit: matchedCategory?.securityDeposit ?? matchedCategory?.monthlyRent ?? 6500,
    initialStatus: "PENDING",
    notes: sourceInquiry?.notes ?? "",
    simulateFailure: false,
  };
}

function BookingFormBody({
  propertyId,
  propertyName,
  roomCategories,
  sourceInquiry,
  onCreated,
  onBusyChange,
  onRequestClose,
}: Omit<BookingFormDialogProps, "open" | "onOpenChange"> & {
  onBusyChange: (busy: boolean) => void;
  onRequestClose: () => void;
}) {
  const [attemptKey, setAttemptKey] = React.useState<string>(createAttemptKey);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [errorRequestId, setErrorRequestId] = React.useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = React.useState(false);
  const [propertyRooms, setPropertyRooms] = React.useState<OwnerPhysicalRoomDto[]>([]);

  React.useEffect(() => {
    let active = true;
    void roomCatalogService
      .listOwnerRooms({ propertyId, pageSize: 20 })
      .then((res) => {
        if (active && res.success) {
          setPropertyRooms(res.data.items);
        }
      });
    return () => {
      active = false;
    };
  }, [propertyId]);

  const {
    control,
    register,
    handleSubmit,
    setValue,
    setError,
    setFocus,
    clearErrors,
    formState: { errors },
  } = useForm<CreateOwnerBookingValues>({
    resolver: zodResolver(createOwnerBookingSchema) as never,
    mode: "onBlur",
    reValidateMode: "onChange",
    shouldFocusError: true,
    defaultValues: buildDefaultValues({ roomCategories, sourceInquiry }),
  });

  const watchedCategoryId = useWatch({ control, name: "roomCategoryId" });
  const watchedRoomId = useWatch({ control, name: "assignedRoomId" });
  const watchedMonthlyRent = useWatch({ control, name: "monthlyRent" });
  const watchedSecurityDeposit = useWatch({ control, name: "securityDeposit" });

  const selectedCategory =
    roomCategories.find((c) => c.id === watchedCategoryId) ?? roomCategories[0];

  const selectedRoom =
    watchedRoomId && watchedRoomId !== "UNASSIGNED"
      ? propertyRooms.find((r) => r.id === watchedRoomId)
      : undefined;

  const allocatableBedsInRoom = selectedRoom
    ? selectedRoom.beds.filter((b) => b.state === "AVAILABLE")
    : [];

  const handleCategoryChange = (nextCatId: string) => {
    setValue("roomCategoryId", nextCatId, { shouldValidate: true });
    setValue("assignedRoomId", "UNASSIGNED", { shouldValidate: true });
    setValue("assignedBedId", "", { shouldValidate: true });
    const found = roomCategories.find((c) => c.id === nextCatId);
    if (found) {
      setValue("monthlyRent", found.monthlyRent, { shouldValidate: true });
      setValue("securityDeposit", found.securityDeposit ?? found.monthlyRent, {
        shouldValidate: true,
      });
    }
  };

  const handleRoomChange = (nextRoomId: string) => {
    setValue("assignedRoomId", nextRoomId, { shouldValidate: true });
    setValue("assignedBedId", "", { shouldValidate: true });
    clearErrors("assignedRoomId");
    clearErrors("assignedBedId");
  };

  const focusFirstError = (fieldErrors: FieldErrors<CreateOwnerBookingValues>) => {
    for (const key of FIELD_ORDER) {
      if (fieldErrors[key]) {
        try {
          setFocus(key);
        } catch {
          // Radix Select triggers use controlled state
        }
        break;
      }
    }
  };

  const onSubmit = async (values: CreateOwnerBookingValues) => {
    if (isSaving) return;
    setIsSaving(true);
    onBusyChange(true);
    setSubmitError(null);
    setErrorRequestId(undefined);

    try {
      const normalizedRoomId =
        values.assignedRoomId && values.assignedRoomId !== "UNASSIGNED"
          ? values.assignedRoomId
          : undefined;

      const res = await bookingService.createOwnerBooking({
        propertyId,
        sourceInquiryId: sourceInquiry?.id,
        guestName: values.guestName,
        guestPhone: values.guestPhone,
        guestEmail: values.guestEmail,
        roomCategoryId: values.roomCategoryId,
        moveInDate: values.moveInDate,
        expectedMoveOutDate: values.expectedMoveOutDate,
        assignedRoomId: normalizedRoomId,
        assignedBedId:
          selectedCategory?.occupancyMode === "PER_BED" ? values.assignedBedId : undefined,
        monthlyRent: values.monthlyRent,
        securityDeposit: values.securityDeposit,
        initialStatus: values.initialStatus,
        notes: values.notes,
        simulateFailure: Boolean(values.simulateFailure),
        idempotencyKey: attemptKey,
      });

      if (!res.success) {
        setSubmitError(res.error.message);
        setErrorRequestId(res.requestId);
        setAttemptKey(createAttemptKey());
        if (res.error.fieldErrors) {
          for (const [fieldKey, messages] of Object.entries(res.error.fieldErrors)) {
            const firstMsg = messages[0];
            if (firstMsg && FIELD_ORDER.includes(fieldKey as keyof CreateOwnerBookingValues)) {
              setError(fieldKey as keyof CreateOwnerBookingValues, {
                type: "server",
                message: firstMsg,
              });
            }
          }
          focusFirstError(
            res.error.fieldErrors as unknown as FieldErrors<CreateOwnerBookingValues>,
          );
        }
        return;
      }

      onCreated(res.data);
      onRequestClose();
    } finally {
      setIsSaving(false);
      onBusyChange(false);
    }
  };

  const totalPayable =
    (Number.isFinite(Number(watchedMonthlyRent)) ? Number(watchedMonthlyRent) : 0) +
    (Number.isFinite(Number(watchedSecurityDeposit)) ? Number(watchedSecurityDeposit) : 0);

  return (
    <>
      {sourceInquiry && (
        <div className="rounded-[14px] border border-primary/25 bg-secondary/45 p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-foreground">
              Converting inquiry {sourceInquiry.inquiryReferenceId}
            </span>
            <Badge variant="lilac">{sourceInquiry.modeLabel}</Badge>
          </div>
          <p className="mt-1 text-muted-foreground">
            Original guest contact and property context retained. Converting records a new
            booking linked to this inquiry (original inquiry record is preserved).
          </p>
        </div>
      )}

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
            id="booking-guest-name"
            label="Guest full name"
            required
            error={errors.guestName?.message}
          >
            <Input
              id="booking-guest-name"
              placeholder="e.g. Rhea Banerjee"
              disabled={isSaving}
              aria-invalid={Boolean(errors.guestName)}
              {...register("guestName")}
            />
          </FormField>

          <FormField
            id="booking-guest-phone"
            label="Mobile number"
            required
            error={errors.guestPhone?.message}
            hint="10-digit Indian mobile"
          >
            <Input
              id="booking-guest-phone"
              inputMode="tel"
              placeholder="9831011223"
              disabled={isSaving}
              aria-invalid={Boolean(errors.guestPhone)}
              {...register("guestPhone")}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            id="booking-guest-email"
            label="Email address"
            error={errors.guestEmail?.message}
            hint="Optional"
          >
            <Input
              id="booking-guest-email"
              type="email"
              placeholder="guest@example.test"
              disabled={isSaving}
              aria-invalid={Boolean(errors.guestEmail)}
              {...register("guestEmail")}
            />
          </FormField>

          <FormField
            id="booking-category-select"
            label="Room category"
            required
            error={errors.roomCategoryId?.message}
          >
            <Controller
              control={control}
              name="roomCategoryId"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={handleCategoryChange}
                  disabled={isSaving}
                >
                  <SelectTrigger
                    id="booking-category-select"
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
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            id="booking-move-in-date"
            label="Move-in date"
            required
            error={errors.moveInDate?.message}
          >
            <Input
              id="booking-move-in-date"
              type="date"
              min={getTodayIsoDate()}
              disabled={isSaving}
              aria-invalid={Boolean(errors.moveInDate)}
              {...register("moveInDate", {
                onChange: () => clearErrors("expectedMoveOutDate"),
              })}
            />
          </FormField>

          <FormField
            id="booking-move-out-date"
            label="Expected move-out date"
            error={errors.expectedMoveOutDate?.message}
            hint="Optional (leave blank for open-ended stay)"
          >
            <Input
              id="booking-move-out-date"
              type="date"
              disabled={isSaving}
              aria-invalid={Boolean(errors.expectedMoveOutDate)}
              {...register("expectedMoveOutDate")}
            />
          </FormField>
        </div>

        {/* Allocation Section */}
        <div className="space-y-3 rounded-[16px] border border-border bg-muted/30 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Room &amp; Bed Allocation ({propertyName})
            </p>
            {selectedCategory && (
              <Badge variant="lilac">
                {selectedCategory.occupancyMode === "EXCLUSIVE_ROOM"
                  ? "Exclusive room mode"
                  : "Per bed mode"}
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField
              id="booking-room-select"
              label="Physical room (optional now)"
              error={errors.assignedRoomId?.message}
            >
              <Controller
                control={control}
                name="assignedRoomId"
                render={({ field }) => (
                  <Select
                    value={field.value || "UNASSIGNED"}
                    onValueChange={handleRoomChange}
                    disabled={isSaving}
                  >
                    <SelectTrigger
                      id="booking-room-select"
                      aria-invalid={Boolean(errors.assignedRoomId)}
                    >
                      <SelectValue placeholder="Assign later or select room" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UNASSIGNED">
                        Unassigned (assign before check-in)
                      </SelectItem>
                      {propertyRooms.map((room) => (
                        <SelectItem key={room.id} value={room.id}>
                          {room.roomNo} · {room.roomCategoryName} (
                          {room.bedSummary.availableBeds}/{room.bedSummary.totalBeds} free)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            {selectedRoom && selectedCategory?.occupancyMode === "PER_BED" && (
              <FormField
                id="booking-bed-select"
                label="Assign bed"
                required
                error={errors.assignedBedId?.message}
                hint={
                  allocatableBedsInRoom.length === 0
                    ? "No available bed in this room"
                    : "Only Available beds may be assigned"
                }
              >
                <Controller
                  control={control}
                  name="assignedBedId"
                  render={({ field }) => (
                    <Select
                      value={field.value || ""}
                      onValueChange={(val) => {
                        field.onChange(val);
                        clearErrors("assignedBedId");
                      }}
                      disabled={isSaving}
                    >
                      <SelectTrigger
                        id="booking-bed-select"
                        aria-invalid={Boolean(errors.assignedBedId)}
                      >
                        <SelectValue
                          placeholder={
                            allocatableBedsInRoom.length > 0
                              ? "Select an available bed"
                              : "No allocatable beds available"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {selectedRoom.beds.map((bed) => (
                          <SelectItem
                            key={bed.id}
                            value={bed.id}
                            disabled={bed.state !== "AVAILABLE"}
                          >
                            {bed.bedLabel} ({bed.bedCode}) — {bed.state}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
            )}
          </div>

          {selectedRoom &&
            selectedCategory?.occupancyMode === "EXCLUSIVE_ROOM" && (
              <p className="text-xs text-muted-foreground">
                Exclusive-room bookings allocate the entire room ({selectedRoom.bedSummary.totalBeds}{" "}
                bed slot{selectedRoom.bedSummary.totalBeds === 1 ? "" : "s"}). All beds must be
                currently Available ({selectedRoom.bedSummary.availableBeds} currently free).
              </p>
            )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField
            id="booking-monthly-rent"
            label="Monthly rent (INR)"
            required
            error={errors.monthlyRent?.message}
          >
            <Input
              id="booking-monthly-rent"
              type="number"
              min={1}
              step={100}
              disabled={isSaving}
              aria-invalid={Boolean(errors.monthlyRent)}
              {...register("monthlyRent")}
            />
          </FormField>

          <FormField
            id="booking-security-deposit"
            label="Security deposit (INR)"
            required
            error={errors.securityDeposit?.message}
          >
            <Input
              id="booking-security-deposit"
              type="number"
              min={0}
              step={100}
              disabled={isSaving}
              aria-invalid={Boolean(errors.securityDeposit)}
              {...register("securityDeposit")}
            />
          </FormField>

          <FormField
            id="booking-initial-status"
            label="Booking status"
            required
            error={errors.initialStatus?.message}
          >
            <Controller
              control={control}
              name="initialStatus"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isSaving}
                >
                  <SelectTrigger id="booking-initial-status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PENDING">Pending review</SelectItem>
                    <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
        </div>

        {/* Transparent Price & Payment Notice */}
        <div className="rounded-[14px] border border-border bg-secondary/35 p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-foreground">
              Total payable summary (1st month + deposit)
            </span>
            <strong className="staynest-money text-sm font-extrabold text-foreground">
              {formatMoney(totalPayable)}
            </strong>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-muted-foreground">
            <Info className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span>
              Payment status initializes as Unpaid separately from booking confirmation.
            </span>
          </p>
        </div>

        <FormField
          id="booking-notes"
          label="Internal owner notes"
          error={errors.notes?.message}
        >
          <Textarea
            id="booking-notes"
            rows={2}
            placeholder="Special requests, arrival timing, or review notes..."
            disabled={isSaving}
            aria-invalid={Boolean(errors.notes)}
            {...register("notes")}
          />
        </FormField>

        <div className="flex items-start gap-2.5 rounded-[12px] border border-border bg-muted/40 p-3">
          <Controller
            control={control}
            name="simulateFailure"
            render={({ field }) => (
              <Checkbox
                id="booking-simulate-failure"
                checked={Boolean(field.value)}
                onCheckedChange={(checked) => field.onChange(Boolean(checked))}
                disabled={isSaving}
              />
            )}
          />
          <label
            htmlFor="booking-simulate-failure"
            className="cursor-pointer text-xs leading-relaxed text-muted-foreground"
          >
            Simulate save failure (demo QA toggle verifying form values are preserved)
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
              ? "Creating booking…"
              : sourceInquiry
                ? "Create booking from inquiry"
                : "Create booking"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

export function BookingFormDialog({
  open,
  onOpenChange,
  propertyId,
  propertyName,
  roomCategories,
  sourceInquiry,
  onCreated,
}: BookingFormDialogProps) {
  const [isBusy, setIsBusy] = React.useState(false);

  const handleOpenChange = (nextOpen: boolean) => {
    if (isBusy && !nextOpen) return;
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[660px]">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="lilac">{propertyName}</Badge>
            <Badge variant="neutral">Demo mock booking</Badge>
          </div>
          <DialogTitle>
            {sourceInquiry
              ? `Convert ${sourceInquiry.inquiryReferenceId} to booking`
              : "New booking"}
          </DialogTitle>
          <DialogDescription>
            {sourceInquiry
              ? "Review pre-filled guest inquiry details, assign an available room/bed if ready, and record a booking."
              : "Record a property-scoped booking with separated category pricing and bed allocation checks."}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <BookingFormBody
            key={`${propertyId}-${sourceInquiry?.id ?? "new"}`}
            propertyId={propertyId}
            propertyName={propertyName}
            roomCategories={roomCategories}
            sourceInquiry={sourceInquiry}
            onCreated={onCreated}
            onBusyChange={setIsBusy}
            onRequestClose={() => handleOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
