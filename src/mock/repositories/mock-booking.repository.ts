import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import { getAllowedBookingTransitions } from "@/lib/validations/booking";
import {
  getTodayIsoDate,
  isValidCalendarIsoDate,
} from "@/lib/validations/public-search";
import { MOCK_PROPERTIES } from "@/mock/data/seed";
import {
  getPropertyRoomCategoryOptions,
  hydrateRuntimeStore,
  persistRuntimeBookings,
  persistRuntimeInquiries,
  persistRuntimeResidents,
  persistRuntimeRooms,
  recalculateRoomAvailableCount,
  runtimeBookings,
  runtimePublicInquiries,
  runtimeResidents,
  runtimeRooms,
} from "@/mock/repositories/booking-inventory-store";
import type { IBookingRepository } from "@/mock/repositories/interfaces";
import type { ApiResponse } from "@/types/api";
import type {
  BookingActivityEntryDto,
  OwnerBookingDto,
  OwnerBookingListResultDto,
  OwnerBookingQueryParams,
  OwnerPublicInquiryDto,
  CreateOwnerBookingInput,
  TransitionBookingStatusInput,
  OwnerBookingStatus,
  RoomCatalogItemDto,
} from "@/types/entities";

const OPEN_ENDED_SENTINEL = "9999-12-31";
const processedBookingMutations = new Map<string, OwnerBookingDto>();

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
    requestId: generateRequestId("BK"),
  };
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

function isAllocationHoldingStatus(status: OwnerBookingStatus): boolean {
  return status === "PENDING" || status === "CONFIRMED" || status === "CHECKED_IN";
}

