import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import { emailSchema, indianPhoneSchema } from "@/lib/validations/common";
import {
  getTodayIsoDate,
  isValidCalendarIsoDate,
} from "@/lib/validations/public-search";
import { getAllowedResidentTransitions } from "@/lib/validations/resident";
import {
  getPropertyRoomCategoryOptions,
  hydrateRuntimeStore,
  persistRuntimeBookings,
  persistRuntimeOnboardingRecords,
  persistRuntimeRenewalRequests,
  persistRuntimeResidentRequests,
  persistRuntimeResidents,
  persistRuntimeRooms,
  recalculateRoomAvailableCount,
  runtimeBookings,
  runtimeOnboardingRecords,
  runtimePayments,
  runtimeResidentMoveOutRequests,
  runtimeResidentRenewalRequests,
  runtimeResidents,
  runtimeRooms,
} from "@/mock/repositories/booking-inventory-store";
import type { IResidentRepository } from "@/mock/repositories/interfaces";
import { MockBookingRepository } from "@/mock/repositories/mock-booking.repository";
import {
  buildOnboardingPaymentSummary,
  buildOnboardingSummaryItem,
  evaluateOnboardingRoomAllocation,
  findMissingCheckInChecklistLabels,
  getOrCreateOnboardingRecord,
} from "@/mock/repositories/onboarding-helpers";
import {
  buildOwnerRenewalViewDto,
  evaluateRenewalAvailability,
  evaluateRenewalMoveOutConflict,
} from "@/mock/repositories/renewal-helpers";
import {
  executeWithStoreRollback,
  snapshotArrayStore,
  TenantIdempotencyCache,
} from "@/mock/repositories/repository-utils";
import {
  canCallerAccessProperty,
  requireOwnerOrStaffAccess,
  type VerifiedCallerContext,
} from "@/mock/repositories/tenant-context";
import type { ApiResponse, SupportedHttpErrorStatus } from "@/types/api";
import type {
  CancelOwnerCheckoutInput,
  CheckoutSettlementStatus,
  CompleteOnboardingCheckInInput,
  CompleteOwnerCheckoutInput,
  OnboardResidentFromBookingInput,
  OwnerCheckInChecklistStateDto,
  OwnerCheckoutChecklistStateDto,
  OwnerCheckoutEligibilityDto,
  OwnerCheckoutFilterStatus,
  OwnerCheckoutFinancialSummaryDto,
  OwnerCheckoutListResultDto,
  OwnerCheckoutStatus,
  OwnerCheckoutSummaryItemDto,
  OwnerMoveOutCheckoutMetadataDto,
  OwnerMoveOutRequestListResultDto,
  OwnerOnboardingFilterStatus,
  OwnerOnboardingListResultDto,
  OwnerOnboardingRecordDto,
  OwnerOnboardingSummaryItemDto,
  OwnerRenewalFilterStatus,
  OwnerRenewalListResultDto,
  OwnerRenewalRequestViewDto,
  OwnerRequestReviewFilterStatus,
  OwnerResidentDto,
  OwnerResidentListResultDto,
  OwnerResidentMoveOutRequestViewDto,
  OwnerResidentQueryParams,
  OwnerResidentStatus,
  RecordResidentNoticeInput,
  ResidentMoveOutRequestDto,
  ReviewOwnerMoveOutRequestInput,
  ReviewOwnerRenewalInput,
  RoomCatalogItemDto,
  SaveOnboardingChecklistInput,
  SaveOwnerCheckoutProgressInput,
  SaveOwnerResidentInput,
  TransitionResidentStatusInput,
  UpdateOnboardingDocumentInput,
  VerifyOnboardingAllocationInput,
  VerifyOnboardingPaymentInput,
  VerifyOnboardingResidentInput,
} from "@/types/entities";

const OPEN_ENDED_SENTINEL = "9999-12-31";
const residentMutationIdempotency = new TenantIdempotencyCache<OwnerResidentDto>();
const moveOutReviewIdempotency =
  new TenantIdempotencyCache<OwnerResidentMoveOutRequestViewDto>();
const checkoutMutationIdempotency =
  new TenantIdempotencyCache<OwnerCheckoutSummaryItemDto>();
const onboardingCheckInIdempotency =
  new TenantIdempotencyCache<OwnerOnboardingSummaryItemDto>();
const renewalReviewIdempotency =
  new TenantIdempotencyCache<OwnerRenewalRequestViewDto>();

function upsertOnboardingRecord(
  orgId: string,
  bookingId: string,
  propertyId: string,
  actorLabel?: string,
): OwnerOnboardingRecordDto {
  const booking = runtimeBookings.find(
    (b) => b.orgId === orgId && b.id === bookingId && b.propertyId === propertyId,
  )!;
  const linkedResident = runtimeResidents.find(
    (r) =>
      r.orgId === orgId &&
      r.sourceBookingId === booking.id &&
      r.propertyId === propertyId,
  );
  let existing = runtimeOnboardingRecords.find(
    (o) =>
      o.orgId === orgId &&
      o.bookingId === booking.id &&
      o.propertyId === propertyId,
  );
  if (!existing) {
    existing = getOrCreateOnboardingRecord(booking, linkedResident, actorLabel);
    runtimeOnboardingRecords.unshift(existing);
  }
  return existing;
}

function createEmptyCheckoutChecklist(): OwnerCheckoutChecklistStateDto {
  return {
    identityAndBelongingsVerified: false,
    roomAndBedInspected: false,
    keysAccessReturned: false,
    roomConditionRecorded: false,
    roomConditionGrade: undefined,
    outstandingDuesReviewed: false,
    depositSettlementReviewed: false,
    finalCheckoutConfirmed: false,
  };
}

function normalizeCheckoutChecklist(
  input: OwnerCheckoutChecklistStateDto,
): OwnerCheckoutChecklistStateDto {
  return {
    identityAndBelongingsVerified: Boolean(input.identityAndBelongingsVerified),
    roomAndBedInspected: Boolean(input.roomAndBedInspected),
    keysAccessReturned: Boolean(input.keysAccessReturned),
    roomConditionRecorded:
      Boolean(input.roomConditionRecorded) && Boolean(input.roomConditionGrade),
    roomConditionGrade: input.roomConditionGrade,
    outstandingDuesReviewed: Boolean(input.outstandingDuesReviewed),
    depositSettlementReviewed: Boolean(input.depositSettlementReviewed),
    finalCheckoutConfirmed: Boolean(input.finalCheckoutConfirmed),
  };
}

function countCheckoutChecklistCompleted(
  checklist: OwnerCheckoutChecklistStateDto,
): number {
  let count = 0;
  if (checklist.identityAndBelongingsVerified) count += 1;
  if (checklist.roomAndBedInspected) count += 1;
  if (checklist.keysAccessReturned) count += 1;
  if (checklist.roomConditionRecorded && checklist.roomConditionGrade) count += 1;
  if (checklist.outstandingDuesReviewed) count += 1;
  if (checklist.depositSettlementReviewed) count += 1;
  if (checklist.finalCheckoutConfirmed) count += 1;
  return count;
}

function findIncompleteCheckoutChecklistLabels(
  checklist: OwnerCheckoutChecklistStateDto,
): string[] {
  const missing: string[] = [];
  if (!checklist.identityAndBelongingsVerified) {
    missing.push("Resident identity and belongings verified");
  }
  if (!checklist.roomAndBedInspected) {
    missing.push("Room and bed inspection completed");
  }
  if (!checklist.keysAccessReturned) {
    missing.push("Keys / access items returned");
  }
  if (!checklist.roomConditionRecorded || !checklist.roomConditionGrade) {
    missing.push("Room condition recorded");
  }
  if (!checklist.outstandingDuesReviewed) {
    missing.push("Outstanding dues reviewed");
  }
  if (!checklist.depositSettlementReviewed) {
    missing.push("Deposit settlement reviewed");
  }
  if (!checklist.finalCheckoutConfirmed) {
    missing.push("Final checkout confirmation");
  }
  return missing;
}

function buildCheckoutFinancialSummary(
  resident: OwnerResidentDto | undefined,
): OwnerCheckoutFinancialSummaryDto {
  if (!resident) {
    return {
      hasLinkedBooking: false,
      recordedPaymentsTotal: 0,
      recordedRefundsTotal: 0,
      outstandingRentDue: 0,
      settlementStatus: "MANUAL_REVIEW_REQUIRED",
      settlementStatusLabel: "Manual review required",
      incompleteDataReasons: ["Associated resident record is missing."],
      requiresManualReview: true,
      separationDisclaimer:
        "Read-only settlement review derived from existing Finance & Booking records. Completing checkout does not create rent payments, issue refunds, or generate receipts.",
    };
  }

  const linkedBooking = runtimeBookings.find(
    (b) =>
      b.orgId === resident.orgId &&
      b.propertyId === resident.propertyId &&
      ((resident.sourceBookingId && b.id === resident.sourceBookingId) ||
        (resident.sourceBookingReference &&
          b.bookingReference === resident.sourceBookingReference)),
  );

  const matchingPayments = runtimePayments.filter(
    (p) =>
      p.orgId === resident.orgId &&
      p.propertyId === resident.propertyId &&
      (p.residentId === resident.id ||
        (linkedBooking && p.bookingId === linkedBooking.id)),
  );

  const recordedPaymentsTotal = matchingPayments
    .filter((p) => (p.recordedStatus as string) === "RECORDED")
    .reduce((sum, p) => sum + p.amount, 0);
  const recordedRefundsTotal = matchingPayments
    .filter((p) => (p.recordedStatus as string) === "REFUNDED")
    .reduce((sum, p) => sum + p.amount, 0);

  const securityDeposit =
    resident.securityDeposit ?? linkedBooking?.pricing.securityDeposit;
  const totalPayable = linkedBooking
    ? Math.max(0, linkedBooking.pricing.totalPayable)
    : undefined;
  const outstandingRentDue =
    totalPayable !== undefined
      ? Math.max(0, totalPayable - recordedPaymentsTotal)
      : 0;

  const incompleteDataReasons: string[] = [];
  if (!linkedBooking) {
    incompleteDataReasons.push(
      "Manual resident entry has no linked booking contract ledger — verify any pending rent manually in Finance.",
    );
  }
  if (securityDeposit === undefined) {
    incompleteDataReasons.push(
      "Security deposit is not recorded on the resident or booking profile.",
    );
  }

  const potentialRefundableBalance =
    securityDeposit !== undefined
      ? Math.max(0, securityDeposit - outstandingRentDue - recordedRefundsTotal)
      : undefined;

  const requiresManualReview = incompleteDataReasons.length > 0;
  let settlementStatus: CheckoutSettlementStatus = "SETTLED";
  let settlementStatusLabel = "All booking dues settled";

  if (requiresManualReview) {
    settlementStatus = "MANUAL_REVIEW_REQUIRED";
    settlementStatusLabel = "Manual financial review required";
  } else if (outstandingRentDue > 0) {
    settlementStatus = "BALANCE_DUE";
    settlementStatusLabel = "Outstanding rent balance due";
  } else if ((potentialRefundableBalance ?? 0) > 0) {
    settlementStatus = "REFUNDABLE_DEPOSIT";
    settlementStatusLabel = "Deposit refund pending Finance processing";
  }

  return {
    hasLinkedBooking: Boolean(linkedBooking),
    linkedBookingReference: linkedBooking?.bookingReference,
    totalPayable,
    recordedPaymentsTotal,
    recordedRefundsTotal,
    outstandingRentDue,
    securityDeposit,
    potentialRefundableBalance,
    settlementStatus,
    settlementStatusLabel,
    incompleteDataReasons,
    requiresManualReview,
    separationDisclaimer:
      "Read-only settlement summary from existing Finance & Booking records. Completing checkout never creates payments, processes refunds, or generates receipts — execute settlements separately in Finance.",
  };
}

function evaluateMoveOutRequestCheckout(
  req: ResidentMoveOutRequestDto,
  resident: OwnerResidentDto | undefined,
  caller?: VerifiedCallerContext,
): {
  isEligible: boolean;
  blockers: string[];
  bedCurrentState: "AVAILABLE" | "HELD" | "OCCUPIED" | "BLOCKED" | "MISSING";
  room: RoomCatalogItemDto | undefined;
} {
  const blockers: string[] = [];
  let bedCurrentState: "AVAILABLE" | "HELD" | "OCCUPIED" | "BLOCKED" | "MISSING" =
    "MISSING";
  let room: RoomCatalogItemDto | undefined;

  if (!resident || resident.orgId !== req.orgId) {
    blockers.push("Associated resident record could not be found.");
    return { isEligible: false, blockers, bedCurrentState, room };
  }

  if (caller && !canCallerAccessProperty(caller, resident.propertyId)) {
    blockers.push(
      "Active account is not authorized to manage checkout for this property.",
    );
  }

  const checkoutStatus =
    req.checkoutMetadata?.checkoutStatus ?? req.checkoutStatus;
  if (req.status === "PROCESSED" || checkoutStatus === "COMPLETED") {
    blockers.push("Checkout is already completed for this move-out request.");
  } else if (checkoutStatus === "CANCELLED") {
    blockers.push("This checkout process was cancelled prior to completion.");
  } else if (req.status !== "APPROVED") {
    blockers.push(
      `Move-out request must be Approved before checkout (current status: ${req.status}).`,
    );
  }

  if (resident.residentStatus === "MOVED_OUT") {
    blockers.push("Resident is already marked as Moved Out.");
  } else if (resident.residentStatus !== "NOTICE_PERIOD") {
    blockers.push(
      `Resident must be in NOTICE_PERIOD status before checkout (current status: ${resident.residentStatus}).`,
    );
  }

  if (
    !isValidCalendarIsoDate(req.expectedMoveOutDate) ||
    req.expectedMoveOutDate <= resident.moveInDate
  ) {
    blockers.push(
      `Approved move-out date must be a valid date after check-in (${resident.moveInDate}).`,
    );
  }

  if (!resident.assignedRoomId) {
    bedCurrentState = "MISSING";
    blockers.push("Resident has no assigned physical room in inventory.");
  } else {
    room = runtimeRooms.find(
      (r) =>
        r.orgId === resident.orgId &&
        r.id === resident.assignedRoomId &&
        r.propertyId === resident.propertyId,
    );
    if (!room) {
      bedCurrentState = "MISSING";
      blockers.push("Assigned physical room could not be found in Room Inventory.");
    } else if (resident.occupancyMode === "EXCLUSIVE_ROOM") {
      const occupiedBed = room.beds.find(
        (b) => b.state === "OCCUPIED" || b.state === "HELD",
      );
      bedCurrentState = occupiedBed
        ? occupiedBed.state
        : (room.beds[0]?.state ?? "MISSING");
      if (
        !occupiedBed &&
        req.status !== "PROCESSED" &&
        checkoutStatus !== "COMPLETED"
      ) {
        blockers.push(
          "Exclusive room beds are already released (Available); verify inventory before completing checkout.",
        );
      }
    } else {
      const bed = room.beds.find((b) => b.id === resident.assignedBedId);
      if (!bed) {
        bedCurrentState = "MISSING";
        blockers.push("Assigned bed record could not be found inside the room.");
      } else {
        bedCurrentState = bed.state;
        if (
          bed.state !== "OCCUPIED" &&
          bed.state !== "HELD" &&
          req.status !== "PROCESSED" &&
          checkoutStatus !== "COMPLETED"
        ) {
          blockers.push(
            `Assigned bed (${resident.assignedBedLabel ?? bed.bedCode}) is already ${bed.state} — cannot repeat bed release.`,
          );
        }
      }
    }
  }

  return {
    isEligible: blockers.length === 0,
    blockers,
    bedCurrentState,
    room,
  };
}

function buildCheckoutSummaryItem(
  req: ResidentMoveOutRequestDto,
  propertyName: string,
  caller?: VerifiedCallerContext,
): OwnerCheckoutSummaryItemDto {
  const resident = runtimeResidents.find(
    (r) =>
      r.orgId === req.orgId &&
      r.id === req.residentId &&
      r.propertyId === req.propertyId,
  );
  const meta = req.checkoutMetadata;
  const fallbackStatus: OwnerCheckoutStatus =
    req.status === "PROCESSED" ? "COMPLETED" : "AWAITING_CHECKOUT";
  const checkoutStatus: OwnerCheckoutStatus =
    meta?.checkoutStatus ?? req.checkoutStatus ?? fallbackStatus;
  const checklist = normalizeCheckoutChecklist(
    meta?.checklist ?? createEmptyCheckoutChecklist(),
  );
  const evaluation = evaluateMoveOutRequestCheckout(req, resident, caller);

  return {
    requestId: req.id,
    requestReference: req.requestReference,
    orgId: req.orgId,
    residentId: req.residentId,
    residentReference: req.residentReference,
    residentName: resident?.fullName ?? req.residentReference,
    propertyId: req.propertyId,
    propertyName,
    origin: resident?.origin ?? "MANUAL",
    assignedRoomId: resident?.assignedRoomId,
    assignedRoomNo: resident?.assignedRoomNo,
    assignedBedId: resident?.assignedBedId,
    assignedBedLabel: resident?.assignedBedLabel,
    occupancyMode: resident?.occupancyMode ?? "PER_BED",
    moveInDate: resident?.moveInDate ?? req.createdAtIso.slice(0, 10),
    approvedMoveOutDate: req.expectedMoveOutDate,
    actualCheckoutDate:
      meta?.actualCheckoutDate ??
      req.actualCheckoutDate ??
      resident?.actualMoveOutDate,
    currentResidentStatus: resident?.residentStatus ?? "ACTIVE",
    moveOutRequestStatus: req.status,
    checkoutStatus,
    checklist,
    checklistCompletedCount: countCheckoutChecklistCompleted(checklist),
    checklistTotalCount: 7,
    inspectionNote: meta?.inspectionNote,
    cancellationReason: meta?.cancellationReason,
    completedAtIso: meta?.completedAtIso ?? req.checkoutCompletedAtIso,
    completedBy: meta?.completedBy,
    cancelledAtIso: meta?.cancelledAtIso,
    financialSummary: buildCheckoutFinancialSummary(resident),
    isEligibleForCheckout: evaluation.isEligible,
    eligibilityBlockers: evaluation.blockers,
    bedCurrentState: evaluation.bedCurrentState,
    isDemoMock: true,
  };
}

