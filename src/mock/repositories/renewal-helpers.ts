import { canCallerAccessProperty, type VerifiedCallerContext } from "@/mock/repositories/tenant-context";
import {
  runtimeBookings,
  runtimeOnboardingRecords,
  runtimePayments,
  runtimeResidentMoveOutRequests,
  runtimeResidents,
  runtimeRooms,
} from "@/mock/repositories/booking-inventory-store";
import type {
  OwnerBookingDto,
  OwnerRenewalAvailabilityCheckDto,
  OwnerRenewalFinancialReviewDto,
  OwnerRenewalRequestViewDto,
  OwnerResidentDto,
  ResidentRenewalRequestDto,
} from "@/types/entities";

const OPEN_ENDED_SENTINEL = "9999-12-31";

export const RENEWAL_ESTIMATE_DISCLAIMER =
  "Illustrative extension estimate (30-day monthly pro-rata basis) — approval updates stay dates only without generating payments, invoices, or deposit changes.";

export function computeCalendarDaysBetween(startIso: string, endIso: string): number {
  const [sy, sm, sd] = startIso.split("-").map(Number);
  const [ey, em, ed] = endIso.split("-").map(Number);
  const startUtc = Date.UTC(sy, (sm || 1) - 1, sd || 1);
  const endUtc = Date.UTC(ey, (em || 1) - 1, ed || 1);
  return Math.max(0, Math.round((endUtc - startUtc) / 86_400_000));
}

function datesOverlap(
  startA: string,
  endA: string | undefined,
  startB: string,
  endB: string | undefined,
): boolean {
  const effectiveEndA = endA?.trim() || OPEN_ENDED_SENTINEL;
  const effectiveEndB = endB?.trim() || OPEN_ENDED_SENTINEL;
  return startA < effectiveEndB && startB < effectiveEndA;
}

export function calculateRenewalEstimate(
  monthlyRent: number,
  additionalDays: number,
): { estimatedAmount?: number; pricingNote: string; requiresManualReview: boolean } {
  if (typeof monthlyRent !== "number" || monthlyRent <= 0 || additionalDays <= 0) {
    return {
      estimatedAmount: undefined,
      requiresManualReview: true,
      pricingNote:
        "Monthly tariff or extension duration is unavailable — manual pricing review in Finance is required.",
    };
  }
  const estimatedAmount = Math.round((monthlyRent / 30) * additionalDays);
  return {
    estimatedAmount,
    requiresManualReview: false,
    pricingNote: `Estimated at ₹${monthlyRent.toLocaleString("en-IN")}/month (30-day baseline) for ${additionalDays} additional day(s). Existing payment history and deposits remain unchanged.`,
  };
}

export function evaluateRenewalMoveOutConflict(
  resident: OwnerResidentDto | undefined,
  booking: OwnerBookingDto | undefined,
): { hasConflict: boolean; conflictMessage?: string } {
  if (!resident) {
    return {
      hasConflict: true,
      conflictMessage: "Associated resident record could not be found.",
    };
  }

  if (resident.residentStatus === "MOVED_OUT" || booking?.bookingStatus === "CHECKED_OUT") {
    return {
      hasConflict: true,
      conflictMessage:
        "Checkout is already completed (MOVED_OUT / CHECKED_OUT). Closed stays cannot be extended.",
    };
  }

  const moveOutReqs = runtimeResidentMoveOutRequests.filter(
    (m) =>
      m.orgId === resident.orgId &&
      m.residentId === resident.id &&
      m.propertyId === resident.propertyId,
  );

  const completedMor = moveOutReqs.find(
    (m) =>
      m.status === "PROCESSED" ||
      m.checkoutStatus === "COMPLETED" ||
      m.checkoutMetadata?.checkoutStatus === "COMPLETED",
  );
  if (completedMor) {
    return {
      hasConflict: true,
      conflictMessage: `Completed checkout (${completedMor.requestReference}) permanently blocks stay renewal.`,
    };
  }

  const cancelledCheckoutMor = moveOutReqs.find(
    (m) =>
      m.checkoutStatus === "CANCELLED" ||
      m.checkoutMetadata?.checkoutStatus === "CANCELLED",
  );
  if (cancelledCheckoutMor || resident.residentStatus === "NOTICE_PERIOD") {
    const approvedMor = moveOutReqs.find((m) => m.status === "APPROVED");
    return {
      hasConflict: true,
      conflictMessage: approvedMor
        ? `Resident has an approved move-out notice (${approvedMor.requestReference}) / active Notice Period or cancelled checkout conflict that must be resolved before renewal.`
        : "Resident is currently in NOTICE_PERIOD or has a prior checkout workflow conflict that blocks renewal.",
    };
  }

  const pendingMor = moveOutReqs.find((m) => m.status === "PENDING_OWNER_REVIEW");
  if (pendingMor) {
    return {
      hasConflict: true,
      conflictMessage: `Pending move-out notice request (${pendingMor.requestReference}) blocks renewal approval until resolved.`,
    };
  }

  return { hasConflict: false };
}