function validateAndCheckRoomBedAllocation({
  propertyId,
  occupancyMode,
  assignedRoomId,
  assignedBedId,
  moveInDate,
  expectedMoveOutDate,
  excludeBookingId,
  allowedCurrentBedStates = ["AVAILABLE"],
}: {
  propertyId: string;
  occupancyMode: "PER_BED" | "EXCLUSIVE_ROOM";
  assignedRoomId?: string;
  assignedBedId?: string;
  moveInDate: string;
  expectedMoveOutDate?: string;
  excludeBookingId?: string;
  allowedCurrentBedStates?: ("AVAILABLE" | "HELD")[];
}):
  | {
      ok: true;
      room?: RoomCatalogItemDto;
      bed?: RoomCatalogItemDto["beds"][number];
      bedLabel?: string;
    }
  | { ok: false; status: 409 | 422; message: string; fieldErrors?: Record<string, string[]> } {
  if (!assignedRoomId) {
    if (assignedBedId) {
      return {
        ok: false,
        status: 422,
        message: "Select a physical room in this property before assigning a bed.",
        fieldErrors: {
          assignedRoomId: ["Physical room is required when assigning a bed."],
        },
      };
    }
    return { ok: true };
  }

  const room = runtimeRooms.find((r) => r.id === assignedRoomId);
  if (!room || room.propertyId !== propertyId) {
    return {
      ok: false,
      status: 422,
      message: "The selected room does not belong to this property.",
      fieldErrors: {
        assignedRoomId: ["Choose a physical room belonging to the selected property."],
      },
    };
  }

  if (occupancyMode === "EXCLUSIVE_ROOM") {
    const unavailableBeds = room.beds.filter(
      (b) => !allowedCurrentBedStates.includes(b.state as "AVAILABLE" | "HELD"),
    );
    if (unavailableBeds.length > 0) {
      return {
        ok: false,
        status: 409,
        message: `${room.roomNo} cannot be assigned as an exclusive room because ${unavailableBeds.length} bed(s) are not free (${unavailableBeds.map((b) => b.state.toLowerCase()).join(", ")}).`,
        fieldErrors: {
          assignedRoomId: [
            `${room.roomNo} is not completely free for exclusive-room occupancy.`,
          ],
        },
      };
    }

    const overlappingRoomBooking = runtimeBookings.find(
      (existing) =>
        existing.id !== excludeBookingId &&
        existing.propertyId === propertyId &&
        existing.assignedRoomId === room.id &&
        isAllocationHoldingStatus(existing.bookingStatus) &&
        datesOverlap(
          moveInDate,
          expectedMoveOutDate,
          existing.moveInDate,
          existing.expectedMoveOutDate,
        ),
    );
    if (overlappingRoomBooking) {
      return {
        ok: false,
        status: 409,
        message: `${room.roomNo} overlaps with active booking ${overlappingRoomBooking.bookingReference} (${overlappingRoomBooking.moveInDate}).`,
        fieldErrors: {
          assignedRoomId: [
            `Date overlap detected with ${overlappingRoomBooking.bookingReference}.`,
          ],
        },
      };
    }

    const firstBed = room.beds[0];
    return {
      ok: true,
      room,
      bed: firstBed,
      bedLabel: `All ${room.beds.length} ${room.beds.length === 1 ? "bed" : "beds"} (Exclusive)`,
    };
  }

  // PER_BED mode
  if (!assignedBedId) {
    return {
      ok: false,
      status: 422,
      message: "Select an available bed inside the chosen room.",
      fieldErrors: {
        assignedBedId: ["Bed selection is required for per-bed occupancy."],
      },
    };
  }

  const bedIdx = room.beds.findIndex((b) => b.id === assignedBedId);
  if (bedIdx === -1) {
    return {
      ok: false,
      status: 422,
      message: "The selected bed does not belong to the chosen room.",
      fieldErrors: {
        assignedBedId: ["Choose a bed inside the selected physical room."],
      },
    };
  }

  const targetBed = room.beds[bedIdx];
  if (!allowedCurrentBedStates.includes(targetBed.state as "AVAILABLE" | "HELD")) {
    return {
      ok: false,
      status: 409,
      message: `Bed ${bedIdx + 1} (${targetBed.bedCode}) in ${room.roomNo} is currently ${targetBed.state.toLowerCase()} and cannot be assigned.`,
      fieldErrors: {
        assignedBedId: [
          `Bed ${bedIdx + 1} is ${targetBed.state.toLowerCase()}. Select an Available bed.`,
        ],
      },
    };
  }

  const overlappingBooking = runtimeBookings.find(
    (existing) =>
      existing.id !== excludeBookingId &&
      existing.propertyId === propertyId &&
      existing.assignedRoomId === room.id &&
      (existing.assignedBedId === targetBed.id ||
        existing.occupancyMode === "EXCLUSIVE_ROOM") &&
      isAllocationHoldingStatus(existing.bookingStatus) &&
      datesOverlap(
        moveInDate,
        expectedMoveOutDate,
        existing.moveInDate,
        existing.expectedMoveOutDate,
      ),
  );
  if (overlappingBooking) {
    return {
      ok: false,
      status: 409,
      message: `Allocation overlaps with active booking ${overlappingBooking.bookingReference} (${overlappingBooking.moveInDate}).`,
      fieldErrors: {
        assignedBedId: [
          `Overlapping stay with ${overlappingBooking.bookingReference} on this bed.`,
        ],
      },
    };
  }

  return {
    ok: true,
    room,
    bed: targetBed,
    bedLabel: `Bed ${bedIdx + 1}`,
  };
}

function applyBedStateForBooking(
  booking: Pick<OwnerBookingDto, "assignedRoomId" | "assignedBedId" | "occupancyMode">,
  nextState: "AVAILABLE" | "HELD" | "OCCUPIED",
): void {
  if (!booking.assignedRoomId) return;
  const room = runtimeRooms.find((r) => r.id === booking.assignedRoomId);
  if (!room) return;

  if (booking.occupancyMode === "EXCLUSIVE_ROOM") {
    for (const bed of room.beds) {
      if (bed.state !== "BLOCKED") {
        bed.state = nextState;
      }
    }
    recalculateRoomAvailableCount(room);
    return;
  }

  if (booking.assignedBedId) {
    const bed = room.beds.find((b) => b.id === booking.assignedBedId);
    if (bed && bed.state !== "BLOCKED") {
      bed.state = nextState;
      recalculateRoomAvailableCount(room);
    }
  }
}

