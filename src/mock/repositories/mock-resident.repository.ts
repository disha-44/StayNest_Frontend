import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import { emailSchema, indianPhoneSchema } from "@/lib/validations/common";
import {
  getTodayIsoDate,
  isValidCalendarIsoDate,
} from "@/lib/validations/public-search";
import { getAllowedResidentTransitions } from "@/lib/validations/resident";
import { MOCK_PROPERTIES } from "@/mock/data/seed";
import {
  getPropertyRoomCategoryOptions,
  hydrateRuntimeStore,
  persistRuntimeResidents,
  persistRuntimeRooms,
  recalculateRoomAvailableCount,
  runtimeBookings,
  runtimeResidents,
  runtimeRooms,
} from "@/mock/repositories/booking-inventory-store";
import type { IResidentRepository } from "@/mock/repositories/interfaces";
import { MockBookingRepository } from "@/mock/repositories/mock-booking.repository";
import type { ApiResponse, SupportedHttpErrorStatus } from "@/types/api";
import type {
  OnboardResidentFromBookingInput,
  OwnerResidentDto,
  OwnerResidentListResultDto,
  OwnerResidentQueryParams,
  OwnerResidentStatus,
  RecordResidentNoticeInput,
  RoomCatalogItemDto,
  SaveOwnerResidentInput,
  TransitionResidentStatusInput,
} from "@/types/entities";

