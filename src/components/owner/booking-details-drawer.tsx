"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  BedDouble,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  IndianRupee,
  Loader2,
  Phone,
  ShieldAlert,
  User,
  UserCheck,
} from "lucide-react";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatDateLabel, formatMoney } from "@/lib/utils/format";
import {
  bookingService,
  getAllowedBookingTransitions,
  type OwnerBookingDto,
  type OwnerBookingStatus,
} from "@/modules/bookings";
import { roomCatalogService, type OwnerPhysicalRoomDto } from "@/modules/rooms";

export interface BookingDetailsDrawerProps {
  booking: OwnerBookingDto | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: (booking: OwnerBookingDto, actionLabel: string) => void;
}

const TRANSITION_CONFIG: Record<
  OwnerBookingStatus,
  {
    buttonLabel: string;
    confirmTitle: string;
    confirmDescription: string;
    variant: "primary" | "destructive" | "outline";
  }
> = {
  CONFIRMED: {
    buttonLabel: "Confirm booking",
    confirmTitle: "Confirm booking",
    confirmDescription:
      "Confirm this booking request? Payment status remains Unpaid until a receipt is recorded. No automated SMS or email is sent in this demo.",
    variant: "primary",
  },
  CHECKED_IN: {
    buttonLabel: "Check In",
    confirmTitle: "Complete guest check-in",
    confirmDescription:
      "Checking in marks this booking as Checked In and updates the assigned bed status to Occupied in Room Inventory.",
    variant: "primary",
  },
  CHECKED_OUT: {
    buttonLabel: "Check Out",
    confirmTitle: "Complete guest check-out",
    confirmDescription:
      "Checking out completes the stay and safely releases the assigned bed allocation back to Available.",
    variant: "outline",
  },
  CANCELLED: {
    buttonLabel: "Cancel booking",
    confirmTitle: "Cancel booking",
    confirmDescription:
      "Cancelling this booking marks it Cancelled and releases any held bed back to Available.",
    variant: "destructive",
  },
  REJECTED: {
    buttonLabel: "Reject booking",
    confirmTitle: "Reject booking request",
    confirmDescription:
      "Rejecting declines this request and releases any held bed back to Available.",
    variant: "destructive",
  },
  INQUIRY: {
    buttonLabel: "Move to Inquiry",
    confirmTitle: "Move to Inquiry",
    confirmDescription: "Update status to Inquiry.",
    variant: "outline",
  },
  PENDING: {
    buttonLabel: "Move to Pending",
    confirmTitle: "Move to Pending",
    confirmDescription: "Move inquiry to Pending review.",
    variant: "outline",
  },
};

