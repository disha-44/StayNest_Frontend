import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import { isServiceRequestUnresolved } from "@/lib/validations/service-request";
import {
  getPropertyRoomCategoryOptions,
  hydrateRuntimeStore,
  persistRuntimeResidentSession,
  persistRuntimeRooms,
  runtimeMasters,
  runtimeProperties,
  runtimeResidentSessionState,
  runtimeResidents,
  runtimeRooms,
  runtimeServiceRequests,
} from "@/mock/repositories/booking-inventory-store";
import {
  MOCK_DYNAMIC_MASTER_CATEGORIES,
  MOCK_MASTERS,
  MOCK_PROPERTIES,
  MOCK_RESIDENT_SUMMARY,
  MOCK_REVENUE_TREND,
  MOCK_REVENUE_TREND_BY_PROPERTY,
  MOCK_SESSIONS,
  MOCK_STAFF_SUMMARY,
} from "@/mock/data/seed";
import type {
  IAuthSessionRepository,
  IMasterRepository,
  IPortalOverviewRepository,
  IPropertyRepository,
  IRoomCatalogRepository,
} from "@/mock/repositories/interfaces";
import type { ApiResponse, ListQueryParams } from "@/types/api";
import type {
  DynamicMasterCategorySummaryDto,
  DynamicMasterOptionDto,
  MasterGroupType,
  OwnerDashboardSummaryDto,
  OwnerPhysicalRoomDto,
  OwnerRoomBedDto,
  OwnerRoomCategoryOptionDto,
  OwnerRoomInventoryQueryParams,
  OwnerRoomInventoryResultDto,
  PropertySummaryDto,
  ResidentDemoAccountDto,
  ResidentPortalSummaryDto,
  RoomCatalogItemDto,
  RoomListingStatus,
  SaveOwnerPhysicalRoomInput,
  StaffPortalSummaryDto,
  UserSessionDto,
} from "@/types/entities";

function cloneData<T>(value: T): T {
  return structuredClone(value);
}

const processedRoomMutations = new Map<string, OwnerPhysicalRoomDto>();

function resolveListingStatus(room: RoomCatalogItemDto): RoomListingStatus {
  if (room.listingStatus) return room.listingStatus;
  return room.published ? "PUBLISHED" : "DRAFT";
}

function mapCatalogRoomToOwnerRoom(
  room: RoomCatalogItemDto,
  property: PropertySummaryDto,
  categories: OwnerRoomCategoryOptionDto[],
): OwnerPhysicalRoomDto {
  const category =
    categories.find((c) => c.id === room.roomCategoryId) ??
    categories.find((c) => c.sharingCode === room.categoryCode && c.coolingCode === room.coolingCode) ??
    categories[0];

  const mappedBeds: OwnerRoomBedDto[] = room.beds.map((bed, idx) => ({
    id: bed.id,
    bedCode: bed.bedCode,
    bedLabel: `Bed ${idx + 1}`,
    bedTypeCode: bed.bedTypeLabel.toLowerCase().includes("bunk") ? "BUNK_BED" : "SINGLE_BED",
    bedTypeLabel: bed.bedTypeLabel,
    state: bed.state,
  }));

  const availableBeds = mappedBeds.filter((b) => b.state === "AVAILABLE").length;
  const occupiedBeds = mappedBeds.filter((b) => b.state === "OCCUPIED").length;
  const heldBeds = mappedBeds.filter((b) => b.state === "HELD").length;
  const blockedBeds = mappedBeds.filter((b) => b.state === "BLOCKED").length;

  const roomTypeMaster = MOCK_MASTERS.find(
    (m) => m.group === "ROOM_TYPE" && m.code === (room.roomTypeCode ?? "STANDARD"),
  );

  return {
    id: room.id,
    propertyId: room.propertyId,
    propertyName: property.name,
    propertyCode: property.code,
    roomNo: room.roomNo,
    floorLabel: room.floorLabel || "Ground floor",
    roomCategoryId: room.roomCategoryId ?? category?.id ?? "rc_default",
    roomCategoryName: room.roomCategoryName ?? category?.name ?? `${room.categoryLabel} ${room.coolingLabel}`,
    roomTypeCode: room.roomTypeCode ?? roomTypeMaster?.code ?? "STANDARD",
    roomTypeLabel: room.roomTypeLabel ?? roomTypeMaster?.label ?? "Standard Room",
    sharingCode: room.categoryCode,
    sharingLabel: room.categoryLabel,
    coolingCode: room.coolingCode,
    coolingLabel: room.coolingLabel,
    occupancyMode: room.occupancyMode ?? category?.occupancyMode ?? "PER_BED",
    monthlyRent: room.monthlyRent,
    categoryReferenceRent: category?.monthlyRent ?? room.monthlyRent,
    currency: room.currency,
    listingStatus: resolveListingStatus(room),
    description: room.description,
    amenityCodes: room.amenityCodes,
    beds: mappedBeds,
    bedSummary: {
      totalBeds: mappedBeds.length,
      availableBeds,
      occupiedBeds,
      heldBeds,
      blockedBeds,
    },
    updatedAtIso: new Date().toISOString(),
    isDemoMock: true,
  };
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
    requestId: generateRequestId("MOCK"),
  };
}