export class MockBookingRepository implements IBookingRepository {
  async listOwnerBookings(
    params: OwnerBookingQueryParams,
  ): Promise<ApiResponse<OwnerBookingListResultDto>> {
    hydrateRuntimeStore();
    const property = MOCK_PROPERTIES.find((p) => p.id === params.propertyId);
    if (!property) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "The selected property could not be found.",
        }),
        requestId: generateRequestId("BK"),
      };
    }

    const propertyBookings = runtimeBookings.filter((b) => b.propertyId === property.id);
    const propertyInquiries = runtimePublicInquiries
      .filter((inq) => inq.propertyId === property.id)
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

    const roomCategories = getPropertyRoomCategoryOptions(property);

    const todayIso = getTodayIsoDate();
    const totalBookings = propertyBookings.length;
    const unconvertedInquiriesCount = propertyInquiries.filter(
      (i) => i.conversionStatus === "NEW",
    ).length;
    const pendingCount = propertyBookings.filter(
      (b) => b.bookingStatus === "PENDING" || b.bookingStatus === "INQUIRY",
    ).length;
    const confirmedCount = propertyBookings.filter(
      (b) => b.bookingStatus === "CONFIRMED",
    ).length;
    const upcomingCheckInsCount = propertyBookings.filter(
      (b) => b.bookingStatus === "CONFIRMED" && b.moveInDate >= todayIso,
    ).length;
    const upcomingCheckOutsCount = propertyBookings.filter(
      (b) =>
        b.bookingStatus === "CHECKED_IN" &&
        Boolean(b.expectedMoveOutDate && b.expectedMoveOutDate >= todayIso),
    ).length;

    const query = params.search?.trim().toLowerCase() ?? "";
    const filtered = propertyBookings.filter((booking) => {
      if (
        params.bookingStatus &&
        params.bookingStatus !== "ALL" &&
        booking.bookingStatus !== params.bookingStatus
      ) {
        return false;
      }
      if (
        params.paymentStatus &&
        params.paymentStatus !== "ALL" &&
        booking.paymentStatus !== params.paymentStatus
      ) {
        return false;
      }
      if (
        params.roomCategoryId &&
        params.roomCategoryId !== "ALL" &&
        booking.roomCategoryId !== params.roomCategoryId
      ) {
        return false;
      }
      if (params.moveInDateFilter?.trim()) {
        if (booking.moveInDate !== params.moveInDateFilter.trim()) {
          return false;
        }
      }
      if (query) {
        const haystack = `${booking.bookingReference} ${booking.guestName} ${booking.guestPhone} ${booking.roomCategoryName} ${booking.assignedRoomNo ?? ""} ${booking.sourceInquiryReference ?? ""}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    const sortMode = params.sort ?? "created_desc";
    const sorted = [...filtered].sort((a, b) => {
      switch (sortMode) {
        case "move_in_asc":
          return a.moveInDate.localeCompare(b.moveInDate);
        case "move_in_desc":
          return b.moveInDate.localeCompare(a.moveInDate);
        case "rent_asc":
          return a.pricing.monthlyRent - b.pricing.monthlyRent;
        case "rent_desc":
          return b.pricing.monthlyRent - a.pricing.monthlyRent;
        case "created_desc":
        default:
          return b.createdAtIso.localeCompare(a.createdAtIso);
      }
    });

    const pageSize = Math.max(1, Math.min(20, params.pageSize ?? 4));
    const totalItems = sorted.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const currentPage = Math.max(1, Math.min(params.page ?? 1, totalPages));
    const startIdx = (currentPage - 1) * pageSize;
    const paginated = sorted.slice(startIdx, startIdx + pageSize);

    return buildSuccess(
      {
        items: paginated,
        inquiries: propertyInquiries,
        summary: {
          property,
          totalBookings,
          pendingCount,
          confirmedCount,
          upcomingCheckInsCount,
          upcomingCheckOutsCount,
          unconvertedInquiriesCount,
        },
        roomCategories,
      },
      {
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
    );
  }

  async getOwnerBookingById(
    propertyId: string,
    bookingId: string,
  ): Promise<ApiResponse<OwnerBookingDto>> {
    hydrateRuntimeStore();
    const found = runtimeBookings.find(
      (b) => b.propertyId === propertyId && b.id === bookingId,
    );
    if (!found) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "The requested booking could not be found for this property.",
        }),
        requestId: generateRequestId("BK"),
      };
    }
    return buildSuccess(found, { propertyId });
  }

  async listPropertyInquiries(
    propertyId: string,
  ): Promise<ApiResponse<OwnerPublicInquiryDto[]>> {
    hydrateRuntimeStore();
    const property = MOCK_PROPERTIES.find((p) => p.id === propertyId);
    if (!property) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "The selected property could not be found.",
        }),
        requestId: generateRequestId("BK"),
      };
    }

    const list = runtimePublicInquiries
      .filter((i) => i.propertyId === property.id)
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));

    return buildSuccess(list, { propertyId: property.id });
  }

  async createOwnerBooking(
    input: CreateOwnerBookingInput,
  ): Promise<ApiResponse<OwnerBookingDto>> {
    hydrateRuntimeStore();
    await new Promise((resolve) => setTimeout(resolve, 200));

    if (input.idempotencyKey) {
      const replay = processedBookingMutations.get(input.idempotencyKey);
      if (replay) {
        return buildSuccess(replay, {
          propertyId: replay.propertyId,
          idempotentReplay: true,
        });
      }
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message:
            "Simulated booking save conflict (demo). Your entered guest and booking fields remain preserved for retry.",
        }),
        requestId: generateRequestId("BK"),
      };
    }

    const property = MOCK_PROPERTIES.find((p) => p.id === input.propertyId);
    if (!property) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Selected property could not be found.",
        }),
        requestId: generateRequestId("BK"),
      };
    }

    // Validate linked inquiry conversion if provided
    let linkedInquiry: OwnerPublicInquiryDto | undefined;
    if (input.sourceInquiryId) {
      linkedInquiry = runtimePublicInquiries.find(
        (i) => i.id === input.sourceInquiryId && i.propertyId === property.id,
      );
      if (!linkedInquiry) {
        return {
          success: false,
          error: createApiErrorDetail(404, {
            message: "The referenced public inquiry could not be found in this property.",
          }),
          requestId: generateRequestId("BK"),
        };
      }
      if (
        linkedInquiry.conversionStatus === "CONVERTED" ||
        linkedInquiry.convertedBookingId
      ) {
        return {
          success: false,
          error: createApiErrorDetail(409, {
            message: `Inquiry ${linkedInquiry.inquiryReferenceId} has already been converted to booking ${linkedInquiry.convertedBookingReference}. Duplicate booking creation is blocked.`,
          }),
          requestId: generateRequestId("BK"),
        };
      }
    }

    // Validate guest fields & dates
    const fieldErrors: Record<string, string[]> = {};
    if (!input.guestName.trim()) {
      fieldErrors.guestName = ["Guest full name is required."];
    }
    if (!/^[6-9]\d{9}$/.test(input.guestPhone.trim())) {
      fieldErrors.guestPhone = ["Enter a valid 10-digit Indian mobile number."];
    }
    if (input.guestEmail?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.guestEmail.trim())) {
      fieldErrors.guestEmail = ["Enter a valid email address."];
    }
    if (!isValidCalendarIsoDate(input.moveInDate) || input.moveInDate < getTodayIsoDate()) {
      fieldErrors.moveInDate = ["Move-in date must be today or a valid future date."];
    }
    const cleanOutDate = input.expectedMoveOutDate?.trim() || undefined;
    if (cleanOutDate) {
      if (!isValidCalendarIsoDate(cleanOutDate)) {
        fieldErrors.expectedMoveOutDate = ["Enter a valid calendar move-out date."];
      } else if (cleanOutDate <= input.moveInDate) {
        fieldErrors.expectedMoveOutDate = [
          "Expected move-out date must be strictly after move-in date.",
        ];
      }
    }

    const categories = getPropertyRoomCategoryOptions(property);
    const roomCategory = categories.find((c) => c.id === input.roomCategoryId);
    if (!roomCategory) {
      fieldErrors.roomCategoryId = [
        "Selected room category does not belong to this property.",
      ];
    }

    if (!Number.isFinite(input.monthlyRent) || input.monthlyRent <= 0) {
      fieldErrors.monthlyRent = ["Monthly rent must be greater than ₹0."];
    }
    if (!Number.isFinite(input.securityDeposit) || input.securityDeposit < 0) {
      fieldErrors.securityDeposit = ["Security deposit cannot be negative."];
    }

    if (Object.keys(fieldErrors).length > 0 || !roomCategory) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Please resolve the highlighted validation issues.",
          fieldErrors,
        }),
        requestId: generateRequestId("BK"),
      };
    }

    const initialStatus: "PENDING" | "CONFIRMED" =
      input.initialStatus === "CONFIRMED" ? "CONFIRMED" : "PENDING";

    // Revalidate allocation strictly at service/repository boundary
    const allocationCheck = validateAndCheckRoomBedAllocation({
      propertyId: property.id,
      occupancyMode: roomCategory.occupancyMode,
      assignedRoomId: input.assignedRoomId?.trim() || undefined,
      assignedBedId: input.assignedBedId?.trim() || undefined,
      moveInDate: input.moveInDate,
      expectedMoveOutDate: cleanOutDate,
      allowedCurrentBedStates: ["AVAILABLE"],
    });

    if (!allocationCheck.ok) {
      return {
        success: false,
        error: createApiErrorDetail(allocationCheck.status, {
          message: allocationCheck.message,
          fieldErrors: allocationCheck.fieldErrors,
        }),
        requestId: generateRequestId("BK"),
      };
    }

    const nowIso = new Date().toISOString();
    const bookingId = `bk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const bookingReference = `BK-2026-${String(runtimeBookings.length + 1001).padStart(4, "0")}`;
    const additionalCharges = Math.max(0, input.additionalCharges ?? 0);

    const activityLog: BookingActivityEntryDto[] = [
      {
        id: `act_${Date.now().toString(36)}_1`,
        timestampIso: nowIso,
        actorLabel: "Vikram Chatterjee (Owner)",
        action: linkedInquiry
          ? `Booking created from inquiry ${linkedInquiry.inquiryReferenceId}`
          : "Booking created",
        fromStatus: linkedInquiry ? "INQUIRY" : undefined,
        toStatus: "PENDING",
        note: allocationCheck.room
          ? `Assigned ${allocationCheck.room.roomNo} (${allocationCheck.bedLabel}).`
          : "Pending room/bed assignment.",
      },
    ];

    if (initialStatus === "CONFIRMED") {
      activityLog.push({
        id: `act_${Date.now().toString(36)}_2`,
        timestampIso: nowIso,
        actorLabel: "Vikram Chatterjee (Owner)",
        action: "Booking confirmed",
        fromStatus: "PENDING",
        toStatus: "CONFIRMED",
        note: "Confirmed on creation; payment remains Unpaid until recorded.",
      });
    }

    const newBooking: OwnerBookingDto = {
      id: bookingId,
      bookingReference,
      orgId: property.orgId,
      propertyId: property.id,
      propertyName: property.name,
      propertyCode: property.code,
      guestName: input.guestName.trim(),
      guestPhone: input.guestPhone.trim(),
      guestEmail: input.guestEmail?.trim() || undefined,
      roomCategoryId: roomCategory.id,
      roomCategoryName: roomCategory.name,
      occupancyMode: roomCategory.occupancyMode,
      sharingLabel: roomCategory.sharingLabel,
      assignedRoomId: allocationCheck.room?.id,
      assignedRoomNo: allocationCheck.room?.roomNo,
      assignedBedId: allocationCheck.bed?.id,
      assignedBedLabel: allocationCheck.bedLabel,
      assignedBedCode: allocationCheck.bed?.bedCode,
      moveInDate: input.moveInDate,
      expectedMoveOutDate: cleanOutDate,
      pricing: {
        monthlyRent: input.monthlyRent,
        securityDeposit: input.securityDeposit,
        additionalCharges,
        additionalChargesLabel: input.additionalChargesLabel,
        totalPayable: input.monthlyRent + input.securityDeposit + additionalCharges,
        currency: "INR",
      },
      bookingStatus: initialStatus,
      paymentStatus: "UNPAID",
      invoiceStatus: "NOT_ISSUED",
      sourceInquiryId: linkedInquiry?.id,
      sourceInquiryReference: linkedInquiry?.inquiryReferenceId,
      notes: input.notes?.trim() || undefined,
      activityLog,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      isDemoMock: true,
    };

    // Place HELD state on allocated bed(s) if a room/bed was assigned
    if (allocationCheck.room) {
      applyBedStateForBooking(newBooking, "HELD");
      persistRuntimeRooms();
    }

    runtimeBookings.unshift(newBooking);
    persistRuntimeBookings();

    if (linkedInquiry) {
      linkedInquiry.conversionStatus = "CONVERTED";
      linkedInquiry.convertedBookingId = newBooking.id;
      linkedInquiry.convertedBookingReference = newBooking.bookingReference;
      persistRuntimeInquiries();
    }

    if (input.idempotencyKey) {
      processedBookingMutations.set(input.idempotencyKey, cloneData(newBooking));
    }

    return buildSuccess(newBooking, { propertyId: property.id });
  }

  async transitionBookingStatus(
    input: TransitionBookingStatusInput,
  ): Promise<ApiResponse<OwnerBookingDto>> {
    hydrateRuntimeStore();
    await new Promise((resolve) => setTimeout(resolve, 180));

    if (input.idempotencyKey) {
      const replay = processedBookingMutations.get(input.idempotencyKey);
      if (replay) {
        return buildSuccess(replay, {
          propertyId: replay.propertyId,
          idempotentReplay: true,
        });
      }
    }

    const booking = runtimeBookings.find(
      (b) => b.id === input.bookingId && b.propertyId === input.propertyId,
    );
    if (!booking) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Booking could not be found in this property.",
        }),
        requestId: generateRequestId("BK"),
      };
    }

    const currentStatus = booking.bookingStatus;
    if (currentStatus === input.targetStatus) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `Booking ${booking.bookingReference} is already ${input.targetStatus.replaceAll("_", " ").toLowerCase()}. Duplicate state transitions are blocked.`,
        }),
        requestId: generateRequestId("BK"),
      };
    }

    const allowedTargets = getAllowedBookingTransitions(currentStatus);
    if (!allowedTargets.includes(input.targetStatus)) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: `Invalid booking status transition: ${currentStatus} cannot transition to ${input.targetStatus}.`,
        }),
        requestId: generateRequestId("BK"),
      };
    }

    const candidateRoomId = input.assignedRoomId?.trim() || booking.assignedRoomId;
    const candidateBedId = input.assignedBedId?.trim() || booking.assignedBedId;

    // Check-In validation & live allocation transition
    if (input.targetStatus === "CHECKED_IN") {
      if (!candidateRoomId || (booking.occupancyMode === "PER_BED" && !candidateBedId)) {
        return {
          success: false,
          error: createApiErrorDetail(422, {
            message:
              "Cannot check in this booking without an assigned physical room and bed. Assign an available room/bed first.",
            fieldErrors: {
              assignedRoomId: ["Assign an available room and bed before check-in."],
            },
          }),
          requestId: generateRequestId("BK"),
        };
      }

      const checkResult = validateAndCheckRoomBedAllocation({
        propertyId: booking.propertyId,
        occupancyMode: booking.occupancyMode,
        assignedRoomId: candidateRoomId,
        assignedBedId: candidateBedId,
        moveInDate: booking.moveInDate,
        expectedMoveOutDate: booking.expectedMoveOutDate,
        excludeBookingId: booking.id,
        allowedCurrentBedStates: ["AVAILABLE", "HELD"],
      });

      if (!checkResult.ok) {
        return {
          success: false,
          error: createApiErrorDetail(checkResult.status, {
            message: checkResult.message,
            fieldErrors: checkResult.fieldErrors,
          }),
          requestId: generateRequestId("BK"),
        };
      }

      // If switching to a different room/bed on check-in, release any prior held bed
      if (
        booking.assignedRoomId &&
        (booking.assignedRoomId !== candidateRoomId ||
          booking.assignedBedId !== candidateBedId)
      ) {
        applyBedStateForBooking(booking, "AVAILABLE");
      }

      booking.assignedRoomId = checkResult.room?.id;
      booking.assignedRoomNo = checkResult.room?.roomNo;
      booking.assignedBedId = checkResult.bed?.id;
      booking.assignedBedLabel = checkResult.bedLabel;
      booking.assignedBedCode = checkResult.bed?.bedCode;

      applyBedStateForBooking(booking, "OCCUPIED");
    } else if (
      input.targetStatus === "CONFIRMED" &&
      candidateRoomId &&
      candidateRoomId !== booking.assignedRoomId
    ) {
      const checkResult = validateAndCheckRoomBedAllocation({
        propertyId: booking.propertyId,
        occupancyMode: booking.occupancyMode,
        assignedRoomId: candidateRoomId,
        assignedBedId: candidateBedId,
        moveInDate: booking.moveInDate,
        expectedMoveOutDate: booking.expectedMoveOutDate,
        excludeBookingId: booking.id,
        allowedCurrentBedStates: ["AVAILABLE"],
      });

      if (!checkResult.ok) {
        return {
          success: false,
          error: createApiErrorDetail(checkResult.status, {
            message: checkResult.message,
            fieldErrors: checkResult.fieldErrors,
          }),
          requestId: generateRequestId("BK"),
        };
      }

      if (booking.assignedRoomId) {
        applyBedStateForBooking(booking, "AVAILABLE");
      }
      booking.assignedRoomId = checkResult.room?.id;
      booking.assignedRoomNo = checkResult.room?.roomNo;
      booking.assignedBedId = checkResult.bed?.id;
      booking.assignedBedLabel = checkResult.bedLabel;
      booking.assignedBedCode = checkResult.bed?.bedCode;
      applyBedStateForBooking(booking, "HELD");
    } else if (
      input.targetStatus === "CHECKED_OUT" ||
      input.targetStatus === "CANCELLED" ||
      input.targetStatus === "REJECTED"
    ) {
      applyBedStateForBooking(booking, "AVAILABLE");
    }

    const nowIso = new Date().toISOString();
    booking.bookingStatus = input.targetStatus;
    booking.updatedAtIso = nowIso;

    const actionLabels: Record<OwnerBookingStatus, string> = {
      INQUIRY: "Inquiry logged",
      PENDING: "Moved to pending review",
      CONFIRMED: "Booking confirmed",
      CHECKED_IN: "Guest checked in",
      CHECKED_OUT: "Guest checked out",
      CANCELLED: "Booking cancelled",
      REJECTED: "Booking rejected",
    };

    booking.activityLog.push({
      id: `act_${Date.now().toString(36)}_${booking.activityLog.length + 1}`,
      timestampIso: nowIso,
      actorLabel: "Vikram Chatterjee (Owner)",
      action: actionLabels[input.targetStatus],
      fromStatus: currentStatus,
      toStatus: input.targetStatus,
      note: input.note?.trim() || undefined,
    });

    if (input.idempotencyKey) {
      processedBookingMutations.set(input.idempotencyKey, cloneData(booking));
    }

    // Synchronize any booking-linked resident lifecycle status
    const linkedResident = runtimeResidents.find(
      (res) => res.sourceBookingId === booking.id && res.propertyId === booking.propertyId,
    );
    if (linkedResident) {
      if (
        input.targetStatus === "CHECKED_IN" &&
        linkedResident.residentStatus === "RESERVED"
      ) {
        const previousResidentStatus = linkedResident.residentStatus;
        linkedResident.residentStatus = "ACTIVE";
        linkedResident.assignedRoomId = booking.assignedRoomId;
        linkedResident.assignedRoomNo = booking.assignedRoomNo;
        linkedResident.assignedBedId = booking.assignedBedId;
        linkedResident.assignedBedLabel = booking.assignedBedLabel;
        linkedResident.assignedBedCode = booking.assignedBedCode;
        linkedResident.updatedAtIso = nowIso;
        linkedResident.activityLog.push({
          id: `res_act_${Date.now().toString(36)}_${linkedResident.activityLog.length + 1}`,
          timestampIso: nowIso,
          actorLabel: "Vikram Chatterjee (Owner)",
          action: "Stay activated via booking check-in",
          fromStatus: previousResidentStatus,
          toStatus: "ACTIVE",
          note: input.note?.trim() || `Synchronized with booking ${booking.bookingReference}.`,
        });
        persistRuntimeResidents();
      } else if (
        input.targetStatus === "CHECKED_OUT" &&
        (linkedResident.residentStatus === "ACTIVE" ||
          linkedResident.residentStatus === "NOTICE_PERIOD" ||
          linkedResident.residentStatus === "RESERVED")
      ) {
        const previousResidentStatus = linkedResident.residentStatus;
        linkedResident.residentStatus = "MOVED_OUT";
        linkedResident.actualMoveOutDate = getTodayIsoDate();
        linkedResident.updatedAtIso = nowIso;
        linkedResident.activityLog.push({
          id: `res_act_${Date.now().toString(36)}_${linkedResident.activityLog.length + 1}`,
          timestampIso: nowIso,
          actorLabel: "Vikram Chatterjee (Owner)",
          action: "Move-out completed via booking check-out",
          fromStatus: previousResidentStatus,
          toStatus: "MOVED_OUT",
          note:
            input.note?.trim() ||
            `Stay closed cleanly and bed released via booking ${booking.bookingReference}.`,
        });
        persistRuntimeResidents();
      } else if (
        (input.targetStatus === "CANCELLED" || input.targetStatus === "REJECTED") &&
        linkedResident.residentStatus === "RESERVED"
      ) {
        linkedResident.residentStatus = "CANCELLED";
        linkedResident.updatedAtIso = nowIso;
        linkedResident.activityLog.push({
          id: `res_act_${Date.now().toString(36)}_${linkedResident.activityLog.length + 1}`,
          timestampIso: nowIso,
          actorLabel: "Vikram Chatterjee (Owner)",
          action: "Cancelled alongside linked booking",
          fromStatus: "RESERVED",
          toStatus: "CANCELLED",
          note:
            input.note?.trim() ||
            `Linked booking ${booking.bookingReference} became ${input.targetStatus}.`,
        });
        persistRuntimeResidents();
      }
    }

    persistRuntimeBookings();
    persistRuntimeRooms();
    return buildSuccess(booking, { propertyId: booking.propertyId });
  }
}