export function BookingDetailsDrawer({
  booking,
  open,
  onOpenChange,
  onUpdated,
}: BookingDetailsDrawerProps) {
  const [confirmTarget, setConfirmTarget] = React.useState<OwnerBookingStatus | null>(null);
  const [actionNote, setActionNote] = React.useState("");
  const [isTransitioning, setIsTransitioning] = React.useState(false);
  const [transitionError, setTransitionError] = React.useState<string | null>(null);

  // Allocation picker inside Check-In / Confirm confirmation dialog when booking has no assigned room/bed yet
  const [propertyRooms, setPropertyRooms] = React.useState<OwnerPhysicalRoomDto[]>([]);
  const [pickedRoomId, setPickedRoomId] = React.useState<string>("");
  const [pickedBedId, setPickedBedId] = React.useState<string>("");

  const allowedTransitions = booking
    ? getAllowedBookingTransitions(booking.bookingStatus)
    : [];

  const openConfirmDialog = async (target: OwnerBookingStatus) => {
    if (!booking) return;
    setConfirmTarget(target);
    setActionNote("");
    setTransitionError(null);
    setPickedRoomId(booking.assignedRoomId ?? "");
    setPickedBedId(booking.assignedBedId ?? "");

    if (
      (target === "CHECKED_IN" || target === "CONFIRMED") &&
      !booking.assignedRoomId
    ) {
      const res = await roomCatalogService.listOwnerRooms({
        propertyId: booking.propertyId,
        pageSize: 20,
      });
      if (res.success) {
        setPropertyRooms(res.data.items);
      }
    }
  };

  const selectedRoomObj = propertyRooms.find((r) => r.id === pickedRoomId);

  const handleConfirmTransition = async () => {
    if (!booking || !confirmTarget || isTransitioning) return;
    setIsTransitioning(true);
    setTransitionError(null);

    try {
      const res = await bookingService.transitionBookingStatus({
        propertyId: booking.propertyId,
        bookingId: booking.id,
        targetStatus: confirmTarget,
        assignedRoomId: pickedRoomId || undefined,
        assignedBedId:
          booking.occupancyMode === "PER_BED" ? pickedBedId || undefined : undefined,
        note: actionNote.trim() || undefined,
        idempotencyKey: `tr_${booking.id}_${confirmTarget}_${Date.now().toString(36)}`,
      });

      if (!res.success) {
        setTransitionError(res.error.message);
        return;
      }

      const label = TRANSITION_CONFIG[confirmTarget]?.buttonLabel ?? confirmTarget;
      setConfirmTarget(null);
      onUpdated(res.data, label);
    } finally {
      setIsTransitioning(false);
    }
  };

  if (!booking) return null;

  const needsAllocationForCheckIn =
    confirmTarget === "CHECKED_IN" && !booking.assignedRoomId;

  return (
    <>
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent side="right" className="w-[min(500px,96vw)]">
          <DrawerHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="lilac">
                <Building2 className="mr-1 h-3 w-3" aria-hidden="true" />
                {booking.propertyName} ({booking.propertyCode})
              </Badge>
              {booking.sourceInquiryReference && (
                <Badge variant="neutral">From {booking.sourceInquiryReference}</Badge>
              )}
            </div>
            <DrawerTitle className="mt-1 staynest-money text-xl">
              {booking.bookingReference}
            </DrawerTitle>
            <DrawerDescription>
              Created {formatDateLabel(booking.createdAtIso)} · Demo booking record
            </DrawerDescription>
          </DrawerHeader>

          <div className="space-y-4 pb-6">
            {/* Separated Status Summary */}
            <section className="rounded-[16px] border border-border bg-card p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Booking, Payment &amp; Invoice Status
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="rounded-[12px] bg-muted/40 p-2.5">
                  <p className="text-[11px] text-muted-foreground">Booking</p>
                  <div className="mt-1">
                    <StatusBadge status={booking.bookingStatus} />
                  </div>
                </div>
                <div className="rounded-[12px] bg-muted/40 p-2.5">
                  <p className="text-[11px] text-muted-foreground">Payment</p>
                  <div className="mt-1">
                    <StatusBadge status={booking.paymentStatus} />
                  </div>
                </div>
                <div className="rounded-[12px] bg-muted/40 p-2.5">
                  <p className="text-[11px] text-muted-foreground">Invoice</p>
                  <div className="mt-1">
                    <StatusBadge status={booking.invoiceStatus} />
                  </div>
                </div>
              </div>
            </section>

            {/* Guest Information (Owner/Staff workspace only) */}
            <section className="rounded-[16px] border border-border bg-card p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Guest Contact (Owner Workspace Only)
              </p>
              <div className="mt-2.5 space-y-1.5 text-sm">
                <p className="flex items-center gap-2 font-bold text-foreground">
                  <User className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>{booking.guestName}</span>
                </p>
                <p className="flex items-center gap-2 staynest-money text-muted-foreground">
                  <Phone className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>{booking.guestPhone}</span>
                </p>
                {booking.guestEmail && (
                  <p className="pl-6 text-xs text-muted-foreground">
                    {booking.guestEmail}
                  </p>
                )}
              </div>
            </section>

            {/* Room Category & Physical Room / Bed Allocation */}
            <section className="rounded-[16px] border border-border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Stay &amp; Allocation Details
                </p>
                <Badge variant="neutral">
                  {booking.occupancyMode === "EXCLUSIVE_ROOM"
                    ? "Exclusive room"
                    : "Per bed"}
                </Badge>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-[12px] bg-muted/40 p-2.5">
                  <dt className="text-muted-foreground">Room category</dt>
                  <dd className="mt-1 font-semibold text-foreground">
                    {booking.roomCategoryName}
                  </dd>
                </div>
                <div className="rounded-[12px] bg-muted/40 p-2.5">
                  <dt className="flex items-center gap-1 text-muted-foreground">
                    <BedDouble className="h-3.5 w-3.5" aria-hidden="true" />
                    Assigned room / bed
                  </dt>
                  <dd className="mt-1 font-semibold text-foreground">
                    {booking.assignedRoomNo
                      ? `${booking.assignedRoomNo}${booking.assignedBedLabel ? ` · ${booking.assignedBedLabel}` : ""}`
                      : "Unassigned"}
                  </dd>
                </div>
                <div className="rounded-[12px] bg-muted/40 p-2.5">
                  <dt className="flex items-center gap-1 text-muted-foreground">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                    Move-in date
                  </dt>
                  <dd className="mt-1 font-semibold text-foreground">
                    {formatDateLabel(booking.moveInDate)}
                  </dd>
                </div>
                <div className="rounded-[12px] bg-muted/40 p-2.5">
                  <dt className="text-muted-foreground">Expected move-out</dt>
                  <dd className="mt-1 font-semibold text-foreground">
                    {booking.expectedMoveOutDate
                      ? formatDateLabel(booking.expectedMoveOutDate)
                      : "Open-ended"}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Price Breakdown */}
            <section className="rounded-[16px] border border-border bg-card p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <IndianRupee className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Pricing Breakdown
              </p>
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Monthly rent</span>
                  <span className="staynest-money font-semibold text-foreground">
                    {formatMoney(booking.pricing.monthlyRent)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Security deposit</span>
                  <span className="staynest-money font-semibold text-foreground">
                    {formatMoney(booking.pricing.securityDeposit)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Additional charges</span>
                  <span className="staynest-money font-semibold text-foreground">
                    {formatMoney(booking.pricing.additionalCharges)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-2 text-sm">
                  <span className="font-bold text-foreground">Total amount payable</span>
                  <strong className="staynest-money font-extrabold text-foreground">
                    {formatMoney(booking.pricing.totalPayable)}
                  </strong>
                </div>
              </div>
              <p className="mt-2.5 text-[11px] text-muted-foreground">
                Demo financial summary. No live payment gateway or automatic receipt is
                processed when booking status changes.
              </p>
            </section>

            {/* Lifecycle Actions (Only Valid Transitions Shown) */}
            <section className="rounded-[16px] border border-border bg-card p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Lifecycle Actions
              </p>
              {allowedTransitions.length > 0 ||
              booking.bookingStatus === "CONFIRMED" ||
              booking.bookingStatus === "CHECKED_IN" ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {allowedTransitions.map((target) => {
                    const cfg = TRANSITION_CONFIG[target];
                    return (
                      <Button
                        key={target}
                        type="button"
                        size="sm"
                        variant={cfg.variant}
                        onClick={() => void openConfirmDialog(target)}
                      >
                        {cfg.buttonLabel}
                      </Button>
                    );
                  })}
                  {(booking.bookingStatus === "CONFIRMED" ||
                    booking.bookingStatus === "CHECKED_IN") && (
                    <Button asChild size="sm" variant="outline">
                      <Link
                        href={`/admin/residents?onboardBookingId=${encodeURIComponent(
                          booking.id,
                        )}`}
                      >
                        <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Onboard / Residents
                      </Link>
                    </Button>
                  )}
                </div>
              ) : (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  Terminal booking state — no further transitions available.
                </p>
              )}
            </section>

            {/* Activity History */}
            <section className="rounded-[16px] border border-border bg-card p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Status Activity Log ({booking.activityLog.length})
              </p>
              <ol className="mt-3 space-y-3">
                {booking.activityLog.map((entry) => (
                  <li
                    key={entry.id}
                    className="border-l-2 border-primary/30 pl-3 text-xs"
                  >
                    <p className="font-semibold text-foreground">{entry.action}</p>
                    <p className="text-muted-foreground">
                      {entry.actorLabel} · {formatDateLabel(entry.timestampIso)}
                    </p>
                    {entry.note && (
                      <p className="mt-0.5 text-foreground/80">{entry.note}</p>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </DrawerContent>
      </Drawer>

      {/* Confirmation Dialog for Lifecycle Transitions */}
      <Dialog
        open={Boolean(confirmTarget)}
        onOpenChange={(next) => {
          if (!isTransitioning && !next) setConfirmTarget(null);
        }}
      >
        <DialogContent className="max-w-[500px]">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-primary" aria-hidden="true" />
              <DialogTitle>
                {confirmTarget ? TRANSITION_CONFIG[confirmTarget].confirmTitle : ""}
              </DialogTitle>
            </div>
            <DialogDescription>
              {confirmTarget ? TRANSITION_CONFIG[confirmTarget].confirmDescription : ""}
            </DialogDescription>
          </DialogHeader>

          {transitionError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[12px] border border-danger/30 bg-danger-surface/60 p-3 text-xs text-foreground"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-danger"
                aria-hidden="true"
              />
              <span>{transitionError}</span>
            </div>
          )}

          {needsAllocationForCheckIn && (
            <div className="space-y-3 rounded-[12px] border border-warning/35 bg-warning-surface/40 p-3.5">
              <p className="text-xs font-semibold text-foreground">
                Assign physical room &amp; bed before Check In
              </p>
              <Select
                value={pickedRoomId}
                onValueChange={(val) => {
                  setPickedRoomId(val);
                  setPickedBedId("");
                  setTransitionError(null);
                }}
              >
                <SelectTrigger aria-label="Assign room for check-in">
                  <SelectValue placeholder="Select room in property" />
                </SelectTrigger>
                <SelectContent>
                  {propertyRooms.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.roomNo} · {r.roomCategoryName} ({r.bedSummary.availableBeds}/
                      {r.bedSummary.totalBeds} free)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {selectedRoomObj && booking.occupancyMode === "PER_BED" && (
                <Select
                  value={pickedBedId}
                  onValueChange={(val) => {
                    setPickedBedId(val);
                    setTransitionError(null);
                  }}
                >
                  <SelectTrigger aria-label="Assign bed for check-in">
                    <SelectValue placeholder="Select available bed" />
                  </SelectTrigger>
                  <SelectContent>
                    {selectedRoomObj.beds.map((bed) => (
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
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="transition-note-input"
              className="text-xs font-semibold text-foreground"
            >
              Audit note (optional)
            </label>
            <Textarea
              id="transition-note-input"
              rows={2}
              value={actionNote}
              onChange={(e) => setActionNote(e.target.value)}
              placeholder="Optional note recorded in booking activity log..."
              disabled={isTransitioning}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isTransitioning}
              onClick={() => setConfirmTarget(null)}
            >
              Back
            </Button>
            <Button
              type="button"
              variant={
                confirmTarget ? TRANSITION_CONFIG[confirmTarget].variant : "primary"
              }
              disabled={isTransitioning}
              onClick={() => void handleConfirmTransition()}
            >
              {isTransitioning && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              {confirmTarget ? TRANSITION_CONFIG[confirmTarget].buttonLabel : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
