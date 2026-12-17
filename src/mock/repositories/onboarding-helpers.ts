import { getTodayIsoDate } from "@/lib/validations/public-search";
import { canCallerAccessProperty, type VerifiedCallerContext } from "@/mock/repositories/tenant-context";
import {
  runtimeBookings,
  runtimeOnboardingRecords,
  runtimePayments,
  runtimeResidents,
  runtimeRooms,
} from "@/mock/repositories/booking-inventory-store";
import type {
  OnboardingDocumentType,
  OwnerBookingDto,
  OwnerCheckInChecklistStateDto,
  OwnerOnboardingDocumentDto,
  OwnerOnboardingPaymentSummaryDto,
  OwnerOnboardingRecordDto,
  OwnerOnboardingStageSummaryDto,
  OwnerOnboardingStatus,
  OwnerOnboardingSummaryItemDto,
  OwnerResidentDto,
  OwnerResidentStatus,
  RoomCatalogItemDto,
} from "@/types/entities";

const OPEN_ENDED_SENTINEL = "9999-12-31";

export const DEFAULT_ONBOARDING_DOCUMENT_TEMPLATES: Array<{
  type: OnboardingDocumentType;
  label: string;
  isMandatory: boolean;
}> = [
  { type: "GOVT_ID", label: "Government Identity Proof", isMandatory: true },
  { type: "PHOTOGRAPH", label: "Resident Photograph", isMandatory: true },
  { type: "ADDRESS_PROOF", label: "Permanent Address Proof", isMandatory: false },
  {
    type: "OTHER",
    label: "Other Required Document (Employment / Student ID)",
    isMandatory: false,
  },
];

export function createEmptyCheckInChecklist(): OwnerCheckInChecklistStateDto {
  return {
    residentIdentityVerified: false,
    requiredDocumentsReviewed: false,
    bookingAndDateVerified: false,
    roomBedAllocationConfirmed: false,
    paymentDepositReviewed: false,
    keysAccessHandedOver: false,
    finalCheckInConfirmed: false,
  };
}

export function createDefaultOnboardingRecord(
  booking: OwnerBookingDto,
  linkedResident: OwnerResidentDto | undefined,
  actorLabel?: string,
): OwnerOnboardingRecordDto {
  const alreadyCheckedIn = booking.bookingStatus === "CHECKED_IN";
  const resolvedActor = actorLabel || "Organization Desk";
  const documents: OwnerOnboardingDocumentDto[] =
    DEFAULT_ONBOARDING_DOCUMENT_TEMPLATES.map((tpl) => ({
      type: tpl.type,
      label: tpl.label,
      isMandatory: tpl.isMandatory,
      status: alreadyCheckedIn && tpl.isMandatory ? "VERIFIED" : "NOT_SUBMITTED",
      updatedAtIso: alreadyCheckedIn ? booking.updatedAtIso : undefined,
      updatedBy: alreadyCheckedIn ? resolvedActor : undefined,
    }));

  const checklist: OwnerCheckInChecklistStateDto = alreadyCheckedIn
    ? {
        residentIdentityVerified: true,
        requiredDocumentsReviewed: true,
        bookingAndDateVerified: true,
        roomBedAllocationConfirmed: true,
        paymentDepositReviewed: true,
        keysAccessHandedOver: true,
        finalCheckInConfirmed: true,
      }
    : createEmptyCheckInChecklist();

  const refNum = booking.bookingReference.replace(/^BK-/, "ONB-");

  return {
    id: `onb_${booking.id}`,
    onboardingReference: refNum,
    orgId: booking.orgId,
    bookingId: booking.id,
    propertyId: booking.propertyId,
    residentId: linkedResident?.id,
    bookingVerified:
      booking.bookingStatus === "CONFIRMED" ||
      booking.bookingStatus === "CHECKED_IN",
    residentInfoVerified: Boolean(linkedResident),
    residentInfoVerifiedAtIso: linkedResident?.createdAtIso,
    roomAllocationVerified: alreadyCheckedIn,
    roomAllocationReviewedAtIso: alreadyCheckedIn ? booking.updatedAtIso : undefined,
    paymentReviewed: alreadyCheckedIn,
    paymentReviewedAtIso: alreadyCheckedIn ? booking.updatedAtIso : undefined,
    documents,
    checklist,
    actualCheckInDate: alreadyCheckedIn
      ? (linkedResident?.moveInDate ?? booking.moveInDate)
      : undefined,
    checkInCompletedAtIso: alreadyCheckedIn ? booking.updatedAtIso : undefined,
    checkInCompletedBy: alreadyCheckedIn ? resolvedActor : undefined,
  };
}