export class MockPropertyRepository implements IPropertyRepository {
  async listProperties(
    params?: ListQueryParams,
  ): Promise<ApiResponse<PropertySummaryDto[]>> {
    hydrateRuntimeStore();
    const search = params?.search?.trim().toLowerCase() ?? "";
    const filtered = runtimeProperties.filter(
      (prop) =>
        !search ||
        prop.name.toLowerCase().includes(search) ||
        prop.locality.toLowerCase().includes(search) ||
        prop.city.toLowerCase().includes(search),
    );
    return buildSuccess(filtered, {
      pagination: {
        page: 1,
        pageSize: filtered.length || 10,
        totalItems: filtered.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    });
  }

  async getPropertyById(propertyId: string): Promise<ApiResponse<PropertySummaryDto>> {
    hydrateRuntimeStore();
    const found = runtimeProperties.find((p) => p.id === propertyId);
    if (!found) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "The selected property could not be found.",
        }),
        requestId: generateRequestId("MOCK"),
      };
    }
    return buildSuccess(found, { propertyId: found.id });
  }
}

export class MockMasterRepository implements IMasterRepository {
  async listMasters(
    group?: MasterGroupType,
    onlyActive = true,
  ): Promise<ApiResponse<DynamicMasterOptionDto[]>> {
    hydrateRuntimeStore();
    const filtered = runtimeMasters.filter((item) => {
      if (group && item.group !== group) return false;
      if (onlyActive && !item.isActive) return false;
      return true;
    }).sort((a, b) => a.sortOrder - b.sortOrder);

    return buildSuccess(filtered);
  }

  async listMasterCategories(): Promise<ApiResponse<DynamicMasterCategorySummaryDto[]>> {
    hydrateRuntimeStore();
    const sorted = [...MOCK_DYNAMIC_MASTER_CATEGORIES].sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );
    return buildSuccess(sorted, {
      totalCategories: sorted.length,
    });
  }
}