function cloneData<T>(value: T): T {
  return structuredClone(value);
}

function buildSuccess<T>(
  data: T,
  extraMeta?: Record<string, unknown>,
): ApiResponse<T> {
  return {
    success: true,
    data: cloneData(data),
    meta: {
      source: "mock",
      timestamp: new Date().toISOString(),
      ...extraMeta,
    },
    requestId: generateRequestId("RES"),
  };
}

function addDaysIso(baseIso: string, days: number): string {
  const parts = baseIso.split("-").map(Number);
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days));
  return dt.toISOString().slice(0, 10);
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

function generateResidentRef(): string {
  const existingNums = runtimeResidents
    .map((r) => {
      const match = r.residentReference.match(/RES-\d{4}-(\d+)/);
      return match ? Number(match[1]) : 1000;
    })
    .filter((n) => !Number.isNaN(n));
  const nextNum = existingNums.length > 0 ? Math.max(...existingNums) + 1 : 1007;
  return `RES-2026-${nextNum}`;
}

function isResidentHoldingBed(status: OwnerResidentStatus): boolean {
  return status === "RESERVED" || status === "ACTIVE" || status === "NOTICE_PERIOD";
}

function releaseBedForManualResident(resident: OwnerResidentDto): void {
  if (!resident.assignedRoomId) return;
  const room = runtimeRooms.find(
    (r) =>
      r.orgId === resident.orgId &&
      r.id === resident.assignedRoomId &&
      r.propertyId === resident.propertyId,
  );
  if (!room) return;

  if (resident.occupancyMode === "EXCLUSIVE_ROOM") {
    for (const bed of room.beds) {
      if (bed.state === "OCCUPIED" || bed.state === "HELD") {
        bed.state = "AVAILABLE";
      }
    }
  } else if (resident.assignedBedId) {
    const bed = room.beds.find((b) => b.id === resident.assignedBedId);
    if (bed && (bed.state === "OCCUPIED" || bed.state === "HELD")) {
      bed.state = "AVAILABLE";
    }
  }

  recalculateRoomAvailableCount(room);
}

function applyBedStateForManualResident(
  resident: OwnerResidentDto,
  nextBedState: "AVAILABLE" | "HELD" | "OCCUPIED",
): void {
  if (!resident.assignedRoomId) return;
  const room = runtimeRooms.find(
    (r) =>
      r.orgId === resident.orgId &&
      r.id === resident.assignedRoomId &&
      r.propertyId === resident.propertyId,
  );
  if (!room) return;

  if (resident.occupancyMode === "EXCLUSIVE_ROOM") {
    for (const bed of room.beds) {
      if (bed.state !== "BLOCKED") {
        bed.state = nextBedState;
      }
    }
  } else if (resident.assignedBedId) {
    const bed = room.beds.find((b) => b.id === resident.assignedBedId);
    if (bed && bed.state !== "BLOCKED") {
      bed.state = nextBedState;
    }
  }

  recalculateRoomAvailableCount(room);
}

function validateManualRoomBedAllocation({
  orgId,
  propertyId,
  occupancyMode,
  assignedRoomId,
  assignedBedId,
  moveInDate,
  expectedMoveOutDate,
  excludeResidentId,
}: {
  orgId: string;
  propertyId: string;
  occupancyMode: "PER_BED" | "EXCLUSIVE_ROOM";
  assignedRoomId?: string;
  assignedBedId?: string;
  moveInDate: string;
  expectedMoveOutDate?: string;
  excludeResidentId?: string;
}):
  | {
      ok: true;
      room?: RoomCatalogItemDto;
      bed?: RoomCatalogItemDto["beds"][number];
      bedLabel?: string;
    }
  | {
      ok: false;
      status: SupportedHttpErrorStatus;
      message: string;
      fieldErrors: Record<string, string[]>;
    } {
  if (!assignedRoomId?.trim()) {
    return { ok: true };
  }

  const room = runtimeRooms.find(
    (r) => r.orgId === orgId && r.id === assignedRoomId && r.propertyId === propertyId,
  );
  if (!room) {
    return {
      ok: false,
      status: 400,
      message: "Selected room does not belong to the active property.",
      fieldErrors: {
        assignedRoomId: ["Select a physical room belonging to the active property."],
      },
    };
  }

  if (occupancyMode === "EXCLUSIVE_ROOM") {
    const blockedOrOccupiedBed = room.beds.find((b) => b.state !== "AVAILABLE");
    if (blockedOrOccupiedBed) {
      return {
        ok: false,
        status: 409,
        message: `${room.roomNo} has a ${blockedOrOccupiedBed.state.toLowerCase()} bed and cannot be assigned exclusively right now.`,
        fieldErrors: {
          assignedRoomId: [
            `${room.roomNo} is not completely available for exclusive room occupancy.`,
          ],
        },
      };
    }

    const bookingConflict = runtimeBookings.find(
      (b) =>
        b.orgId === orgId &&
        b.propertyId === propertyId &&
        (b.bookingStatus === "PENDING" ||
          b.bookingStatus === "CONFIRMED" ||
          b.bookingStatus === "CHECKED_IN") &&
        b.assignedRoomId === room.id &&
        datesOverlap(moveInDate, expectedMoveOutDate, b.moveInDate, b.expectedMoveOutDate),
    );
    if (bookingConflict) {
      return {
        ok: false,
        status: 409,
        message: `${room.roomNo} overlaps with active booking ${bookingConflict.bookingReference}.`,
        fieldErrors: {
          assignedRoomId: [`${room.roomNo} is already allocated to a booking.`],
        },
      };
    }

    const residentConflict = runtimeResidents.find(
      (r) =>
        r.id !== excludeResidentId &&
        r.orgId === orgId &&
        r.propertyId === propertyId &&
        isResidentHoldingBed(r.residentStatus) &&
        r.assignedRoomId === room.id &&
        datesOverlap(moveInDate, expectedMoveOutDate, r.moveInDate, r.expectedMoveOutDate),
    );
    if (residentConflict) {
      return {
        ok: false,
        status: 409,
        message: `${room.roomNo} is currently assigned to another resident record.`,
        fieldErrors: {
          assignedRoomId: [`${room.roomNo} is already allocated to an existing resident.`],
        },
      };
    }

    const primaryBed = room.beds[0];
    return {
      ok: true,
      room,
      bed: primaryBed,
      bedLabel: `Full Room (${room.beds.length} ${room.beds.length === 1 ? "bed" : "beds"})`,
    };
  }

  if (!assignedBedId?.trim()) {
    return {
      ok: false,
      status: 400,
      message: "Select an individual bed inside the chosen room.",
      fieldErrors: {
        assignedBedId: ["Select an available bed for per-bed sharing allocation."],
      },
    };
  }

  const bedIndex = room.beds.findIndex((b) => b.id === assignedBedId);
  const bed = bedIndex >= 0 ? room.beds[bedIndex] : undefined;
  if (!bed) {
    return {
      ok: false,
      status: 400,
      message: "Selected bed was not found inside the chosen room.",
      fieldErrors: {
        assignedBedId: ["Selected bed does not belong to the chosen physical room."],
      },
    };
  }

  if (bed.state !== "AVAILABLE") {
    return {
      ok: false,
      status: 409,
      message: `${room.roomNo} · Bed ${bedIndex + 1} (${bed.bedCode}) is currently ${bed.state.toLowerCase()} and cannot be assigned.`,
      fieldErrors: {
        assignedBedId: [
          `Bed ${bedIndex + 1} (${bed.bedCode}) is ${bed.state.toLowerCase()}. Choose an Available bed.`,
        ],
      },
    };
  }

  const bookingConflict = runtimeBookings.find(
    (b) =>
      b.orgId === orgId &&
      b.propertyId === propertyId &&
      (b.bookingStatus === "PENDING" ||
        b.bookingStatus === "CONFIRMED" ||
        b.bookingStatus === "CHECKED_IN") &&
      b.assignedRoomId === room.id &&
      (b.assignedBedId === bed.id || b.occupancyMode === "EXCLUSIVE_ROOM") &&
      datesOverlap(moveInDate, expectedMoveOutDate, b.moveInDate, b.expectedMoveOutDate),
  );
  if (bookingConflict) {
    return {
      ok: false,
      status: 409,
      message: `${room.roomNo} · Bed ${bedIndex + 1} overlaps with active booking ${bookingConflict.bookingReference}.`,
      fieldErrors: {
        assignedBedId: [
          `Bed ${bedIndex + 1} is held or occupied by booking ${bookingConflict.bookingReference}.`,
        ],
      },
    };
  }

  const residentConflict = runtimeResidents.find(
    (r) =>
      r.id !== excludeResidentId &&
      r.orgId === orgId &&
      r.propertyId === propertyId &&
      isResidentHoldingBed(r.residentStatus) &&
      r.assignedRoomId === room.id &&
      (r.assignedBedId === bed.id || r.occupancyMode === "EXCLUSIVE_ROOM") &&
      datesOverlap(moveInDate, expectedMoveOutDate, r.moveInDate, r.expectedMoveOutDate),
  );
  if (residentConflict) {
    return {
      ok: false,
      status: 409,
      message: `${room.roomNo} · Bed ${bedIndex + 1} is already assigned to resident ${residentConflict.residentReference}.`,
      fieldErrors: {
        assignedBedId: [
          `Bed ${bedIndex + 1} is currently allocated to resident ${residentConflict.residentReference}.`,
        ],
      },
    };
  }

  return {
    ok: true,
    room,
    bed,
    bedLabel: `Bed ${bedIndex + 1}`,
  };
}