export function evaluateRenewalAvailability(
  req: ResidentRenewalRequestDto,
  resident: OwnerResidentDto | undefined,
  booking: OwnerBookingDto | undefined,
): OwnerRenewalAvailabilityCheckDto {
  const blockers: string[] = [];

  if (!resident || !booking) {
    return {
      isAvailable: false,
      blockers: ["Resident or linked booking record is missing."],
      roomBedStatusLabel: "Missing allocation",
    };
  }

  if (
    booking.orgId !== req.orgId ||
    resident.orgId !== req.orgId ||
    booking.propertyId !== req.propertyId ||
    resident.propertyId !== req.propertyId
  ) {
    blockers.push("Organization or property mismatch detected between resident, booking, and renewal request.");
  }

  if (!booking.assignedRoomId || (booking.occupancyMode === "PER_BED" && !booking.assignedBedId)) {
    return {
      isAvailable: false,
      blockers: ["Booking does not have a valid room/bed allocation assigned."],
      roomBedStatusLabel: "Unassigned",
    };
  }

  if (
    resident.assignedRoomId !== booking.assignedRoomId ||
    (booking.occupancyMode === "PER_BED" &&
      resident.assignedBedId !== booking.assignedBedId)
  ) {
    return {
      isAvailable: false,
      blockers: [
        "Resident current room/bed assignment differs from the linked booking allocation; resolve conflict before extending.",
      ],
      roomBedStatusLabel: "Allocation mismatch",
    };
  }

  const room = runtimeRooms.find(
    (r) =>
      r.orgId === booking.orgId &&
      r.id === booking.assignedRoomId &&
      r.propertyId === booking.propertyId,
  );
  if (!room) {
    return {
      isAvailable: false,
      blockers: ["Assigned physical room no longer exists in Room Inventory."],
      roomBedStatusLabel: "Missing room",
    };
  }

  const extensionStart = booking.expectedMoveOutDate ?? req.previousEndDate;
  const extensionEnd = req.requestedNewEndDate;
  let overlappingBookingRef: string | undefined;

  if (booking.occupancyMode === "EXCLUSIVE_ROOM") {
    const blockedBed = room.beds.find((b) => b.state === "BLOCKED");
    if (blockedBed) {
      blockers.push(
        `${room.roomNo} has bed(s) marked Blocked / Maintenance during inventory check.`,
      );
    }

    const conflictBooking = runtimeBookings.find(
      (other) =>
        other.id !== booking.id &&
        other.orgId === booking.orgId &&
        other.propertyId === booking.propertyId &&
        other.assignedRoomId === room.id &&
        (other.bookingStatus === "PENDING" ||
          other.bookingStatus === "CONFIRMED" ||
          other.bookingStatus === "CHECKED_IN") &&
        datesOverlap(
          extensionStart,
          extensionEnd,
          other.moveInDate,
          other.expectedMoveOutDate,
        ),
    );
    if (conflictBooking) {
      overlappingBookingRef = conflictBooking.bookingReference;
      blockers.push(
        `Extension period overlaps with booking ${conflictBooking.bookingReference} (${conflictBooking.moveInDate} – ${conflictBooking.expectedMoveOutDate ?? "Open-ended"}) on ${room.roomNo}.`,
      );
    }

    const otherResident = runtimeResidents.find(
      (other) =>
        other.id !== resident.id &&
        other.orgId === booking.orgId &&
        other.propertyId === booking.propertyId &&
        other.assignedRoomId === room.id &&
        (other.residentStatus === "RESERVED" ||
          other.residentStatus === "ACTIVE" ||
          other.residentStatus === "NOTICE_PERIOD") &&
        datesOverlap(
          extensionStart,
          extensionEnd,
          other.moveInDate,
          other.expectedMoveOutDate,
        ),
    );
    if (otherResident) {
      blockers.push(
        `Extension period overlaps with resident ${otherResident.residentReference} on ${room.roomNo}.`,
      );
    }

    return {
      isAvailable: blockers.length === 0,
      blockers,
      roomBedStatusLabel: blockedBed
        ? "Blocked / Maintenance"
        : `${room.roomNo} (Exclusive · Available for extension)`,
      overlappingBookingRef,
    };
  }

  // PER_BED mode
  const bed = room.beds.find((b) => b.id === booking.assignedBedId);
  if (!bed) {
    return {
      isAvailable: false,
      blockers: [`Assigned bed could not be found inside ${room.roomNo}.`],
      roomBedStatusLabel: "Missing bed",
    };
  }

  if (bed.state === "BLOCKED") {
    blockers.push(
      `${room.roomNo} · ${booking.assignedBedLabel ?? bed.bedCode} is currently Blocked / Under Maintenance.`,
    );
  }

  const conflictBooking = runtimeBookings.find(
    (other) =>
      other.id !== booking.id &&
      other.orgId === booking.orgId &&
      other.propertyId === booking.propertyId &&
      other.assignedRoomId === room.id &&
      (other.assignedBedId === bed.id ||
        other.occupancyMode === "EXCLUSIVE_ROOM") &&
      (other.bookingStatus === "PENDING" ||
        other.bookingStatus === "CONFIRMED" ||
        other.bookingStatus === "CHECKED_IN") &&
      datesOverlap(
        extensionStart,
        extensionEnd,
        other.moveInDate,
        other.expectedMoveOutDate,
      ),
  );
  if (conflictBooking) {
    overlappingBookingRef = conflictBooking.bookingReference;
    blockers.push(
      `Extension window overlaps with booking ${conflictBooking.bookingReference} (${conflictBooking.moveInDate} – ${conflictBooking.expectedMoveOutDate ?? "Open-ended"}) on ${room.roomNo} · ${booking.assignedBedLabel ?? bed.bedCode}.`,
    );
  }

  const otherResident = runtimeResidents.find(
    (other) =>
      other.id !== resident.id &&
      other.orgId === booking.orgId &&
      other.propertyId === booking.propertyId &&
      other.assignedRoomId === room.id &&
      (other.assignedBedId === bed.id || other.occupancyMode === "EXCLUSIVE_ROOM") &&
      (other.residentStatus === "RESERVED" ||
        other.residentStatus === "ACTIVE" ||
        other.residentStatus === "NOTICE_PERIOD") &&
      datesOverlap(
        extensionStart,
        extensionEnd,
        other.moveInDate,
        other.expectedMoveOutDate,
      ),
  );
  if (otherResident) {
    blockers.push(
      `Extension period overlaps with resident ${otherResident.residentReference} on ${room.roomNo} · ${booking.assignedBedLabel ?? bed.bedCode}.`,
    );
  }

  return {
    isAvailable: blockers.length === 0,
    blockers,
    roomBedStatusLabel:
      bed.state === "BLOCKED"
        ? "Blocked / Maintenance"
        : `${room.roomNo} · ${booking.assignedBedLabel ?? bed.bedCode} (Occupied by current resident · ${blockers.length === 0 ? "Free during extension" : "Conflict detected"})`,
    overlappingBookingRef,
  };
}

