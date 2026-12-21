import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import { emailSchema, indianPhoneSchema } from "@/lib/validations/common";
import { getTodayIsoDate, isValidCalendarIsoDate } from "@/lib/validations/public-search";
import {
  isServiceRequestUnresolved,
  SERVICE_REQUEST_PRIORITIES,
} from "@/lib/validations/service-request";
import { MOCK_PUBLIC_AMENITIES } from "@/mock/data/public/public-amenities";
import { MOCK_FEATURED_PROPERTIES } from "@/mock/data/public/featured-properties";
import { MOCK_PROPERTY_DETAIL_EXTENSIONS } from "@/mock/data/public/property-details";
import { MOCK_PROPERTY_SETTINGS } from "@/mock/data/settings-seed";
import {
  hydrateRuntimeStore,
  persistRuntimeRenewalRequests,
  persistRuntimeResidentRequests,
  persistRuntimeResidents,
  persistRuntimeServiceRequests,
  runtimeBookings,
  runtimeCmsProperties,
  runtimeMasters,
  runtimeMealAttendance,
  runtimeMealPlans,
  runtimeMealSchedules,
  runtimeMealSubscriptions,
  runtimeOnboardingRecords,
  runtimePayments,
  runtimePropertyMealConfigs,
  runtimePropertySettings,
  runtimeResidentMealRequests,
  runtimeResidentMoveOutRequests,
  runtimeResidentRenewalRequests,
  runtimeResidents,
  runtimeRooms,
  runtimeServiceRequests,
} from "@/mock/repositories/booking-inventory-store";
import type { IResidentPortalRepository } from "@/mock/repositories/interfaces";
import {
  executeWithStoreRollback,
  snapshotArrayStore,
  TenantIdempotencyCache,
} from "@/mock/repositories/repository-utils";
import {
  requireResidentAccess,
  type VerifiedCallerContext,
} from "@/mock/repositories/tenant-context";
import {
  RENEWAL_ESTIMATE_DISCLAIMER,
  calculateRenewalEstimate,
  computeCalendarDaysBetween,
  evaluateRenewalMoveOutConflict,
} from "@/mock/repositories/renewal-helpers";
import type { ApiResponse } from "@/types/api";
import type {
  AddResidentServiceFollowUpInput,
  BookingPaymentStatus,
  CreateResidentServiceRequestInput,
  OwnerBookingDto,
  OwnerMealAttendanceDto,
  OwnerMealPlanDto,
  OwnerMealScheduleEntryDto,
  OwnerMealSubscriptionDto,
  OwnerResidentDto,
  OwnerServiceRequestDto,
  PropertySummaryDto,
  RequestResidentMoveOutNoticeInput,
  ResidentDashboardDto,
  ResidentMealAttendanceDto,
  ResidentMealPlanDto,
  ResidentMealRequestDto,
  ResidentMealRequestType,
  ResidentMealScheduleEntryDto,
  ResidentMealSubscriptionDto,
  ResidentMealsWorkspaceDto,
  ResidentMoveOutRequestDto,
  ResidentNoticesWorkspaceDto,
  ResidentPaymentRecordDto,
  ResidentPaymentsWorkspaceDto,
  ResidentProfileDto,
  ResidentRenewalRequestDto,
  ResidentServiceRequestActivityDto,
  ResidentServiceRequestDto,
  ResidentServiceRequestsWorkspaceDto,
  ResidentStayDetailsDto,
  ServiceRequestActivityEntryDto,
  StoredResidentMealRequestRecord,
  SubmitResidentMealRequestInput,
  SubmitResidentRenewalInput,
  UpdateResidentSelfProfileInput,
} from "@/types/entities";

const moveOutRequestIdempotency =
  new TenantIdempotencyCache<ResidentMoveOutRequestDto>();
const renewalRequestIdempotency =
  new TenantIdempotencyCache<ResidentRenewalRequestDto>();
const srCreateIdempotency =
  new TenantIdempotencyCache<ResidentServiceRequestDto>();
const srFollowUpIdempotency =
  new TenantIdempotencyCache<ResidentServiceRequestDto>();
const mealRequestIdempotency =
  new TenantIdempotencyCache<ResidentMealRequestDto>();
const profileUpdateIdempotency =
  new TenantIdempotencyCache<ResidentProfileDto>();

const TERMINAL_RESIDENT_STATUSES = new Set<string>([
  "MOVED_OUT",
  "INACTIVE",
  "CANCELLED",
]);

function cloneData<T>(value: T): T {
  return structuredClone(value);
}

function buildSuccess<T>(data: T, orgId?: string): ApiResponse<T> {
  return {
    success: true,
    data: cloneData(data),
    meta: {
      source: "mock",
      timestamp: new Date().toISOString(),
      ...(orgId ? { orgId } : {}),
    },
    requestId: generateRequestId("RESPORTAL"),
  };
}

function buildError<T>(
  status: 400 | 401 | 403 | 404 | 409 | 422 | 429 | 500,
  message: string,
  fieldErrors?: Record<string, string[]>,
): ApiResponse<T> {
  return {
    success: false,
    error: createApiErrorDetail(status, {
      message,
      fieldErrors,
    }),
    requestId: generateRequestId("RESPORTAL"),
  };
}

function shouldSimulateFailure(flag?: boolean): boolean {
  if (flag) return true;
  if (typeof window !== "undefined") {
    try {
      if (window.sessionStorage.getItem("staynest:debug:failNextResidentAction") === "1") {
        window.sessionStorage.removeItem("staynest:debug:failNextResidentAction");
        return true;
      }
    } catch {
      // Ignore storage access errors
    }
  }
  return false;
}

function resolveAuthenticatedResident():
  | {
      ok: true;
      caller: VerifiedCallerContext;
      resident: OwnerResidentDto;
      property: PropertySummaryDto;
    }
  | { ok: false; status: 401 | 403 | 404; message: string } {
  hydrateRuntimeStore();
  const accessRes = requireResidentAccess();
  if (!accessRes.ok) {
    return {
      ok: false,
      status: accessRes.status,
      message: accessRes.message,
    };
  }
  return {
    ok: true,
    caller: accessRes.data.caller,
    resident: accessRes.data.resident,
    property: accessRes.data.property,
  };
}

function resolvePropertyPublicSnapshot(
  property: PropertySummaryDto,
  orgId: string,
) {
  const cmsRecord = runtimeCmsProperties.find(
    (c) => c.orgId === orgId && c.propertyId === property.id,
  );
  const publishedCms =
    cmsRecord?.publicationStatus === "PUBLISHED" ? cmsRecord.published : null;
  const featured = MOCK_FEATURED_PROPERTIES.find((f) => f.id === property.id);
  const settings =
    runtimePropertySettings.find(
      (s) => s.orgId === orgId && s.propertyId === property.id,
    ) ??
    MOCK_PROPERTY_SETTINGS.find(
      (s) => s.orgId === orgId && s.propertyId === property.id,
    );
  const ext = MOCK_PROPERTY_DETAIL_EXTENSIONS[property.slug];

  return {
    displayName: publishedCms?.profile.displayName ?? settings?.name ?? property.name,
    accommodationTypeLabel:
      publishedCms?.profile.accommodationTypeLabel ??
      featured?.accommodationTypeLabel ??
      "Resident Accommodation",
    locality: publishedCms?.profile.locality ?? settings?.locality ?? property.locality,
    city: publishedCms?.profile.city ?? settings?.city ?? property.city,
    publicAddressNote:
      publishedCms?.profile.publicAddressNote ??
      ext?.publicAddressNote ??
      settings?.addressLine ??
      `${property.locality}, ${property.city}`,
    contactPhone:
      publishedCms?.profile.contactPhone ?? settings?.contactPhone ?? "Demo desk unavailable",
    contactEmail:
      publishedCms?.profile.contactEmail ?? settings?.contactEmail,
    includedServices:
      publishedCms?.profile.includedServices ??
      ext?.pricingBreakdown.includedServices ??
      [],
    houseRules:
      publishedCms?.profile.houseRules ??
      ext?.houseRules ??
      {},
    customRuleHighlights:
      publishedCms?.profile.customRuleHighlights.filter((r) => r.isPublished) ?? [],
    amenityCodes:
      publishedCms?.profile.amenityCodes ??
      featured?.amenityCodes ??
      [],
  };
}