export function getOrCreateOnboardingRecord(
  booking: OwnerBookingDto,
  linkedResident: OwnerResidentDto | undefined,
  actorLabel?: string,
): OwnerOnboardingRecordDto {
  let rec = runtimeOnboardingRecords.find(
    (o) =>
      o.orgId === booking.orgId &&
      o.bookingId === booking.id &&
      o.propertyId === booking.propertyId,
  );
  if (!rec) {
    rec = createDefaultOnboardingRecord(booking, linkedResident, actorLabel);
  } else if (linkedResident && !rec.residentId) {
    rec.residentId = linkedResident.id;
    rec.residentInfoVerified = true;
  }
  return rec;
}

export function isResidentHoldingBedForOnboarding(
  status: OwnerResidentStatus,
): boolean {
  return status === "RESERVED" || status === "ACTIVE" || status === "NOTICE_PERIOD";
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

export function evaluateOnboardingRoomAllocation(
  booking: OwnerBookingDto,
  linkedResident: OwnerResidentDto | undefined,
): {
  valid: boolean;
  issue?: string;
  room?: RoomCatalogItemDto;
  bedCurrentState: "AVAILABLE" | "HELD" | "OCCUPIED" | "BLOCKED" | "MISSING";
} {
  if (!booking.assignedRoomId) {
    return {
      valid: false,
      issue: "Physical room is not assigned to this booking.",
      bedCurrentState: "MISSING",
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
      valid: false,
      issue: "Assigned physical room could not be found in this property.",
      bedCurrentState: "MISSING",
    };
  }

  if (room.beds.every((b) => b.state === "BLOCKED")) {
    return {
      valid: false,
      issue: `${room.roomNo} is currently unavailable / under maintenance (all beds blocked).`,
      room,
      bedCurrentState: "BLOCKED",
    };
  }

  const isAlreadyCheckedIn = booking.bookingStatus === "CHECKED_IN";

  if (booking.occupancyMode === "EXCLUSIVE_ROOM") {
    const blockedBed = room.beds.find((b) => b.state === "BLOCKED");
    if (blockedBed) {
      return {
        valid: false,
        issue: `${room.roomNo} has blocked bed(s) under maintenance and cannot be checked in as an exclusive room.`,
        room,
        bedCurrentState: "BLOCKED",
      };
    }

    if (!isAlreadyCheckedIn) {
      const occupiedBed = room.beds.find((b) => b.state === "OCCUPIED");
      if (occupiedBed) {
        return {
          valid: false,
          issue: `${room.roomNo} already has an occupied bed (${occupiedBed.bedCode}) and cannot host this exclusive check-in.`,
          room,
          bedCurrentState: "OCCUPIED",
        };
      }
      const otherBooking = runtimeBookings.find(
        (other) =>
          other.id !== booking.id &&
          other.orgId === booking.orgId &&
          other.propertyId === booking.propertyId &&
          other.assignedRoomId === room.id &&
          (other.bookingStatus === "CONFIRMED" ||
            other.bookingStatus === "CHECKED_IN") &&
          datesOverlap(
            booking.moveInDate,
            booking.expectedMoveOutDate,
            other.moveInDate,
            other.expectedMoveOutDate,
          ),
      );
      if (otherBooking) {
        return {
          valid: false,
          issue: `${room.roomNo} has a conflicting allocation with booking ${otherBooking.bookingReference}.`,
          room,
          bedCurrentState: "OCCUPIED",
        };
      }
    }

    const firstBedState = room.beds[0]?.state ?? "MISSING";
    return { valid: true, room, bedCurrentState: firstBedState };
  }

  // PER_BED mode
  if (!booking.assignedBedId) {
    return {
      valid: false,
      issue: `A physical bed inside ${room.roomNo} is not assigned yet.`,
      room,
      bedCurrentState: "MISSING",
    };
  }

  const bed = room.beds.find((b) => b.id === booking.assignedBedId);
  if (!bed) {
    return {
      valid: false,
      issue: `Assigned bed could not be found inside ${room.roomNo}.`,
      room,
      bedCurrentState: "MISSING",
    };
  }

  if (bed.state === "BLOCKED") {
    return {
      valid: false,
      issue: `${room.roomNo} · ${booking.assignedBedLabel ?? bed.bedCode} is blocked / under maintenance.`,
      room,
      bedCurrentState: "BLOCKED",
    };
  }

  if (!isAlreadyCheckedIn) {
    const otherActiveResident = runtimeResidents.find(
      (r) =>
        r.id !== linkedResident?.id &&
        r.orgId === booking.orgId &&
        r.propertyId === booking.propertyId &&
        r.assignedRoomId === room.id &&
        (r.assignedBedId === bed.id || r.occupancyMode === "EXCLUSIVE_ROOM") &&
        isResidentHoldingBedForOnboarding(r.residentStatus),
    );
    if (bed.state === "OCCUPIED" || otherActiveResident) {
      return {
        valid: false,
        issue: otherActiveResident
          ? `${room.roomNo} · ${booking.assignedBedLabel ?? bed.bedCode} is currently assigned to resident ${otherActiveResident.residentReference}.`
          : `${room.roomNo} · ${booking.assignedBedLabel ?? bed.bedCode} is already Occupied.`,
        room,
        bedCurrentState: "OCCUPIED",
      };
    }

    const conflictingBooking = runtimeBookings.find(
      (other) =>
        other.id !== booking.id &&
        other.orgId === booking.orgId &&
        other.propertyId === booking.propertyId &&
        other.assignedRoomId === room.id &&
        (other.assignedBedId === bed.id ||
          other.occupancyMode === "EXCLUSIVE_ROOM") &&
        (other.bookingStatus === "CONFIRMED" ||
          other.bookingStatus === "CHECKED_IN") &&
        datesOverlap(
          booking.moveInDate,
          booking.expectedMoveOutDate,
          other.moveInDate,
          other.expectedMoveOutDate,
        ),
    );
    if (conflictingBooking) {
      return {
        valid: false,
        issue: `${room.roomNo} · ${booking.assignedBedLabel ?? bed.bedCode} overlaps with booking ${conflictingBooking.bookingReference}.`,
        room,
        bedCurrentState: bed.state,
      };
    }
  }

  return { valid: true, room, bedCurrentState: bed.state };
}

export function buildOnboardingPaymentSummary(
  booking: OwnerBookingDto,
  linkedResident: OwnerResidentDto | undefined,
): OwnerOnboardingPaymentSummaryDto {
  const propertyPayments = runtimePayments.filter(
    (p) =>
      p.orgId === booking.orgId &&
      p.propertyId === booking.propertyId &&
      (p.bookingId === booking.id ||
        (linkedResident && p.residentId === linkedResident.id)),
  );

  const recordedPaymentsTotal = propertyPayments
    .filter((p) => (p.recordedStatus as string) === "RECORDED")
    .reduce((sum, p) => sum + p.amount, 0);
  const recordedRefundsTotal = propertyPayments
    .filter((p) => (p.recordedStatus as string) === "REFUNDED")
    .reduce((sum, p) => sum + p.amount, 0);

  const totalPayable = booking.pricing.totalPayable;
  const monthlyRent = booking.pricing.monthlyRent;
  const securityDeposit = booking.pricing.securityDeposit;
  const additionalCharges = booking.pricing.additionalCharges ?? 0;
  const outstandingAmount = Math.max(0, totalPayable - recordedPaymentsTotal);

  const financialWarnings: string[] = [];
  if (typeof totalPayable !== "number" || totalPayable <= 0) {
    financialWarnings.push(
      "Total booking payable amount is missing or invalid — manual finance review required.",
    );
  }
  if (typeof securityDeposit !== "number" || securityDeposit < 0) {
    financialWarnings.push(
      "Security deposit information is missing or negative — verify deposit terms before check-in.",
    );
  }
  if (booking.paymentStatus === "REFUNDED") {
    financialWarnings.push(
      "Booking payment status is Refunded — resolve billing status before admitting guest.",
    );
  }
  if (booking.paymentStatus === "PAID" && outstandingAmount > 0) {
    financialWarnings.push(
      "Booking is marked Paid but recorded payment receipts do not cover total payable.",
    );
  }

  return {
    totalPayable,
    monthlyRent,
    securityDeposit,
    additionalCharges,
    recordedPaymentsTotal,
    recordedRefundsTotal,
    outstandingAmount,
    paymentStatus: booking.paymentStatus,
    requiresManualReview: financialWarnings.length > 0,
    financialWarnings,
    separationDisclaimer:
      "Read-only financial & deposit verification sourced from Booking Pricing and Finance ledgers. Onboarding review never creates payments, refunds, or invoices.",
  };
}

export function findMissingCheckInChecklistLabels(
  checklist: OwnerCheckInChecklistStateDto,
): string[] {
  const missing: string[] = [];
  if (!checklist.residentIdentityVerified) {
    missing.push("Resident identity and details verified");
  }
  if (!checklist.requiredDocumentsReviewed) {
    missing.push("Required documents reviewed");
  }
  if (!checklist.bookingAndDateVerified) {
    missing.push("Booking and check-in date verified");
  }
  if (!checklist.roomBedAllocationConfirmed) {
    missing.push("Room and bed allocation confirmed");
  }
  if (!checklist.paymentDepositReviewed) {
    missing.push("Payment and deposit status reviewed");
  }
  if (!checklist.keysAccessHandedOver) {
    missing.push("Keys / access information handed over");
  }
  if (!checklist.finalCheckInConfirmed) {
    missing.push("Final check-in confirmation");
  }
  return missing;
}

export function buildOnboardingSummaryItem(
  booking: OwnerBookingDto,
  propertyName: string,
  caller?: VerifiedCallerContext,
): OwnerOnboardingSummaryItemDto {
  const linkedResident = runtimeResidents.find(
    (r) =>
      r.orgId === booking.orgId &&
      r.sourceBookingId === booking.id &&
      r.propertyId === booking.propertyId,
  );
  const rec = getOrCreateOnboardingRecord(booking, linkedResident, caller?.actorLabel);
  const roomAllocation = evaluateOnboardingRoomAllocation(booking, linkedResident);
  const paymentSummary = buildOnboardingPaymentSummary(booking, linkedResident);
  const todayIso = getTodayIsoDate();

  const isExpiredBooking =
    booking.bookingStatus === "CONFIRMED" &&
    Boolean(booking.expectedMoveOutDate) &&
    booking.expectedMoveOutDate! < todayIso;

  const mandatoryDocs = rec.documents.filter((d) => d.isMandatory);
  const rejectedMandatoryDocs = mandatoryDocs.filter((d) => d.status === "REJECTED");
  const rejectedAnyDocs = rec.documents.filter((d) => d.status === "REJECTED");
  const mandatoryDocsVerified =
    mandatoryDocs.length > 0 &&
    mandatoryDocs.every((d) => d.status === "VERIFIED");

  let documentSummaryStatus: "VERIFIED" | "REJECTED" | "SUBMITTED" | "NOT_SUBMITTED" =
    "NOT_SUBMITTED";
  if (rejectedAnyDocs.length > 0) {
    documentSummaryStatus = "REJECTED";
  } else if (mandatoryDocsVerified) {
    documentSummaryStatus = "VERIFIED";
  } else if (rec.documents.some((d) => d.status === "SUBMITTED" || d.status === "VERIFIED")) {
    documentSummaryStatus = "SUBMITTED";
  }

  const eligibilityBlockers: string[] = [];
  if (caller && !canCallerAccessProperty(caller, booking.propertyId)) {
    eligibilityBlockers.push(
      "Active account is not authorized for this property.",
    );
  }

  if (
    booking.bookingStatus === "CANCELLED" ||
    booking.bookingStatus === "REJECTED" ||
    booking.bookingStatus === "CHECKED_OUT"
  ) {
    eligibilityBlockers.push(
      `Booking ${booking.bookingReference} is ${booking.bookingStatus} and cannot check in.`,
    );
  } else if (
    booking.bookingStatus === "INQUIRY" ||
    booking.bookingStatus === "PENDING"
  ) {
    eligibilityBlockers.push(
      `Booking must be Confirmed before check-in (current status: ${booking.bookingStatus}).`,
    );
  } else if (isExpiredBooking) {
    eligibilityBlockers.push(
      `Booking stay window expired on ${booking.expectedMoveOutDate} and cannot check in.`,
    );
  } else if (booking.bookingStatus === "CHECKED_IN") {
    eligibilityBlockers.push(
      `Booking ${booking.bookingReference} is already Checked In.`,
    );
  }

  if (
    linkedResident &&
    booking.bookingStatus === "CONFIRMED" &&
    linkedResident.residentStatus !== "RESERVED"
  ) {
    eligibilityBlockers.push(
      `Linked resident ${linkedResident.residentReference} is currently ${linkedResident.residentStatus} (expected RESERVED).`,
    );
  }

  if (rejectedMandatoryDocs.length > 0) {
    eligibilityBlockers.push(
      `Mandatory document rejected: ${rejectedMandatoryDocs.map((d) => d.label).join(", ")}.`,
    );
  }

  if (!roomAllocation.valid && roomAllocation.issue) {
    eligibilityBlockers.push(roomAllocation.issue);
  }

  if (paymentSummary.requiresManualReview && paymentSummary.financialWarnings.length > 0) {
    eligibilityBlockers.push(paymentSummary.financialWarnings[0]);
  }

  const checklistCompletedCount =
    7 - findMissingCheckInChecklistLabels(rec.checklist).length;
  const checklistCompleted = checklistCompletedCount === 7;

  const stages: OwnerOnboardingStageSummaryDto = {
    bookingVerified:
      (booking.bookingStatus === "CONFIRMED" && !isExpiredBooking) ||
      booking.bookingStatus === "CHECKED_IN",
    residentInfoVerified: Boolean(linkedResident) && rec.residentInfoVerified,
    documentsReviewed: mandatoryDocsVerified && rejectedMandatoryDocs.length === 0,
    roomAllocationVerified:
      roomAllocation.valid &&
      (rec.roomAllocationVerified || booking.bookingStatus === "CHECKED_IN"),
    paymentReviewed:
      !paymentSummary.requiresManualReview &&
      (rec.paymentReviewed || booking.bookingStatus === "CHECKED_IN"),
    checklistCompleted,
    finalCheckedIn: booking.bookingStatus === "CHECKED_IN",
    completedStagesCount: 0,
    totalStagesCount: 7,
  };
  stages.completedStagesCount = [
    stages.bookingVerified,
    stages.residentInfoVerified,
    stages.documentsReviewed,
    stages.roomAllocationVerified,
    stages.paymentReviewed,
    stages.checklistCompleted,
    stages.finalCheckedIn,
  ].filter(Boolean).length;

  const outstandingRequirements: string[] = [];
  if (!stages.bookingVerified) outstandingRequirements.push("Confirm active booking");
  if (!stages.residentInfoVerified) {
    outstandingRequirements.push("Link & verify resident details");
  }
  if (rejectedMandatoryDocs.length > 0) {
    outstandingRequirements.push("Resolve rejected mandatory document(s)");
  } else if (!stages.documentsReviewed) {
    outstandingRequirements.push("Verify mandatory identity & photo documents");
  }
  if (!roomAllocation.valid) {
    outstandingRequirements.push("Resolve room / bed allocation conflict");
  } else if (!stages.roomAllocationVerified) {
    outstandingRequirements.push("Confirm room & bed allocation");
  }
  if (paymentSummary.requiresManualReview) {
    outstandingRequirements.push("Resolve financial ledger inconsistency");
  } else if (!stages.paymentReviewed) {
    outstandingRequirements.push("Review payment & deposit status");
  }
  if (!stages.checklistCompleted && booking.bookingStatus === "CONFIRMED") {
    outstandingRequirements.push("Complete 7-point check-in checklist");
  }

  let overallStatus: OwnerOnboardingStatus = "AWAITING_ONBOARDING";
  if (booking.bookingStatus === "CHECKED_IN") {
    overallStatus = "CHECKED_IN";
  } else if (
    booking.bookingStatus === "CANCELLED" ||
    booking.bookingStatus === "REJECTED" ||
    booking.bookingStatus === "CHECKED_OUT" ||
    booking.bookingStatus === "PENDING" ||
    booking.bookingStatus === "INQUIRY" ||
    isExpiredBooking ||
    !roomAllocation.valid ||
    rejectedMandatoryDocs.length > 0 ||
    paymentSummary.requiresManualReview
  ) {
    overallStatus = "BLOCKED";
  } else if (!stages.residentInfoVerified) {
    overallStatus = "AWAITING_ONBOARDING";
  } else if (!stages.documentsReviewed) {
    overallStatus = "DOCUMENTS_PENDING";
  } else if (!stages.paymentReviewed || !stages.roomAllocationVerified) {
    overallStatus = "PAYMENT_REVIEW";
  } else {
    overallStatus = "READY_FOR_CHECKIN";
  }

  const checkInEligible =
    booking.bookingStatus === "CONFIRMED" &&
    !isExpiredBooking &&
    eligibilityBlockers.length === 0 &&
    stages.residentInfoVerified &&
    stages.documentsReviewed &&
    stages.roomAllocationVerified &&
    stages.paymentReviewed;

  return {
    onboardingId: rec.id,
    onboardingReference: rec.onboardingReference,
    orgId: rec.orgId,
    bookingId: booking.id,
    bookingReference: booking.bookingReference,
    propertyId: booking.propertyId,
    propertyName,
    residentId: linkedResident?.id,
    residentReference: linkedResident?.residentReference,
    residentName: linkedResident?.fullName ?? booking.guestName,
    residentPhone: linkedResident?.phone ?? booking.guestPhone,
    residentEmail: linkedResident?.email ?? booking.guestEmail,
    emergencyContactName: linkedResident?.emergencyContact.name,
    emergencyContactPhone: linkedResident?.emergencyContact.phone,
    emergencyContactRelation: linkedResident?.emergencyContact.relation,
    residentStatus: linkedResident?.residentStatus,
    roomCategoryId: booking.roomCategoryId,
    roomCategoryName: booking.roomCategoryName,
    occupancyMode: booking.occupancyMode,
    sharingLabel: booking.sharingLabel,
    assignedRoomId: booking.assignedRoomId,
    assignedRoomNo: booking.assignedRoomNo,
    assignedBedId: booking.assignedBedId,
    assignedBedLabel: booking.assignedBedLabel,
    bedCurrentState: roomAllocation.bedCurrentState,
    plannedCheckInDate: booking.moveInDate,
    expectedMoveOutDate: booking.expectedMoveOutDate,
    actualCheckInDate:
      rec.actualCheckInDate ??
      (booking.bookingStatus === "CHECKED_IN"
        ? (linkedResident?.moveInDate ?? booking.moveInDate)
        : undefined),
    bookingStatus: booking.bookingStatus,
    documentSummaryStatus,
    paymentReviewStatus: paymentSummary.requiresManualReview
      ? "MANUAL_REVIEW_REQUIRED"
      : rec.paymentReviewed || booking.bookingStatus === "CHECKED_IN"
        ? "VERIFIED"
        : "PENDING",
    overallStatus,
    checkInEligible,
    eligibilityBlockers,
    outstandingRequirements,
    stages,
    documents: rec.documents,
    checklist: rec.checklist,
    checklistCompletedCount,
    checklistTotalCount: 7,
    paymentSummary,
    roomAllocationValid: roomAllocation.valid,
    roomAllocationIssue: roomAllocation.issue,
    internalOwnerNote: rec.internalOwnerNote,
    checkInCompletedAtIso: rec.checkInCompletedAtIso,
    checkInCompletedBy: rec.checkInCompletedBy,
    createdAtIso: booking.createdAtIso,
    isDemoMock: true,
  };
}