export function buildOwnerRenewalViewDto(
  req: ResidentRenewalRequestDto,
  propertyName: string,
  caller?: VerifiedCallerContext,
): OwnerRenewalRequestViewDto {
  const resident = runtimeResidents.find(
    (r) =>
      r.orgId === req.orgId &&
      r.id === req.residentId &&
      r.propertyId === req.propertyId,
  );
  const booking = runtimeBookings.find(
    (b) =>
      b.orgId === req.orgId &&
      b.id === req.bookingId &&
      b.propertyId === req.propertyId,
  );
  const onboardingRec = runtimeOnboardingRecords.find(
    (o) =>
      o.orgId === req.orgId &&
      o.bookingId === req.bookingId &&
      o.propertyId === req.propertyId,
  );

  const availabilityCheck = evaluateRenewalAvailability(req, resident, booking);
  const moveOutConflict = evaluateRenewalMoveOutConflict(resident, booking);

  const monthlyRent = booking?.pricing.monthlyRent ?? req.monthlyRentSnapshot;
  const pricingEval = calculateRenewalEstimate(monthlyRent, req.additionalDays);
  const totalPayableSnapshot = booking?.pricing.totalPayable ?? 0;
  const securityDeposit =
    booking?.pricing.securityDeposit ?? resident?.securityDeposit ?? 0;

  const recordedPaymentsTotal = runtimePayments
    .filter(
      (p) =>
        p.orgId === req.orgId &&
        p.propertyId === req.propertyId &&
        (p.recordedStatus as string) === "RECORDED" &&
        (p.bookingId === req.bookingId || (resident && p.residentId === resident.id)),
    )
    .reduce((sum, p) => sum + p.amount, 0);
  const outstandingBalance = Math.max(0, totalPayableSnapshot - recordedPaymentsTotal);

  const financialReview: OwnerRenewalFinancialReviewDto = {
    monthlyRent,
    additionalDays: req.additionalDays,
    estimatedExtensionAmount: pricingEval.estimatedAmount,
    totalPayableSnapshot,
    securityDeposit,
    recordedPaymentsTotal,
    outstandingBalance,
    requiresManualReview: pricingEval.requiresManualReview,
    pricingNote: pricingEval.pricingNote,
  };

  const approvalBlockers: string[] = [];
  if (caller && !canCallerAccessProperty(caller, req.propertyId)) {
    approvalBlockers.push("Active account is not authorized for this property.");
  }
  if (req.status !== "PENDING_OWNER_REVIEW") {
    approvalBlockers.push(`Request status is already ${req.status}.`);
  }
  if (!resident || resident.residentStatus !== "ACTIVE") {
    approvalBlockers.push(
      `Resident must be ACTIVE to extend stay (current status: ${resident?.residentStatus ?? "MISSING"}).`,
    );
  }
  if (!booking || booking.bookingStatus !== "CHECKED_IN") {
    approvalBlockers.push(
      `Booking must be CHECKED_IN to extend stay (current status: ${booking?.bookingStatus ?? "MISSING"}).`,
    );
  }
  if (booking && booking.expectedMoveOutDate !== req.previousEndDate && req.status === "PENDING_OWNER_REVIEW") {
    approvalBlockers.push(
      `Stale renewal request: booking end date changed (${booking.expectedMoveOutDate ?? "none"} vs requested baseline ${req.previousEndDate}).`,
    );
  }
  if (moveOutConflict.hasConflict && moveOutConflict.conflictMessage) {
    approvalBlockers.push(moveOutConflict.conflictMessage);
  }
  if (!availabilityCheck.isAvailable) {
    for (const ab of availabilityCheck.blockers) {
      if (!approvalBlockers.includes(ab)) approvalBlockers.push(ab);
    }
  }
  if (financialReview.requiresManualReview) {
    approvalBlockers.push(financialReview.pricingNote);
  }

  return {
    id: req.id,
    requestReference: req.requestReference,
    orgId: req.orgId,
    residentId: req.residentId,
    residentReference: req.residentReference,
    residentName: resident?.fullName ?? req.residentReference,
    residentStatus: resident?.residentStatus ?? "ACTIVE",
    propertyId: req.propertyId,
    propertyName,
    bookingId: req.bookingId,
    bookingReference: req.bookingReference,
    bookingStatus: booking?.bookingStatus ?? "CHECKED_IN",
    assignedRoomId: resident?.assignedRoomId ?? booking?.assignedRoomId,
    assignedRoomNo: resident?.assignedRoomNo ?? booking?.assignedRoomNo,
    assignedBedId: resident?.assignedBedId ?? booking?.assignedBedId,
    assignedBedLabel: resident?.assignedBedLabel ?? booking?.assignedBedLabel,
    occupancyMode: booking?.occupancyMode ?? resident?.occupancyMode ?? "PER_BED",
    currentCheckInDate: booking?.moveInDate ?? resident?.moveInDate ?? "",
    actualCheckInDate:
      onboardingRec?.actualCheckInDate ?? resident?.moveInDate,
    previousEndDate: req.previousEndDate,
    currentLiveEndDate: booking?.expectedMoveOutDate ?? resident?.expectedMoveOutDate,
    requestedNewEndDate: req.requestedNewEndDate,
    additionalDays: req.additionalDays,
    residentNote: req.residentNote,
    status: req.status,
    rejectionReason: req.rejectionReason,
    createdAtIso: req.createdAtIso,
    reviewedAtIso: req.reviewedAtIso,
    reviewedBy: req.reviewedBy,
    internalOwnerNote: req.internalOwnerNote,
    availabilityCheck,
    moveOutConflict,
    financialReview,
    isEligibleForApproval:
      req.status === "PENDING_OWNER_REVIEW" && approvalBlockers.length === 0,
    approvalBlockers,
    isDemoMock: true,
  };
}