function resolveResidentBilling(
  resident: OwnerResidentDto,
  property: PropertySummaryDto,
  orgId: string,
): ResidentPaymentsWorkspaceDto {
  const linkedBooking: OwnerBookingDto | undefined = runtimeBookings.find(
    (b) =>
      b.orgId === orgId &&
      b.propertyId === property.id &&
      ((resident.sourceBookingId && b.id === resident.sourceBookingId) ||
        (resident.sourceBookingReference &&
          b.bookingReference === resident.sourceBookingReference)),
  );

  // Strictly scope payments to THIS org + resident OR their linked booking inside their assigned property.
  const matchingPayments = runtimePayments
    .filter(
      (p) =>
        p.orgId === orgId &&
        p.propertyId === property.id &&
        (p.residentId === resident.id ||
          (linkedBooking && p.bookingId === linkedBooking.id)),
    )
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));

  const mappedPayments: ResidentPaymentRecordDto[] = matchingPayments.map((p) => {
    const status = p.recordedStatus as "RECORDED" | "REFUNDED" | "CANCELLED";
    const receiptStatusLabel =
      status === "RECORDED"
        ? "Recorded · Printable receipt unavailable in demo"
        : status === "REFUNDED"
          ? "Refunded · Excluded from net paid"
          : "Cancelled · Excluded from balance";

    return {
      id: p.id,
      paymentReference: p.paymentReference,
      bookingReference: p.bookingReference,
      paymentDate: p.paymentDate,
      amount: p.amount,
      currency: "INR",
      paymentModeLabel: p.paymentModeLabel,
      categoryLabel: p.categoryLabel,
      recordedStatus: status,
      externalReference: p.externalReference,
      receiptStatusLabel,
      // Strip internal Finance/Owner notes from resident view
      notes: undefined,
    };
  });

  const totalPayable = linkedBooking ? linkedBooking.pricing.totalPayable : 0;
  const totalPaid = matchingPayments
    .filter((p) => (p.recordedStatus as string) === "RECORDED")
    .reduce((sum, p) => sum + p.amount, 0);
  const outstandingAmount = linkedBooking ? Math.max(0, totalPayable - totalPaid) : 0;

  let paymentStatus: BookingPaymentStatus | "NO_LINKED_BOOKING" = "NO_LINKED_BOOKING";
  if (linkedBooking) {
    if (outstandingAmount === 0 && totalPayable > 0) {
      paymentStatus = "PAID";
    } else if (totalPaid > 0 && outstandingAmount > 0) {
      paymentStatus = "PART_PAID";
    } else {
      paymentStatus = "UNPAID";
    }
  }

  // Only surface a concrete due date if a linked booking has an unpaid balance and an actual move-in settlement date.
  const nextPaymentDueDate =
    linkedBooking && outstandingAmount > 0 ? linkedBooking.moveInDate : undefined;

  return {
    residentReference: resident.residentReference,
    propertyName: property.name,
    hasLinkedBooking: Boolean(linkedBooking),
    linkedBookingReference: linkedBooking?.bookingReference,
    totalPayable,
    totalPaid,
    outstandingAmount,
    paymentStatus,
    nextPaymentDueDate,
    payments: mappedPayments,
    demoLimitationNote:
      "Payment history reflects verified owner-recorded demo entries from Finance. Online payment checkout, recurring automated invoicing, and PDF receipt generation are deferred to backend billing integration.",
  };
}

function isResidentAuthoredActivityEntry(
  entry: ServiceRequestActivityEntryDto,
  resident: OwnerResidentDto,
): boolean {
  return (
    entry.authorKind === "RESIDENT" &&
    (!entry.authorResidentId || entry.authorResidentId === resident.id)
  );
}

function toResidentSafeServiceRequest(
  sr: OwnerServiceRequestDto,
  resident: OwnerResidentDto,
): ResidentServiceRequestDto {
  const safeActivities: ResidentServiceRequestActivityDto[] = sr.activityLog
    .filter((entry) => {
      if (entry.visibility === "INTERNAL_ONLY") {
        return false;
      }
      // Never expose internal owner/staff work notes to resident portal (use explicit authorship metadata, not display names).
      if (entry.entryType === "WORK_NOTE") {
        return isResidentAuthoredActivityEntry(entry, resident);
      }
      return true;
    })
    .map((entry) => {
      const isOwnEntry = isResidentAuthoredActivityEntry(entry, resident);
      return {
        id: entry.id,
        entryType: entry.entryType,
        action: entry.action,
        fromStatus: entry.fromStatus,
        toStatus: entry.toStatus,
        noteText: isOwnEntry
          ? entry.noteText
          : (entry.entryType === "STATUS_CHANGE" ||
                entry.entryType === "RESOLUTION") &&
              entry.toStatus === "RESOLVED"
            ? entry.noteText
            : undefined,
        timestampIso: entry.timestampIso,
        actorLabel: isOwnEntry ? "You (Resident)" : "Property Team",
      };
    });

  const isCreatedByResident =
    sr.createdByKind === "RESIDENT" &&
    sr.createdByResidentId === resident.id;

  return {
    id: sr.id,
    requestReference: sr.requestReference,
    propertyId: sr.propertyId,
    propertyName: sr.propertyName,
    title: sr.title,
    description: sr.description,
    categoryCode: sr.categoryCode,
    categoryLabel: sr.categoryLabel,
    priority: sr.priority,
    status: sr.status,
    roomNo: sr.roomNo,
    reportedDate: sr.reportedDate,
    reportedAtIso: sr.reportedAtIso,
    targetResolutionDate: sr.targetResolutionDate,
    resolvedAtIso: sr.resolvedAtIso,
    resolutionNotes: sr.resolutionNotes,
    createdBy: isCreatedByResident
      ? "Submitted via Resident Portal"
      : "Logged on your behalf by Property Desk",
    updatedAtIso: sr.updatedAtIso,
    activityLog: safeActivities,
  };
}

function toResidentSafeMoveOutRequest(
  req: ResidentMoveOutRequestDto,
): ResidentMoveOutRequestDto {
  return {
    id: req.id,
    requestReference: req.requestReference,
    orgId: req.orgId,
    residentId: req.residentId,
    residentReference: req.residentReference,
    propertyId: req.propertyId,
    expectedMoveOutDate: req.expectedMoveOutDate,
    reason: req.reason,
    status: req.status,
    createdAtIso: req.createdAtIso,
    reviewedAtIso: req.reviewedAtIso,
    checkoutStatus: req.checkoutStatus ?? req.checkoutMetadata?.checkoutStatus,
    actualCheckoutDate:
      req.actualCheckoutDate ?? req.checkoutMetadata?.actualCheckoutDate,
    checkoutCompletedAtIso:
      req.checkoutCompletedAtIso ?? req.checkoutMetadata?.completedAtIso,
    // Strictly strip Owner-only decision & internal inspection/financial metadata
    // (reviewedBy, ownerDecisionNote, checkoutMetadata)
    isDemoMock: true,
  };
}

function toResidentSafeMealSchedule(
  entry: OwnerMealScheduleEntryDto,
): ResidentMealScheduleEntryDto {
  return {
    id: entry.id,
    scheduleReference: entry.scheduleReference,
    scheduleDate: entry.scheduleDate,
    dayCode: entry.dayCode,
    dayLabel: entry.dayLabel,
    slotCode: entry.slotCode,
    slotLabel: entry.slotLabel,
    timeWindow: entry.timeWindow,
    mealName: entry.mealName,
    description: entry.description,
    dietType: entry.dietType,
    dietLabel: entry.dietLabel,
    publishStatus: "PUBLISHED",
    isDemoMock: true,
  };
}

function toResidentSafeMealPlan(
  plan: OwnerMealPlanDto,
): ResidentMealPlanDto {
  return {
    id: plan.id,
    planReference: plan.planReference,
    name: plan.name,
    description: plan.description,
    includedSlots: [...plan.includedSlots],
    dietType: plan.dietType,
    monthlyPrice: plan.monthlyPrice,
    billingInterval: plan.billingInterval,
    isDemoMock: true,
  };
}

function toResidentSafeMealSubscription(
  sub: OwnerMealSubscriptionDto,
): ResidentMealSubscriptionDto {
  return {
    id: sub.id,
    subscriptionReference: sub.subscriptionReference,
    mealPlanId: sub.mealPlanId,
    mealPlanReference: sub.mealPlanReference,
    mealPlanName: sub.mealPlanName,
    planPrice: sub.planPrice,
    billingInterval: sub.billingInterval,
    startDate: sub.startDate,
    endDate: sub.endDate,
    // Strip orgId, propertyId, residentId/name/room, internal notes, activityLog (staff actors & internal notes), timestamps
    status: sub.status,
    isDemoMock: true,
  };
}

function toResidentSafeMealAttendance(
  att: OwnerMealAttendanceDto,
): ResidentMealAttendanceDto {
  return {
    id: att.id,
    attendanceReference: att.attendanceReference,
    attendanceDate: att.attendanceDate,
    slotCode: att.slotCode,
    slotLabel: att.slotLabel,
    // Strip orgId, propertyId, residentId/name/room, subscriptionId, internal notes, recordedBy, recordedAtIso
    status: att.status,
    isDemoMock: true,
  };
}