export class MockResidentRepository implements IResidentRepository {
  async listOwnerResidents(
    params: OwnerResidentQueryParams,
  ): Promise<ApiResponse<OwnerResidentListResultDto>> {
    hydrateRuntimeStore();

    const access = requireOwnerOrStaffAccess({
      propertyId: params.propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const { caller, property } = access.data;
    const scopedResidents = runtimeResidents.filter(
      (r) => r.orgId === caller.orgId && r.propertyId === property.id,
    );

    const today = getTodayIsoDate();
    const horizonDate = addDaysIso(today, 45);

    const summary = {
      property,
      totalResidents: scopedResidents.length,
      activeCount: scopedResidents.filter(
        (r) => r.residentStatus === "ACTIVE" || r.residentStatus === "NOTICE_PERIOD",
      ).length,
      reservedCount: scopedResidents.filter((r) => r.residentStatus === "RESERVED").length,
      noticePeriodCount: scopedResidents.filter(
        (r) => r.residentStatus === "NOTICE_PERIOD",
      ).length,
      upcomingMoveInsCount: scopedResidents.filter(
        (r) => r.residentStatus === "RESERVED",
      ).length,
      upcomingMoveOutsCount: scopedResidents.filter(
        (r) =>
          r.residentStatus === "NOTICE_PERIOD" ||
          (r.residentStatus === "ACTIVE" &&
            Boolean(r.expectedMoveOutDate) &&
            r.expectedMoveOutDate! >= today &&
            r.expectedMoveOutDate! <= horizonDate),
      ).length,
      inactiveOrMovedOutCount: scopedResidents.filter(
        (r) =>
          r.residentStatus === "MOVED_OUT" ||
          r.residentStatus === "CANCELLED" ||
          r.residentStatus === "INACTIVE",
      ).length,
    };

    const linkedBookingIds = new Set(
      scopedResidents
        .map((r) => r.sourceBookingId)
        .filter((id): id is string => Boolean(id)),
    );

    const eligibleBookings = runtimeBookings
      .filter(
        (b) =>
          b.orgId === caller.orgId &&
          b.propertyId === property.id &&
          (b.bookingStatus === "CONFIRMED" || b.bookingStatus === "CHECKED_IN") &&
          !linkedBookingIds.has(b.id),
      )
      .sort((a, b) => a.moveInDate.localeCompare(b.moveInDate));

    let filtered = [...scopedResidents];

    const search = params.search?.trim().toLowerCase();
    if (search) {
      filtered = filtered.filter(
        (r) =>
          r.fullName.toLowerCase().includes(search) ||
          r.residentReference.toLowerCase().includes(search) ||
          r.phone.toLowerCase().includes(search) ||
          (r.sourceBookingReference?.toLowerCase().includes(search) ?? false) ||
          (r.assignedRoomNo?.toLowerCase().includes(search) ?? false),
      );
    }

    if (params.residentStatus && params.residentStatus !== "ALL") {
      filtered = filtered.filter((r) => r.residentStatus === params.residentStatus);
    }

    if (params.roomCategoryId && params.roomCategoryId !== "ALL") {
      filtered = filtered.filter((r) => r.roomCategoryId === params.roomCategoryId);
    }

    const moveInFrom = params.moveInFrom?.trim();
    if (moveInFrom && isValidCalendarIsoDate(moveInFrom)) {
      filtered = filtered.filter((r) => r.moveInDate >= moveInFrom);
    }

    const moveInTo = params.moveInTo?.trim();
    if (moveInTo && isValidCalendarIsoDate(moveInTo)) {
      filtered = filtered.filter((r) => r.moveInDate <= moveInTo);
    }

    const moveOutFrom = params.moveOutFrom?.trim();
    if (moveOutFrom && isValidCalendarIsoDate(moveOutFrom)) {
      filtered = filtered.filter(
        (r) => Boolean(r.expectedMoveOutDate) && r.expectedMoveOutDate! >= moveOutFrom,
      );
    }

    const moveOutTo = params.moveOutTo?.trim();
    if (moveOutTo && isValidCalendarIsoDate(moveOutTo)) {
      filtered = filtered.filter(
        (r) => Boolean(r.expectedMoveOutDate) && r.expectedMoveOutDate! <= moveOutTo,
      );
    }

    const sort = params.sort ?? "updated_desc";
    filtered.sort((a, b) => {
      if (sort === "movein_asc") return a.moveInDate.localeCompare(b.moveInDate);
      if (sort === "movein_desc") return b.moveInDate.localeCompare(a.moveInDate);
      if (sort === "moveout_asc") {
        const aOut = a.expectedMoveOutDate ?? "9999-12-31";
        const bOut = b.expectedMoveOutDate ?? "9999-12-31";
        return aOut.localeCompare(bOut);
      }
      if (sort === "name_asc") return a.fullName.localeCompare(b.fullName);
      return b.updatedAtIso.localeCompare(a.updatedAtIso);
    });

    const pageSize = Math.max(1, Math.min(24, params.pageSize ?? 4));
    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const currentPage = Math.max(1, Math.min(totalPages, params.page ?? 1));
    const startIdx = (currentPage - 1) * pageSize;
    const paginated = filtered.slice(startIdx, startIdx + pageSize);

    const roomCategories = getPropertyRoomCategoryOptions(property);

    return {
      success: true,
      data: cloneData({
        items: paginated,
        eligibleBookings,
        summary,
        roomCategories,
      }),
      meta: {
        source: "mock",
        timestamp: new Date().toISOString(),
        propertyId: property.id,
        pagination: {
          page: currentPage,
          pageSize,
          totalItems,
          totalPages,
          hasNextPage: currentPage < totalPages,
          hasPrevPage: currentPage > 1,
        },
      },
      requestId: generateRequestId("RES"),
    };
  }

  async getOwnerResidentById(
    propertyId: string,
    residentId: string,
  ): Promise<ApiResponse<OwnerResidentDto>> {
    hydrateRuntimeStore();

    const access = requireOwnerOrStaffAccess({
      propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const { caller, property } = access.data;
    const resident = runtimeResidents.find(
      (r) => r.orgId === caller.orgId && r.id === residentId,
    );
    if (!resident) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Resident record was not found for this property.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (resident.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message: "Cross-property resident access forbidden.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const enriched = cloneData(resident);
    if (enriched.sourceBookingId && !enriched.sourceInquiryReference) {
      const linkedBooking = runtimeBookings.find(
        (b) =>
          b.orgId === caller.orgId &&
          b.id === enriched.sourceBookingId &&
          b.propertyId === property.id,
      );
      if (linkedBooking?.sourceInquiryReference) {
        enriched.sourceInquiryReference = linkedBooking.sourceInquiryReference;
      }
    }

    return buildSuccess(enriched, { propertyId: property.id, orgId: caller.orgId });
  }

  async onboardResidentFromBooking(
    input: OnboardResidentFromBookingInput,
  ): Promise<ApiResponse<OwnerResidentDto>> {
    hydrateRuntimeStore();

    const access = requireOwnerOrStaffAccess({
      propertyId: input.propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const { caller, property } = access.data;
    const scopeKey = `${property.id}:onboard:${input.bookingId}`;
    if (input.idempotencyKey) {
      const cached = residentMutationIdempotency.get(
        caller,
        "onboardResidentFromBooking",
        scopeKey,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, {
          propertyId: property.id,
          orgId: caller.orgId,
          idempotentReplay: true,
        });
      }
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated resident onboarding save error. Your entered form fields are preserved — please retry.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const booking = runtimeBookings.find(
      (b) => b.orgId === caller.orgId && b.id === input.bookingId,
    );
    if (!booking) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Linked booking was not found for this property.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (booking.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message: "Cross-property resident onboarding is forbidden.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    if (
      booking.bookingStatus !== "CONFIRMED" &&
      booking.bookingStatus !== "CHECKED_IN"
    ) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Booking ${booking.bookingReference} is ${booking.bookingStatus} and cannot be onboarded. Only Confirmed or Checked-In bookings can create resident records.`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const duplicateResident = runtimeResidents.find(
      (r) =>
        r.orgId === caller.orgId &&
        r.sourceBookingId === booking.id &&
        r.propertyId === property.id,
    );
    if (duplicateResident) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Booking ${booking.bookingReference} has already been onboarded to resident ${duplicateResident.residentReference}. Duplicate resident records per booking are blocked.`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const fieldErrors: Record<string, string[]> = {};
    const fullName = input.fullName.trim();
    const phone = input.phone.trim();
    const email = input.email?.trim() || undefined;
    const emergencyName = input.emergencyContactName.trim();
    const emergencyPhone = input.emergencyContactPhone.trim();

    if (fullName.length < 2) {
      fieldErrors.fullName = ["Resident full name is required (at least 2 characters)."];
    }
    if (!indianPhoneSchema.safeParse(phone).success) {
      fieldErrors.phone = ["Enter a valid 10-digit Indian mobile number."];
    }
    if (email && !emailSchema.safeParse(email).success) {
      fieldErrors.email = ["Enter a valid email address."];
    }
    if (emergencyName.length < 2) {
      fieldErrors.emergencyContactName = [
        "Emergency contact name is required (at least 2 characters).",
      ];
    }
    if (!indianPhoneSchema.safeParse(emergencyPhone).success) {
      fieldErrors.emergencyContactPhone = [
        "Enter a valid 10-digit Indian mobile number for emergency contact.",
      ];
    } else if (emergencyPhone === phone) {
      fieldErrors.emergencyContactPhone = [
        "Emergency contact mobile should differ from the resident's number.",
      ];
    }

    const expectedMoveOutDate =
      input.expectedMoveOutDate?.trim() || booking.expectedMoveOutDate || undefined;
    if (expectedMoveOutDate) {
      if (!isValidCalendarIsoDate(expectedMoveOutDate)) {
        fieldErrors.expectedMoveOutDate = ["Enter a valid calendar date (YYYY-MM-DD)."];
      } else if (expectedMoveOutDate <= booking.moveInDate) {
        fieldErrors.expectedMoveOutDate = [
          "Expected move-out date must be strictly after move-in date.",
        ];
      }
    }

    if (input.dateOfBirth?.trim() && !isValidCalendarIsoDate(input.dateOfBirth.trim())) {
      fieldErrors.dateOfBirth = ["Enter a valid date of birth (YYYY-MM-DD)."];
    }

    if (Object.keys(fieldErrors).length > 0) {
      return {
        success: false,
        error: createApiErrorDetail(400, {
          message: "Please review the highlighted onboarding fields.",
          fieldErrors,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    // Strict lifecycle rule: Confirmed bookings become RESERVED (never ACTIVE before check-in).
    const initialStatus: OwnerResidentStatus =
      booking.bookingStatus === "CHECKED_IN" ? "ACTIVE" : "RESERVED";

    const nowIso = new Date().toISOString();
    const newResident: OwnerResidentDto = {
      id: `res_${Date.now().toString(36)}_${runtimeResidents.length + 1}`,
      residentReference: generateResidentRef(),
      orgId: caller.orgId,
      origin: "BOOKING",
      propertyId: property.id,
      propertyName: property.name,
      propertyCode: property.code,
      sourceBookingId: booking.id,
      sourceBookingReference: booking.bookingReference,
      sourceInquiryReference: booking.sourceInquiryReference,
      fullName,
      phone,
      email,
      dateOfBirth: input.dateOfBirth?.trim() || undefined,
      permanentAddress: input.permanentAddress?.trim() || undefined,
      emergencyContact: {
        name: emergencyName,
        phone: emergencyPhone,
        relation: input.emergencyContactRelation?.trim() || undefined,
      },
      roomCategoryId: booking.roomCategoryId,
      roomCategoryName: booking.roomCategoryName,
      occupancyMode: booking.occupancyMode,
      sharingLabel: booking.sharingLabel,
      assignedRoomId: booking.assignedRoomId,
      assignedRoomNo: booking.assignedRoomNo,
      assignedBedId: booking.assignedBedId,
      assignedBedLabel: booking.assignedBedLabel,
      assignedBedCode: booking.assignedBedCode,
      moveInDate: booking.moveInDate,
      expectedMoveOutDate,
      monthlyRent: booking.pricing.monthlyRent,
      securityDeposit: booking.pricing.securityDeposit,
      residentStatus: initialStatus,
      notes: input.notes?.trim() || booking.notes || undefined,
      activityLog: [
        {
          id: `res_act_${Date.now().toString(36)}_1`,
          timestampIso: nowIso,
          actorLabel: caller.actorLabel,
          action: `Onboarded from booking ${booking.bookingReference}`,
          toStatus: initialStatus,
          note:
            initialStatus === "RESERVED"
              ? "Resident status set to Reserved until booking check-in completes."
              : "Booking already Checked In; resident stay marked Active.",
        },
      ],
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      isDemoMock: true,
    };

    try {
      executeWithStoreRollback([snapshotArrayStore(runtimeResidents)], () => {
        runtimeResidents.unshift(newResident);
        persistRuntimeResidents();
      });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to save resident onboarding due to a persistence failure. No changes were committed.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    if (input.idempotencyKey) {
      residentMutationIdempotency.set(
        caller,
        "onboardResidentFromBooking",
        scopeKey,
        input.idempotencyKey,
        cloneData(newResident),
      );
    }

    return buildSuccess(newResident, { propertyId: property.id, orgId: caller.orgId });
  }

  async saveOwnerResident(
    input: SaveOwnerResidentInput,
  ): Promise<ApiResponse<OwnerResidentDto>> {
    hydrateRuntimeStore();

    const access = requireOwnerOrStaffAccess({
      propertyId: input.propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const { caller, property } = access.data;
    const scopeKey = `${property.id}:save:${input.id ?? "create"}`;
    if (input.idempotencyKey) {
      const cached = residentMutationIdempotency.get(
        caller,
        "saveOwnerResident",
        scopeKey,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, {
          propertyId: property.id,
          orgId: caller.orgId,
          idempotentReplay: true,
        });
      }
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated resident record save failure. Entered data has been preserved — please retry.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const fieldErrors: Record<string, string[]> = {};
    const fullName = input.fullName.trim();
    const phone = input.phone.trim();
    const email = input.email?.trim() || undefined;
    const emergencyName = input.emergencyContactName.trim();
    const emergencyPhone = input.emergencyContactPhone.trim();

    if (fullName.length < 2) {
      fieldErrors.fullName = ["Resident full name is required (at least 2 characters)."];
    }
    if (!indianPhoneSchema.safeParse(phone).success) {
      fieldErrors.phone = ["Enter a valid 10-digit Indian mobile number."];
    }
    if (email && !emailSchema.safeParse(email).success) {
      fieldErrors.email = ["Enter a valid email address."];
    }
    if (emergencyName.length < 2) {
      fieldErrors.emergencyContactName = [
        "Emergency contact name is required (at least 2 characters).",
      ];
    }
    if (!indianPhoneSchema.safeParse(emergencyPhone).success) {
      fieldErrors.emergencyContactPhone = [
        "Enter a valid 10-digit Indian mobile number for emergency contact.",
      ];
    } else if (emergencyPhone === phone) {
      fieldErrors.emergencyContactPhone = [
        "Emergency contact mobile should differ from the resident's number.",
      ];
    }
    if (input.dateOfBirth?.trim() && !isValidCalendarIsoDate(input.dateOfBirth.trim())) {
      fieldErrors.dateOfBirth = ["Enter a valid date of birth (YYYY-MM-DD)."];
    }

    if (input.id) {
      const existing = runtimeResidents.find(
        (r) => r.orgId === caller.orgId && r.id === input.id,
      );
      if (!existing) {
        return {
          success: false,
          error: createApiErrorDetail(404, {
            message: "Resident record was not found in this property.",
          }),
          requestId: generateRequestId("RES"),
        };
      }
      if (existing.propertyId !== property.id) {
        return {
          success: false,
          error: createApiErrorDetail(403, {
            message: "Cross-property resident edit forbidden.",
          }),
          requestId: generateRequestId("RES"),
        };
      }

      const expectedOut = input.expectedMoveOutDate?.trim() || undefined;
      if (expectedOut) {
        if (!isValidCalendarIsoDate(expectedOut)) {
          fieldErrors.expectedMoveOutDate = ["Enter a valid calendar date (YYYY-MM-DD)."];
        } else if (expectedOut <= existing.moveInDate) {
          fieldErrors.expectedMoveOutDate = [
            "Expected move-out date must be strictly after move-in date.",
          ];
        }
      }

      if (Object.keys(fieldErrors).length > 0) {
        return {
          success: false,
          error: createApiErrorDetail(400, {
            message: "Please resolve the highlighted resident fields.",
            fieldErrors,
          }),
          requestId: generateRequestId("RES"),
        };
      }

      const nowIso = new Date().toISOString();

      // Booking-linked residents preserve historical booking room, bed, dates, and pricing
      if (existing.origin === "BOOKING") {
        let updatedExisting: OwnerResidentDto | undefined;
        try {
          executeWithStoreRollback([snapshotArrayStore(runtimeResidents)], () => {
            const live = runtimeResidents.find(
              (r) => r.orgId === caller.orgId && r.id === existing.id,
            )!;
            live.fullName = fullName;
            live.phone = phone;
            live.email = email;
            live.dateOfBirth = input.dateOfBirth?.trim() || undefined;
            live.permanentAddress = input.permanentAddress?.trim() || undefined;
            live.emergencyContact = {
              name: emergencyName,
              phone: emergencyPhone,
              relation: input.emergencyContactRelation?.trim() || undefined,
            };
            if (
              live.residentStatus !== "MOVED_OUT" &&
              live.residentStatus !== "CANCELLED" &&
              live.residentStatus !== "INACTIVE"
            ) {
              live.expectedMoveOutDate = expectedOut;
            }
            live.notes = input.notes?.trim() || undefined;
            live.updatedAtIso = nowIso;
            live.activityLog.push({
              id: `res_act_${Date.now().toString(36)}_${live.activityLog.length + 1}`,
              timestampIso: nowIso,
              actorLabel: caller.actorLabel,
              action: "Resident profile details updated",
              note: "Historical booking allocation & financial terms remained locked.",
            });
            persistRuntimeResidents();
            updatedExisting = live;
          });
        } catch {
          return {
            success: false,
            error: createApiErrorDetail(500, {
              message:
                "Unable to save resident profile due to a persistence failure. No changes were committed.",
            }),
            requestId: generateRequestId("RES"),
          };
        }

        if (input.idempotencyKey && updatedExisting) {
          residentMutationIdempotency.set(
            caller,
            "saveOwnerResident",
            scopeKey,
            input.idempotencyKey,
            cloneData(updatedExisting),
          );
        }
        return buildSuccess(updatedExisting!, {
          propertyId: property.id,
          orgId: caller.orgId,
        });
      }

      // Manual resident update
      const roomCategories = getPropertyRoomCategoryOptions(property);
      const selectedCat =
        roomCategories.find((rc) => rc.id === input.roomCategoryId) ??
        roomCategories.find((rc) => rc.id === existing.roomCategoryId);
      if (!selectedCat) {
        return {
          success: false,
          error: createApiErrorDetail(400, {
            message: "Selected room category does not belong to this property.",
            fieldErrors: { roomCategoryId: ["Choose a valid room category."] },
          }),
          requestId: generateRequestId("RES"),
        };
      }

      const nextRoomId = input.assignedRoomId?.trim() || undefined;
      const nextBedId = input.assignedBedId?.trim() || undefined;
      const allocationChanged =
        nextRoomId !== existing.assignedRoomId ||
        nextBedId !== existing.assignedBedId;

      let allocationCheckResult:
        | ReturnType<typeof validateManualRoomBedAllocation>
        | undefined;
      if (allocationChanged && isResidentHoldingBed(existing.residentStatus)) {
        allocationCheckResult = validateManualRoomBedAllocation({
          orgId: caller.orgId,
          propertyId: property.id,
          occupancyMode: selectedCat.occupancyMode,
          assignedRoomId: nextRoomId,
          assignedBedId: nextBedId,
          moveInDate: existing.moveInDate,
          expectedMoveOutDate: expectedOut,
          excludeResidentId: existing.id,
        });
        if (!allocationCheckResult.ok) {
          return {
            success: false,
            error: createApiErrorDetail(allocationCheckResult.status, {
              message: allocationCheckResult.message,
              fieldErrors: allocationCheckResult.fieldErrors,
            }),
            requestId: generateRequestId("RES"),
          };
        }
      }

      let updatedManual: OwnerResidentDto | undefined;
      try {
        executeWithStoreRollback(
          [
            snapshotArrayStore(runtimeRooms),
            snapshotArrayStore(runtimeResidents),
          ],
          () => {
            const live = runtimeResidents.find(
              (r) => r.orgId === caller.orgId && r.id === existing.id,
            )!;
            let resolvedRoomNo = live.assignedRoomNo;
            let resolvedBedLabel = live.assignedBedLabel;
            let resolvedBedCode = live.assignedBedCode;

            if (allocationChanged && allocationCheckResult?.ok) {
              releaseBedForManualResident(live);
              live.assignedRoomId = allocationCheckResult.room?.id;
              live.assignedRoomNo = allocationCheckResult.room?.roomNo;
              live.assignedBedId = allocationCheckResult.bed?.id;
              live.assignedBedLabel = allocationCheckResult.bedLabel;
              live.assignedBedCode = allocationCheckResult.bed?.bedCode;
              resolvedRoomNo = live.assignedRoomNo;
              resolvedBedLabel = live.assignedBedLabel;
              resolvedBedCode = live.assignedBedCode;

              applyBedStateForManualResident(
                {
                  ...live,
                  occupancyMode: selectedCat.occupancyMode,
                },
                live.residentStatus === "RESERVED" ? "HELD" : "OCCUPIED",
              );
              persistRuntimeRooms();
            }

            live.fullName = fullName;
            live.phone = phone;
            live.email = email;
            live.dateOfBirth = input.dateOfBirth?.trim() || undefined;
            live.permanentAddress = input.permanentAddress?.trim() || undefined;
            live.emergencyContact = {
              name: emergencyName,
              phone: emergencyPhone,
              relation: input.emergencyContactRelation?.trim() || undefined,
            };
            live.roomCategoryId = selectedCat.id;
            live.roomCategoryName = selectedCat.name;
            live.occupancyMode = selectedCat.occupancyMode;
            live.sharingLabel = selectedCat.sharingLabel;
            live.assignedRoomNo = resolvedRoomNo;
            live.assignedBedLabel = resolvedBedLabel;
            live.assignedBedCode = resolvedBedCode;
            live.expectedMoveOutDate = expectedOut;
            if (Number.isFinite(input.monthlyRent) && input.monthlyRent > 0) {
              live.monthlyRent = Math.round(input.monthlyRent);
            }
            if (
              input.securityDeposit !== undefined &&
              Number.isFinite(input.securityDeposit) &&
              input.securityDeposit >= 0
            ) {
              live.securityDeposit = Math.round(input.securityDeposit);
            }
            live.notes = input.notes?.trim() || undefined;
            live.updatedAtIso = nowIso;
            live.activityLog.push({
              id: `res_act_${Date.now().toString(36)}_${live.activityLog.length + 1}`,
              timestampIso: nowIso,
              actorLabel: caller.actorLabel,
              action: allocationChanged
                ? "Resident details & room assignment updated"
                : "Resident details updated",
            });
            persistRuntimeResidents();
            updatedManual = live;
          },
        );
      } catch {
        return {
          success: false,
          error: createApiErrorDetail(500, {
            message:
              "Unable to update manual resident due to a persistence failure. Room and resident changes were rolled back.",
          }),
          requestId: generateRequestId("RES"),
        };
      }

      if (input.idempotencyKey && updatedManual) {
        residentMutationIdempotency.set(
          caller,
          "saveOwnerResident",
          scopeKey,
          input.idempotencyKey,
          cloneData(updatedManual),
        );
      }
      return buildSuccess(updatedManual!, {
        propertyId: property.id,
        orgId: caller.orgId,
      });
    }

    // Create new Manual Resident
    const roomCategories = getPropertyRoomCategoryOptions(property);
    const roomCategory = roomCategories.find((rc) => rc.id === input.roomCategoryId);
    if (!roomCategory) {
      fieldErrors.roomCategoryId = ["Select a valid room category for this property."];
    }

    const moveInDate = input.moveInDate.trim();
    if (!isValidCalendarIsoDate(moveInDate)) {
      fieldErrors.moveInDate = ["Enter a valid move-in date (YYYY-MM-DD)."];
    }

    const expectedMoveOutDate = input.expectedMoveOutDate?.trim() || undefined;
    if (expectedMoveOutDate) {
      if (!isValidCalendarIsoDate(expectedMoveOutDate)) {
        fieldErrors.expectedMoveOutDate = [
          "Enter a valid expected move-out date (YYYY-MM-DD).",
        ];
      } else if (isValidCalendarIsoDate(moveInDate) && expectedMoveOutDate <= moveInDate) {
        fieldErrors.expectedMoveOutDate = [
          "Expected move-out date must be strictly after move-in date.",
        ];
      }
    }

    if (!Number.isFinite(input.monthlyRent) || input.monthlyRent <= 0) {
      fieldErrors.monthlyRent = ["Monthly rent must be greater than ₹0."];
    }
    if (
      input.securityDeposit !== undefined &&
      (!Number.isFinite(input.securityDeposit) || input.securityDeposit < 0)
    ) {
      fieldErrors.securityDeposit = ["Security deposit cannot be negative."];
    }

    if (Object.keys(fieldErrors).length > 0 || !roomCategory) {
      return {
        success: false,
        error: createApiErrorDetail(400, {
          message: "Please fix the highlighted resident form fields.",
          fieldErrors,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const initialStatus: OwnerResidentStatus = input.initialStatus ?? "RESERVED";
    if (initialStatus === "ACTIVE" && !input.assignedRoomId?.trim()) {
      return {
        success: false,
        error: createApiErrorDetail(400, {
          message: "Active checked-in manual residents require an assigned room/bed.",
          fieldErrors: {
            assignedRoomId: [
              "Assign a physical room/bed when creating an Active resident, or save as Reserved first.",
            ],
          },
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const allocationCheck = validateManualRoomBedAllocation({
      orgId: caller.orgId,
      propertyId: property.id,
      occupancyMode: roomCategory.occupancyMode,
      assignedRoomId: input.assignedRoomId,
      assignedBedId: input.assignedBedId,
      moveInDate,
      expectedMoveOutDate,
    });
    if (!allocationCheck.ok) {
      return {
        success: false,
        error: createApiErrorDetail(allocationCheck.status, {
          message: allocationCheck.message,
          fieldErrors: allocationCheck.fieldErrors,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const nowIso = new Date().toISOString();
    const created: OwnerResidentDto = {
      id: `res_${Date.now().toString(36)}_${runtimeResidents.length + 1}`,
      residentReference: generateResidentRef(),
      orgId: caller.orgId,
      origin: "MANUAL",
      propertyId: property.id,
      propertyName: property.name,
      propertyCode: property.code,
      fullName,
      phone,
      email,
      dateOfBirth: input.dateOfBirth?.trim() || undefined,
      permanentAddress: input.permanentAddress?.trim() || undefined,
      emergencyContact: {
        name: emergencyName,
        phone: emergencyPhone,
        relation: input.emergencyContactRelation?.trim() || undefined,
      },
      roomCategoryId: roomCategory.id,
      roomCategoryName: roomCategory.name,
      occupancyMode: roomCategory.occupancyMode,
      sharingLabel: roomCategory.sharingLabel,
      assignedRoomId: allocationCheck.room?.id,
      assignedRoomNo: allocationCheck.room?.roomNo,
      assignedBedId: allocationCheck.bed?.id,
      assignedBedLabel: allocationCheck.bedLabel,
      assignedBedCode: allocationCheck.bed?.bedCode,
      moveInDate,
      expectedMoveOutDate,
      monthlyRent: Math.round(input.monthlyRent),
      securityDeposit:
        input.securityDeposit !== undefined ? Math.round(input.securityDeposit) : undefined,
      residentStatus: initialStatus,
      notes: input.notes?.trim() || undefined,
      activityLog: [
        {
          id: `res_act_${Date.now().toString(36)}_1`,
          timestampIso: nowIso,
          actorLabel: caller.actorLabel,
          action:
            initialStatus === "ACTIVE"
              ? "Manual resident check-in created"
              : "Manual pre-arrival resident record created",
          toStatus: initialStatus,
          note: allocationCheck.room
            ? `Allocated ${allocationCheck.room.roomNo}${allocationCheck.bedLabel ? ` · ${allocationCheck.bedLabel}` : ""}.`
            : "Unallocated pre-arrival manual entry.",
        },
      ],
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      isDemoMock: true,
    };

    try {
      executeWithStoreRollback(
        [
          snapshotArrayStore(runtimeRooms),
          snapshotArrayStore(runtimeResidents),
        ],
        () => {
          if (created.assignedRoomId) {
            applyBedStateForManualResident(
              created,
              initialStatus === "ACTIVE" ? "OCCUPIED" : "HELD",
            );
            persistRuntimeRooms();
          }

          runtimeResidents.unshift(created);
          persistRuntimeResidents();
        },
      );
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to save manual resident due to a persistence failure. Room allocation and resident changes were rolled back.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    if (input.idempotencyKey) {
      residentMutationIdempotency.set(
        caller,
        "saveOwnerResident",
        scopeKey,
        input.idempotencyKey,
        cloneData(created),
      );
    }

    return buildSuccess(created, { propertyId: property.id, orgId: caller.orgId });
  }

  async recordMoveOutNotice(
    input: RecordResidentNoticeInput,
  ): Promise<ApiResponse<OwnerResidentDto>> {
    hydrateRuntimeStore();

    const access = requireOwnerOrStaffAccess({
      propertyId: input.propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const { caller, property } = access.data;
    const scopeKey = `${property.id}:notice:${input.residentId}`;
    if (input.idempotencyKey) {
      const cached = residentMutationIdempotency.get(
        caller,
        "recordMoveOutNotice",
        scopeKey,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, {
          propertyId: property.id,
          orgId: caller.orgId,
          idempotentReplay: true,
        });
      }
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated notice save error. Your notice dates are preserved — please retry.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const resident = runtimeResidents.find(
      (r) => r.orgId === caller.orgId && r.id === input.residentId,
    );
    if (!resident) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Resident record was not found for this property.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (resident.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message: "Cross-property notice update forbidden.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const allowed = getAllowedResidentTransitions(resident.residentStatus);
    if (!allowed.includes("NOTICE_PERIOD")) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Move-out notice can only be recorded for Active residents (current status: ${resident.residentStatus}).`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const plannedOut = input.expectedMoveOutDate.trim();
    if (!isValidCalendarIsoDate(plannedOut)) {
      return {
        success: false,
        error: createApiErrorDetail(400, {
          message: "Enter a valid planned move-out date (YYYY-MM-DD).",
          fieldErrors: {
            expectedMoveOutDate: ["Enter a valid calendar date (YYYY-MM-DD)."],
          },
        }),
        requestId: generateRequestId("RES"),
      };
    }

    if (plannedOut <= resident.moveInDate) {
      return {
        success: false,
        error: createApiErrorDetail(400, {
          message: "Planned move-out date must be after the resident's move-in date.",
          fieldErrors: {
            expectedMoveOutDate: [
              `Planned move-out date must be after move-in date (${resident.moveInDate}).`,
            ],
          },
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const noticeDate = input.noticeDate?.trim() || getTodayIsoDate();
    if (!isValidCalendarIsoDate(noticeDate)) {
      return {
        success: false,
        error: createApiErrorDetail(400, {
          message: "Enter a valid notice date (YYYY-MM-DD).",
          fieldErrors: { noticeDate: ["Enter a valid calendar date (YYYY-MM-DD)."] },
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const nowIso = new Date().toISOString();
    const prevStatus = resident.residentStatus;
    let savedResident: OwnerResidentDto | undefined;
    try {
      executeWithStoreRollback([snapshotArrayStore(runtimeResidents)], () => {
        const live = runtimeResidents.find(
          (r) => r.orgId === caller.orgId && r.id === resident.id,
        )!;
        live.residentStatus = "NOTICE_PERIOD";
        live.expectedMoveOutDate = plannedOut;
        live.noticeDate = noticeDate;
        live.noticeReason = input.noticeReason?.trim() || undefined;
        live.updatedAtIso = nowIso;
        live.activityLog.push({
          id: `res_act_${Date.now().toString(36)}_${live.activityLog.length + 1}`,
          timestampIso: nowIso,
          actorLabel: caller.actorLabel,
          action: "Move-out notice recorded",
          fromStatus: prevStatus,
          toStatus: "NOTICE_PERIOD",
          note: `Planned move-out: ${plannedOut}. Assigned bed stays Occupied until check-out completion.`,
        });
        // CRITICAL INVARIANT: Recording notice NEVER releases a bed in runtimeRooms.
        persistRuntimeResidents();
        savedResident = live;
      });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to save move-out notice due to a persistence failure. Resident stay status remains unchanged.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    if (input.idempotencyKey && savedResident) {
      residentMutationIdempotency.set(
        caller,
        "recordMoveOutNotice",
        scopeKey,
        input.idempotencyKey,
        cloneData(savedResident),
      );
    }

    return buildSuccess(savedResident!, {
      propertyId: property.id,
      orgId: caller.orgId,
    });
  }

  async transitionResidentStatus(
    input: TransitionResidentStatusInput,
  ): Promise<ApiResponse<OwnerResidentDto>> {
    hydrateRuntimeStore();

    const access = requireOwnerOrStaffAccess({
      propertyId: input.propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const { caller, property } = access.data;
    const scopeKey = `${property.id}:status:${input.residentId}:${input.targetStatus}`;
    if (input.idempotencyKey) {
      const cached = residentMutationIdempotency.get(
        caller,
        "transitionResidentStatus",
        scopeKey,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, {
          propertyId: property.id,
          orgId: caller.orgId,
          idempotentReplay: true,
        });
      }
    }

    const resident = runtimeResidents.find(
      (r) => r.orgId === caller.orgId && r.id === input.residentId,
    );
    if (!resident) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Resident record was not found for this property.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (resident.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message: "Cross-property resident transition forbidden.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const currentStatus = resident.residentStatus;
    const allowed = getAllowedResidentTransitions(currentStatus);
    if (!allowed.includes(input.targetStatus)) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Cannot change resident status from ${currentStatus} to ${input.targetStatus}. Allowed next states: ${allowed.join(", ") || "None (final historical state)"}.`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    // If completing move-out for a booking-linked resident, execute through the Booking Checkout workflow!
    if (input.targetStatus === "MOVED_OUT" && resident.sourceBookingId) {
      const linkedBooking = runtimeBookings.find(
        (b) =>
          b.orgId === caller.orgId &&
          b.id === resident.sourceBookingId &&
          b.propertyId === property.id,
      );
      if (linkedBooking && linkedBooking.bookingStatus === "CHECKED_IN") {
        const bookingRepo = new MockBookingRepository();
        const checkoutResult = await bookingRepo.transitionBookingStatus({
          propertyId: property.id,
          bookingId: linkedBooking.id,
          targetStatus: "CHECKED_OUT",
          note:
            input.note?.trim() ||
            `Completed check-out from Resident profile (${resident.residentReference}).`,
          idempotencyKey: input.idempotencyKey
            ? `bk_co_${input.idempotencyKey}`
            : undefined,
        });
        if (!checkoutResult.success) {
          return {
            success: false,
            error: checkoutResult.error,
            requestId: generateRequestId("RES"),
          };
        }

        const refreshed = runtimeResidents.find(
          (r) => r.orgId === caller.orgId && r.id === resident.id,
        )!;
        if (input.idempotencyKey) {
          residentMutationIdempotency.set(
            caller,
            "transitionResidentStatus",
            scopeKey,
            input.idempotencyKey,
            cloneData(refreshed),
          );
        }
        return buildSuccess(refreshed, {
          propertyId: property.id,
          orgId: caller.orgId,
        });
      }
    }

    // For booking-linked RESERVED -> ACTIVE, verify linked booking is already CHECKED_IN (cannot bypass booking check-in)
    if (
      input.targetStatus === "ACTIVE" &&
      currentStatus === "RESERVED" &&
      resident.sourceBookingId
    ) {
      const linkedBooking = runtimeBookings.find(
        (b) =>
          b.orgId === caller.orgId &&
          b.id === resident.sourceBookingId &&
          b.propertyId === property.id,
      );
      if (linkedBooking && linkedBooking.bookingStatus === "CONFIRMED") {
        return {
          success: false,
          error: createApiErrorDetail(409, {
            message: `Booking ${linkedBooking.bookingReference} must be Checked In via Bookings before this booking-linked resident can become Active.`,
          }),
          requestId: generateRequestId("RES"),
        };
      }
    }

    if (
      input.targetStatus === "ACTIVE" &&
      currentStatus === "RESERVED" &&
      resident.origin === "MANUAL" &&
      !resident.assignedRoomId
    ) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message:
            "Assign a physical room and bed via Edit Resident before checking in this manual resident.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const nowIso = new Date().toISOString();
    const actionLabels: Record<OwnerResidentStatus, string> = {
      RESERVED: "Marked reserved",
      ACTIVE:
        currentStatus === "NOTICE_PERIOD"
          ? "Move-out notice withdrawn; stay returned to Active"
          : "Manual resident checked in",
      NOTICE_PERIOD: "Move-out notice recorded",
      MOVED_OUT: "Move-out completed",
      CANCELLED: "Pre-arrival resident cancelled",
      INACTIVE: "Resident record archived as Inactive",
    };

    let transitioned: OwnerResidentDto | undefined;
    try {
      executeWithStoreRollback(
        [
          snapshotArrayStore(runtimeRooms),
          snapshotArrayStore(runtimeResidents),
        ],
        () => {
          const live = runtimeResidents.find(
            (r) => r.orgId === caller.orgId && r.id === resident.id,
          )!;

          if (
            input.targetStatus === "MOVED_OUT" ||
            input.targetStatus === "CANCELLED"
          ) {
            if (live.origin === "MANUAL" && live.assignedRoomId) {
              releaseBedForManualResident(live);
              persistRuntimeRooms();
            }
            if (input.targetStatus === "MOVED_OUT") {
              live.actualMoveOutDate = getTodayIsoDate();
            }
          } else if (input.targetStatus === "ACTIVE" && currentStatus === "RESERVED") {
            if (live.origin === "MANUAL" && live.assignedRoomId) {
              applyBedStateForManualResident(live, "OCCUPIED");
              persistRuntimeRooms();
            }
          }

          live.residentStatus = input.targetStatus;
          live.updatedAtIso = nowIso;
          live.activityLog.push({
            id: `res_act_${Date.now().toString(36)}_${live.activityLog.length + 1}`,
            timestampIso: nowIso,
            actorLabel: caller.actorLabel,
            action: actionLabels[input.targetStatus],
            fromStatus: currentStatus,
            toStatus: input.targetStatus,
            note: input.note?.trim() || undefined,
          });

          persistRuntimeResidents();
          transitioned = live;
        },
      );
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to transition resident status due to a persistence failure. Room and resident state were rolled back cleanly.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    if (input.idempotencyKey && transitioned) {
      residentMutationIdempotency.set(
        caller,
        "transitionResidentStatus",
        scopeKey,
        input.idempotencyKey,
        cloneData(transitioned),
      );
    }

    return buildSuccess(transitioned!, {
      propertyId: property.id,
      orgId: caller.orgId,
    });
  }

  async listOwnerMoveOutRequests(
    propertyId: string,
    params?: {
      search?: string;
      status?: OwnerRequestReviewFilterStatus;
    },
  ): Promise<ApiResponse<OwnerMoveOutRequestListResultDto>> {
    hydrateRuntimeStore();
    const access = requireOwnerOrStaffAccess({
      propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }
    const { caller, property } = access.data;

    const toViewDto = (
      req: ResidentMoveOutRequestDto,
    ): OwnerResidentMoveOutRequestViewDto => {
      const resident = runtimeResidents.find(
        (r) =>
          r.orgId === caller.orgId &&
          r.id === req.residentId &&
          r.propertyId === property.id,
      );
      return {
        id: req.id,
        requestReference: req.requestReference,
        orgId: req.orgId,
        residentId: req.residentId,
        residentReference: req.residentReference,
        residentName: resident?.fullName ?? req.residentReference,
        propertyId: req.propertyId,
        propertyName: property.name,
        assignedRoomNo: resident?.assignedRoomNo,
        assignedBedLabel: resident?.assignedBedLabel,
        currentResidentStatus: resident?.residentStatus ?? "ACTIVE",
        expectedMoveOutDate: req.expectedMoveOutDate,
        reason: req.reason,
        status: req.status,
        createdAtIso: req.createdAtIso,
        reviewedAtIso: req.reviewedAtIso,
        reviewedBy: req.reviewedBy,
        ownerDecisionNote: req.ownerDecisionNote,
        isDemoMock: true,
      };
    };

    const scopedAll = runtimeResidentMoveOutRequests
      .filter((r) => r.orgId === caller.orgId && r.propertyId === property.id)
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso))
      .map(toViewDto);

    const pendingCount = scopedAll.filter(
      (r) => r.status === "PENDING_OWNER_REVIEW",
    ).length;
    const approvedCount = scopedAll.filter((r) => r.status === "APPROVED").length;
    const rejectedCount = scopedAll.filter((r) => r.status === "REJECTED").length;
    const withdrawnCount = scopedAll.filter(
      (r) => r.status === "WITHDRAWN" || r.status === "CANCELLED_BY_RESIDENT",
    ).length;

    let filtered = scopedAll;
    if (params?.status && params.status !== "ALL") {
      filtered = filtered.filter((r) => {
        if (params.status === "WITHDRAWN") {
          return r.status === "WITHDRAWN" || r.status === "CANCELLED_BY_RESIDENT";
        }
        return r.status === params.status;
      });
    }
    const q = params?.search?.trim().toLowerCase() ?? "";
    if (q) {
      filtered = filtered.filter(
        (r) =>
          r.requestReference.toLowerCase().includes(q) ||
          r.residentName.toLowerCase().includes(q) ||
          r.residentReference.toLowerCase().includes(q) ||
          (r.assignedRoomNo?.toLowerCase().includes(q) ?? false),
      );
    }

    return buildSuccess(
      {
        items: filtered,
        pendingCount,
        approvedCount,
        rejectedCount,
        withdrawnCount,
      },
      { propertyId: property.id, orgId: caller.orgId },
    );
  }

  async reviewMoveOutRequest(
    input: ReviewOwnerMoveOutRequestInput,
  ): Promise<ApiResponse<OwnerResidentMoveOutRequestViewDto>> {
    hydrateRuntimeStore();

    const access = requireOwnerOrStaffAccess({
      propertyId: input.propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const { caller, property } = access.data;
    const scopeKey = `${property.id}:mor_rev:${input.requestId}`;
    if (input.idempotencyKey) {
      const cached = moveOutReviewIdempotency.get(
        caller,
        "reviewMoveOutRequest",
        scopeKey,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, {
          propertyId: property.id,
          orgId: caller.orgId,
          idempotentReplay: true,
        });
      }
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated server error while recording move-out review decision. Request state was preserved — please retry.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const req = runtimeResidentMoveOutRequests.find(
      (r) => r.orgId === caller.orgId && r.id === input.requestId.trim(),
    );
    if (!req) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Move-out notice request was not found.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    if (req.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message:
            "Cross-property access forbidden: this request belongs to a different property.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    if (req.status !== "PENDING_OWNER_REVIEW") {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Only pending requests can be approved or rejected (current status: ${req.status}).`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    if (input.decision !== "APPROVED" && input.decision !== "REJECTED") {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Decision must be APPROVED or REJECTED.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const resident = runtimeResidents.find(
      (r) =>
        r.orgId === caller.orgId &&
        r.id === req.residentId &&
        r.propertyId === property.id,
    );
    if (!resident) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Associated resident record was not found.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    if (input.decision === "APPROVED" && resident.residentStatus === "ACTIVE") {
      const plannedOut = req.expectedMoveOutDate.trim();
      if (!isValidCalendarIsoDate(plannedOut) || plannedOut <= resident.moveInDate) {
        return {
          success: false,
          error: createApiErrorDetail(400, {
            message: "Planned move-out date must be a valid date after the resident's move-in date.",
          }),
          requestId: generateRequestId("RES"),
        };
      }
    }

    const nowIso = new Date().toISOString();
    const reviewerLabel = caller.actorLabel;
    const cleanNote = input.decisionNote?.trim() || undefined;
    let viewDto: OwnerResidentMoveOutRequestViewDto | undefined;

    try {
      executeWithStoreRollback(
        [
          snapshotArrayStore(runtimeResidents),
          snapshotArrayStore(runtimeResidentMoveOutRequests),
        ],
        () => {
          const liveReq = runtimeResidentMoveOutRequests.find(
            (r) => r.orgId === caller.orgId && r.id === req.id,
          )!;
          const liveRes = runtimeResidents.find(
            (r) =>
              r.orgId === caller.orgId &&
              r.id === resident.id &&
              r.propertyId === property.id,
          )!;

          if (input.decision === "APPROVED") {
            if (liveRes.residentStatus === "ACTIVE") {
              const prevStatus = liveRes.residentStatus;
              liveRes.residentStatus = "NOTICE_PERIOD";
              liveRes.expectedMoveOutDate = liveReq.expectedMoveOutDate.trim();
              liveRes.noticeDate = liveReq.createdAtIso.slice(0, 10);
              liveRes.noticeReason = liveReq.reason.trim() || undefined;
              liveRes.updatedAtIso = nowIso;
              liveRes.activityLog.push({
                id: `res_act_${Date.now().toString(36)}_${liveRes.activityLog.length + 1}`,
                timestampIso: nowIso,
                actorLabel: reviewerLabel,
                action: "Move-out notice recorded",
                fromStatus: prevStatus,
                toStatus: "NOTICE_PERIOD",
                note: `Planned move-out: ${liveReq.expectedMoveOutDate.trim()}. Assigned bed stays Occupied until check-out completion.`,
              });
            } else {
              liveRes.activityLog.push({
                id: `res_act_rev_${Date.now().toString(36)}`,
                timestampIso: nowIso,
                actorLabel: reviewerLabel,
                action: `Approved move-out notice request ${liveReq.requestReference}`,
                note: cleanNote,
              });
              liveRes.updatedAtIso = nowIso;
            }
          } else {
            liveRes.activityLog.push({
              id: `res_act_rev_${Date.now().toString(36)}`,
              timestampIso: nowIso,
              actorLabel: reviewerLabel,
              action: `Rejected move-out notice request ${liveReq.requestReference}`,
              note: cleanNote,
            });
            liveRes.updatedAtIso = nowIso;
          }

          liveReq.status = input.decision;
          liveReq.reviewedAtIso = nowIso;
          liveReq.reviewedBy = reviewerLabel;
          liveReq.ownerDecisionNote = cleanNote;
          if (input.decision === "APPROVED") {
            liveReq.checkoutStatus = "AWAITING_CHECKOUT";
            liveReq.checkoutMetadata = {
              checkoutStatus: "AWAITING_CHECKOUT",
              checklist: createEmptyCheckoutChecklist(),
            };
          }

          persistRuntimeResidentRequests();
          persistRuntimeResidents();

          viewDto = {
            id: liveReq.id,
            requestReference: liveReq.requestReference,
            orgId: liveReq.orgId,
            residentId: liveReq.residentId,
            residentReference: liveReq.residentReference,
            residentName: liveRes.fullName,
            propertyId: liveReq.propertyId,
            propertyName: property.name,
            assignedRoomNo: liveRes.assignedRoomNo,
            assignedBedLabel: liveRes.assignedBedLabel,
            currentResidentStatus: liveRes.residentStatus,
            expectedMoveOutDate: liveReq.expectedMoveOutDate,
            reason: liveReq.reason,
            status: liveReq.status,
            createdAtIso: liveReq.createdAtIso,
            reviewedAtIso: liveReq.reviewedAtIso,
            reviewedBy: liveReq.reviewedBy,
            ownerDecisionNote: liveReq.ownerDecisionNote,
            isDemoMock: true,
          };
        },
      );
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to save move-out review decision due to a persistence failure. Resident and request states were rolled back.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    if (input.idempotencyKey && viewDto) {
      moveOutReviewIdempotency.set(
        caller,
        "reviewMoveOutRequest",
        scopeKey,
        input.idempotencyKey,
        cloneData(viewDto),
      );
    }

    return buildSuccess(viewDto!, {
      propertyId: property.id,
      orgId: caller.orgId,
    });
  }

  async listOwnerCheckouts(
    propertyId: string,
    params?: {
      search?: string;
      status?: OwnerCheckoutFilterStatus;
    },
  ): Promise<ApiResponse<OwnerCheckoutListResultDto>> {
    hydrateRuntimeStore();
    const access = requireOwnerOrStaffAccess({
      propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }
    const { caller, property } = access.data;

    const checkoutRequests = runtimeResidentMoveOutRequests
      .filter(
        (r) =>
          r.orgId === caller.orgId &&
          r.propertyId === property.id &&
          (r.status === "APPROVED" ||
            r.status === "PROCESSED" ||
            Boolean(r.checkoutMetadata)),
      )
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso))
      .map((req) => buildCheckoutSummaryItem(req, property.name, caller));

    const awaitingCount = checkoutRequests.filter(
      (c) => c.checkoutStatus === "AWAITING_CHECKOUT",
    ).length;
    const inProgressCount = checkoutRequests.filter(
      (c) => c.checkoutStatus === "CHECKOUT_IN_PROGRESS",
    ).length;
    const completedCount = checkoutRequests.filter(
      (c) => c.checkoutStatus === "COMPLETED",
    ).length;
    const cancelledCount = checkoutRequests.filter(
      (c) => c.checkoutStatus === "CANCELLED",
    ).length;

    let filtered = checkoutRequests;
    if (params?.status && params.status !== "ALL") {
      filtered = filtered.filter((c) => c.checkoutStatus === params.status);
    }
    const q = params?.search?.trim().toLowerCase() ?? "";
    if (q) {
      filtered = filtered.filter(
        (c) =>
          c.requestReference.toLowerCase().includes(q) ||
          c.residentName.toLowerCase().includes(q) ||
          c.residentReference.toLowerCase().includes(q) ||
          (c.assignedRoomNo?.toLowerCase().includes(q) ?? false),
      );
    }

    return buildSuccess(
      {
        items: filtered,
        awaitingCount,
        inProgressCount,
        completedCount,
        cancelledCount,
      },
      { propertyId },
    );
  }

  async getResidentCheckoutDetail(
    propertyId: string,
    requestId: string,
  ): Promise<ApiResponse<OwnerCheckoutSummaryItemDto>> {
    hydrateRuntimeStore();
    const access = requireOwnerOrStaffAccess({
      propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }
    const { caller, property } = access.data;

    const req = runtimeResidentMoveOutRequests.find(
      (r) => r.orgId === caller.orgId && r.id === requestId.trim(),
    );
    if (!req) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Move-out checkout record was not found.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (req.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message:
            "Cross-property access forbidden: this checkout belongs to another property.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    return buildSuccess(buildCheckoutSummaryItem(req, property.name, caller), {
      propertyId: property.id,
      orgId: caller.orgId,
    });
  }

  async checkResidentCheckoutEligibility(
    propertyId: string,
    residentId: string,
  ): Promise<ApiResponse<OwnerCheckoutEligibilityDto>> {
    hydrateRuntimeStore();
    const access = requireOwnerOrStaffAccess({
      propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }
    const { caller, property } = access.data;

    const resident = runtimeResidents.find(
      (r) => r.orgId === caller.orgId && r.id === residentId.trim(),
    );
    if (!resident) {
      return {
        success: false,
        error: createApiErrorDetail(404, { message: "Resident not found." }),
        requestId: generateRequestId("RES"),
      };
    }
    if (resident.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message: "Cross-property resident access forbidden.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const matchingReqs = runtimeResidentMoveOutRequests
      .filter(
        (r) =>
          r.orgId === caller.orgId &&
          r.residentId === resident.id &&
          r.propertyId === property.id,
      )
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

    const approvedReq = matchingReqs.find((r) => r.status === "APPROVED");
    const latestReq = approvedReq ?? matchingReqs[0];

    if (!latestReq) {
      return buildSuccess(
        {
          eligible: false,
          residentId: resident.id,
          residentReference: resident.residentReference,
          residentStatus: resident.residentStatus,
          roomAllocationValid: Boolean(resident.assignedRoomId),
          blockers: [
            "No move-out notice request found for this resident. Resident must submit a notice request and receive Owner approval before checkout.",
          ],
        },
        { propertyId: property.id, orgId: caller.orgId },
      );
    }

    const evaluation = evaluateMoveOutRequestCheckout(latestReq, resident, caller);
    return buildSuccess(
      {
        eligible: evaluation.isEligible,
        residentId: resident.id,
        residentReference: resident.residentReference,
        residentStatus: resident.residentStatus,
        requestId: latestReq.id,
        requestReference: latestReq.requestReference,
        requestStatus: latestReq.status,
        approvedMoveOutDate: latestReq.expectedMoveOutDate,
        roomAllocationValid: evaluation.bedCurrentState !== "MISSING",
        blockers: evaluation.blockers,
      },
      { propertyId: property.id, orgId: caller.orgId },
    );
  }

  async initiateOrSaveCheckoutChecklist(
    input: SaveOwnerCheckoutProgressInput,
  ): Promise<ApiResponse<OwnerCheckoutSummaryItemDto>> {
    hydrateRuntimeStore();

    const access = requireOwnerOrStaffAccess({
      propertyId: input.propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }
    const { caller, property } = access.data;

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated error saving checkout inspection checklist. Existing progress remains intact.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const req = runtimeResidentMoveOutRequests.find(
      (r) => r.orgId === caller.orgId && r.id === input.requestId.trim(),
    );
    if (!req) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Move-out request could not be found.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (req.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message: "Cross-property access forbidden.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const resident = runtimeResidents.find(
      (r) =>
        r.orgId === caller.orgId &&
        r.id === req.residentId &&
        r.propertyId === property.id,
    );
    const evaluation = evaluateMoveOutRequestCheckout(req, resident, caller);
    if (!evaluation.isEligible || !resident) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message:
            evaluation.blockers[0] ??
            "Resident is not eligible to start or update checkout.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const cleanActualDate = input.actualCheckoutDate?.trim() || undefined;
    if (cleanActualDate) {
      if (!isValidCalendarIsoDate(cleanActualDate)) {
        return {
          success: false,
          error: createApiErrorDetail(422, {
            message: "Provide a valid checkout date (YYYY-MM-DD).",
            fieldErrors: {
              actualCheckoutDate: ["Enter a valid calendar date (YYYY-MM-DD)."],
            },
          }),
          requestId: generateRequestId("RES"),
        };
      }
      if (cleanActualDate < resident.moveInDate) {
        return {
          success: false,
          error: createApiErrorDetail(422, {
            message: `Checkout date cannot be earlier than move-in date (${resident.moveInDate}).`,
            fieldErrors: {
              actualCheckoutDate: [
                `Must be on or after move-in date (${resident.moveInDate}).`,
              ],
            },
          }),
          requestId: generateRequestId("RES"),
        };
      }
    }

    const nowIso = new Date().toISOString();
    const wasAwaiting =
      !req.checkoutMetadata ||
      req.checkoutMetadata.checkoutStatus === "AWAITING_CHECKOUT";

    const nextChecklist = normalizeCheckoutChecklist(input.checklist);
    const prevMeta = req.checkoutMetadata;
    const nextMeta: OwnerMoveOutCheckoutMetadataDto = {
      checkoutStatus: "CHECKOUT_IN_PROGRESS",
      checklist: nextChecklist,
      inspectionNote: input.inspectionNote?.trim() || undefined,
      actualCheckoutDate: cleanActualDate ?? prevMeta?.actualCheckoutDate,
      initiatedAtIso: prevMeta?.initiatedAtIso ?? nowIso,
    };

    let summaryDto: OwnerCheckoutSummaryItemDto | undefined;
    try {
      executeWithStoreRollback(
        [
          snapshotArrayStore(runtimeResidents),
          snapshotArrayStore(runtimeResidentMoveOutRequests),
        ],
        () => {
          const liveReq = runtimeResidentMoveOutRequests.find(
            (r) => r.orgId === caller.orgId && r.id === req.id,
          )!;
          const liveRes = runtimeResidents.find(
            (r) => r.orgId === caller.orgId && r.id === resident.id,
          )!;

          liveReq.checkoutStatus = "CHECKOUT_IN_PROGRESS";
          liveReq.checkoutMetadata = nextMeta;

          if (wasAwaiting) {
            liveRes.activityLog.push({
              id: `res_act_co_init_${Date.now().toString(36)}`,
              timestampIso: nowIso,
              actorLabel: caller.actorLabel,
              action: `Initiated checkout checklist for ${liveReq.requestReference}`,
              note: "Resident stays in NOTICE_PERIOD and bed remains Occupied until completion.",
            });
            liveRes.updatedAtIso = nowIso;
            persistRuntimeResidents();
          }

          persistRuntimeResidentRequests();
          summaryDto = buildCheckoutSummaryItem(liveReq, property.name, caller);
        },
      );
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to save checkout checklist progress due to a persistence failure. Progress was rolled back.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    return buildSuccess(summaryDto!, {
      propertyId: property.id,
      orgId: caller.orgId,
    });
  }

  async completeResidentCheckout(
    input: CompleteOwnerCheckoutInput,
  ): Promise<ApiResponse<OwnerCheckoutSummaryItemDto>> {
    hydrateRuntimeStore();

    const access = requireOwnerOrStaffAccess({
      propertyId: input.propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }
    const { caller, property } = access.data;
    const scopeKey = `${property.id}:checkout:${input.requestId}`;

    if (input.idempotencyKey) {
      const cached = checkoutMutationIdempotency.get(
        caller,
        "completeResidentCheckout",
        scopeKey,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, {
          propertyId: property.id,
          orgId: caller.orgId,
          idempotentReplay: true,
        });
      }
    }

    const req = runtimeResidentMoveOutRequests.find(
      (r) => r.orgId === caller.orgId && r.id === input.requestId.trim(),
    );
    if (!req) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Move-out request could not be found.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (req.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message:
            "Cross-property access forbidden: cannot check out a resident in another property.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const resident = runtimeResidents.find(
      (r) =>
        r.orgId === caller.orgId &&
        r.id === req.residentId &&
        r.propertyId === property.id,
    );
    const evaluation = evaluateMoveOutRequestCheckout(req, resident, caller);
    if (!evaluation.isEligible || !resident || !evaluation.room) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message:
            evaluation.blockers[0] ??
            "Resident is not eligible for checkout completion.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const cleanActualDate =
      input.actualCheckoutDate?.trim() || getTodayIsoDate();
    if (!isValidCalendarIsoDate(cleanActualDate)) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Provide a valid actual checkout date (YYYY-MM-DD).",
          fieldErrors: {
            actualCheckoutDate: ["Enter a valid calendar date (YYYY-MM-DD)."],
          },
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (cleanActualDate < resident.moveInDate) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: `Actual checkout date cannot precede resident move-in date (${resident.moveInDate}).`,
          fieldErrors: {
            actualCheckoutDate: [
              `Must be on or after move-in date (${resident.moveInDate}).`,
            ],
          },
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const normalizedChecklist = normalizeCheckoutChecklist(input.checklist);
    const missingItems = findIncompleteCheckoutChecklistLabels(
      normalizedChecklist,
    );
    if (missingItems.length > 0) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: `Complete all 7 mandatory checkout checklist items before finalizing (${missingItems.length} remaining: ${missingItems[0]}).`,
          fieldErrors: {
            checklist: missingItems,
          },
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const room = evaluation.room;
    const linkedBooking = resident.sourceBookingId
      ? runtimeBookings.find(
          (b) =>
            b.orgId === caller.orgId &&
            b.id === resident.sourceBookingId &&
            b.propertyId === resident.propertyId,
        )
      : undefined;

    const nowIso = new Date().toISOString();
    const reviewerLabel = caller.actorLabel;
    const cleanNote = input.inspectionNote?.trim() || undefined;
    let resultDto: OwnerCheckoutSummaryItemDto | undefined;

    try {
      executeWithStoreRollback(
        [
          snapshotArrayStore(runtimeRooms),
          snapshotArrayStore(runtimeBookings),
          snapshotArrayStore(runtimeResidents),
          snapshotArrayStore(runtimeResidentMoveOutRequests),
        ],
        () => {
          const liveRes = runtimeResidents.find(
            (r) => r.orgId === caller.orgId && r.id === resident.id,
          )!;
          const liveRoom = runtimeRooms.find(
            (rm) => rm.orgId === caller.orgId && rm.id === room.id,
          )!;
          const liveReq = runtimeResidentMoveOutRequests.find(
            (r) => r.orgId === caller.orgId && r.id === req.id,
          )!;
          const liveBooking = linkedBooking
            ? runtimeBookings.find(
                (b) => b.orgId === caller.orgId && b.id === linkedBooking.id,
              )
            : undefined;

          // Step 1: Transition resident to MOVED_OUT with audit log
          const prevResidentStatus = liveRes.residentStatus;
          liveRes.residentStatus = "MOVED_OUT";
          liveRes.actualMoveOutDate = cleanActualDate;
          liveRes.updatedAtIso = nowIso;
          liveRes.activityLog.push({
            id: `res_act_co_${Date.now().toString(36)}`,
            timestampIso: nowIso,
            actorLabel: reviewerLabel,
            action: `Checkout completed (${liveReq.requestReference})`,
            fromStatus: prevResidentStatus,
            toStatus: "MOVED_OUT",
            note: [
              `Actual checkout: ${cleanActualDate}`,
              `Room condition: ${normalizedChecklist.roomConditionGrade}`,
              cleanNote,
            ]
              .filter(Boolean)
              .join(" · "),
          });

          // Simulated persistence failure mid-transaction tests atomicity & full rollback
          if (input.simulateFailure) {
            throw new Error(
              "Simulated atomic checkout failure mid-transaction.",
            );
          }

          // Step 2: Release assigned bed(s) in Room Inventory atomically
          if (liveRes.occupancyMode === "EXCLUSIVE_ROOM") {
            let releasedAny = false;
            for (const bed of liveRoom.beds) {
              if (bed.state === "OCCUPIED" || bed.state === "HELD") {
                bed.state = "AVAILABLE";
                releasedAny = true;
              }
            }
            if (!releasedAny) {
              throw new Error("Exclusive room bed release conflict detected.");
            }
          } else {
            const bed = liveRoom.beds.find((b) => b.id === liveRes.assignedBedId);
            if (!bed || (bed.state !== "OCCUPIED" && bed.state !== "HELD")) {
              throw new Error("Target bed is unavailable for release.");
            }
            bed.state = "AVAILABLE";
          }
          recalculateRoomAvailableCount(liveRoom);

          // Step 3: Sync linked booking to CHECKED_OUT if still CHECKED_IN (preserving history)
          if (liveBooking && liveBooking.bookingStatus === "CHECKED_IN") {
            const prevBookingStatus = liveBooking.bookingStatus;
            liveBooking.bookingStatus = "CHECKED_OUT";
            liveBooking.updatedAtIso = nowIso;
            liveBooking.activityLog.push({
              id: `act_co_${Date.now().toString(36)}`,
              timestampIso: nowIso,
              actorLabel: reviewerLabel,
              action: "Guest checked out",
              fromStatus: prevBookingStatus,
              toStatus: "CHECKED_OUT",
              note: `Synchronized from resident checkout ${liveReq.requestReference} (${cleanActualDate}).`,
            });
          }

          // Step 4: Mark move-out request PROCESSED with full audit metadata
          liveReq.status = "PROCESSED";
          liveReq.checkoutStatus = "COMPLETED";
          liveReq.actualCheckoutDate = cleanActualDate;
          liveReq.checkoutCompletedAtIso = nowIso;
          liveReq.checkoutMetadata = {
            checkoutStatus: "COMPLETED",
            checklist: normalizedChecklist,
            inspectionNote: cleanNote,
            actualCheckoutDate: cleanActualDate,
            initiatedAtIso: liveReq.checkoutMetadata?.initiatedAtIso ?? nowIso,
            completedAtIso: nowIso,
            completedBy: reviewerLabel,
          };

          // Commit all runtime stores together (zero finance/payment creation!)
          persistRuntimeRooms();
          persistRuntimeBookings();
          persistRuntimeResidents();
          persistRuntimeResidentRequests();

          resultDto = buildCheckoutSummaryItem(liveReq, property.name, caller);
        },
      );
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Checkout could not be completed and was rolled back atomically. Resident stay and bed occupancy remain unchanged — please retry.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    if (input.idempotencyKey && resultDto) {
      checkoutMutationIdempotency.set(
        caller,
        "completeResidentCheckout",
        scopeKey,
        input.idempotencyKey,
        cloneData(resultDto),
      );
    }

    return buildSuccess(resultDto!, {
      propertyId: property.id,
      orgId: caller.orgId,
    });
  }

  async cancelResidentCheckout(
    input: CancelOwnerCheckoutInput,
  ): Promise<ApiResponse<OwnerCheckoutSummaryItemDto>> {
    hydrateRuntimeStore();

    const access = requireOwnerOrStaffAccess({
      propertyId: input.propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }
    const { caller, property } = access.data;

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Simulated server error cancelling checkout. Current checkout state was preserved — please retry.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const req = runtimeResidentMoveOutRequests.find(
      (r) => r.orgId === caller.orgId && r.id === input.requestId.trim(),
    );
    if (!req) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Move-out checkout record could not be found.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (req.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message: "Cross-property checkout cancellation forbidden.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const resident = runtimeResidents.find(
      (r) =>
        r.orgId === caller.orgId &&
        r.id === req.residentId &&
        r.propertyId === property.id,
    );
    if (
      req.status === "PROCESSED" ||
      req.checkoutMetadata?.checkoutStatus === "COMPLETED" ||
      req.checkoutStatus === "COMPLETED" ||
      resident?.residentStatus === "MOVED_OUT"
    ) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message:
            "Completed checkouts cannot be cancelled or automatically reversed.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    if (
      req.checkoutMetadata?.checkoutStatus === "CANCELLED" ||
      req.checkoutStatus === "CANCELLED"
    ) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: "This checkout process has already been cancelled.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    if (req.status !== "APPROVED") {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Only an approved checkout workflow prior to completion can be cancelled (current request status: ${req.status}).`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const nowIso = new Date().toISOString();
    const reviewerLabel = caller.actorLabel;
    const reason = input.cancellationReason?.trim() || "Cancelled by Owner prior to completion.";
    let cancelledDto: OwnerCheckoutSummaryItemDto | undefined;

    try {
      executeWithStoreRollback(
        [
          snapshotArrayStore(runtimeResidents),
          snapshotArrayStore(runtimeResidentMoveOutRequests),
        ],
        () => {
          const liveReq = runtimeResidentMoveOutRequests.find(
            (r) => r.orgId === caller.orgId && r.id === req.id,
          )!;
          const liveRes = resident
            ? runtimeResidents.find(
                (r) => r.orgId === caller.orgId && r.id === resident.id,
              )
            : undefined;

          const prevMeta = liveReq.checkoutMetadata;
          liveReq.checkoutStatus = "CANCELLED";
          liveReq.checkoutMetadata = {
            checkoutStatus: "CANCELLED",
            checklist: normalizeCheckoutChecklist(
              prevMeta?.checklist ?? createEmptyCheckoutChecklist(),
            ),
            inspectionNote: prevMeta?.inspectionNote,
            actualCheckoutDate: prevMeta?.actualCheckoutDate,
            initiatedAtIso: prevMeta?.initiatedAtIso,
            cancelledAtIso: nowIso,
            cancelledBy: reviewerLabel,
            cancellationReason: reason,
          };

          if (liveRes) {
            liveRes.activityLog.push({
              id: `res_act_co_can_${Date.now().toString(36)}`,
              timestampIso: nowIso,
              actorLabel: reviewerLabel,
              action: `Cancelled move-out checkout workflow (${liveReq.requestReference})`,
              note: `${reason} Resident status (${liveRes.residentStatus}) and occupied bed remain unchanged.`,
            });
            liveRes.updatedAtIso = nowIso;
            persistRuntimeResidents();
          }

          persistRuntimeResidentRequests();
          cancelledDto = buildCheckoutSummaryItem(liveReq, property.name, caller);
        },
      );
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to cancel checkout due to a persistence failure. Checkout state was rolled back.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    return buildSuccess(cancelledDto!, {
      propertyId: property.id,
      orgId: caller.orgId,
    });
  }

  async listOwnerOnboarding(
    propertyId: string,
    params?: {
      search?: string;
      status?: OwnerOnboardingFilterStatus;
    },
  ): Promise<ApiResponse<OwnerOnboardingListResultDto>> {
    hydrateRuntimeStore();
    const access = requireOwnerOrStaffAccess({
      propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const { caller, property } = access.data;
    const scopedBookings = runtimeBookings
      .filter(
        (b) =>
          b.orgId === caller.orgId &&
          b.propertyId === property.id &&
          (b.bookingStatus === "CONFIRMED" ||
            b.bookingStatus === "CHECKED_IN" ||
            b.bookingStatus === "PENDING" ||
            b.bookingStatus === "CANCELLED" ||
            b.bookingStatus === "REJECTED"),
      )
      .sort((a, b) => a.moveInDate.localeCompare(b.moveInDate));

    const allItems = scopedBookings.map((b) =>
      buildOnboardingSummaryItem(b, property.name, caller),
    );

    const awaitingCount = allItems.filter(
      (i) => i.overallStatus === "AWAITING_ONBOARDING",
    ).length;
    const documentsPendingCount = allItems.filter(
      (i) => i.overallStatus === "DOCUMENTS_PENDING",
    ).length;
    const paymentReviewCount = allItems.filter(
      (i) => i.overallStatus === "PAYMENT_REVIEW",
    ).length;
    const readyForCheckInCount = allItems.filter(
      (i) => i.overallStatus === "READY_FOR_CHECKIN",
    ).length;
    const checkedInCount = allItems.filter(
      (i) => i.overallStatus === "CHECKED_IN",
    ).length;
    const blockedCount = allItems.filter(
      (i) => i.overallStatus === "BLOCKED",
    ).length;

    let filtered = allItems;
    if (params?.status && params.status !== "ALL") {
      filtered = filtered.filter((i) => i.overallStatus === params.status);
    }
    const q = params?.search?.trim().toLowerCase() ?? "";
    if (q) {
      filtered = filtered.filter(
        (i) =>
          i.residentName.toLowerCase().includes(q) ||
          i.bookingReference.toLowerCase().includes(q) ||
          i.onboardingReference.toLowerCase().includes(q) ||
          (i.residentReference?.toLowerCase().includes(q) ?? false) ||
          (i.assignedRoomNo?.toLowerCase().includes(q) ?? false) ||
          (i.assignedBedLabel?.toLowerCase().includes(q) ?? false),
      );
    }

    return buildSuccess(
      {
        items: filtered,
        awaitingCount,
        documentsPendingCount,
        paymentReviewCount,
        readyForCheckInCount,
        checkedInCount,
        blockedCount,
      },
      { propertyId: property.id, orgId: caller.orgId },
    );
  }

  async getOnboardingDetail(
    propertyId: string,
    bookingId: string,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>> {
    hydrateRuntimeStore();
    const access = requireOwnerOrStaffAccess({
      propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const { caller, property } = access.data;
    const booking = runtimeBookings.find(
      (b) => b.orgId === caller.orgId && b.id === bookingId.trim(),
    );
    if (!booking) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Booking onboarding record was not found.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (booking.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message:
            "Cross-property onboarding access forbidden: booking belongs to another property.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    return buildSuccess(
      buildOnboardingSummaryItem(booking, property.name, caller),
      {
        propertyId: property.id,
        orgId: caller.orgId,
      },
    );
  }

  async verifyOrLinkOnboardingResident(
    input: VerifyOnboardingResidentInput,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>> {
    hydrateRuntimeStore();
    const access = requireOwnerOrStaffAccess({
      propertyId: input.propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const { caller, property } = access.data;
    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message: "Simulated server failure while verifying resident info.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const booking = runtimeBookings.find(
      (b) => b.orgId === caller.orgId && b.id === input.bookingId.trim(),
    );
    if (!booking) {
      return {
        success: false,
        error: createApiErrorDetail(404, { message: "Booking not found." }),
        requestId: generateRequestId("RES"),
      };
    }
    if (booking.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message: "Cross-property resident onboarding is forbidden.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (booking.bookingStatus !== "CONFIRMED") {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Only Confirmed bookings can complete resident onboarding verification (current booking status: ${booking.bookingStatus}).`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const existingResident = runtimeResidents.find(
      (r) =>
        r.orgId === caller.orgId &&
        r.sourceBookingId === booking.id &&
        r.propertyId === property.id,
    );

    if (existingResident) {
      const nextPhone = input.phone?.trim() || existingResident.phone;
      const nextName = input.fullName?.trim() || existingResident.fullName;
      const nextEmail = input.email?.trim() ?? existingResident.email;
      const nextEmName =
        input.emergencyContactName?.trim() ||
        existingResident.emergencyContact.name;
      const nextEmPhone =
        input.emergencyContactPhone?.trim() ||
        existingResident.emergencyContact.phone;
      const fieldErrors: Record<string, string[]> = {};
      if (nextName.length < 2) {
        fieldErrors.fullName = ["Resident name must be at least 2 characters."];
      }
      if (!indianPhoneSchema.safeParse(nextPhone).success) {
        fieldErrors.phone = ["Enter a valid 10-digit Indian mobile number."];
      }
      if (nextEmail && !emailSchema.safeParse(nextEmail).success) {
        fieldErrors.email = ["Enter a valid email address."];
      }
      if (nextEmName.length < 2) {
        fieldErrors.emergencyContactName = [
          "Emergency contact name must be at least 2 characters.",
        ];
      }
      if (!indianPhoneSchema.safeParse(nextEmPhone).success) {
        fieldErrors.emergencyContactPhone = [
          "Enter a valid 10-digit emergency mobile number.",
        ];
      } else if (nextEmPhone === nextPhone) {
        fieldErrors.emergencyContactPhone = [
          "Emergency contact phone must differ from resident phone.",
        ];
      }
      if (Object.keys(fieldErrors).length > 0) {
        return {
          success: false,
          error: createApiErrorDetail(422, {
            message: "Review highlighted resident verification fields.",
            fieldErrors,
          }),
          requestId: generateRequestId("RES"),
        };
      }

      try {
        let dto: OwnerOnboardingSummaryItemDto | undefined;
        executeWithStoreRollback(
          [
            snapshotArrayStore(runtimeResidents),
            snapshotArrayStore(runtimeOnboardingRecords),
          ],
          () => {
            const liveResident = runtimeResidents.find(
              (r) =>
                r.orgId === caller.orgId &&
                r.id === existingResident.id &&
                r.propertyId === property.id,
            )!;
            liveResident.fullName = nextName;
            liveResident.phone = nextPhone;
            liveResident.email = nextEmail || undefined;
            liveResident.emergencyContact = {
              name: nextEmName,
              phone: nextEmPhone,
              relation:
                input.emergencyContactRelation?.trim() ||
                liveResident.emergencyContact.relation,
            };
            if (input.permanentAddress !== undefined) {
              liveResident.permanentAddress =
                input.permanentAddress.trim() || undefined;
            }
            liveResident.updatedAtIso = new Date().toISOString();

            const rec = upsertOnboardingRecord(
              caller.orgId,
              booking.id,
              property.id,
              caller.actorLabel,
            );
            rec.residentId = liveResident.id;
            rec.residentInfoVerified = true;
            rec.residentInfoVerifiedAtIso = new Date().toISOString();
            rec.bookingVerified = true;

            persistRuntimeResidents();
            persistRuntimeOnboardingRecords();
            dto = buildOnboardingSummaryItem(booking, property.name, caller);
          },
        );
        return buildSuccess(dto!, {
          propertyId: property.id,
          orgId: caller.orgId,
        });
      } catch {
        return {
          success: false,
          error: createApiErrorDetail(500, {
            message:
              "Resident verification could not be persisted and was rolled back atomically.",
          }),
          requestId: generateRequestId("RES"),
        };
      }
    }

    const fullName = (input.fullName ?? booking.guestName).trim();
    const phone = (input.phone ?? booking.guestPhone).trim();
    const email = (input.email ?? booking.guestEmail)?.trim() || undefined;
    const emergencyName = input.emergencyContactName?.trim() ?? "";
    const emergencyPhone = input.emergencyContactPhone?.trim() ?? "";
    const fieldErrors: Record<string, string[]> = {};

    if (fullName.length < 2) {
      fieldErrors.fullName = ["Resident full name is required."];
    }
    if (!indianPhoneSchema.safeParse(phone).success) {
      fieldErrors.phone = ["Enter a valid 10-digit Indian mobile number."];
    }
    if (email && !emailSchema.safeParse(email).success) {
      fieldErrors.email = ["Enter a valid email address."];
    }
    if (emergencyName.length < 2) {
      fieldErrors.emergencyContactName = [
        "Emergency contact name is required (at least 2 characters).",
      ];
    }
    if (!indianPhoneSchema.safeParse(emergencyPhone).success) {
      fieldErrors.emergencyContactPhone = [
        "Enter a valid 10-digit Indian emergency mobile number.",
      ];
    } else if (emergencyPhone === phone) {
      fieldErrors.emergencyContactPhone = [
        "Emergency contact mobile must differ from resident phone.",
      ];
    }

    if (Object.keys(fieldErrors).length > 0) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message:
            "Enter and verify resident & emergency contact details before linking the RESERVED stay.",
          fieldErrors,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const nowIso = new Date().toISOString();
    try {
      let dto: OwnerOnboardingSummaryItemDto | undefined;
      executeWithStoreRollback(
        [
          snapshotArrayStore(runtimeResidents),
          snapshotArrayStore(runtimeOnboardingRecords),
        ],
        () => {
          const newResident: OwnerResidentDto = {
            id: `res_${Date.now().toString(36)}_${runtimeResidents.length + 1}`,
            residentReference: generateResidentRef(),
            orgId: caller.orgId,
            origin: "BOOKING",
            propertyId: property.id,
            propertyName: property.name,
            propertyCode: property.code,
            sourceBookingId: booking.id,
            sourceBookingReference: booking.bookingReference,
            sourceInquiryReference: booking.sourceInquiryReference,
            fullName,
            phone,
            email,
            permanentAddress: input.permanentAddress?.trim() || undefined,
            emergencyContact: {
              name: emergencyName,
              phone: emergencyPhone,
              relation: input.emergencyContactRelation?.trim() || undefined,
            },
            roomCategoryId: booking.roomCategoryId,
            roomCategoryName: booking.roomCategoryName,
            occupancyMode: booking.occupancyMode,
            sharingLabel: booking.sharingLabel,
            assignedRoomId: booking.assignedRoomId,
            assignedRoomNo: booking.assignedRoomNo,
            assignedBedId: booking.assignedBedId,
            assignedBedLabel: booking.assignedBedLabel,
            assignedBedCode: booking.assignedBedCode,
            moveInDate: booking.moveInDate,
            expectedMoveOutDate: booking.expectedMoveOutDate,
            monthlyRent: booking.pricing.monthlyRent,
            securityDeposit: booking.pricing.securityDeposit,
            residentStatus: "RESERVED",
            notes: booking.notes,
            activityLog: [
              {
                id: `res_act_${Date.now().toString(36)}_1`,
                timestampIso: nowIso,
                actorLabel: caller.actorLabel,
                action: `Onboarded RESERVED resident via ${booking.bookingReference}`,
                toStatus: "RESERVED",
                note: booking.assignedRoomNo
                  ? `Reserved ${booking.assignedRoomNo}${booking.assignedBedLabel ? ` · ${booking.assignedBedLabel}` : ""}.`
                  : "Awaiting room/bed assignment before check-in.",
              },
            ],
            createdAtIso: nowIso,
            updatedAtIso: nowIso,
            isDemoMock: true,
          };

          runtimeResidents.unshift(newResident);
          const rec = upsertOnboardingRecord(
            caller.orgId,
            booking.id,
            property.id,
            caller.actorLabel,
          );
          rec.residentId = newResident.id;
          rec.residentInfoVerified = true;
          rec.residentInfoVerifiedAtIso = nowIso;
          rec.bookingVerified = true;

          persistRuntimeResidents();
          persistRuntimeOnboardingRecords();
          dto = buildOnboardingSummaryItem(booking, property.name, caller);
        },
      );
      return buildSuccess(dto!, {
        propertyId: property.id,
        orgId: caller.orgId,
      });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Resident onboarding verification failed and was rolled back atomically.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
  }

  async updateOnboardingDocument(
    input: UpdateOnboardingDocumentInput,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>> {
    hydrateRuntimeStore();
    const access = requireOwnerOrStaffAccess({
      propertyId: input.propertyId,
      requiredPermission: "kyc.verify",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const { caller, property } = access.data;
    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message: "Simulated failure updating document verification.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const booking = runtimeBookings.find(
      (b) => b.orgId === caller.orgId && b.id === input.bookingId.trim(),
    );
    if (!booking) {
      return {
        success: false,
        error: createApiErrorDetail(404, { message: "Booking not found." }),
        requestId: generateRequestId("RES"),
      };
    }
    if (booking.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message: "Cross-property document verification is forbidden.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (
      booking.bookingStatus === "CHECKED_IN" ||
      booking.bookingStatus === "CHECKED_OUT" ||
      booking.bookingStatus === "CANCELLED" ||
      booking.bookingStatus === "REJECTED"
    ) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Documents cannot be modified when booking status is ${booking.bookingStatus}.`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const previewRec = getOrCreateOnboardingRecord(
      booking,
      runtimeResidents.find(
        (r) =>
          r.orgId === caller.orgId &&
          r.sourceBookingId === booking.id &&
          r.propertyId === property.id,
      ),
      caller.actorLabel,
    );
    const previewDoc = previewRec.documents.find(
      (d) => d.type === input.documentType,
    );
    if (!previewDoc) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: `Unsupported document category "${input.documentType}".`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const cleanNote = input.reviewNote?.trim() || undefined;
    if (input.status === "REJECTED" && !cleanNote) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: `Provide a short rejection reason when marking ${previewDoc.label} as Rejected.`,
          fieldErrors: {
            reviewNote: ["Rejection reason is required for rejected documents."],
          },
        }),
        requestId: generateRequestId("RES"),
      };
    }

    try {
      let dto: OwnerOnboardingSummaryItemDto | undefined;
      executeWithStoreRollback(
        [snapshotArrayStore(runtimeOnboardingRecords)],
        () => {
          const rec = upsertOnboardingRecord(
            caller.orgId,
            booking.id,
            property.id,
            caller.actorLabel,
          );
          const doc = rec.documents.find((d) => d.type === input.documentType)!;
          doc.status = input.status;
          doc.reviewNote = cleanNote;
          doc.updatedAtIso = new Date().toISOString();
          doc.updatedBy = caller.actorLabel;
          persistRuntimeOnboardingRecords();
          dto = buildOnboardingSummaryItem(booking, property.name, caller);
        },
      );
      return buildSuccess(dto!, {
        propertyId: property.id,
        orgId: caller.orgId,
      });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Document verification could not be saved and was rolled back atomically.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
  }

  async verifyOnboardingRoomAllocation(
    input: VerifyOnboardingAllocationInput,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>> {
    hydrateRuntimeStore();
    const access = requireOwnerOrStaffAccess({
      propertyId: input.propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const { caller, property } = access.data;
    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message: "Simulated failure verifying room allocation.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const booking = runtimeBookings.find(
      (b) => b.orgId === caller.orgId && b.id === input.bookingId.trim(),
    );
    if (!booking) {
      return {
        success: false,
        error: createApiErrorDetail(404, { message: "Booking not found." }),
        requestId: generateRequestId("RES"),
      };
    }
    if (booking.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message: "Cross-property room verification is forbidden.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const linkedResident = runtimeResidents.find(
      (r) =>
        r.orgId === caller.orgId &&
        r.sourceBookingId === booking.id &&
        r.propertyId === property.id,
    );
    const allocationCheck = evaluateOnboardingRoomAllocation(
      booking,
      linkedResident,
    );
    if (!allocationCheck.valid) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message:
            allocationCheck.issue ??
            "Room and bed allocation is invalid for check-in.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    try {
      let dto: OwnerOnboardingSummaryItemDto | undefined;
      executeWithStoreRollback(
        [snapshotArrayStore(runtimeOnboardingRecords)],
        () => {
          const rec = upsertOnboardingRecord(
            caller.orgId,
            booking.id,
            property.id,
            caller.actorLabel,
          );
          rec.roomAllocationVerified = true;
          rec.roomAllocationReviewedAtIso = new Date().toISOString();
          persistRuntimeOnboardingRecords();
          dto = buildOnboardingSummaryItem(booking, property.name, caller);
        },
      );
      return buildSuccess(dto!, {
        propertyId: property.id,
        orgId: caller.orgId,
      });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Room allocation verification failed and was rolled back atomically.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
  }

  async verifyOnboardingPayment(
    input: VerifyOnboardingPaymentInput,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>> {
    hydrateRuntimeStore();
    const access = requireOwnerOrStaffAccess({
      propertyId: input.propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const { caller, property } = access.data;
    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message: "Simulated failure recording payment verification.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const booking = runtimeBookings.find(
      (b) => b.orgId === caller.orgId && b.id === input.bookingId.trim(),
    );
    if (!booking) {
      return {
        success: false,
        error: createApiErrorDetail(404, { message: "Booking not found." }),
        requestId: generateRequestId("RES"),
      };
    }
    if (booking.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message: "Cross-property payment review is forbidden.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const linkedResident = runtimeResidents.find(
      (r) =>
        r.orgId === caller.orgId &&
        r.sourceBookingId === booking.id &&
        r.propertyId === property.id,
    );
    const paymentSummary = buildOnboardingPaymentSummary(booking, linkedResident);
    if (input.reviewed && paymentSummary.requiresManualReview) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message:
            paymentSummary.financialWarnings[0] ??
            "Financial ledger requires manual resolution in Finance before check-in approval.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    try {
      let dto: OwnerOnboardingSummaryItemDto | undefined;
      executeWithStoreRollback(
        [snapshotArrayStore(runtimeOnboardingRecords)],
        () => {
          const rec = upsertOnboardingRecord(
            caller.orgId,
            booking.id,
            property.id,
            caller.actorLabel,
          );
          rec.paymentReviewed = Boolean(input.reviewed);
          rec.paymentReviewedAtIso = input.reviewed
            ? new Date().toISOString()
            : undefined;
          persistRuntimeOnboardingRecords();
          dto = buildOnboardingSummaryItem(booking, property.name, caller);
        },
      );
      return buildSuccess(dto!, {
        propertyId: property.id,
        orgId: caller.orgId,
      });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Payment verification update failed and was rolled back atomically.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
  }

  async saveOnboardingCheckInChecklist(
    input: SaveOnboardingChecklistInput,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>> {
    hydrateRuntimeStore();
    const access = requireOwnerOrStaffAccess({
      propertyId: input.propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const { caller, property } = access.data;
    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message: "Simulated failure saving check-in checklist.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const booking = runtimeBookings.find(
      (b) => b.orgId === caller.orgId && b.id === input.bookingId.trim(),
    );
    if (!booking) {
      return {
        success: false,
        error: createApiErrorDetail(404, { message: "Booking not found." }),
        requestId: generateRequestId("RES"),
      };
    }
    if (booking.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message: "Cross-property checklist edit is forbidden.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (booking.bookingStatus !== "CONFIRMED") {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Checklist cannot be edited when booking status is ${booking.bookingStatus}.`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const cleanDate = input.actualCheckInDate?.trim() || undefined;
    if (cleanDate && !isValidCalendarIsoDate(cleanDate)) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Provide a valid actual check-in date (YYYY-MM-DD).",
          fieldErrors: {
            actualCheckInDate: ["Enter a valid calendar date (YYYY-MM-DD)."],
          },
        }),
        requestId: generateRequestId("RES"),
      };
    }

    try {
      let dto: OwnerOnboardingSummaryItemDto | undefined;
      executeWithStoreRollback(
        [snapshotArrayStore(runtimeOnboardingRecords)],
        () => {
          const rec = upsertOnboardingRecord(
            caller.orgId,
            booking.id,
            property.id,
            caller.actorLabel,
          );
          rec.checklist = {
            residentIdentityVerified: Boolean(
              input.checklist.residentIdentityVerified,
            ),
            requiredDocumentsReviewed: Boolean(
              input.checklist.requiredDocumentsReviewed,
            ),
            bookingAndDateVerified: Boolean(
              input.checklist.bookingAndDateVerified,
            ),
            roomBedAllocationConfirmed: Boolean(
              input.checklist.roomBedAllocationConfirmed,
            ),
            paymentDepositReviewed: Boolean(
              input.checklist.paymentDepositReviewed,
            ),
            keysAccessHandedOver: Boolean(input.checklist.keysAccessHandedOver),
            finalCheckInConfirmed: Boolean(
              input.checklist.finalCheckInConfirmed,
            ),
          };
          if (cleanDate) rec.actualCheckInDate = cleanDate;
          rec.internalOwnerNote = input.internalOwnerNote?.trim() || undefined;
          persistRuntimeOnboardingRecords();
          dto = buildOnboardingSummaryItem(booking, property.name, caller);
        },
      );
      return buildSuccess(dto!, {
        propertyId: property.id,
        orgId: caller.orgId,
      });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Check-in checklist could not be saved and was rolled back atomically.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
  }

  async completeOnboardingCheckIn(
    input: CompleteOnboardingCheckInInput,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>> {
    hydrateRuntimeStore();
    const access = requireOwnerOrStaffAccess({
      propertyId: input.propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const { caller, property } = access.data;
    const scopeKey = `${property.id}:ci:${input.bookingId}`;
    if (input.idempotencyKey) {
      const cached = onboardingCheckInIdempotency.get(
        caller,
        "completeOnboardingCheckIn",
        scopeKey,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, {
          propertyId: property.id,
          orgId: caller.orgId,
          idempotentReplay: true,
        });
      }
    }

    const booking = runtimeBookings.find(
      (b) => b.orgId === caller.orgId && b.id === input.bookingId.trim(),
    );
    if (!booking) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Booking record was not found.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (booking.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message:
            "Cross-property access forbidden: booking belongs to a different property.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const todayIso = getTodayIsoDate();
    if (booking.bookingStatus === "CHECKED_IN") {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Booking ${booking.bookingReference} is already Checked In. Duplicate check-in is blocked.`,
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (
      booking.bookingStatus === "CANCELLED" ||
      booking.bookingStatus === "REJECTED" ||
      booking.bookingStatus === "CHECKED_OUT" ||
      booking.bookingStatus === "PENDING" ||
      booking.bookingStatus === "INQUIRY"
    ) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Cannot check in booking ${booking.bookingReference} in status ${booking.bookingStatus}.`,
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (
      booking.expectedMoveOutDate &&
      booking.expectedMoveOutDate < todayIso
    ) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Booking ${booking.bookingReference} expired on ${booking.expectedMoveOutDate} and cannot check in.`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const resident = runtimeResidents.find(
      (r) =>
        r.orgId === caller.orgId &&
        r.sourceBookingId === booking.id &&
        r.propertyId === property.id,
    );
    if (!resident) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message:
            "Verify and link the resident profile before completing final check-in.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (resident.residentStatus !== "RESERVED") {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Resident ${resident.residentReference} is currently ${resident.residentStatus} and cannot be checked in again.`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const preRec = getOrCreateOnboardingRecord(
      booking,
      resident,
      caller.actorLabel,
    );

    const rejectedMandatory = preRec.documents.filter(
      (d) => d.isMandatory && d.status === "REJECTED",
    );
    if (rejectedMandatory.length > 0) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Check-in blocked: mandatory document(s) rejected (${rejectedMandatory.map((d) => d.label).join(", ")}).`,
        }),
        requestId: generateRequestId("RES"),
      };
    }
    const unverifiedMandatory = preRec.documents.filter(
      (d) => d.isMandatory && d.status !== "VERIFIED",
    );
    if (unverifiedMandatory.length > 0) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: `Verify all mandatory documents before check-in (${unverifiedMandatory.map((d) => d.label).join(", ")}).`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const allocationCheck = evaluateOnboardingRoomAllocation(booking, resident);
    if (!allocationCheck.valid || !allocationCheck.room) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message:
            allocationCheck.issue ??
            "Room and bed allocation is invalid or unavailable for check-in.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (!preRec.roomAllocationVerified) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Complete Room & Bed Allocation verification step first.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const paymentSummary = buildOnboardingPaymentSummary(booking, resident);
    if (paymentSummary.requiresManualReview) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message:
            paymentSummary.financialWarnings[0] ??
            "Resolve financial ledger discrepancies before completing check-in.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (!preRec.paymentReviewed) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Complete Payment & Deposit review verification step first.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const cleanActualCheckIn =
      input.actualCheckInDate?.trim() || getTodayIsoDate();
    if (!isValidCalendarIsoDate(cleanActualCheckIn)) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Provide a valid actual check-in date (YYYY-MM-DD).",
          fieldErrors: {
            actualCheckInDate: ["Enter a valid calendar date (YYYY-MM-DD)."],
          },
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (
      booking.expectedMoveOutDate &&
      cleanActualCheckIn >= booking.expectedMoveOutDate
    ) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: `Actual check-in date must precede expected move-out date (${booking.expectedMoveOutDate}).`,
          fieldErrors: {
            actualCheckInDate: [
              `Must be earlier than expected move-out (${booking.expectedMoveOutDate}).`,
            ],
          },
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const normalizedChecklist: OwnerCheckInChecklistStateDto = {
      residentIdentityVerified: Boolean(input.checklist.residentIdentityVerified),
      requiredDocumentsReviewed: Boolean(input.checklist.requiredDocumentsReviewed),
      bookingAndDateVerified: Boolean(input.checklist.bookingAndDateVerified),
      roomBedAllocationConfirmed: Boolean(input.checklist.roomBedAllocationConfirmed),
      paymentDepositReviewed: Boolean(input.checklist.paymentDepositReviewed),
      keysAccessHandedOver: Boolean(input.checklist.keysAccessHandedOver),
      finalCheckInConfirmed: Boolean(input.checklist.finalCheckInConfirmed),
    };
    const missingItems = findMissingCheckInChecklistLabels(normalizedChecklist);
    if (missingItems.length > 0) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: `Complete all 7 mandatory check-in checklist items (${missingItems.length} remaining: ${missingItems[0]}).`,
          fieldErrors: { checklist: missingItems },
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const nowIso = new Date().toISOString();
    const actorLabel = caller.actorLabel;
    const cleanNote = input.internalOwnerNote?.trim() || undefined;
    const roomId = allocationCheck.room.id;
    let resultDto: OwnerOnboardingSummaryItemDto | undefined;

    try {
      executeWithStoreRollback(
        [
          snapshotArrayStore(runtimeBookings),
          snapshotArrayStore(runtimeResidents),
          snapshotArrayStore(runtimeRooms),
          snapshotArrayStore(runtimeOnboardingRecords),
        ],
        () => {
          const liveBooking = runtimeBookings.find(
            (b) =>
              b.orgId === caller.orgId &&
              b.id === booking.id &&
              b.propertyId === property.id,
          )!;
          const liveResident = runtimeResidents.find(
            (r) =>
              r.orgId === caller.orgId &&
              r.id === resident.id &&
              r.propertyId === property.id,
          )!;
          const liveRoom = runtimeRooms.find(
            (rm) =>
              rm.orgId === caller.orgId &&
              rm.id === roomId &&
              rm.propertyId === property.id,
          )!;
          const rec = upsertOnboardingRecord(
            caller.orgId,
            liveBooking.id,
            property.id,
            actorLabel,
          );

          // Step 1: Activate resident stay & actual check-in date (without touching Finance!)
          const prevResidentStatus = liveResident.residentStatus;
          liveResident.residentStatus = "ACTIVE";
          liveResident.moveInDate = cleanActualCheckIn;
          liveResident.assignedRoomId = liveBooking.assignedRoomId;
          liveResident.assignedRoomNo = liveBooking.assignedRoomNo;
          liveResident.assignedBedId = liveBooking.assignedBedId;
          liveResident.assignedBedLabel = liveBooking.assignedBedLabel;
          liveResident.assignedBedCode = liveBooking.assignedBedCode;
          liveResident.updatedAtIso = nowIso;
          liveResident.activityLog.push({
            id: `res_act_ci_${Date.now().toString(36)}`,
            timestampIso: nowIso,
            actorLabel,
            action: `Check-in completed via onboarding (${rec.onboardingReference})`,
            fromStatus: prevResidentStatus,
            toStatus: "ACTIVE",
            note: [
              `Actual check-in: ${cleanActualCheckIn}`,
              `${liveBooking.assignedRoomNo}${liveBooking.assignedBedLabel ? ` · ${liveBooking.assignedBedLabel}` : ""}`,
              cleanNote,
            ]
              .filter(Boolean)
              .join(" · "),
          });

          if (input.simulateFailure) {
            throw new Error(
              "Simulated atomic onboarding check-in failure mid-transaction.",
            );
          }

          // Step 2: Synchronize physical room/bed occupancy -> OCCUPIED
          if (liveBooking.occupancyMode === "EXCLUSIVE_ROOM") {
            for (const bed of liveRoom.beds) {
              if (bed.state === "BLOCKED") {
                throw new Error("Blocked bed found during exclusive check-in.");
              }
              bed.state = "OCCUPIED";
            }
          } else {
            const bed = liveRoom.beds.find(
              (b) => b.id === liveBooking.assignedBedId,
            );
            if (!bed || bed.state === "BLOCKED" || bed.state === "OCCUPIED") {
              throw new Error(
                "Assigned bed unavailable during atomic check-in.",
              );
            }
            bed.state = "OCCUPIED";
          }
          recalculateRoomAvailableCount(liveRoom);

          // Step 3: Update linked booking -> CHECKED_IN
          const prevBookingStatus = liveBooking.bookingStatus;
          liveBooking.bookingStatus = "CHECKED_IN";
          liveBooking.updatedAtIso = nowIso;
          liveBooking.activityLog.push({
            id: `act_ci_${Date.now().toString(36)}`,
            timestampIso: nowIso,
            actorLabel,
            action: "Guest checked in",
            fromStatus: prevBookingStatus,
            toStatus: "CHECKED_IN",
            note: `Completed via Onboarding ${rec.onboardingReference} (${cleanActualCheckIn}). Bed marked Occupied.`,
          });

          // Step 4: Finalize onboarding metadata & internal audit trail
          rec.residentId = liveResident.id;
          rec.bookingVerified = true;
          rec.residentInfoVerified = true;
          rec.roomAllocationVerified = true;
          rec.paymentReviewed = true;
          rec.checklist = normalizedChecklist;
          rec.actualCheckInDate = cleanActualCheckIn;
          rec.internalOwnerNote = cleanNote;
          rec.checkInCompletedAtIso = nowIso;
          rec.checkInCompletedBy = actorLabel;

          persistRuntimeRooms();
          persistRuntimeBookings();
          persistRuntimeResidents();
          persistRuntimeOnboardingRecords();

          resultDto = buildOnboardingSummaryItem(
            liveBooking,
            property.name,
            caller,
          );
        },
      );

      if (input.idempotencyKey && resultDto) {
        onboardingCheckInIdempotency.set(
          caller,
          "completeOnboardingCheckIn",
          scopeKey,
          input.idempotencyKey,
          resultDto,
        );
      }

      return buildSuccess(resultDto!, {
        propertyId: property.id,
        orgId: caller.orgId,
      });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Check-in could not be completed and was rolled back atomically. Booking, resident, room/bed, and onboarding state remain unchanged — please retry.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
  }

  async listOwnerRenewals(
    propertyId: string,
    params?: {
      search?: string;
      status?: OwnerRenewalFilterStatus;
    },
  ): Promise<ApiResponse<OwnerRenewalListResultDto>> {
    hydrateRuntimeStore();
    const access = requireOwnerOrStaffAccess({
      propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const { caller, property } = access.data;
    const scopedAll = runtimeResidentRenewalRequests
      .filter((r) => r.orgId === caller.orgId && r.propertyId === property.id)
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso))
      .map((r) => buildOwnerRenewalViewDto(r, property.name, caller));

    const pendingCount = scopedAll.filter(
      (i) => i.status === "PENDING_OWNER_REVIEW",
    ).length;
    const approvedCount = scopedAll.filter((i) => i.status === "APPROVED").length;
    const rejectedCount = scopedAll.filter((i) => i.status === "REJECTED").length;
    const withdrawnCount = scopedAll.filter(
      (i) => i.status === "WITHDRAWN",
    ).length;
    const expiredCount = scopedAll.filter((i) => i.status === "EXPIRED").length;

    let filtered = scopedAll;
    if (params?.status && params.status !== "ALL") {
      filtered = filtered.filter((i) => i.status === params.status);
    }
    const q = params?.search?.trim().toLowerCase() ?? "";
    if (q) {
      filtered = filtered.filter(
        (i) =>
          i.requestReference.toLowerCase().includes(q) ||
          i.residentName.toLowerCase().includes(q) ||
          i.residentReference.toLowerCase().includes(q) ||
          i.bookingReference.toLowerCase().includes(q) ||
          (i.assignedRoomNo?.toLowerCase().includes(q) ?? false),
      );
    }

    return buildSuccess(
      {
        items: filtered,
        pendingCount,
        approvedCount,
        rejectedCount,
        withdrawnCount,
        expiredCount,
      },
      { propertyId: property.id, orgId: caller.orgId },
    );
  }

  async getOwnerRenewalById(
    propertyId: string,
    renewalId: string,
  ): Promise<ApiResponse<OwnerRenewalRequestViewDto>> {
    hydrateRuntimeStore();
    const access = requireOwnerOrStaffAccess({
      propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const { caller, property } = access.data;
    const req = runtimeResidentRenewalRequests.find(
      (r) => r.orgId === caller.orgId && r.id === renewalId.trim(),
    );
    if (!req) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Stay renewal request was not found.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (req.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message:
            "Cross-property access forbidden: renewal request belongs to another property.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    return buildSuccess(buildOwnerRenewalViewDto(req, property.name, caller), {
      propertyId: property.id,
      orgId: caller.orgId,
    });
  }

  async reviewResidentRenewal(
    input: ReviewOwnerRenewalInput,
  ): Promise<ApiResponse<OwnerRenewalRequestViewDto>> {
    hydrateRuntimeStore();
    const access = requireOwnerOrStaffAccess({
      propertyId: input.propertyId,
      requiredPermission: "stay.checkin",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const { caller, property } = access.data;
    const scopeKey = `${property.id}:ren_rev:${input.renewalId}`;
    if (input.idempotencyKey) {
      const cached = renewalReviewIdempotency.get(
        caller,
        "reviewResidentRenewal",
        scopeKey,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, {
          propertyId: property.id,
          orgId: caller.orgId,
          idempotentReplay: true,
        });
      }
    }

    const req = runtimeResidentRenewalRequests.find(
      (r) => r.orgId === caller.orgId && r.id === input.renewalId.trim(),
    );
    if (!req) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Stay renewal request was not found.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
    if (req.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message:
            "Cross-property access forbidden: cannot review another property's renewal request.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    if (req.status !== "PENDING_OWNER_REVIEW") {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Only pending renewal requests can be approved or rejected (current status: ${req.status}).`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    if (input.decision !== "APPROVED" && input.decision !== "REJECTED") {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Renewal decision must be APPROVED or REJECTED.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const nowIso = new Date().toISOString();
    const reviewerLabel = caller.actorLabel;
    const cleanInternalNote = input.internalOwnerNote?.trim() || undefined;

    if (input.decision === "REJECTED") {
      const cleanReason = input.rejectionReason?.trim() ?? "";
      if (cleanReason.length < 5) {
        return {
          success: false,
          error: createApiErrorDetail(422, {
            message: "Provide a clear rejection reason (at least 5 characters).",
            fieldErrors: {
              rejectionReason: ["Enter a rejection reason (at least 5 characters)."],
            },
          }),
          requestId: generateRequestId("RES"),
        };
      }

      if (input.simulateFailure) {
        return {
          success: false,
          error: createApiErrorDetail(500, {
            message:
              "Simulated server error rejecting renewal request. Stay dates remain untouched.",
          }),
          requestId: generateRequestId("RES"),
        };
      }

      let rejectedDto: OwnerRenewalRequestViewDto | undefined;
      try {
        executeWithStoreRollback(
          [
            snapshotArrayStore(runtimeResidents),
            snapshotArrayStore(runtimeResidentRenewalRequests),
          ],
          () => {
            const liveReq = runtimeResidentRenewalRequests.find(
              (r) =>
                r.orgId === caller.orgId &&
                r.id === req.id &&
                r.propertyId === property.id,
            )!;
            liveReq.status = "REJECTED";
            liveReq.rejectionReason = cleanReason;
            liveReq.reviewedAtIso = nowIso;
            liveReq.reviewedBy = reviewerLabel;
            liveReq.internalOwnerNote = cleanInternalNote;

            const linkedResident = runtimeResidents.find(
              (r) =>
                r.orgId === caller.orgId &&
                r.id === liveReq.residentId &&
                r.propertyId === property.id,
            );
            if (linkedResident) {
              linkedResident.activityLog.unshift({
                id: `res_act_ren_rej_${Date.now().toString(36)}`,
                timestampIso: nowIso,
                actorLabel: reviewerLabel,
                action: `Rejected stay extension request ${liveReq.requestReference}`,
                note: `Stay remains unchanged through ${liveReq.previousEndDate}.`,
              });
              linkedResident.updatedAtIso = nowIso;
              persistRuntimeResidents();
            }

            persistRuntimeRenewalRequests();
            rejectedDto = buildOwnerRenewalViewDto(
              liveReq,
              property.name,
              caller,
            );
          },
        );
        if (input.idempotencyKey && rejectedDto) {
          renewalReviewIdempotency.set(
            caller,
            "reviewResidentRenewal",
            scopeKey,
            input.idempotencyKey,
            rejectedDto,
          );
        }
        return buildSuccess(rejectedDto!, {
          propertyId: property.id,
          orgId: caller.orgId,
        });
      } catch {
        return {
          success: false,
          error: createApiErrorDetail(500, {
            message:
              "Stay extension rejection failed and was rolled back atomically. Existing stay dates remain unchanged.",
          }),
          requestId: generateRequestId("RES"),
        };
      }
    }

    // APPROVAL PATH
    const resident = runtimeResidents.find(
      (r) =>
        r.orgId === caller.orgId &&
        r.id === req.residentId &&
        r.propertyId === property.id,
    );
    const booking = runtimeBookings.find(
      (b) =>
        b.orgId === caller.orgId &&
        b.id === req.bookingId &&
        b.propertyId === property.id,
    );

    if (!resident || resident.residentStatus !== "ACTIVE") {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Cannot approve extension: resident must remain ACTIVE (current status: ${resident?.residentStatus ?? "MISSING"}).`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    if (!booking || booking.bookingStatus !== "CHECKED_IN") {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Cannot approve extension: booking must remain CHECKED_IN (current status: ${booking?.bookingStatus ?? "MISSING"}).`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    if (
      (input.expectedCurrentEndDate &&
        booking.expectedMoveOutDate !== input.expectedCurrentEndDate) ||
      booking.expectedMoveOutDate !== req.previousEndDate
    ) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Stale renewal request: booking end date changed since submission (${booking.expectedMoveOutDate ?? "none"} vs baseline ${req.previousEndDate}). Refresh and re-verify.`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    if (
      !isValidCalendarIsoDate(req.requestedNewEndDate) ||
      req.requestedNewEndDate <= (booking.expectedMoveOutDate ?? "")
    ) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: `Requested extension end date (${req.requestedNewEndDate}) must be later than current booking end date (${booking.expectedMoveOutDate}).`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const moveOutConflict = evaluateRenewalMoveOutConflict(resident, booking);
    if (moveOutConflict.hasConflict) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message:
            moveOutConflict.conflictMessage ??
            "Conflicting move-out or checkout state prevents renewal approval.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const availability = evaluateRenewalAvailability(req, resident, booking);
    if (!availability.isAvailable) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message:
            availability.blockers[0] ??
            "Assigned room/bed is unavailable for the requested extension dates.",
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const preDto = buildOwnerRenewalViewDto(req, property.name, caller);
    if (preDto.financialReview.requiresManualReview) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: preDto.financialReview.pricingNote,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    let approvedDto: OwnerRenewalRequestViewDto | undefined;
    try {
      executeWithStoreRollback(
        [
          snapshotArrayStore(runtimeBookings),
          snapshotArrayStore(runtimeResidents),
          snapshotArrayStore(runtimeResidentRenewalRequests),
        ],
        () => {
          const liveReq = runtimeResidentRenewalRequests.find(
            (r) =>
              r.orgId === caller.orgId &&
              r.id === req.id &&
              r.propertyId === property.id,
          )!;
          const liveResident = runtimeResidents.find(
            (r) =>
              r.orgId === caller.orgId &&
              r.id === resident.id &&
              r.propertyId === property.id,
          )!;
          const liveBooking = runtimeBookings.find(
            (b) =>
              b.orgId === caller.orgId &&
              b.id === booking.id &&
              b.propertyId === property.id,
          )!;

          const prevEnd = liveBooking.expectedMoveOutDate ?? liveReq.previousEndDate;
          liveBooking.expectedMoveOutDate = liveReq.requestedNewEndDate;
          liveBooking.updatedAtIso = nowIso;
          liveBooking.activityLog.push({
            id: `act_ren_${Date.now().toString(36)}`,
            timestampIso: nowIso,
            actorLabel: reviewerLabel,
            action: `Stay extended via renewal ${liveReq.requestReference}`,
            fromStatus: liveBooking.bookingStatus,
            toStatus: liveBooking.bookingStatus,
            note: `Planned stay end date updated from ${prevEnd} to ${liveReq.requestedNewEndDate} (+${liveReq.additionalDays} days). Bed allocation & check-in date preserved.`,
          });

          if (input.simulateFailure) {
            throw new Error(
              "Simulated renewal approval failure mid-transaction.",
            );
          }

          liveResident.expectedMoveOutDate = liveReq.requestedNewEndDate;
          liveResident.updatedAtIso = nowIso;
          liveResident.activityLog.unshift({
            id: `res_act_ren_ok_${Date.now().toString(36)}`,
            timestampIso: nowIso,
            actorLabel: reviewerLabel,
            action: `Stay extension approved (${liveReq.requestReference})`,
            note: `Stay end date extended from ${prevEnd} to ${liveReq.requestedNewEndDate}. Original check-in date (${liveResident.moveInDate}) and room/bed assignment preserved.`,
          });

          liveReq.status = "APPROVED";
          liveReq.reviewedAtIso = nowIso;
          liveReq.reviewedBy = reviewerLabel;
          liveReq.internalOwnerNote = cleanInternalNote;

          // Note: ZERO payment/refund mutations, ZERO bed reassignment, ZERO resident status change!
          persistRuntimeBookings();
          persistRuntimeResidents();
          persistRuntimeRenewalRequests();

          approvedDto = buildOwnerRenewalViewDto(
            liveReq,
            property.name,
            caller,
          );
        },
      );

      if (input.idempotencyKey && approvedDto) {
        renewalReviewIdempotency.set(
          caller,
          "reviewResidentRenewal",
          scopeKey,
          input.idempotencyKey,
          approvedDto,
        );
      }
      return buildSuccess(approvedDto!, {
        propertyId: property.id,
        orgId: caller.orgId,
      });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Stay extension approval failed and was rolled back atomically. Existing stay dates remain unchanged — please retry.",
        }),
        requestId: generateRequestId("RES"),
      };
    }
  }
}