const OPEN_ENDED_SENTINEL = "9999-12-31";
const processedResidentMutations = new Map<string, OwnerResidentDto>();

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
    (r) => r.id === resident.assignedRoomId && r.propertyId === resident.propertyId,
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
    (r) => r.id === resident.assignedRoomId && r.propertyId === resident.propertyId,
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
  propertyId,
  occupancyMode,
  assignedRoomId,
  assignedBedId,
  moveInDate,
  expectedMoveOutDate,
  excludeResidentId,
}: {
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
    (r) => r.id === assignedRoomId && r.propertyId === propertyId,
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

    const property = MOCK_PROPERTIES.find((p) => p.id === params.propertyId);
    if (!property) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: `Property "${params.propertyId}" was not found.`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const scopedResidents = runtimeResidents.filter(
      (r) => r.propertyId === params.propertyId,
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
          b.propertyId === params.propertyId &&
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

    const resident = runtimeResidents.find(
      (r) => r.id === residentId && r.propertyId === propertyId,
    );
    if (!resident) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: `Resident "${residentId}" was not found for this property.`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const enriched = cloneData(resident);
    if (enriched.sourceBookingId && !enriched.sourceInquiryReference) {
      const linkedBooking = runtimeBookings.find(
        (b) => b.id === enriched.sourceBookingId && b.propertyId === propertyId,
      );
      if (linkedBooking?.sourceInquiryReference) {
        enriched.sourceInquiryReference = linkedBooking.sourceInquiryReference;
      }
    }

    return buildSuccess(enriched, { propertyId });
  }

  async onboardResidentFromBooking(
    input: OnboardResidentFromBookingInput,
  ): Promise<ApiResponse<OwnerResidentDto>> {
    hydrateRuntimeStore();

    if (input.idempotencyKey && processedResidentMutations.has(input.idempotencyKey)) {
      const cached = processedResidentMutations.get(input.idempotencyKey)!;
      return buildSuccess(cached, { idempotentReplay: true });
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

    const property = MOCK_PROPERTIES.find((p) => p.id === input.propertyId);
    if (!property) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: `Property "${input.propertyId}" was not found.`,
        }),
        requestId: generateRequestId("RES"),
      };
    }

    const booking = runtimeBookings.find(
      (b) => b.id === input.bookingId && b.propertyId === input.propertyId,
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
      (r) => r.sourceBookingId === booking.id && r.propertyId === input.propertyId,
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
          actorLabel: "Vikram Chatterjee (Owner)",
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

    runtimeResidents.unshift(newResident);
    if (input.idempotencyKey) {
      processedResidentMutations.set(input.idempotencyKey, cloneData(newResident));
    }
    persistRuntimeResidents();

    return buildSuccess(newResident, { propertyId: property.id });
  }

  async saveOwnerResident(
    input: SaveOwnerResidentInput,
  ): Promise<ApiResponse<OwnerResidentDto>> {
    hydrateRuntimeStore();

    if (input.idempotencyKey && processedResidentMutations.has(input.idempotencyKey)) {
      const cached = processedResidentMutations.get(input.idempotencyKey)!;
      return buildSuccess(cached, { idempotentReplay: true });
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

    const property = MOCK_PROPERTIES.find((p) => p.id === input.propertyId);
    if (!property) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: `Property "${input.propertyId}" was not found.`,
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
        (r) => r.id === input.id && r.propertyId === input.propertyId,
      );
      if (!existing) {
        return {
          success: false,
          error: createApiErrorDetail(404, {
            message: `Resident "${input.id}" was not found in this property.`,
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
        existing.fullName = fullName;
        existing.phone = phone;
        existing.email = email;
        existing.dateOfBirth = input.dateOfBirth?.trim() || undefined;
        existing.permanentAddress = input.permanentAddress?.trim() || undefined;
        existing.emergencyContact = {
          name: emergencyName,
          phone: emergencyPhone,
          relation: input.emergencyContactRelation?.trim() || undefined,
        };
        if (
          existing.residentStatus !== "MOVED_OUT" &&
          existing.residentStatus !== "CANCELLED" &&
          existing.residentStatus !== "INACTIVE"
        ) {
          existing.expectedMoveOutDate = expectedOut;
        }
        existing.notes = input.notes?.trim() || undefined;
        existing.updatedAtIso = nowIso;
        existing.activityLog.push({
          id: `res_act_${Date.now().toString(36)}_${existing.activityLog.length + 1}`,
          timestampIso: nowIso,
          actorLabel: "Vikram Chatterjee (Owner)",
          action: "Resident profile details updated",
          note: "Historical booking allocation & financial terms remained locked.",
        });

        if (input.idempotencyKey) {
          processedResidentMutations.set(input.idempotencyKey, cloneData(existing));
        }
        persistRuntimeResidents();
        return buildSuccess(existing, { propertyId: property.id });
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

      let resolvedRoomNo = existing.assignedRoomNo;
      let resolvedBedLabel = existing.assignedBedLabel;
      let resolvedBedCode = existing.assignedBedCode;

      if (allocationChanged && isResidentHoldingBed(existing.residentStatus)) {
        const allocationCheck = validateManualRoomBedAllocation({
          propertyId: property.id,
          occupancyMode: selectedCat.occupancyMode,
          assignedRoomId: nextRoomId,
          assignedBedId: nextBedId,
          moveInDate: existing.moveInDate,
          expectedMoveOutDate: expectedOut,
          excludeResidentId: existing.id,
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

        // Release old bed before assigning new bed
        releaseBedForManualResident(existing);
        existing.assignedRoomId = allocationCheck.room?.id;
        existing.assignedRoomNo = allocationCheck.room?.roomNo;
        existing.assignedBedId = allocationCheck.bed?.id;
        existing.assignedBedLabel = allocationCheck.bedLabel;
        existing.assignedBedCode = allocationCheck.bed?.bedCode;
        resolvedRoomNo = existing.assignedRoomNo;
        resolvedBedLabel = existing.assignedBedLabel;
        resolvedBedCode = existing.assignedBedCode;

        applyBedStateForManualResident(
          {
            ...existing,
            occupancyMode: selectedCat.occupancyMode,
          },
          existing.residentStatus === "RESERVED" ? "HELD" : "OCCUPIED",
        );
        persistRuntimeRooms();
      }

      existing.fullName = fullName;
      existing.phone = phone;
      existing.email = email;
      existing.dateOfBirth = input.dateOfBirth?.trim() || undefined;
      existing.permanentAddress = input.permanentAddress?.trim() || undefined;
      existing.emergencyContact = {
        name: emergencyName,
        phone: emergencyPhone,
        relation: input.emergencyContactRelation?.trim() || undefined,
      };
      existing.roomCategoryId = selectedCat.id;
      existing.roomCategoryName = selectedCat.name;
      existing.occupancyMode = selectedCat.occupancyMode;
      existing.sharingLabel = selectedCat.sharingLabel;
      existing.assignedRoomId = allocationChanged ? existing.assignedRoomId : existing.assignedRoomId;
      existing.assignedRoomNo = resolvedRoomNo;
      existing.assignedBedId = allocationChanged ? existing.assignedBedId : existing.assignedBedId;
      existing.assignedBedLabel = resolvedBedLabel;
      existing.assignedBedCode = resolvedBedCode;
      existing.expectedMoveOutDate = expectedOut;
      if (Number.isFinite(input.monthlyRent) && input.monthlyRent > 0) {
        existing.monthlyRent = Math.round(input.monthlyRent);
      }
      if (
        input.securityDeposit !== undefined &&
        Number.isFinite(input.securityDeposit) &&
        input.securityDeposit >= 0
      ) {
        existing.securityDeposit = Math.round(input.securityDeposit);
      }
      existing.notes = input.notes?.trim() || undefined;
      existing.updatedAtIso = nowIso;
      existing.activityLog.push({
        id: `res_act_${Date.now().toString(36)}_${existing.activityLog.length + 1}`,
        timestampIso: nowIso,
        actorLabel: "Vikram Chatterjee (Owner)",
        action: allocationChanged
          ? "Resident details & room assignment updated"
          : "Resident details updated",
      });

      if (input.idempotencyKey) {
        processedResidentMutations.set(input.idempotencyKey, cloneData(existing));
      }
      persistRuntimeResidents();
      return buildSuccess(existing, { propertyId: property.id });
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
          actorLabel: "Vikram Chatterjee (Owner)",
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

    if (created.assignedRoomId) {
      applyBedStateForManualResident(
        created,
        initialStatus === "ACTIVE" ? "OCCUPIED" : "HELD",
      );
      persistRuntimeRooms();
    }

    runtimeResidents.unshift(created);
    if (input.idempotencyKey) {
      processedResidentMutations.set(input.idempotencyKey, cloneData(created));
    }
    persistRuntimeResidents();

    return buildSuccess(created, { propertyId: property.id });
  }

  async recordMoveOutNotice(
    input: RecordResidentNoticeInput,
  ): Promise<ApiResponse<OwnerResidentDto>> {
    hydrateRuntimeStore();

    if (input.idempotencyKey && processedResidentMutations.has(input.idempotencyKey)) {
      const cached = processedResidentMutations.get(input.idempotencyKey)!;
      return buildSuccess(cached, { idempotentReplay: true });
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
      (r) => r.id === input.residentId && r.propertyId === input.propertyId,
    );
    if (!resident) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: `Resident "${input.residentId}" was not found for this property.`,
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
    resident.residentStatus = "NOTICE_PERIOD";
    resident.expectedMoveOutDate = plannedOut;
    resident.noticeDate = noticeDate;
    resident.noticeReason = input.noticeReason?.trim() || undefined;
    resident.updatedAtIso = nowIso;
    resident.activityLog.push({
      id: `res_act_${Date.now().toString(36)}_${resident.activityLog.length + 1}`,
      timestampIso: nowIso,
      actorLabel: "Vikram Chatterjee (Owner)",
      action: "Move-out notice recorded",
      fromStatus: prevStatus,
      toStatus: "NOTICE_PERIOD",
      note: `Planned move-out: ${plannedOut}. Assigned bed stays Occupied until check-out completion.`,
    });

    // CRITICAL INVARIANT: Recording notice NEVER releases a bed in runtimeRooms.
    if (input.idempotencyKey) {
      processedResidentMutations.set(input.idempotencyKey, cloneData(resident));
    }
    persistRuntimeResidents();

    return buildSuccess(resident, { propertyId: resident.propertyId });
  }

  async transitionResidentStatus(
    input: TransitionResidentStatusInput,
  ): Promise<ApiResponse<OwnerResidentDto>> {
    hydrateRuntimeStore();

    if (input.idempotencyKey && processedResidentMutations.has(input.idempotencyKey)) {
      const cached = processedResidentMutations.get(input.idempotencyKey)!;
      return buildSuccess(cached, { idempotentReplay: true });
    }

    const resident = runtimeResidents.find(
      (r) => r.id === input.residentId && r.propertyId === input.propertyId,
    );
    if (!resident) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: `Resident "${input.residentId}" was not found for this property.`,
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
        (b) => b.id === resident.sourceBookingId && b.propertyId === resident.propertyId,
      );
      if (linkedBooking && linkedBooking.bookingStatus === "CHECKED_IN") {
        const bookingRepo = new MockBookingRepository();
        const checkoutResult = await bookingRepo.transitionBookingStatus({
          propertyId: resident.propertyId,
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

        const refreshed = runtimeResidents.find((r) => r.id === resident.id)!;
        if (input.idempotencyKey) {
          processedResidentMutations.set(input.idempotencyKey, cloneData(refreshed));
        }
        return buildSuccess(refreshed, { propertyId: resident.propertyId });
      }
    }

    // For booking-linked RESERVED -> ACTIVE, verify linked booking is already CHECKED_IN (cannot bypass booking check-in)
    if (
      input.targetStatus === "ACTIVE" &&
      currentStatus === "RESERVED" &&
      resident.sourceBookingId
    ) {
      const linkedBooking = runtimeBookings.find(
        (b) => b.id === resident.sourceBookingId && b.propertyId === resident.propertyId,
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

    const nowIso = new Date().toISOString();

    if (
      input.targetStatus === "MOVED_OUT" ||
      input.targetStatus === "CANCELLED"
    ) {
      if (resident.origin === "MANUAL" && resident.assignedRoomId) {
        releaseBedForManualResident(resident);
        persistRuntimeRooms();
      }
      if (input.targetStatus === "MOVED_OUT") {
        resident.actualMoveOutDate = getTodayIsoDate();
      }
    } else if (input.targetStatus === "ACTIVE" && currentStatus === "RESERVED") {
      if (resident.origin === "MANUAL" && !resident.assignedRoomId) {
        return {
          success: false,
          error: createApiErrorDetail(409, {
            message:
              "Assign a physical room and bed via Edit Resident before checking in this manual resident.",
          }),
          requestId: generateRequestId("RES"),
        };
      }
      if (resident.origin === "MANUAL" && resident.assignedRoomId) {
        applyBedStateForManualResident(resident, "OCCUPIED");
        persistRuntimeRooms();
      }
    }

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

    resident.residentStatus = input.targetStatus;
    resident.updatedAtIso = nowIso;
    resident.activityLog.push({
      id: `res_act_${Date.now().toString(36)}_${resident.activityLog.length + 1}`,
      timestampIso: nowIso,
      actorLabel: "Vikram Chatterjee (Owner)",
      action: actionLabels[input.targetStatus],
      fromStatus: currentStatus,
      toStatus: input.targetStatus,
      note: input.note?.trim() || undefined,
    });

    if (input.idempotencyKey) {
      processedResidentMutations.set(input.idempotencyKey, cloneData(resident));
    }
    persistRuntimeResidents();

    return buildSuccess(resident, { propertyId: resident.propertyId });
  }
}