function toResidentSafeMealRequest(
  req: StoredResidentMealRequestRecord,
): ResidentMealRequestDto {
  return {
    id: req.id,
    requestReference: req.requestReference,
    requestType: req.requestType,
    mealPlanId: req.mealPlanId,
    mealPlanName: req.mealPlanName,
    preferredStartDate: req.preferredStartDate,
    dietaryPreference: req.dietaryPreference,
    reason: req.reason,
    status: req.status,
    createdAtIso: req.createdAtIso,
    reviewedAtIso: req.reviewedAtIso,
    // Strictly strip orgId, residentId/reference/name, propertyId, reviewedBy, ownerDecisionNote, resultingSubscriptionId
    isDemoMock: true,
  };
}

function toResidentSafeRenewalRequest(
  req: ResidentRenewalRequestDto,
): ResidentRenewalRequestDto {
  return {
    id: req.id,
    requestReference: req.requestReference,
    orgId: req.orgId,
    residentId: req.residentId,
    residentReference: req.residentReference,
    propertyId: req.propertyId,
    bookingId: req.bookingId,
    bookingReference: req.bookingReference,
    previousEndDate: req.previousEndDate,
    requestedNewEndDate: req.requestedNewEndDate,
    additionalDays: req.additionalDays,
    monthlyRentSnapshot: req.monthlyRentSnapshot,
    estimatedExtensionAmount: req.estimatedExtensionAmount,
    estimateDisclaimer: req.estimateDisclaimer,
    residentNote: req.residentNote,
    status: req.status,
    rejectionReason: req.rejectionReason,
    createdAtIso: req.createdAtIso,
    reviewedAtIso: req.reviewedAtIso,
    // Strictly strip Owner-only internal metadata (reviewedBy, internalOwnerNote)
    isDemoMock: true,
  };
}

function nextSequenceRef(refs: string[], prefix: string): string {
  const regex = new RegExp(`${prefix}-\\d{4}-(\\d+)`);
  const nums = refs
    .map((r) => {
      const m = r.match(regex);
      return m ? Number(m[1]) : 0;
    })
    .filter((n) => !Number.isNaN(n));
  const nextNum = (nums.length > 0 ? Math.max(...nums) : 0) + 1;
  return `${prefix}-2026-${String(nextNum).padStart(4, "0")}`;
}