export class MockRoomCatalogRepository implements IRoomCatalogRepository {
  async listPublicRooms(params?: {
    propertyId?: string;
    categoryCode?: string;
    coolingCode?: string;
    search?: string;
  }): Promise<ApiResponse<RoomCatalogItemDto[]>> {
    hydrateRuntimeStore();
    const query = params?.search?.trim().toLowerCase() ?? "";

    const filtered = runtimeRooms.filter((room) => {
      if (!room.published) return false;
      if (params?.propertyId && params.propertyId !== "ALL" && room.propertyId !== params.propertyId) {
        return false;
      }
      if (params?.categoryCode && params.categoryCode !== "ALL" && room.categoryCode !== params.categoryCode) {
        return false;
      }
      if (params?.coolingCode && params.coolingCode !== "ALL" && room.coolingCode !== params.coolingCode) {
        return false;
      }
      if (query) {
        const haystack = `${room.roomNo} ${room.propertyName} ${room.locality} ${room.categoryLabel} ${room.coolingLabel}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    return buildSuccess(filtered, {
      pagination: {
        page: 1,
        pageSize: 20,
        totalItems: filtered.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    });
  }

  async listOwnerRooms(
    params: OwnerRoomInventoryQueryParams,
  ): Promise<ApiResponse<OwnerRoomInventoryResultDto>> {
    hydrateRuntimeStore();
    const property = MOCK_PROPERTIES.find((p) => p.id === params.propertyId);
    if (!property) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "The selected property could not be found.",
        }),
        requestId: generateRequestId("MOCK"),
      };
    }

    const roomCategories = getPropertyRoomCategoryOptions(property);
    const allPropertyRooms = runtimeRooms
      .filter((r) => r.propertyId === property.id)
      .map((r) => mapCatalogRoomToOwnerRoom(r, property, roomCategories));

    const totalRooms = allPropertyRooms.length;
    const publishedRooms = allPropertyRooms.filter(
      (r) => r.listingStatus === "PUBLISHED",
    ).length;
    const draftOrUnlistedRooms = totalRooms - publishedRooms;
    const totalBeds = allPropertyRooms.reduce((sum, r) => sum + r.bedSummary.totalBeds, 0);
    const availableBeds = allPropertyRooms.reduce(
      (sum, r) => sum + r.bedSummary.availableBeds,
      0,
    );
    const occupiedBeds = allPropertyRooms.reduce(
      (sum, r) => sum + r.bedSummary.occupiedBeds,
      0,
    );
    const heldBeds = allPropertyRooms.reduce((sum, r) => sum + r.bedSummary.heldBeds, 0);
    const blockedBeds = allPropertyRooms.reduce(
      (sum, r) => sum + r.bedSummary.blockedBeds,
      0,
    );

    const query = params.search?.trim().toLowerCase() ?? "";
    const filtered = allPropertyRooms.filter((room) => {
      if (params.roomTypeCode && params.roomTypeCode !== "ALL" && room.roomTypeCode !== params.roomTypeCode) {
        return false;
      }
      if (params.sharingCode && params.sharingCode !== "ALL" && room.sharingCode !== params.sharingCode) {
        return false;
      }
      if (params.coolingCode && params.coolingCode !== "ALL" && room.coolingCode !== params.coolingCode) {
        return false;
      }
      if (
        params.listingStatus &&
        params.listingStatus !== "ALL" &&
        room.listingStatus !== params.listingStatus
      ) {
        return false;
      }
      if (query) {
        const haystack = `${room.roomNo} ${room.floorLabel} ${room.roomCategoryName} ${room.roomTypeLabel} ${room.sharingLabel} ${room.coolingLabel} ${room.description}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    const sortMode = params.sort ?? "room_asc";
    const sorted = [...filtered].sort((a, b) => {
      switch (sortMode) {
        case "room_desc":
          return b.roomNo.localeCompare(a.roomNo, undefined, { numeric: true });
        case "rent_asc":
          return a.monthlyRent - b.monthlyRent || a.roomNo.localeCompare(b.roomNo, undefined, { numeric: true });
        case "rent_desc":
          return b.monthlyRent - a.monthlyRent || a.roomNo.localeCompare(b.roomNo, undefined, { numeric: true });
        case "available_desc":
          return (
            b.bedSummary.availableBeds - a.bedSummary.availableBeds ||
            a.roomNo.localeCompare(b.roomNo, undefined, { numeric: true })
          );
        case "room_asc":
        default:
          return a.roomNo.localeCompare(b.roomNo, undefined, { numeric: true });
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
        summary: {
          property,
          totalRooms,
          publishedRooms,
          draftOrUnlistedRooms,
          totalBeds,
          availableBeds,
          occupiedBeds,
          heldBeds,
          blockedBeds,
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

  async getOwnerRoomById(
    propertyId: string,
    roomId: string,
  ): Promise<ApiResponse<OwnerPhysicalRoomDto>> {
    hydrateRuntimeStore();
    const property = MOCK_PROPERTIES.find((p) => p.id === propertyId);
    const room = runtimeRooms.find((r) => r.id === roomId && r.propertyId === propertyId);
    if (!property || !room) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "The requested physical room could not be found in this property.",
        }),
        requestId: generateRequestId("MOCK"),
      };
    }

    const categories = getPropertyRoomCategoryOptions(property);
    return buildSuccess(mapCatalogRoomToOwnerRoom(room, property, categories), {
      propertyId: property.id,
    });
  }

  async saveOwnerRoom(
    input: SaveOwnerPhysicalRoomInput,
  ): Promise<ApiResponse<OwnerPhysicalRoomDto>> {
    hydrateRuntimeStore();
    await new Promise((resolve) => setTimeout(resolve, 180));

    if (input.idempotencyKey) {
      const existingResult = processedRoomMutations.get(input.idempotencyKey);
      if (existingResult) {
        return buildSuccess(existingResult, {
          propertyId: existingResult.propertyId,
          idempotentReplay: true,
        });
      }
    }

    if (input.simulateFailure) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message:
            "Simulated server save failure (demo). Your entered room values remain intact so you can retry.",
        }),
        requestId: generateRequestId("MOCK"),
      };
    }

    const property = MOCK_PROPERTIES.find((p) => p.id === input.propertyId);
    if (!property) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "The selected property could not be found.",
        }),
        requestId: generateRequestId("MOCK"),
      };
    }

    const normalizedRoomNo = input.roomNo.trim();
    if (!normalizedRoomNo) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Please fix the highlighted fields.",
          fieldErrors: { roomNo: ["Room number or identifier is required."] },
        }),
        requestId: generateRequestId("MOCK"),
      };
    }

    const validStatuses: RoomListingStatus[] = ["PUBLISHED", "DRAFT", "UNLISTED"];
    if (!validStatuses.includes(input.listingStatus)) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Unsupported listing status.",
          fieldErrors: {
            listingStatus: ["Listing status must be Published, Draft, or Unlisted."],
          },
        }),
        requestId: generateRequestId("MOCK"),
      };
    }

    if (!Number.isInteger(input.totalBeds) || input.totalBeds < 1 || input.totalBeds > 20) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Invalid bed count.",
          fieldErrors: {
            totalBeds: ["Total beds must be a whole number between 1 and 20."],
          },
        }),
        requestId: generateRequestId("MOCK"),
      };
    }

    if (!Number.isFinite(input.monthlyRent) || input.monthlyRent < 0) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Monthly rent cannot be negative.",
          fieldErrors: {
            monthlyRent: ["Monthly rent must be ₹0 or higher."],
          },
        }),
        requestId: generateRequestId("MOCK"),
      };
    }

    if (input.listingStatus === "PUBLISHED" && input.monthlyRent <= 0) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Cannot publish a room with ₹0 monthly rent.",
          fieldErrors: {
            monthlyRent: [
              "Monthly rent must be greater than ₹0 before setting status to Published.",
            ],
          },
        }),
        requestId: generateRequestId("MOCK"),
      };
    }

    const duplicateRoom = runtimeRooms.find(
      (r) =>
        r.propertyId === property.id &&
        r.id !== input.roomId &&
        r.roomNo.trim().toLowerCase() === normalizedRoomNo.toLowerCase(),
    );
    if (duplicateRoom) {
      return {
        success: false,
        error: createApiErrorDetail(409, {
          message: `A physical room named "${normalizedRoomNo}" already exists in ${property.name}.`,
          fieldErrors: {
            roomNo: [
              `"${normalizedRoomNo}" is already used in ${property.name}. Choose a unique identifier.`,
            ],
          },
        }),
        requestId: generateRequestId("MOCK"),
      };
    }

    const categories = getPropertyRoomCategoryOptions(property);
    const selectedCategory =
      categories.find((c) => c.id === input.roomCategoryId) ?? categories[0];

    const roomTypeMaster = MOCK_MASTERS.find(
      (m) => m.group === "ROOM_TYPE" && m.code === input.roomTypeCode,
    );
    const sharingMaster = MOCK_MASTERS.find(
      (m) => m.group === "ROOM_CATEGORY" && m.code === input.sharingCode,
    );
    const coolingMaster = MOCK_MASTERS.find(
      (m) => m.group === "COOLING_TYPE" && m.code === input.coolingCode,
    );

    let targetIndex = -1;
    if (input.roomId) {
      targetIndex = runtimeRooms.findIndex(
        (r) => r.id === input.roomId && r.propertyId === property.id,
      );
      if (targetIndex === -1) {
        return {
          success: false,
          error: createApiErrorDetail(404, {
            message: "The room you are trying to edit no longer exists in this property.",
          }),
          requestId: generateRequestId("MOCK"),
        };
      }
    }

    const roomId =
      input.roomId ??
      `room_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

    let nextBeds: RoomCatalogItemDto["beds"];
    if (targetIndex >= 0) {
      const existing = runtimeRooms[targetIndex];
      const allocatedBeds = existing.beds.filter(
        (b) => b.state === "OCCUPIED" || b.state === "HELD" || b.state === "BLOCKED",
      );
      if (input.totalBeds < allocatedBeds.length) {
        const occupiedCnt = existing.beds.filter((b) => b.state === "OCCUPIED").length;
        const heldCnt = existing.beds.filter((b) => b.state === "HELD").length;
        const blockedCnt = existing.beds.filter((b) => b.state === "BLOCKED").length;
        return {
          success: false,
          error: createApiErrorDetail(422, {
            message: `Cannot reduce total beds below ${allocatedBeds.length} allocated beds.`,
            fieldErrors: {
              totalBeds: [
                `Cannot reduce total beds to ${input.totalBeds}: this room currently has ${allocatedBeds.length} allocated beds (${occupiedCnt} occupied, ${heldCnt} held, ${blockedCnt} blocked).`,
              ],
            },
          }),
          requestId: generateRequestId("MOCK"),
        };
      }

      if (input.totalBeds >= existing.beds.length) {
        const extraNeeded = input.totalBeds - existing.beds.length;
        const additions = Array.from({ length: extraNeeded }, (_, idx) => {
          const seqNum = existing.beds.length + idx + 1;
          return {
            id: `bed_${roomId}_${seqNum}_${Math.random().toString(36).slice(2, 5)}`,
            bedCode: `B${seqNum}`,
            bedTypeLabel: "Single bed",
            state: "AVAILABLE" as const,
          };
        });
        nextBeds = [...existing.beds, ...additions];
      } else {
        let removalsNeeded = existing.beds.length - input.totalBeds;
        const reversedKept: RoomCatalogItemDto["beds"] = [];
        for (let i = existing.beds.length - 1; i >= 0; i -= 1) {
          const bed = existing.beds[i];
          if (bed.state === "AVAILABLE" && removalsNeeded > 0) {
            removalsNeeded -= 1;
            continue;
          }
          reversedKept.push(bed);
        }
        nextBeds = reversedKept.reverse();
      }
    } else {
      nextBeds = Array.from({ length: input.totalBeds }, (_, idx) => {
        const seqNum = idx + 1;
        return {
          id: `bed_${roomId}_${seqNum}`,
          bedCode: `B${seqNum}`,
          bedTypeLabel: "Single bed",
          state: "AVAILABLE" as const,
        };
      });
    }

    const availableBedCount = nextBeds.filter((b) => b.state === "AVAILABLE").length;
    const savedRecord: RoomCatalogItemDto = {
      id: roomId,
      propertyId: property.id,
      propertyName: property.name,
      locality: `${property.locality}, ${property.city}`,
      roomNo: normalizedRoomNo,
      floorLabel: input.floorLabel?.trim() || "Ground floor",
      roomCategoryId: selectedCategory?.id ?? input.roomCategoryId,
      roomCategoryName: selectedCategory?.name ?? "Configured Room Category",
      roomTypeCode: roomTypeMaster?.code ?? input.roomTypeCode,
      roomTypeLabel: roomTypeMaster?.label ?? "Standard Room",
      occupancyMode: selectedCategory?.occupancyMode ?? "PER_BED",
      categoryCode: sharingMaster?.code ?? input.sharingCode,
      categoryLabel: sharingMaster?.label ?? input.sharingCode,
      coolingCode: coolingMaster?.code ?? input.coolingCode,
      coolingLabel: coolingMaster?.label ?? (input.coolingCode === "AC" ? "AC" : "Non-AC"),
      monthlyRent: input.monthlyRent,
      depositAmount: input.monthlyRent,
      currency: "INR",
      description:
        input.description?.trim() ||
        `Configured ${sharingMaster?.label ?? input.sharingCode} · ${coolingMaster?.label ?? input.coolingCode} room in ${property.name}.`,
      amenityCodes:
        targetIndex >= 0
          ? runtimeRooms[targetIndex].amenityCodes
          : ["WIFI", "MEALS", "CLEANING"],
      beds: nextBeds,
      availableBedCount,
      listingStatus: input.listingStatus,
      published: input.listingStatus === "PUBLISHED",
    };

    if (targetIndex >= 0) {
      runtimeRooms[targetIndex] = savedRecord;
    } else {
      runtimeRooms.unshift(savedRecord);
    }

    persistRuntimeRooms();
    const dto = mapCatalogRoomToOwnerRoom(savedRecord, property, categories);
    if (input.idempotencyKey) {
      processedRoomMutations.set(input.idempotencyKey, cloneData(dto));
    }
    return buildSuccess(dto, { propertyId: property.id });
  }
}

export class MockPortalOverviewRepository implements IPortalOverviewRepository {
  async getOwnerDashboard(
    propertyId: string,
  ): Promise<ApiResponse<OwnerDashboardSummaryDto>> {
    hydrateRuntimeStore();
    const property =
      MOCK_PROPERTIES.find((p) => p.id === propertyId) ?? MOCK_PROPERTIES[0];

    const propertyRooms = runtimeRooms.filter((r) => r.propertyId === property.id);
    const beds = propertyRooms.flatMap((r) => r.beds);

    // Aggregate realistic property-level numbers scoped to the selected property
    const totalBeds = property.totalBeds;
    const availableBeds = property.availableBeds;
    const heldBeds = beds.filter((b) => b.state === "HELD").length;
    const blockedBeds = beds.filter((b) => b.state === "BLOCKED").length;
    const occupiedBeds = Math.max(0, totalBeds - availableBeds - heldBeds - blockedBeds);
    const occupancyPercent = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

    const isPrimary = property.id === "prop_saltlake_01";
    const arrivalsCount = isPrimary ? 3 : 1;
    const serviceRequestsCount = runtimeServiceRequests.filter(
      (req) =>
        req.propertyId === property.id &&
        isServiceRequestUnresolved(req.status),
    ).length;
    const lowStockCount = isPrimary ? 2 : 1;

    const summary: OwnerDashboardSummaryDto = {
      property,
      occupancy: {
        totalBeds,
        occupiedBeds,
        availableBeds,
        heldBeds,
        blockedBeds,
        occupancyPercent,
      },
      collectedThisMonth: isPrimary ? 298500 : 184000,
      outstandingBalance: isPrimary ? 43500 : 19200,
      collectionPeriodLabel: "December (demo)",
      openServiceRequests: serviceRequestsCount,
      lowStockItems: lowStockCount,
      confirmedArrivalsCount: arrivalsCount,
      revenueTrend: MOCK_REVENUE_TREND_BY_PROPERTY[property.id] ?? MOCK_REVENUE_TREND,
      attentionItems: [
        {
          id: "att_1",
          title: "Confirmed bookings",
          detail: `${arrivalsCount} ${arrivalsCount === 1 ? "guest" : "guests"} awaiting move-in check-in`,
          severity: "info",
          href: "/admin/bookings",
        },
        {
          id: "att_2",
          title: "Open service requests",
          detail: `${serviceRequestsCount} maintenance or cleaning tickets active`,
          severity: "warning",
          href: "/admin/services",
        },
        {
          id: "att_3",
          title: "Low stock alerts",
          detail: `${lowStockCount} ${lowStockCount === 1 ? "consumable" : "consumables"} below reorder point`,
          severity: "danger",
          href: "/admin/inventory",
        },
      ],
      notifications: [
        {
          id: `notif_${property.id}_1`,
          title: "Confirmed move-in arrivals (demo)",
          detail: `${arrivalsCount} ${arrivalsCount === 1 ? "guest" : "guests"} scheduled for ${property.name}.`,
          severity: "info",
          href: "/admin/bookings",
          timestampLabel: "Demo alert",
          isDemo: true,
        },
        {
          id: `notif_${property.id}_2`,
          title: "Open service requests (demo)",
          detail: `${serviceRequestsCount} open or scheduled service tickets at ${property.name}.`,
          severity: "warning",
          href: "/admin/services",
          timestampLabel: "Demo alert",
          isDemo: true,
        },
        {
          id: `notif_${property.id}_3`,
          title: "Low stock consumables (demo)",
          detail: `${lowStockCount} ${lowStockCount === 1 ? "item" : "items"} below reorder point.`,
          severity: "danger",
          href: "/admin/inventory",
          timestampLabel: "Demo alert",
          isDemo: true,
        },
      ],
    };

    return buildSuccess(summary, { propertyId: property.id });
  }

  async getResidentSummary(): Promise<ApiResponse<ResidentPortalSummaryDto>> {
    return buildSuccess(MOCK_RESIDENT_SUMMARY, {
      propertyId: "prop_saltlake_01",
    });
  }

  async getStaffSummary(): Promise<ApiResponse<StaffPortalSummaryDto>> {
    return buildSuccess(MOCK_STAFF_SUMMARY, {
      propertyId: "prop_saltlake_01",
    });
  }
}

export class MockAuthSessionRepository implements IAuthSessionRepository {
  async getDemoSession(
    portal: "owner" | "resident" | "staff",
  ): Promise<ApiResponse<UserSessionDto>> {
    hydrateRuntimeStore();
    if (portal === "resident") {
      const activeResId = runtimeResidentSessionState.activeResidentId;
      if (!activeResId) {
        return {
          success: false,
          error: createApiErrorDetail(401, {
            message: "No active resident demo session. Select a resident account to sign in.",
          }),
          requestId: generateRequestId("AUTH"),
        };
      }
      const resRecord = runtimeResidents.find(
        (r) => r.id === activeResId && r.residentStatus !== "CANCELLED",
      );
      if (!resRecord) {
        return {
          success: false,
          error: createApiErrorDetail(401, {
            message: "Demo resident session could not be verified.",
          }),
          requestId: generateRequestId("AUTH"),
        };
      }
      const parts = resRecord.fullName.trim().split(/\s+/);
      const initials =
        parts.length >= 2
          ? `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase()
          : resRecord.fullName.slice(0, 2).toUpperCase();
      return buildSuccess({
        userId: `usr_${resRecord.id}`,
        orgId: "org_sunrise_01",
        displayName: resRecord.fullName,
        email: resRecord.email ?? `${resRecord.residentReference.toLowerCase()}@example.test`,
        role: "RESIDENT",
        permissions: [],
        assignedPropertyIds: [resRecord.propertyId],
        activePropertyId: resRecord.propertyId,
        residentId: resRecord.id,
        residentReference: resRecord.residentReference,
        avatarInitials: initials,
      });
    }
    return buildSuccess(MOCK_SESSIONS[portal]);
  }

  async listDemoResidentAccounts(): Promise<ApiResponse<ResidentDemoAccountDto[]>> {
    hydrateRuntimeStore();
    const demoIds = new Set(["res_1001", "res_1003", "res_1002", "res_2001"]);
    const accounts: ResidentDemoAccountDto[] = runtimeResidents
      .filter(
        (r) =>
          (demoIds.has(r.id) ||
            (r.origin === "BOOKING" && r.residentStatus === "ACTIVE")) &&
          r.residentStatus !== "CANCELLED",
      )
      .map((r) => {
        const parts = r.fullName.trim().split(/\s+/);
        const initials =
          parts.length >= 2
            ? `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase()
            : r.fullName.slice(0, 2).toUpperCase();
        return {
          userId: `usr_${r.id}`,
          residentId: r.id,
          residentReference: r.residentReference,
          displayName: r.fullName,
          email: r.email ?? `${r.residentReference.toLowerCase()}@example.test`,
          propertyId: r.propertyId,
          propertyName: r.propertyName,
          roomSummary: r.assignedRoomNo
            ? `${r.assignedRoomNo}${r.assignedBedLabel ? ` · ${r.assignedBedLabel}` : ""}`
            : r.roomCategoryName,
          residentStatus: r.residentStatus,
          avatarInitials: initials,
        };
      });
    return buildSuccess(accounts);
  }

  async switchDemoResidentSession(
    residentId: string,
  ): Promise<ApiResponse<UserSessionDto>> {
    hydrateRuntimeStore();
    const found = runtimeResidents.find(
      (r) => r.id === residentId.trim() && r.residentStatus !== "CANCELLED",
    );
    if (!found) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Selected demo resident account does not exist or is inactive.",
        }),
        requestId: generateRequestId("AUTH"),
      };
    }
    runtimeResidentSessionState.activeResidentId = found.id;
    persistRuntimeResidentSession();
    return this.getDemoSession("resident");
  }

  async clearDemoResidentSession(): Promise<ApiResponse<{ cleared: true }>> {
    hydrateRuntimeStore();
    runtimeResidentSessionState.activeResidentId = null;
    persistRuntimeResidentSession();
    return buildSuccess({ cleared: true });
  }
}