export class MockResidentPortalRepository implements IResidentPortalRepository {
  async getDashboard(): Promise<ApiResponse<ResidentDashboardDto>> {
    const auth = resolveAuthenticatedResident();
    if (!auth.ok) return buildError(auth.status, auth.message);
    const { caller, resident, property } = auth;

    const pub = resolvePropertyPublicSnapshot(property, caller.orgId);
    const billing = resolveResidentBilling(resident, property, caller.orgId);
    const firstName = resident.fullName.trim().split(/\s+/)[0] || resident.fullName;

    const residentRequests = runtimeServiceRequests
      .filter(
        (sr) =>
          sr.orgId === caller.orgId &&
          sr.propertyId === property.id &&
          sr.residentId === resident.id,
      )
      .sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso))
      .map((sr) => toResidentSafeServiceRequest(sr, resident));

    const openRequests = residentRequests.filter((sr) =>
      isServiceRequestUnresolved(sr.status),
    );
    const resolvedRequests = residentRequests.filter(
      (sr) => sr.status === "RESOLVED" || sr.status === "CLOSED",
    );

    const mealCfg = runtimePropertyMealConfigs.find(
      (c) => c.orgId === caller.orgId && c.propertyId === property.id,
    );
    const mealsServiceEnabled = mealCfg?.mealsServiceEnabled ?? false;

    const rawActiveSubscription = mealsServiceEnabled
      ? runtimeMealSubscriptions.find(
          (sub) =>
            sub.orgId === caller.orgId &&
            sub.propertyId === property.id &&
            sub.residentId === resident.id &&
            (sub.status === "ACTIVE" || sub.status === "PAUSED"),
        )
      : undefined;
    const activeSubscription = rawActiveSubscription
      ? toResidentSafeMealSubscription(rawActiveSubscription)
      : undefined;

    const rawPendingMeal = runtimeResidentMealRequests.find(
      (mr) =>
        mr.orgId === caller.orgId &&
        mr.propertyId === property.id &&
        mr.residentId === resident.id &&
        mr.status === "PENDING_OWNER_REVIEW",
    );
    const pendingMealReq = rawPendingMeal
      ? toResidentSafeMealRequest(rawPendingMeal)
      : undefined;

    const todayPublishedMeals = mealsServiceEnabled
      ? runtimeMealSchedules
          .filter(
            (s) =>
              s.orgId === caller.orgId &&
              s.propertyId === property.id &&
              s.publishStatus === "PUBLISHED",
          )
          .slice(0, 4)
          .map(toResidentSafeMealSchedule)
      : [];

    const rawPendingMoveOut = runtimeResidentMoveOutRequests.find(
      (req) =>
        req.orgId === caller.orgId &&
        req.propertyId === property.id &&
        req.residentId === resident.id &&
        req.status === "PENDING_OWNER_REVIEW",
    );
    const pendingMoveOutRequest = rawPendingMoveOut
      ? toResidentSafeMoveOutRequest(rawPendingMoveOut)
      : undefined;

    const onboardingRec = resident.sourceBookingId
      ? runtimeOnboardingRecords.find(
          (o) =>
            o.orgId === caller.orgId &&
            o.bookingId === resident.sourceBookingId &&
            o.propertyId === property.id,
        )
      : undefined;
    const actualCheckInDate =
      resident.residentStatus === "RESERVED"
        ? undefined
        : onboardingRec?.actualCheckInDate ?? resident.moveInDate;
    const onboardingStatusLabel =
      resident.residentStatus === "RESERVED"
        ? "Pre-Arrival Onboarding Pending"
        : "Check-In & Onboarding Completed";

    return buildSuccess(
      {
        resident: {
          id: resident.id,
          residentReference: resident.residentReference,
          fullName: resident.fullName,
          firstName,
          phone: resident.phone,
          email: resident.email,
          residentStatus: resident.residentStatus,
          origin: resident.origin,
        },
        property: {
          id: property.id,
          code: property.code,
          name: pub.displayName,
          slug: property.slug,
          locality: pub.locality,
          city: pub.city,
          accommodationTypeLabel: pub.accommodationTypeLabel,
          contactPhone: pub.contactPhone,
          contactEmail: pub.contactEmail,
        },
        stay: {
          roomCategoryId: resident.roomCategoryId,
          roomCategoryName: resident.roomCategoryName,
          sharingLabel: resident.sharingLabel,
          occupancyMode: resident.occupancyMode,
          assignedRoomNo: resident.assignedRoomNo,
          assignedBedLabel: resident.assignedBedLabel,
          moveInDate: resident.moveInDate,
          actualCheckInDate,
          expectedMoveOutDate: resident.expectedMoveOutDate,
          actualMoveOutDate: resident.actualMoveOutDate,
          noticeDate: resident.noticeDate,
          onboardingStatusLabel,
          monthlyRent: resident.monthlyRent,
          securityDeposit: resident.securityDeposit,
        },
        billing: {
          totalPayable: billing.totalPayable,
          totalPaid: billing.totalPaid,
          outstandingAmount: billing.outstandingAmount,
          paymentStatus: billing.paymentStatus,
          nextPaymentDueDate: billing.nextPaymentDueDate,
          hasLinkedBooking: billing.hasLinkedBooking,
          linkedBookingReference: billing.linkedBookingReference,
          recentPayments: billing.payments.slice(0, 4),
        },
        meals: {
          mealsServiceEnabled,
          activeSubscription,
          pendingRequest: pendingMealReq,
          todayPublishedMeals,
        },
        serviceRequests: {
          openCount: openRequests.length,
          resolvedCount: resolvedRequests.length,
          recentRequests: residentRequests.slice(0, 4),
        },
        pendingMoveOutRequest,
      },
      caller.orgId,
    );
  }

  async getStayDetails(): Promise<ApiResponse<ResidentStayDetailsDto>> {
    const auth = resolveAuthenticatedResident();
    if (!auth.ok) return buildError(auth.status, auth.message);
    const { caller, resident, property } = auth;
    const pub = resolvePropertyPublicSnapshot(property, caller.orgId);

    const moveOutRequests = runtimeResidentMoveOutRequests
      .filter(
        (r) =>
          r.orgId === caller.orgId &&
          r.propertyId === property.id &&
          r.residentId === resident.id,
      )
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso))
      .map(toResidentSafeMoveOutRequest);

    const hasPendingMoveOut = moveOutRequests.some(
      (r) => r.status === "PENDING_OWNER_REVIEW",
    );
    const onboardingRec = resident.sourceBookingId
      ? runtimeOnboardingRecords.find(
          (o) =>
            o.orgId === caller.orgId &&
            o.bookingId === resident.sourceBookingId &&
            o.propertyId === property.id,
        )
      : undefined;
    const actualCheckInDate =
      resident.residentStatus === "RESERVED"
        ? undefined
        : onboardingRec?.actualCheckInDate ?? resident.moveInDate;
    const onboardingStatusLabel =
      resident.residentStatus === "RESERVED"
        ? "Pre-Arrival Onboarding Pending"
        : "Check-In & Onboarding Completed";

    const renewalRequests = runtimeResidentRenewalRequests
      .filter(
        (r) =>
          r.orgId === caller.orgId &&
          r.propertyId === property.id &&
          r.residentId === resident.id,
      )
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso))
      .map(toResidentSafeRenewalRequest);

    const linkedBooking = resident.sourceBookingId
      ? runtimeBookings.find(
          (b) =>
            b.orgId === caller.orgId &&
            b.id === resident.sourceBookingId &&
            b.propertyId === property.id,
        )
      : undefined;
    const hasPendingRenewal = renewalRequests.some(
      (r) => r.status === "PENDING_OWNER_REVIEW",
    );
    const moveOutConflict = evaluateRenewalMoveOutConflict(resident, linkedBooking);
    const currentEndDate =
      linkedBooking?.expectedMoveOutDate ?? resident.expectedMoveOutDate;

    let renewalIneligibilityReason: string | undefined;
    if (resident.residentStatus !== "ACTIVE") {
      renewalIneligibilityReason = `Stay extensions are only available for Active residents (current status: ${resident.residentStatus}).`;
    } else if (!linkedBooking || linkedBooking.bookingStatus !== "CHECKED_IN") {
      renewalIneligibilityReason =
        "Stay extension requires an active Checked-In booking linked to your stay.";
    } else if (!currentEndDate) {
      renewalIneligibilityReason =
        "Your current stay has no defined end date; contact your property desk for monthly continuation terms.";
    } else if (moveOutConflict.hasConflict) {
      renewalIneligibilityReason = moveOutConflict.conflictMessage;
    } else if (hasPendingRenewal) {
      renewalIneligibilityReason =
        "A stay extension request is already awaiting Owner review.";
    }

    return buildSuccess(
      {
        residentId: resident.id,
        residentReference: resident.residentReference,
        fullName: resident.fullName,
        residentStatus: resident.residentStatus,
        property: {
          id: property.id,
          code: property.code,
          name: pub.displayName,
          slug: property.slug,
          locality: pub.locality,
          city: pub.city,
          accommodationTypeLabel: pub.accommodationTypeLabel,
          publicAddressNote: pub.publicAddressNote,
          contactPhone: pub.contactPhone,
          contactEmail: pub.contactEmail,
        },
        roomCategoryName: resident.roomCategoryName,
        sharingLabel: resident.sharingLabel,
        occupancyMode: resident.occupancyMode,
        assignedRoomNo: resident.assignedRoomNo,
        assignedBedLabel: resident.assignedBedLabel,
        moveInDate: resident.moveInDate,
        actualCheckInDate,
        expectedMoveOutDate: currentEndDate,
        actualMoveOutDate: resident.actualMoveOutDate,
        noticeDate: resident.noticeDate,
        onboardingStatusLabel,
        noticeReason: resident.noticeReason,
        monthlyRent: resident.monthlyRent,
        securityDeposit: resident.securityDeposit,
        includedServices: pub.includedServices,
        houseRules: pub.houseRules,
        moveOutRequests,
        canSubmitMoveOutRequest:
          resident.residentStatus === "ACTIVE" && !hasPendingMoveOut,
        renewalRequests,
        canSubmitRenewalRequest: !renewalIneligibilityReason,
        renewalIneligibilityReason,
      },
      caller.orgId,
    );
  }

  async requestMoveOutNotice(
    input: RequestResidentMoveOutNoticeInput,
  ): Promise<ApiResponse<ResidentMoveOutRequestDto>> {
    const auth = resolveAuthenticatedResident();
    if (!auth.ok) return buildError(auth.status, auth.message);
    const { caller, resident, property } = auth;

    if (input.idempotencyKey) {
      const cached = moveOutRequestIdempotency.get(
        caller,
        "requestMoveOutNotice",
        resident.id,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, caller.orgId);
      }
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Unable to submit move-out notice request right now (simulated failure). Please retry.",
      );
    }

    if (resident.residentStatus !== "ACTIVE") {
      return buildError(
        422,
        `Move-out notice requests can only be submitted while stay status is Active (current status: ${resident.residentStatus}).`,
      );
    }

    const existingPending = runtimeResidentMoveOutRequests.find(
      (r) =>
        r.orgId === caller.orgId &&
        r.residentId === resident.id &&
        r.propertyId === property.id &&
        r.status === "PENDING_OWNER_REVIEW",
    );
    if (existingPending) {
      return buildError(
        409,
        `A move-out notice request (${existingPending.requestReference}) is already awaiting Owner review.`,
      );
    }

    const cleanDate = input.expectedMoveOutDate.trim();
    const todayIso = getTodayIsoDate();
    if (!isValidCalendarIsoDate(cleanDate) || cleanDate < todayIso) {
      return buildError(422, "Provide a valid upcoming expected move-out date.", {
        expectedMoveOutDate: ["Expected move-out date cannot be in the past."],
      });
    }
    if (input.reason.trim().length < 10) {
      return buildError(422, "Please describe the move-out reason (at least 10 characters).", {
        reason: ["Reason must be at least 10 characters."],
      });
    }

    const now = new Date().toISOString();
    const requestRef = nextSequenceRef(
      runtimeResidentMoveOutRequests
        .filter((r) => r.orgId === caller.orgId)
        .map((r) => r.requestReference),
      "MOR",
    );

    const requestRecord: ResidentMoveOutRequestDto = {
      id: `mor_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      requestReference: requestRef,
      orgId: caller.orgId,
      residentId: resident.id,
      residentReference: resident.residentReference,
      propertyId: property.id,
      expectedMoveOutDate: cleanDate,
      reason: input.reason.trim(),
      status: "PENDING_OWNER_REVIEW",
      createdAtIso: now,
      isDemoMock: true,
    };

    try {
      let safeDto: ResidentMoveOutRequestDto | undefined;
      executeWithStoreRollback(
        [
          snapshotArrayStore(runtimeResidentMoveOutRequests),
          snapshotArrayStore(runtimeResidents),
        ],
        () => {
          const liveResident = runtimeResidents.find(
            (r) =>
              r.orgId === caller.orgId &&
              r.id === resident.id &&
              r.propertyId === property.id,
          )!;
          // Important: Do NOT release assigned room/bed or auto-complete checkout!
          // Owner reviews and processes official NOTICE_PERIOD / check-out in /admin/residents.
          runtimeResidentMoveOutRequests.unshift(requestRecord);
          liveResident.activityLog.unshift({
            id: `res_act_mor_${Date.now()}`,
            timestampIso: now,
            actorLabel: `${liveResident.fullName} (Resident Portal)`,
            action: `Submitted move-out notice request ${requestRef} for owner review`,
            note: `Requested move-out on ${cleanDate}: ${requestRecord.reason}`,
          });
          liveResident.updatedAtIso = now;

          persistRuntimeResidentRequests();
          persistRuntimeResidents();
          safeDto = toResidentSafeMoveOutRequest(requestRecord);
        },
      );

      if (input.idempotencyKey && safeDto) {
        moveOutRequestIdempotency.set(
          caller,
          "requestMoveOutNotice",
          resident.id,
          input.idempotencyKey,
          safeDto,
        );
      }
      return buildSuccess(safeDto!, caller.orgId);
    } catch {
      return buildError(
        500,
        "Unable to persist move-out notice request cleanly. All changes were rolled back — please retry.",
      );
    }
  }

  async cancelPendingMoveOutRequest(
    requestId: string,
  ): Promise<ApiResponse<ResidentMoveOutRequestDto>> {
    const auth = resolveAuthenticatedResident();
    if (!auth.ok) return buildError(auth.status, auth.message);
    const { caller, resident, property } = auth;

    if (TERMINAL_RESIDENT_STATUSES.has(resident.residentStatus)) {
      return buildError(
        409,
        `Move-out requests cannot be modified after stay has ended (current status: ${resident.residentStatus}).`,
      );
    }

    const req = runtimeResidentMoveOutRequests.find(
      (r) => r.orgId === caller.orgId && r.id === requestId.trim(),
    );
    if (!req) return buildError(404, "Move-out notice request not found.");
    if (req.residentId !== resident.id || req.propertyId !== property.id) {
      return buildError(
        403,
        "Not authorized to withdraw another resident's move-out request.",
      );
    }
    if (req.status !== "PENDING_OWNER_REVIEW") {
      return buildError(
        409,
        `Only pending move-out requests can be withdrawn (current status: ${req.status}).`,
      );
    }

    try {
      let safeDto: ResidentMoveOutRequestDto | undefined;
      executeWithStoreRollback(
        [snapshotArrayStore(runtimeResidentMoveOutRequests)],
        () => {
          const liveReq = runtimeResidentMoveOutRequests.find(
            (r) =>
              r.orgId === caller.orgId &&
              r.id === req.id &&
              r.residentId === resident.id &&
              r.propertyId === property.id,
          )!;
          liveReq.status = "WITHDRAWN";
          persistRuntimeResidentRequests();
          safeDto = toResidentSafeMoveOutRequest(liveReq);
        },
      );
      return buildSuccess(safeDto!, caller.orgId);
    } catch {
      return buildError(
        500,
        "Unable to withdraw move-out notice request cleanly. Please retry.",
      );
    }
  }

  async submitRenewalRequest(
    input: SubmitResidentRenewalInput,
  ): Promise<ApiResponse<ResidentRenewalRequestDto>> {
    const auth = resolveAuthenticatedResident();
    if (!auth.ok) return buildError(auth.status, auth.message);
    const { caller, resident, property } = auth;

    if (input.idempotencyKey) {
      const cached = renewalRequestIdempotency.get(
        caller,
        "submitRenewalRequest",
        resident.id,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, caller.orgId);
      }
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Unable to submit stay extension request right now (simulated failure). Please retry.",
      );
    }

    if (resident.residentStatus !== "ACTIVE") {
      return buildError(
        409,
        `Stay extension requests require an Active checked-in stay (current status: ${resident.residentStatus}).`,
      );
    }

    const linkedBooking = resident.sourceBookingId
      ? runtimeBookings.find(
          (b) =>
            b.orgId === caller.orgId &&
            b.id === resident.sourceBookingId &&
            b.propertyId === property.id,
        )
      : undefined;
    if (!linkedBooking || linkedBooking.bookingStatus !== "CHECKED_IN") {
      return buildError(
        422,
        "Stay extension requires an active Checked-In booking linked to your stay.",
      );
    }

    const moveOutConflict = evaluateRenewalMoveOutConflict(resident, linkedBooking);
    if (moveOutConflict.hasConflict) {
      return buildError(
        409,
        moveOutConflict.conflictMessage ??
          "Existing move-out or checkout state blocks stay extension.",
      );
    }

    const existingPending = runtimeResidentRenewalRequests.find(
      (r) =>
        r.orgId === caller.orgId &&
        r.residentId === resident.id &&
        r.propertyId === property.id &&
        r.status === "PENDING_OWNER_REVIEW",
    );
    if (existingPending) {
      return buildError(
        409,
        `A stay extension request (${existingPending.requestReference}) is already awaiting Owner review.`,
      );
    }

    const currentEndDate =
      linkedBooking.expectedMoveOutDate ?? resident.expectedMoveOutDate;
    if (!currentEndDate || !isValidCalendarIsoDate(currentEndDate)) {
      return buildError(
        422,
        "Your current booking does not have a valid planned end date to extend from.",
      );
    }

    const cleanNewEndDate = input.requestedNewEndDate.trim();
    if (!isValidCalendarIsoDate(cleanNewEndDate)) {
      return buildError(422, "Provide a valid requested end date (YYYY-MM-DD).", {
        requestedNewEndDate: ["Enter a valid calendar date (YYYY-MM-DD)."],
      });
    }
    if (cleanNewEndDate <= currentEndDate) {
      return buildError(
        422,
        `Requested new end date must be strictly after your current stay end date (${currentEndDate}).`,
        {
          requestedNewEndDate: [
            `Select a date after ${currentEndDate}.`,
          ],
        },
      );
    }

    const additionalDays = computeCalendarDaysBetween(
      currentEndDate,
      cleanNewEndDate,
    );
    const monthlyRent = linkedBooking.pricing.monthlyRent ?? resident.monthlyRent;
    const estimate = calculateRenewalEstimate(monthlyRent, additionalDays);
    const now = new Date().toISOString();
    const requestReference = nextSequenceRef(
      runtimeResidentRenewalRequests
        .filter((r) => r.orgId === caller.orgId)
        .map((r) => r.requestReference),
      "REN",
    );

    const record: ResidentRenewalRequestDto = {
      id: `ren_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      requestReference,
      orgId: caller.orgId,
      residentId: resident.id,
      residentReference: resident.residentReference,
      propertyId: property.id,
      bookingId: linkedBooking.id,
      bookingReference: linkedBooking.bookingReference,
      previousEndDate: currentEndDate,
      requestedNewEndDate: cleanNewEndDate,
      additionalDays,
      monthlyRentSnapshot: monthlyRent,
      estimatedExtensionAmount: estimate.estimatedAmount,
      estimateDisclaimer: RENEWAL_ESTIMATE_DISCLAIMER,
      residentNote: input.note?.trim() || undefined,
      status: "PENDING_OWNER_REVIEW",
      createdAtIso: now,
      isDemoMock: true,
    };

    try {
      let safeDto: ResidentRenewalRequestDto | undefined;
      executeWithStoreRollback(
        [
          snapshotArrayStore(runtimeResidentRenewalRequests),
          snapshotArrayStore(runtimeResidents),
        ],
        () => {
          const liveResident = runtimeResidents.find(
            (r) =>
              r.orgId === caller.orgId &&
              r.id === resident.id &&
              r.propertyId === property.id,
          )!;
          // Important: NEVER mutate booking dates, payments, or bed occupancy on submission!
          runtimeResidentRenewalRequests.unshift(record);
          liveResident.activityLog.unshift({
            id: `res_act_ren_${Date.now()}`,
            timestampIso: now,
            actorLabel: `${liveResident.fullName} (Resident Portal)`,
            action: `Submitted stay extension request ${requestReference} for owner review`,
            note: `Requested extension from ${currentEndDate} to ${cleanNewEndDate} (+${additionalDays} days).`,
          });
          liveResident.updatedAtIso = now;

          persistRuntimeRenewalRequests();
          persistRuntimeResidents();
          safeDto = toResidentSafeRenewalRequest(record);
        },
      );

      if (input.idempotencyKey && safeDto) {
        renewalRequestIdempotency.set(
          caller,
          "submitRenewalRequest",
          resident.id,
          input.idempotencyKey,
          safeDto,
        );
      }
      return buildSuccess(safeDto!, caller.orgId);
    } catch {
      return buildError(
        500,
        "Unable to persist stay extension request cleanly. Changes were rolled back — please retry.",
      );
    }
  }

  async cancelPendingRenewalRequest(
    requestId: string,
  ): Promise<ApiResponse<ResidentRenewalRequestDto>> {
    const auth = resolveAuthenticatedResident();
    if (!auth.ok) return buildError(auth.status, auth.message);
    const { caller, resident, property } = auth;

    if (TERMINAL_RESIDENT_STATUSES.has(resident.residentStatus)) {
      return buildError(
        409,
        `Stay renewal requests cannot be modified after stay has ended (current status: ${resident.residentStatus}).`,
      );
    }

    const req = runtimeResidentRenewalRequests.find(
      (r) => r.orgId === caller.orgId && r.id === requestId.trim(),
    );
    if (!req) return buildError(404, "Stay renewal request not found.");
    if (req.residentId !== resident.id || req.propertyId !== property.id) {
      return buildError(
        403,
        "Not authorized to withdraw another resident's stay renewal request.",
      );
    }
    if (req.status !== "PENDING_OWNER_REVIEW") {
      return buildError(
        409,
        `Only pending stay extension requests can be withdrawn (current status: ${req.status}).`,
      );
    }

    try {
      let safeDto: ResidentRenewalRequestDto | undefined;
      executeWithStoreRollback(
        [snapshotArrayStore(runtimeResidentRenewalRequests)],
        () => {
          const liveReq = runtimeResidentRenewalRequests.find(
            (r) =>
              r.orgId === caller.orgId &&
              r.id === req.id &&
              r.residentId === resident.id &&
              r.propertyId === property.id,
          )!;
          liveReq.status = "WITHDRAWN";
          persistRuntimeRenewalRequests();
          safeDto = toResidentSafeRenewalRequest(liveReq);
        },
      );
      return buildSuccess(safeDto!, caller.orgId);
    } catch {
      return buildError(
        500,
        "Unable to withdraw stay renewal request cleanly. Please retry.",
      );
    }
  }

  async getPaymentsWorkspace(): Promise<ApiResponse<ResidentPaymentsWorkspaceDto>> {
    const auth = resolveAuthenticatedResident();
    if (!auth.ok) return buildError(auth.status, auth.message);
    const { caller, resident, property } = auth;
    return buildSuccess(
      resolveResidentBilling(resident, property, caller.orgId),
      caller.orgId,
    );
  }

  async getServiceRequestsWorkspace(): Promise<
    ApiResponse<ResidentServiceRequestsWorkspaceDto>
  > {
    const auth = resolveAuthenticatedResident();
    if (!auth.ok) return buildError(auth.status, auth.message);
    const { caller, resident, property } = auth;

    const categoryOptions = runtimeMasters
      .filter(
        (m) =>
          m.orgId === caller.orgId &&
          m.group === "SERVICE_CATEGORY" &&
          m.isActive,
      )
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const requests = runtimeServiceRequests
      .filter(
        (sr) =>
          sr.orgId === caller.orgId &&
          sr.propertyId === property.id &&
          sr.residentId === resident.id,
      )
      .sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso))
      .map((sr) => toResidentSafeServiceRequest(sr, resident));

    return buildSuccess(
      {
        residentReference: resident.residentReference,
        residentStatus: resident.residentStatus,
        canSubmitOperationalRequests:
          resident.residentStatus === "ACTIVE" ||
          resident.residentStatus === "NOTICE_PERIOD",
        propertyId: property.id,
        propertyName: property.name,
        assignedRoomNo: resident.assignedRoomNo,
        requests,
        categoryOptions,
        allowedPriorities: SERVICE_REQUEST_PRIORITIES.map((p) => p.code),
      },
      caller.orgId,
    );
  }

  async getServiceRequestById(
    requestId: string,
  ): Promise<ApiResponse<ResidentServiceRequestDto>> {
    const auth = resolveAuthenticatedResident();
    if (!auth.ok) return buildError(auth.status, auth.message);
    const { caller, resident, property } = auth;

    const found = runtimeServiceRequests.find(
      (sr) => sr.orgId === caller.orgId && sr.id === requestId.trim(),
    );
    if (!found) {
      return buildError(404, "Service request not found.");
    }
    if (found.residentId !== resident.id || found.propertyId !== property.id) {
      return buildError(
        403,
        "You are not authorized to access a service request belonging to another resident or property.",
      );
    }

    return buildSuccess(
      toResidentSafeServiceRequest(found, resident),
      caller.orgId,
    );
  }

  async createServiceRequest(
    input: CreateResidentServiceRequestInput,
  ): Promise<ApiResponse<ResidentServiceRequestDto>> {
    const auth = resolveAuthenticatedResident();
    if (!auth.ok) return buildError(auth.status, auth.message);
    const { caller, resident, property } = auth;

    if (input.idempotencyKey) {
      const cached = srCreateIdempotency.get(
        caller,
        "createServiceRequest",
        resident.id,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, caller.orgId);
      }
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Unable to submit service request right now (simulated failure). Your inputs are preserved — please retry.",
      );
    }

    const title = input.title.trim();
    const description = input.description.trim();
    const fieldErrors: Record<string, string[]> = {};

    if (
      resident.residentStatus !== "ACTIVE" &&
      resident.residentStatus !== "NOTICE_PERIOD"
    ) {
      return buildError(
        409,
        `Stay-related service requests are disabled while stay status is ${resident.residentStatus}.`,
      );
    }

    if (title.length < 5) {
      fieldErrors.title = ["Issue title must be at least 5 characters."];
    }
    if (description.length < 12) {
      fieldErrors.description = ["Description must be at least 12 characters."];
    }
    const categoryMaster = runtimeMasters.find(
      (m) =>
        m.orgId === caller.orgId &&
        m.group === "SERVICE_CATEGORY" &&
        m.isActive &&
        m.code === input.categoryCode.trim(),
    );
    if (!categoryMaster) {
      fieldErrors.categoryCode = ["Select a valid active service category."];
    }
    if (!SERVICE_REQUEST_PRIORITIES.some((p) => p.code === input.priority)) {
      fieldErrors.priority = ["Select a valid priority level."];
    }

    if (Object.keys(fieldErrors).length > 0) {
      return buildError(422, "Please fix highlighted service request fields.", fieldErrors);
    }

    const linkedRoom = resident.assignedRoomId
      ? runtimeRooms.find(
          (room) =>
            room.orgId === caller.orgId &&
            room.id === resident.assignedRoomId &&
            room.propertyId === property.id,
        )
      : undefined;

    const now = new Date().toISOString();
    const todayIso = getTodayIsoDate();
    const requestReference = nextSequenceRef(
      runtimeServiceRequests
        .filter((s) => s.orgId === caller.orgId)
        .map((s) => s.requestReference),
      "SR",
    );
    const srId = `sr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const actor = `${resident.fullName} (Resident Portal)`;

    const created: OwnerServiceRequestDto = {
      id: srId,
      requestReference,
      orgId: caller.orgId,
      propertyId: property.id,
      propertyName: property.name,
      propertyCode: property.code,
      title,
      description,
      categoryCode: categoryMaster!.code,
      categoryLabel: categoryMaster!.label,
      priority: input.priority,
      status: "NEW",
      // Strict identity binding: always bind authenticated resident and their assigned property/room
      residentId: resident.id,
      residentReference: resident.residentReference,
      residentName: resident.fullName,
      roomId: linkedRoom?.id ?? resident.assignedRoomId,
      roomNo: linkedRoom?.roomNo ?? resident.assignedRoomNo,
      reportedDate: todayIso,
      reportedAtIso: now,
      isOverdue: false,
      createdBy: actor,
      createdByKind: "RESIDENT",
      createdByResidentId: resident.id,
      updatedBy: actor,
      createdAtIso: now,
      updatedAtIso: now,
      activityLog: [
        {
          id: `sr_act_${Date.now()}`,
          requestId: srId,
          entryType: "CREATED",
          action: "Resident submitted service request via portal",
          toStatus: "NEW",
          timestampIso: now,
          actorLabel: actor,
          authorKind: "RESIDENT",
          authorResidentId: resident.id,
          visibility: "RESIDENT_VISIBLE",
        },
      ],
      isDemoMock: true,
    };

    try {
      let safeDto: ResidentServiceRequestDto | undefined;
      executeWithStoreRollback(
        [snapshotArrayStore(runtimeServiceRequests)],
        () => {
          runtimeServiceRequests.unshift(created);
          persistRuntimeServiceRequests();
          safeDto = toResidentSafeServiceRequest(created, resident);
        },
      );

      if (input.idempotencyKey && safeDto) {
        srCreateIdempotency.set(
          caller,
          "createServiceRequest",
          resident.id,
          input.idempotencyKey,
          safeDto,
        );
      }
      return buildSuccess(safeDto!, caller.orgId);
    } catch {
      return buildError(
        500,
        "Unable to persist service request cleanly. Your submission was rolled back — please retry.",
      );
    }
  }

  async addServiceRequestFollowUp(
    input: AddResidentServiceFollowUpInput,
  ): Promise<ApiResponse<ResidentServiceRequestDto>> {
    const auth = resolveAuthenticatedResident();
    if (!auth.ok) return buildError(auth.status, auth.message);
    const { caller, resident, property } = auth;

    const scopeKey = `${resident.id}:${input.requestId}`;
    if (input.idempotencyKey) {
      const cached = srFollowUpIdempotency.get(
        caller,
        "addServiceRequestFollowUp",
        scopeKey,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, caller.orgId);
      }
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Unable to post follow-up note right now (simulated failure). Please retry.",
      );
    }

    if (
      resident.residentStatus !== "ACTIVE" &&
      resident.residentStatus !== "NOTICE_PERIOD"
    ) {
      return buildError(
        409,
        `Service request follow-ups are disabled while stay status is ${resident.residentStatus}.`,
      );
    }

    const sr = runtimeServiceRequests.find(
      (item) => item.orgId === caller.orgId && item.id === input.requestId.trim(),
    );
    if (!sr) return buildError(404, "Service request not found.");

    if (sr.residentId !== resident.id || sr.propertyId !== property.id) {
      return buildError(
        403,
        "You cannot post follow-up details on another resident's service request.",
      );
    }

    if (sr.status === "CLOSED" || sr.status === "CANCELLED") {
      return buildError(
        409,
        `Cannot add follow-up notes after a request is ${sr.status.toLowerCase()}.`,
      );
    }

    const noteText = input.noteText.trim();
    if (noteText.length < 5) {
      return buildError(422, "Follow-up message must be at least 5 characters.", {
        noteText: ["Enter at least 5 characters."],
      });
    }

    const now = new Date().toISOString();
    const actor = `${resident.fullName} (Resident Portal)`;
    const noteEntry: ServiceRequestActivityEntryDto = {
      id: `sr_act_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      requestId: sr.id,
      entryType: "WORK_NOTE",
      action: "Resident added follow-up note",
      noteText,
      timestampIso: now,
      actorLabel: actor,
      authorKind: "RESIDENT",
      authorResidentId: resident.id,
      visibility: "RESIDENT_VISIBLE",
    };

    try {
      let safeDto: ResidentServiceRequestDto | undefined;
      executeWithStoreRollback(
        [snapshotArrayStore(runtimeServiceRequests)],
        () => {
          const liveSr = runtimeServiceRequests.find(
            (item) =>
              item.orgId === caller.orgId &&
              item.id === sr.id &&
              item.residentId === resident.id &&
              item.propertyId === property.id,
          )!;
          liveSr.activityLog.unshift(noteEntry);
          liveSr.updatedAtIso = now;
          liveSr.updatedBy = actor;
          persistRuntimeServiceRequests();
          safeDto = toResidentSafeServiceRequest(liveSr, resident);
        },
      );

      if (input.idempotencyKey && safeDto) {
        srFollowUpIdempotency.set(
          caller,
          "addServiceRequestFollowUp",
          scopeKey,
          input.idempotencyKey,
          safeDto,
        );
      }
      return buildSuccess(safeDto!, caller.orgId);
    } catch {
      return buildError(
        500,
        "Unable to persist service request follow-up cleanly. Changes were rolled back — please retry.",
      );
    }
  }

  async getMealsWorkspace(): Promise<ApiResponse<ResidentMealsWorkspaceDto>> {
    const auth = resolveAuthenticatedResident();
    if (!auth.ok) return buildError(auth.status, auth.message);
    const { caller, resident, property } = auth;

    const mealCfg = runtimePropertyMealConfigs.find(
      (c) => c.orgId === caller.orgId && c.propertyId === property.id,
    );
    const mealsServiceEnabled = mealCfg?.mealsServiceEnabled ?? false;

    const weeklySchedules = mealsServiceEnabled
      ? runtimeMealSchedules
          .filter(
            (s) =>
              s.orgId === caller.orgId &&
              s.propertyId === property.id &&
              s.publishStatus === "PUBLISHED",
          )
          .sort((a, b) => a.scheduleDate.localeCompare(b.scheduleDate))
          .map(toResidentSafeMealSchedule)
      : [];

    const availablePlans = mealsServiceEnabled
      ? runtimeMealPlans
          .filter(
            (p) =>
              p.orgId === caller.orgId &&
              p.propertyId === property.id &&
              p.status === "ACTIVE",
          )
          .map(toResidentSafeMealPlan)
      : [];

    const residentSubscriptions = runtimeMealSubscriptions
      .filter(
        (s) =>
          s.orgId === caller.orgId &&
          s.propertyId === property.id &&
          s.residentId === resident.id,
      )
      .sort((a, b) => b.startDate.localeCompare(a.startDate))
      .map(toResidentSafeMealSubscription);

    const currentSubscription = residentSubscriptions.find(
      (s) => s.status === "ACTIVE" || s.status === "PAUSED",
    );

    const attendanceHistory = runtimeMealAttendance
      .filter(
        (a) =>
          a.orgId === caller.orgId &&
          a.propertyId === property.id &&
          a.residentId === resident.id,
      )
      .sort((a, b) => b.attendanceDate.localeCompare(a.attendanceDate))
      .map(toResidentSafeMealAttendance);

    const mealRequests = runtimeResidentMealRequests
      .filter(
        (r) =>
          r.orgId === caller.orgId &&
          r.propertyId === property.id &&
          r.residentId === resident.id,
      )
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso))
      .map(toResidentSafeMealRequest);

    return buildSuccess({
      propertyId: property.id,
      propertyName: property.name,
      residentStatus: resident.residentStatus,
      canSubmitOperationalRequests:
        resident.residentStatus === "ACTIVE" ||
        resident.residentStatus === "NOTICE_PERIOD",
      mealsServiceEnabled,
      mealPolicyNote:
        mealCfg?.mealPolicyNote ??
        "In-house meal plan policy details are managed by your property desk.",
      weeklySchedules,
      availablePlans,
      currentSubscription,
      subscriptionHistory: residentSubscriptions,
      attendanceHistory,
      mealRequests,
    });
  }

  async submitMealRequest(
    input: SubmitResidentMealRequestInput,
  ): Promise<ApiResponse<ResidentMealRequestDto>> {
    const auth = resolveAuthenticatedResident();
    if (!auth.ok) return buildError(auth.status, auth.message);
    const { caller, resident, property } = auth;

    const rawInput = input as SubmitResidentMealRequestInput & {
      orgId?: unknown;
      residentId?: unknown;
      propertyId?: unknown;
      status?: unknown;
      reviewedBy?: unknown;
      ownerDecisionNote?: unknown;
      resultingSubscriptionId?: unknown;
    };
    if (
      (rawInput.orgId !== undefined && rawInput.orgId !== caller.orgId) ||
      (rawInput.residentId !== undefined && rawInput.residentId !== resident.id) ||
      (rawInput.propertyId !== undefined && rawInput.propertyId !== property.id)
    ) {
      return buildError(
        403,
        "Access denied: tampered organization, resident, or property identifier is not permitted.",
      );
    }
    if (
      (rawInput.status !== undefined &&
        rawInput.status !== "PENDING_OWNER_REVIEW") ||
      rawInput.reviewedBy !== undefined ||
      rawInput.ownerDecisionNote !== undefined ||
      rawInput.resultingSubscriptionId !== undefined
    ) {
      return buildError(
        403,
        "Residents cannot set approval status or owner review fields on meal requests.",
      );
    }

    const validRequestTypes: ResidentMealRequestType[] = [
      "ENROLL",
      "PAUSE",
      "RESUME",
      "CANCEL",
    ];
    if (!validRequestTypes.includes(input.requestType)) {
      return buildError(422, "Invalid meal request type.");
    }

    if (input.idempotencyKey) {
      const cached = mealRequestIdempotency.get(
        caller,
        "submitMealRequest",
        resident.id,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached);
      }
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Unable to submit meal change request right now (simulated failure). Please retry.",
      );
    }

    if (
      resident.residentStatus !== "ACTIVE" &&
      resident.residentStatus !== "NOTICE_PERIOD"
    ) {
      return buildError(
        409,
        `Meal subscription requests cannot be submitted after move-out or when stay is inactive (current status: ${resident.residentStatus}).`,
      );
    }

    const mealCfg = runtimePropertyMealConfigs.find(
      (c) => c.orgId === caller.orgId && c.propertyId === property.id,
    );
    if (!mealCfg?.mealsServiceEnabled) {
      return buildError(
        422,
        "In-house meal service is currently disabled for your property.",
      );
    }

    const duplicatePending = runtimeResidentMealRequests.find(
      (mr) =>
        mr.orgId === caller.orgId &&
        mr.residentId === resident.id &&
        mr.propertyId === property.id &&
        mr.status === "PENDING_OWNER_REVIEW",
    );
    if (duplicatePending) {
      return buildError(
        409,
        `You already have a pending meal request (${duplicatePending.requestReference}) awaiting property review.`,
      );
    }

    if (input.reason.trim().length < 8) {
      return buildError(422, "Please provide a short note (at least 8 characters).", {
        reason: ["Note must be at least 8 characters."],
      });
    }

    const residentSubs = runtimeMealSubscriptions.filter(
      (s) =>
        s.orgId === caller.orgId &&
        s.propertyId === property.id &&
        s.residentId === resident.id,
    );
    const activeSub = residentSubs.find((s) => s.status === "ACTIVE");
    const pausedSub = residentSubs.find((s) => s.status === "PAUSED");

    let targetPlanName: string | undefined;
    if (input.requestType === "ENROLL") {
      if (activeSub || pausedSub) {
        return buildError(
          409,
          "You already have an active or paused meal subscription. Submit a pause/cancel request first.",
        );
      }
      const plan = runtimeMealPlans.find(
        (p) =>
          p.orgId === caller.orgId &&
          p.id === input.mealPlanId?.trim() &&
          p.propertyId === property.id &&
          p.status === "ACTIVE",
      );
      if (!plan) {
        return buildError(422, "Selected meal plan is unavailable for your property.", {
          mealPlanId: ["Select an active meal plan for your property."],
        });
      }
      targetPlanName = plan.name;

      if (input.preferredStartDate?.trim()) {
        const dt = input.preferredStartDate.trim();
        if (!isValidCalendarIsoDate(dt) || dt < getTodayIsoDate()) {
          return buildError(422, "Preferred start date cannot be in the past.", {
            preferredStartDate: ["Select today or a future date."],
          });
        }
      }
    } else if (input.requestType === "PAUSE") {
      if (!activeSub) {
        return buildError(422, "Pause requests require an Active meal subscription.");
      }
      targetPlanName = activeSub.mealPlanName;
    } else if (input.requestType === "RESUME") {
      if (!pausedSub) {
        return buildError(422, "Resume requests require a Paused meal subscription.");
      }
      targetPlanName = pausedSub.mealPlanName;
    } else if (input.requestType === "CANCEL") {
      const targetSub = activeSub ?? pausedSub;
      if (!targetSub) {
        return buildError(422, "No active or paused meal subscription found to cancel.");
      }
      targetPlanName = targetSub.mealPlanName;
    }

    const now = new Date().toISOString();
    const requestReference = nextSequenceRef(
      runtimeResidentMealRequests
        .filter((r) => r.orgId === caller.orgId)
        .map((r) => r.requestReference),
      "MRQ",
    );

    const reqRecord: StoredResidentMealRequestRecord = {
      id: `mrq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      requestReference,
      orgId: caller.orgId,
      residentId: resident.id,
      residentReference: resident.residentReference,
      residentName: resident.fullName,
      propertyId: property.id,
      requestType: input.requestType,
      mealPlanId: input.mealPlanId?.trim() || undefined,
      mealPlanName: targetPlanName,
      preferredStartDate: input.preferredStartDate?.trim() || undefined,
      dietaryPreference: input.dietaryPreference?.trim() || undefined,
      reason: input.reason.trim(),
      status: "PENDING_OWNER_REVIEW",
      createdAtIso: now,
      isDemoMock: true,
    };

    try {
      let safeDto: ResidentMealRequestDto | undefined;
      executeWithStoreRollback(
        [snapshotArrayStore(runtimeResidentMealRequests)],
        () => {
          // Important: NEVER silently auto-approve subscriptions, auto-log attendance, or mutate inventory/finance!
          runtimeResidentMealRequests.unshift(reqRecord);
          persistRuntimeResidentRequests();
          safeDto = toResidentSafeMealRequest(reqRecord);
        },
      );

      if (input.idempotencyKey && safeDto) {
        mealRequestIdempotency.set(
          caller,
          "submitMealRequest",
          resident.id,
          input.idempotencyKey,
          safeDto,
        );
      }
      return buildSuccess(safeDto!);
    } catch {
      return buildError(
        500,
        "Unable to persist meal subscription request cleanly. Changes were rolled back — please retry.",
      );
    }
  }

  async cancelPendingMealRequest(
    requestId: string,
  ): Promise<ApiResponse<ResidentMealRequestDto>> {
    const auth = resolveAuthenticatedResident();
    if (!auth.ok) return buildError(auth.status, auth.message);
    const { caller, resident, property } = auth;

    if (TERMINAL_RESIDENT_STATUSES.has(resident.residentStatus)) {
      return buildError(
        409,
        `Meal requests cannot be modified after stay has ended (current status: ${resident.residentStatus}).`,
      );
    }

    const req = runtimeResidentMealRequests.find(
      (r) => r.orgId === caller.orgId && r.id === requestId.trim(),
    );
    if (!req) return buildError(404, "Meal request not found.");
    if (req.residentId !== resident.id || req.propertyId !== property.id) {
      return buildError(403, "Not authorized to modify another resident's meal request.");
    }
    if (req.status !== "PENDING_OWNER_REVIEW") {
      return buildError(409, "Only pending meal requests can be withdrawn.");
    }

    try {
      let safeDto: ResidentMealRequestDto | undefined;
      executeWithStoreRollback(
        [snapshotArrayStore(runtimeResidentMealRequests)],
        () => {
          const liveReq = runtimeResidentMealRequests.find(
            (r) =>
              r.orgId === caller.orgId &&
              r.id === req.id &&
              r.residentId === resident.id &&
              r.propertyId === property.id,
          )!;
          liveReq.status = "CANCELLED_BY_RESIDENT";
          persistRuntimeResidentRequests();
          safeDto = toResidentSafeMealRequest(liveReq);
        },
      );
      return buildSuccess(safeDto!);
    } catch {
      return buildError(
        500,
        "Unable to withdraw meal request cleanly. Please retry.",
      );
    }
  }

  async getNoticesWorkspace(): Promise<ApiResponse<ResidentNoticesWorkspaceDto>> {
    const auth = resolveAuthenticatedResident();
    if (!auth.ok) return buildError(auth.status, auth.message);
    const { caller, property } = auth;
    const pub = resolvePropertyPublicSnapshot(property, caller.orgId);

    const mealCfg = runtimePropertyMealConfigs.find(
      (c) => c.orgId === caller.orgId && c.propertyId === property.id,
    );

    const facilities = MOCK_PUBLIC_AMENITIES.filter(
      (am) => am.isActive && pub.amenityCodes.includes(am.code),
    ).sort((a, b) => a.sortOrder - b.sortOrder);

    return buildSuccess(
      {
        property: {
          id: property.id,
          name: pub.displayName,
          locality: pub.locality,
          city: pub.city,
          publicAddressNote: pub.publicAddressNote,
          contactPhone: pub.contactPhone,
          contactEmail: pub.contactEmail,
        },
        // Honest empty state: no separate Owner Announcement CMS exists yet.
        announcements: [],
        houseRules: pub.houseRules,
        customRuleHighlights: pub.customRuleHighlights.map((r) => ({
          id: r.id,
          title: r.title,
          summary: r.summary,
        })),
        mealsServiceEnabled: mealCfg?.mealsServiceEnabled ?? false,
        mealPolicyNote:
          mealCfg?.mealPolicyNote ??
          "Refer to weekly menu timings published for your residence.",
        facilities,
      },
      caller.orgId,
    );
  }

  async getProfile(): Promise<ApiResponse<ResidentProfileDto>> {
    const auth = resolveAuthenticatedResident();
    if (!auth.ok) return buildError(auth.status, auth.message);
    const { caller, resident, property } = auth;

    return buildSuccess(
      {
        residentId: resident.id,
        residentReference: resident.residentReference,
        fullName: resident.fullName,
        phone: resident.phone,
        email: resident.email ?? "",
        permanentAddress: resident.permanentAddress ?? "",
        propertyId: property.id,
        propertyName: property.name,
        propertyCode: property.code,
        residentStatus: resident.residentStatus,
        demoAccountEmail:
          resident.email ?? `${resident.residentReference.toLowerCase()}@example.test`,
        demoRoleLabel: "RESIDENT · Demo Account",
      },
      caller.orgId,
    );
  }

  async updateSelfProfile(
    input: UpdateResidentSelfProfileInput,
  ): Promise<ApiResponse<ResidentProfileDto>> {
    const auth = resolveAuthenticatedResident();
    if (!auth.ok) return buildError(auth.status, auth.message);
    const { caller, resident, property } = auth;

    if (input.idempotencyKey) {
      const cached = profileUpdateIdempotency.get(
        caller,
        "updateSelfProfile",
        resident.id,
        input.idempotencyKey,
      );
      if (cached) {
        return buildSuccess(cached, caller.orgId);
      }
    }
    if (shouldSimulateFailure(input.simulateFailure)) {
      return buildError(
        500,
        "Unable to update contact details right now (simulated failure). Please retry.",
      );
    }

    if (TERMINAL_RESIDENT_STATUSES.has(resident.residentStatus)) {
      return buildError(
        409,
        `Profile contact edits are locked after move-out or cancellation (current status: ${resident.residentStatus}).`,
      );
    }

    const cleanPhone = input.phone.trim();
    const cleanEmail = input.email?.trim() ?? "";
    const cleanAddress = input.permanentAddress?.trim() ?? "";
    const fieldErrors: Record<string, string[]> = {};

    if (!indianPhoneSchema.safeParse(cleanPhone).success) {
      fieldErrors.phone = ["Enter a valid 10-digit Indian mobile number."];
    }
    if (cleanEmail && !emailSchema.safeParse(cleanEmail).success) {
      fieldErrors.email = ["Enter a valid email address."];
    }
    if (cleanAddress.length > 240) {
      fieldErrors.permanentAddress = ["Permanent address must be under 240 characters."];
    }

    if (Object.keys(fieldErrors).length > 0) {
      return buildError(422, "Please correct highlighted profile fields.", fieldErrors);
    }

    // Only update resident's own safe self-service fields; stay, room, rent, status, and emergency contacts remain protected.
    const now = new Date().toISOString();
    try {
      let dto: ResidentProfileDto | undefined;
      executeWithStoreRollback(
        [snapshotArrayStore(runtimeResidents)],
        () => {
          const liveResident = runtimeResidents.find(
            (r) =>
              r.orgId === caller.orgId &&
              r.id === resident.id &&
              r.propertyId === property.id,
          )!;
          liveResident.phone = cleanPhone;
          liveResident.email = cleanEmail || undefined;
          liveResident.permanentAddress = cleanAddress || undefined;
          liveResident.updatedAtIso = now;
          liveResident.activityLog.unshift({
            id: `res_act_prof_${Date.now()}`,
            timestampIso: now,
            actorLabel: `${liveResident.fullName} (Resident Portal)`,
            action: "Updated self-service contact details",
          });
          persistRuntimeResidents();

          dto = {
            residentId: liveResident.id,
            residentReference: liveResident.residentReference,
            fullName: liveResident.fullName,
            phone: liveResident.phone,
            email: liveResident.email ?? "",
            permanentAddress: liveResident.permanentAddress ?? "",
            propertyId: property.id,
            propertyName: property.name,
            propertyCode: property.code,
            residentStatus: liveResident.residentStatus,
            demoAccountEmail:
              liveResident.email ??
              `${liveResident.residentReference.toLowerCase()}@example.test`,
            demoRoleLabel: "RESIDENT · Demo Account",
          };
        },
      );

      if (input.idempotencyKey && dto) {
        profileUpdateIdempotency.set(
          caller,
          "updateSelfProfile",
          resident.id,
          input.idempotencyKey,
          dto,
        );
      }
      return buildSuccess(dto!, caller.orgId);
    } catch {
      return buildError(
        500,
        "Unable to persist contact details cleanly. Changes were rolled back — please retry.",
      );
    }
  }
}
