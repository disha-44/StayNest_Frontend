import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import { isServiceRequestUnresolved } from "@/lib/validations/service-request";
import {
  getPropertyRoomCategoryOptions,
  hydrateRuntimeStore,
  persistRuntimeActiveSession,
  persistRuntimeResidentSession,
  persistRuntimeRooms,
  runtimeActiveSessionState,
  runtimeBookings,
  runtimeCmsProperties,
  runtimeInventoryItems,
  runtimeMasters,
  runtimeMealSchedules,
  runtimeMealSubscriptions,
  runtimeOrgMemberships,
  runtimeOrganizations,
  runtimePayments,
  runtimeProperties,
  runtimeResidentSessionState,
  runtimeResidents,
  runtimeRooms,
  runtimeServiceRequests,
} from "@/mock/repositories/booking-inventory-store";
import {
  executeWithStoreRollback,
  listOrgScopedMasters,
  snapshotArrayStore,
  snapshotRecordStore,
  TenantIdempotencyCache,
} from "@/mock/repositories/repository-utils";
import {
  assertPropertyAccess,
  authorizePortalAccess,
  canCallerAccessProperty,
  OPERATIONAL_STAFF_PORTAL_ROLES,
  OWNER_OR_STAFF_ROLES,
  requireOwnerOrStaffAccess,
  requireResidentAccess,
  resolveCallerContext,
  toUserSessionDto,
  type WorkspacePortalTarget,
} from "@/mock/repositories/tenant-context";
import {
  MOCK_DYNAMIC_MASTER_CATEGORIES,
  MOCK_PLATFORM_ADMIN_ACCOUNT,
  MOCK_REVENUE_TREND_BY_PROPERTY,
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
  DemoSessionAccountDto,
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
  PublicRoomCatalogItemDto,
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

const roomMutationIdempotency = new TenantIdempotencyCache<OwnerPhysicalRoomDto>();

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

  const roomTypeMaster = listOrgScopedMasters(property.orgId, "ROOM_TYPE", false).find(
    (m) => m.code === (room.roomTypeCode ?? "STANDARD"),
  );

  return {
    id: room.id,
    orgId: room.orgId,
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
    const ctxRes = resolveCallerContext();
    if (!ctxRes.ok) {
      return {
        success: false,
        error: createApiErrorDetail(ctxRes.status, { message: ctxRes.message }),
        requestId: generateRequestId("MOCK"),
      };
    }
    const ctx = ctxRes.data;
    if (ctx.isPlatformSuperAdmin) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message:
            "Platform administrator sessions cannot list organization-scoped properties via workspace APIs.",
        }),
        requestId: generateRequestId("MOCK"),
      };
    }

    const search = params?.search?.trim().toLowerCase() ?? "";
    const filtered = runtimeProperties.filter((prop) => {
      if (!canCallerAccessProperty(ctx, prop.id)) return false;
      return (
        !search ||
        prop.name.toLowerCase().includes(search) ||
        prop.locality.toLowerCase().includes(search) ||
        prop.city.toLowerCase().includes(search)
      );
    });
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
    const ctxRes = resolveCallerContext();
    if (!ctxRes.ok) {
      return {
        success: false,
        error: createApiErrorDetail(ctxRes.status, { message: ctxRes.message }),
        requestId: generateRequestId("MOCK"),
      };
    }
    const propRes = assertPropertyAccess(ctxRes.data, propertyId);
    if (!propRes.ok) {
      return {
        success: false,
        error: createApiErrorDetail(propRes.status, { message: propRes.message }),
        requestId: generateRequestId("MOCK"),
      };
    }
    return buildSuccess(propRes.data, { propertyId: propRes.data.id });
  }
}

export class MockMasterRepository implements IMasterRepository {
  async listMasters(
    group?: MasterGroupType,
    onlyActive = true,
  ): Promise<ApiResponse<DynamicMasterOptionDto[]>> {
    hydrateRuntimeStore();
    const access = requireOwnerOrStaffAccess();
    if (!access.ok) {
      return {
        success: false,
        error: createApiErrorDetail(access.status, {
          message: access.message,
        }),
        requestId: generateRequestId("MST"),
      };
    }

    const filtered = listOrgScopedMasters(
      access.data.caller.orgId,
      group,
      onlyActive,
    );
    return buildSuccess(filtered, { orgId: access.data.caller.orgId });
  }

  async listMasterCategories(): Promise<ApiResponse<DynamicMasterCategorySummaryDto[]>> {
    hydrateRuntimeStore();
    const access = requireOwnerOrStaffAccess();
    if (!access.ok) {
      return {
        success: false,
        error: createApiErrorDetail(access.status, {
          message: access.message,
        }),
        requestId: generateRequestId("MST"),
      };
    }

    const orgCategories = [...MOCK_DYNAMIC_MASTER_CATEGORIES]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((cat) => {
        const orgOpts = runtimeMasters.filter(
          (m) => m.orgId === access.data.caller.orgId && m.group === cat.code,
        );
        return {
          ...cat,
          orgId: access.data.caller.orgId,
          configuredCount: orgOpts.length,
        };
      });
    return buildSuccess(orgCategories, {
      orgId: access.data.caller.orgId,
      totalCategories: orgCategories.length,
    });
  }
}

export class MockRoomCatalogRepository implements IRoomCatalogRepository {
  async listPublicRooms(params?: {
    propertyId?: string;
    categoryCode?: string;
    coolingCode?: string;
    search?: string;
  }): Promise<ApiResponse<PublicRoomCatalogItemDto[]>> {
    hydrateRuntimeStore();
    const query = params?.search?.trim().toLowerCase() ?? "";

    const filtered: PublicRoomCatalogItemDto[] = [];
    for (const room of runtimeRooms) {
      if (resolveListingStatus(room) !== "PUBLISHED" || !room.published) continue;
      if (params?.propertyId && params.propertyId !== "ALL" && room.propertyId !== params.propertyId) {
        continue;
      }
      if (params?.categoryCode && params.categoryCode !== "ALL" && room.categoryCode !== params.categoryCode) {
        continue;
      }
      if (params?.coolingCode && params.coolingCode !== "ALL" && room.coolingCode !== params.coolingCode) {
        continue;
      }

      const property = runtimeProperties.find(
        (p) => p.id === room.propertyId && p.orgId === room.orgId,
      );
      const owningOrg = property
        ? runtimeOrganizations.find((o) => o.id === property.orgId)
        : undefined;
      if (
        !property ||
        property.status !== "ACTIVE" ||
        !property.published ||
        !owningOrg ||
        owningOrg.status !== "ACTIVE"
      ) {
        continue;
      }

      const cmsRecord = runtimeCmsProperties.find(
        (c) => c.orgId === property.orgId && c.propertyId === property.id,
      );
      if (cmsRecord) {
        if (cmsRecord.publicationStatus !== "PUBLISHED" || !cmsRecord.published) {
          continue;
        }
        if (room.roomCategoryId) {
          const matchingCmsCat = cmsRecord.published.roomCategories.find(
            (rc) => rc.id === room.roomCategoryId,
          );
          if (!matchingCmsCat || matchingCmsCat.publicationStatus !== "PUBLISHED") {
            continue;
          }
        }
      }

      if (query) {
        const haystack = `${property.name} ${property.locality} ${property.city} ${room.roomCategoryName ?? ""} ${room.roomTypeLabel ?? ""} ${room.categoryLabel} ${room.coolingLabel} ${room.description}`.toLowerCase();
        if (!haystack.includes(query)) continue;
      }

      filtered.push({
        id: room.id,
        propertyId: property.id,
        propertyName: property.name,
        locality: `${property.locality}, ${property.city}`,
        roomTypeCode: room.roomTypeCode,
        roomTypeLabel: room.roomTypeLabel,
        roomCategoryId: room.roomCategoryId,
        roomCategoryName: room.roomCategoryName,
        occupancyMode: room.occupancyMode,
        categoryCode: room.categoryCode,
        categoryLabel: room.categoryLabel,
        coolingCode: room.coolingCode,
        coolingLabel: room.coolingLabel,
        monthlyRent: room.monthlyRent,
        depositAmount: room.depositAmount,
        currency: room.currency,
        description: room.description,
        amenityCodes: [...room.amenityCodes],
        totalBeds: room.beds.length,
        published: true,
      });
    }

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
    const access = requireOwnerOrStaffAccess({
      propertyId: params.propertyId,
      requiredPermission: "room.publish",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("MOCK"),
      };
    }

    const { caller, property } = access.data;
    const roomCategories = getPropertyRoomCategoryOptions(property);
    const allPropertyRooms = runtimeRooms
      .filter((r) => r.orgId === caller.orgId && r.propertyId === property.id)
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
    const access = requireOwnerOrStaffAccess({
      propertyId,
      requiredPermission: "room.publish",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("MOCK"),
      };
    }

    const { caller, property } = access.data;
    const room = runtimeRooms.find((r) => r.id === roomId);
    if (!room) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "The requested physical room could not be found in this property.",
        }),
        requestId: generateRequestId("MOCK"),
      };
    }
    if (room.orgId !== caller.orgId || room.propertyId !== property.id) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message: "You do not have permission to access this physical room.",
        }),
        requestId: generateRequestId("MOCK"),
      };
    }

    const categories = getPropertyRoomCategoryOptions(property);
    return buildSuccess(mapCatalogRoomToOwnerRoom(room, property, categories), {
      propertyId: property.id,
      orgId: caller.orgId,
    });
  }

  async saveOwnerRoom(
    input: SaveOwnerPhysicalRoomInput,
  ): Promise<ApiResponse<OwnerPhysicalRoomDto>> {
    hydrateRuntimeStore();
    const access = requireOwnerOrStaffAccess({
      propertyId: input.propertyId,
      requiredPermission: "room.publish",
    });
    if (!access.ok || !access.data.property) {
      return {
        success: false,
        error: createApiErrorDetail(access.ok ? 403 : access.status, {
          message: access.ok
            ? "Unable to verify authorized property context."
            : access.message,
        }),
        requestId: generateRequestId("MOCK"),
      };
    }

    const { caller, property } = access.data;
    const scopeKey = `${property.id}:${input.roomId ?? "create"}`;
    if (input.idempotencyKey) {
      const existingResult = roomMutationIdempotency.get(
        caller,
        "saveOwnerRoom",
        scopeKey,
        input.idempotencyKey,
      );
      if (existingResult) {
        return buildSuccess(existingResult, {
          propertyId: existingResult.propertyId,
          orgId: caller.orgId,
          idempotentReplay: true,
        });
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 180));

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
        r.orgId === caller.orgId &&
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

    const roomTypeMaster = listOrgScopedMasters(caller.orgId, "ROOM_TYPE", true).find(
      (m) => m.code === input.roomTypeCode,
    );
    const sharingMaster = listOrgScopedMasters(caller.orgId, "ROOM_CATEGORY", true).find(
      (m) => m.code === input.sharingCode,
    );
    const coolingMaster = listOrgScopedMasters(caller.orgId, "COOLING_TYPE", true).find(
      (m) => m.code === input.coolingCode,
    );

    let targetIndex = -1;
    if (input.roomId) {
      targetIndex = runtimeRooms.findIndex((r) => r.id === input.roomId);
      if (targetIndex === -1) {
        return {
          success: false,
          error: createApiErrorDetail(404, {
            message: "The room you are trying to edit no longer exists in this property.",
          }),
          requestId: generateRequestId("MOCK"),
        };
      }
      const existingTarget = runtimeRooms[targetIndex];
      if (existingTarget.orgId !== caller.orgId || existingTarget.propertyId !== property.id) {
        return {
          success: false,
          error: createApiErrorDetail(403, {
            message: "You do not have permission to modify this physical room.",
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
      orgId: property.orgId,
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

    try {
      executeWithStoreRollback([snapshotArrayStore(runtimeRooms)], () => {
        if (targetIndex >= 0) {
          runtimeRooms[targetIndex] = savedRecord;
        } else {
          runtimeRooms.unshift(savedRecord);
        }
        persistRuntimeRooms();
      });
    } catch {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            "Unable to save room inventory due to a persistence failure. No partial room updates were committed.",
        }),
        requestId: generateRequestId("MOCK"),
      };
    }

    const dto = mapCatalogRoomToOwnerRoom(savedRecord, property, categories);
    if (input.idempotencyKey) {
      roomMutationIdempotency.set(
        caller,
        "saveOwnerRoom",
        scopeKey,
        input.idempotencyKey,
        cloneData(dto),
      );
    }
    return buildSuccess(dto, { propertyId: property.id, orgId: caller.orgId });
  }
}

export class MockPortalOverviewRepository implements IPortalOverviewRepository {
  async getOwnerDashboard(
    propertyId: string,
  ): Promise<ApiResponse<OwnerDashboardSummaryDto>> {
    hydrateRuntimeStore();
    const auth = authorizePortalAccess("admin", { propertyId });
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, {
          message: auth.message,
        }),
        requestId: generateRequestId("OVW"),
      };
    }

    const { caller } = auth.data;
    const propCheck = assertPropertyAccess(caller, propertyId);
    if (!propCheck.ok) {
      return {
        success: false,
        error: createApiErrorDetail(propCheck.status, {
          message: propCheck.message,
        }),
        requestId: generateRequestId("OVW"),
      };
    }
    const property = propCheck.data;

    const propertyRooms = runtimeRooms.filter(
      (r) => r.propertyId === property.id && r.orgId === caller.orgId,
    );
    const beds = propertyRooms.flatMap((r) => r.beds);

    const totalBeds = property.totalBeds;
    const availableBeds = property.availableBeds;
    const heldBeds = beds.filter((b) => b.state === "HELD").length;
    const blockedBeds = beds.filter((b) => b.state === "BLOCKED").length;
    const occupiedBeds = Math.max(0, totalBeds - availableBeds - heldBeds - blockedBeds);
    const occupancyPercent = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

    const serviceRequestsCount = runtimeServiceRequests.filter(
      (req) =>
        req.propertyId === property.id &&
        req.orgId === caller.orgId &&
        isServiceRequestUnresolved(req.status),
    ).length;

    const propPaymentsCollected = runtimePayments
      .filter(
        (p) =>
          p.propertyId === property.id &&
          p.orgId === caller.orgId &&
          p.recordedStatus === "RECORDED",
      )
      .reduce((acc, p) => acc + p.amount, 0);
    const propBookingsPending = runtimeBookings.filter(
      (b) => b.propertyId === property.id && b.orgId === caller.orgId,
    );
    const propArrivals = propBookingsPending.filter(
      (b) => b.bookingStatus === "CONFIRMED" || b.bookingStatus === "PENDING",
    ).length;
    const propOutstanding = propBookingsPending
      .filter(
        (b) =>
          b.bookingStatus !== "CANCELLED" &&
          b.bookingStatus !== "REJECTED" &&
          b.paymentStatus !== "PAID",
      )
      .reduce((acc, b) => {
        const paidForBooking = runtimePayments
          .filter((p) => p.bookingId === b.id && p.orgId === caller.orgId)
          .reduce((sum, p) => sum + p.amount, 0);
        return acc + Math.max(0, b.pricing.totalPayable - paidForBooking);
      }, 0);
    const propLowStock = runtimeInventoryItems.filter(
      (i) =>
        i.propertyId === property.id &&
        i.orgId === caller.orgId &&
        i.currentStock <= i.reorderLevel,
    ).length;

    const arrivalsCount = propArrivals;
    const lowStockCount = propLowStock;
    const collectedThisMonth = propPaymentsCollected;
    const outstandingBalance = propOutstanding;
    const revenueTrend = MOCK_REVENUE_TREND_BY_PROPERTY[property.id] ?? [
      {
        monthLabel: "Dec",
        billed: collectedThisMonth + outstandingBalance,
        collected: collectedThisMonth,
      },
    ];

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
      collectedThisMonth,
      outstandingBalance,
      collectionPeriodLabel: "December (demo)",
      openServiceRequests: serviceRequestsCount,
      lowStockItems: lowStockCount,
      confirmedArrivalsCount: arrivalsCount,
      revenueTrend,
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

    return buildSuccess(summary, { orgId: caller.orgId, propertyId: property.id });
  }

  async getResidentSummary(): Promise<ApiResponse<ResidentPortalSummaryDto>> {
    hydrateRuntimeStore();
    const access = requireResidentAccess();
    if (!access.ok) {
      return {
        success: false,
        error: createApiErrorDetail(access.status, {
          message: access.message,
        }),
        requestId: generateRequestId("OVW"),
      };
    }

    const { caller, resident, property } = access.data;
    const linkedBooking = resident.sourceBookingId
      ? runtimeBookings.find(
          (b) =>
            b.id === resident.sourceBookingId &&
            b.propertyId === property.id &&
            b.orgId === caller.orgId,
        )
      : undefined;
    const activeSub = runtimeMealSubscriptions.find(
      (s) =>
        s.residentId === resident.id &&
        s.propertyId === property.id &&
        s.orgId === caller.orgId &&
        (s.status === "ACTIVE" || s.status === "PAUSED"),
    );
    const todaySlots = runtimeMealSchedules
      .filter(
        (m) =>
          m.propertyId === property.id &&
          m.orgId === caller.orgId &&
          m.publishStatus === "PUBLISHED",
      )
      .slice(0, 4)
      .map((m) => ({
        id: m.id,
        slotCode: m.slotCode,
        slotLabel: m.slotLabel,
        timeWindow: m.timeWindow,
        dishSummary: m.mealName,
        dietaryNote: m.dietLabel,
        status: m.publishStatus,
      }));
    const ownRequests = runtimeServiceRequests
      .filter(
        (sr) =>
          sr.residentId === resident.id &&
          sr.propertyId === property.id &&
          sr.orgId === caller.orgId,
      )
      .slice(0, 5)
      .map((sr) => ({
        id: sr.id,
        title: sr.title,
        category: sr.categoryLabel,
        createdAt: sr.reportedAtIso,
        status: (sr.status === "CLOSED" ? "RESOLVED" : sr.status === "CANCELLED" ? "OPEN" : sr.status) as
          | "OPEN"
          | "SCHEDULED"
          | "IN_PROGRESS"
          | "RESOLVED",
      }));

    const paidForBooking = linkedBooking
      ? runtimePayments
          .filter((p) => p.bookingId === linkedBooking.id && p.orgId === caller.orgId)
          .reduce((sum, p) => sum + p.amount, 0)
      : 0;
    const balanceDue = linkedBooking
      ? Math.max(0, linkedBooking.pricing.totalPayable - paidForBooking)
      : 0;
    const summary: ResidentPortalSummaryDto = {
      residentName: resident.fullName,
      propertyName: property.name,
      roomLabel: resident.assignedRoomNo ?? "Pending",
      bedLabel: resident.assignedBedLabel ?? "Allocation pending",
      categoryLabel: resident.roomCategoryName,
      nextDueInvoice: linkedBooking
        ? {
            id: `inv_${linkedBooking.id}`,
            invoiceNo: linkedBooking.bookingReference,
            periodLabel: "Stay billing summary",
            dueDate: linkedBooking.moveInDate,
            outstandingAmount: balanceDue,
            status: balanceDue > 0 ? "DUE" : "PAID",
          }
        : null,
      wifiStatus: resident.residentStatus === "ACTIVE" ? "ACTIVE" : "SUSPENDED",
      mealPlanStatus: activeSub?.status === "PAUSED" ? "PAUSED" : "ACTIVE",
      todayMeals: todaySlots,
      recentRequests: ownRequests,
    };

    return buildSuccess(summary, {
      orgId: caller.orgId,
      propertyId: property.id,
      residentId: resident.id,
    });
  }

  async getStaffSummary(): Promise<ApiResponse<StaffPortalSummaryDto>> {
    hydrateRuntimeStore();
    const auth = authorizePortalAccess("staff");
    if (!auth.ok) {
      return {
        success: false,
        error: createApiErrorDetail(auth.status, {
          message: auth.message,
        }),
        requestId: generateRequestId("OVW"),
      };
    }

    const { caller } = auth.data;
    const targetPropertyId = caller.activePropertyId || caller.assignedPropertyIds[0] || "";
    const propCheck = assertPropertyAccess(caller, targetPropertyId);
    if (!propCheck.ok) {
      return {
        success: false,
        error: createApiErrorDetail(propCheck.status, {
          message: propCheck.message,
        }),
        requestId: generateRequestId("OVW"),
      };
    }
    const property = propCheck.data;

    const assignments = runtimeServiceRequests
      .filter(
        (sr) =>
          sr.propertyId === property.id &&
          sr.orgId === caller.orgId &&
          sr.status !== "CANCELLED",
      )
      .slice(0, 6)
      .map((sr) => ({
        id: sr.id,
        title: sr.title,
        locationLabel: sr.roomNo ?? property.name,
        taskType: sr.categoryLabel,
        dueTime: sr.targetResolutionDate ?? "Today",
        status: (sr.status === "RESOLVED" || sr.status === "CLOSED"
          ? "COMPLETED"
          : sr.status === "IN_PROGRESS"
            ? "IN_PROGRESS"
            : "SCHEDULED") as "SCHEDULED" | "IN_PROGRESS" | "COMPLETED",
        checklistTotal: 2,
        checklistDone:
          sr.status === "RESOLVED" || sr.status === "CLOSED"
            ? 2
            : sr.status === "IN_PROGRESS"
              ? 1
              : 0,
      }));

    const summary: StaffPortalSummaryDto = {
      staffName: caller.displayName,
      roleLabel: caller.role.replaceAll("_", " "),
      propertyName: property.name,
      shiftLabel: "Morning shift · Assigned property queue",
      completedTasks: assignments.filter((a) => a.status === "COMPLETED").length,
      totalTasks: assignments.length,
      assignments,
    };

    return buildSuccess(summary, {
      orgId: caller.orgId,
      propertyId: property.id,
    });
  }
}

const PORTAL_TO_WORKSPACE_TARGET: Record<
  "owner" | "resident" | "staff" | "platform-admin",
  WorkspacePortalTarget
> = {
  owner: "admin",
  staff: "staff",
  resident: "portal",
  "platform-admin": "platform-admin",
};

export class MockAuthSessionRepository implements IAuthSessionRepository {
  async getActiveDemoSession(): Promise<ApiResponse<UserSessionDto>> {
    hydrateRuntimeStore();
    const ctxRes = resolveCallerContext();
    if (!ctxRes.ok) {
      return {
        success: false,
        error: createApiErrorDetail(ctxRes.status, {
          message: ctxRes.message,
        }),
        requestId: generateRequestId("AUTH"),
      };
    }
    return buildSuccess(toUserSessionDto(ctxRes.data));
  }

  async getDemoSession(
    portal: "owner" | "resident" | "staff" | "platform-admin",
    options?: { pathname?: string; propertyId?: string },
  ): Promise<ApiResponse<UserSessionDto>> {
    hydrateRuntimeStore();
    const workspace = PORTAL_TO_WORKSPACE_TARGET[portal];
    const access = authorizePortalAccess(workspace, {
      pathname: options?.pathname,
      propertyId: options?.propertyId,
    });
    if (!access.ok) {
      return {
        success: false,
        error: createApiErrorDetail(access.status, {
          message: access.message,
        }),
        requestId: generateRequestId("AUTH"),
      };
    }

    return buildSuccess(toUserSessionDto(access.data.caller));
  }

  async listDemoAccounts(): Promise<ApiResponse<DemoSessionAccountDto[]>> {
    hydrateRuntimeStore();
    const accounts: DemoSessionAccountDto[] = [];

    for (const mem of runtimeOrgMemberships) {
      if (mem.status !== "ACTIVE") continue;
      const org = runtimeOrganizations.find(
        (o) => o.id === mem.orgId && o.status === "ACTIVE",
      );
      if (!org) continue;

      const orgProps = runtimeProperties.filter((p) => p.orgId === org.id);
      const effectiveIds =
        mem.propertyScopeMode === "ALL_ORG_PROPERTIES"
          ? orgProps.map((p) => p.id)
          : mem.assignedPropertyIds.filter((id) =>
              orgProps.some((p) => p.id === id),
            );
      const effectiveProps = orgProps.filter((p) => effectiveIds.includes(p.id));
      const isOperationalStaff = OPERATIONAL_STAFF_PORTAL_ROLES.has(mem.role);
      const isGuest = mem.role === "GUEST";

      if (isGuest) continue;

      accounts.push({
        accountId: mem.membershipId,
        accountKind: "ORG_MEMBER",
        portalTarget: isOperationalStaff ? "staff" : "owner",
        userId: mem.userId,
        orgId: org.id,
        orgName: org.name,
        orgSlug: org.slug,
        membershipId: mem.membershipId,
        displayName: mem.displayName,
        email: mem.email,
        role: mem.role,
        roleLabel:
          mem.role === "ORG_OWNER"
            ? "Org Owner"
            : mem.role === "ORG_ADMIN"
              ? "Org Admin"
              : mem.role === "PROPERTY_MANAGER"
                ? "Property Manager"
                : mem.role === "HOUSEKEEPING"
                  ? "Housekeeping Staff"
                  : mem.role === "KITCHEN_STAFF"
                    ? "Kitchen Staff"
                    : mem.role === "SECURITY"
                      ? "Security Staff"
                      : mem.role === "RECEPTIONIST"
                        ? "Receptionist"
                        : mem.role === "ACCOUNTANT"
                          ? "Accountant"
                          : mem.role === "STOREKEEPER"
                            ? "Storekeeper"
                            : mem.role.replaceAll("_", " "),
        propertyScopeMode: mem.propertyScopeMode,
        assignedPropertyIds: effectiveIds,
        propertySummary:
          mem.propertyScopeMode === "ALL_ORG_PROPERTIES"
            ? `All ${effectiveProps.length} org ${effectiveProps.length === 1 ? "property" : "properties"}`
            : effectiveProps.map((p) => p.name).join(", ") || "No properties assigned",
        isPlatformSuperAdmin: false,
        avatarInitials: mem.avatarInitials,
        isDemoMock: true,
      });
    }

    const resAccountsRes = await this.listDemoResidentAccounts();
    if (resAccountsRes.success) {
      for (const resAcc of resAccountsRes.data) {
        const org = runtimeOrganizations.find((o) => o.id === resAcc.orgId);
        if (!org || org.status !== "ACTIVE") continue;
        accounts.push({
          accountId: resAcc.residentId,
          accountKind: "RESIDENT",
          portalTarget: "resident",
          userId: resAcc.userId,
          orgId: org.id,
          orgName: org.name,
          orgSlug: org.slug,
          residentId: resAcc.residentId,
          displayName: resAcc.displayName,
          email: resAcc.email,
          role: "RESIDENT",
          roleLabel: "Resident",
          propertyScopeMode: "ASSIGNED_PROPERTIES",
          assignedPropertyIds: [resAcc.propertyId],
          propertySummary: `${resAcc.propertyName} (${resAcc.roomSummary})`,
          isPlatformSuperAdmin: false,
          avatarInitials: resAcc.avatarInitials,
          isDemoMock: true,
        });
      }
    }

    accounts.push({
      accountId: MOCK_PLATFORM_ADMIN_ACCOUNT.userId,
      accountKind: "PLATFORM_ADMIN",
      portalTarget: "platform",
      userId: MOCK_PLATFORM_ADMIN_ACCOUNT.userId,
      orgId: "platform",
      orgName: "StayNest Platform Control Plane",
      orgSlug: "staynest-platform",
      displayName: MOCK_PLATFORM_ADMIN_ACCOUNT.displayName,
      email: MOCK_PLATFORM_ADMIN_ACCOUNT.email,
      role: "PLATFORM_SUPER_ADMIN",
      roleLabel: "Platform Super Admin",
      propertyScopeMode: "ASSIGNED_PROPERTIES",
      assignedPropertyIds: [],
      propertySummary: "Platform administration only (no org data access)",
      isPlatformSuperAdmin: true,
      avatarInitials: MOCK_PLATFORM_ADMIN_ACCOUNT.avatarInitials,
      isDemoMock: true,
    });

    return buildSuccess(accounts);
  }

  private captureSessionSnapshots() {
    return [
      snapshotRecordStore(
        runtimeActiveSessionState as unknown as Record<string, unknown>,
      ),
      snapshotRecordStore(runtimeResidentSessionState),
    ];
  }

  async switchDemoAccount(accountId: string): Promise<ApiResponse<UserSessionDto>> {
    hydrateRuntimeStore();
    const cleanId = accountId.trim();
    if (!cleanId) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Select a demo account before switching sessions.",
        }),
        requestId: generateRequestId("AUTH"),
      };
    }

    // 1. Platform Admin test session
    if (cleanId === MOCK_PLATFORM_ADMIN_ACCOUNT.userId) {
      try {
        executeWithStoreRollback(this.captureSessionSnapshots(), () => {
          runtimeActiveSessionState.accountKind = "PLATFORM_ADMIN";
          runtimeActiveSessionState.userId = MOCK_PLATFORM_ADMIN_ACCOUNT.userId;
          runtimeActiveSessionState.orgId = "platform";
          runtimeActiveSessionState.membershipId = null;
          runtimeActiveSessionState.residentId = null;
          runtimeActiveSessionState.activePropertyId = null;
          runtimeActiveSessionState.isPlatformSuperAdmin = true;
          runtimeActiveSessionState.sessionOrigin = "EXPLICIT_SWITCH";
          runtimeResidentSessionState.activeResidentId = null;
          persistRuntimeActiveSession();
        });
      } catch (error) {
        return {
          success: false,
          error: createApiErrorDetail(500, {
            message:
              error instanceof Error
                ? error.message
                : "Failed to persist demo session switch.",
          }),
          requestId: generateRequestId("AUTH"),
        };
      }
      return this.getActiveDemoSession();
    }

    // 2. Organization Member (Owner / Manager / Staff)
    const membership = runtimeOrgMemberships.find(
      (m) => m.membershipId === cleanId || m.userId === cleanId,
    );
    if (membership) {
      if (membership.status !== "ACTIVE") {
        return {
          success: false,
          error: createApiErrorDetail(403, {
            message: `Cannot activate membership (${membership.status.toLowerCase()}).`,
          }),
          requestId: generateRequestId("AUTH"),
        };
      }
      if (
        membership.role === "PLATFORM_SUPER_ADMIN" ||
        membership.permissions.includes("platform.manage") ||
        !OWNER_OR_STAFF_ROLES.has(membership.role)
      ) {
        return {
          success: false,
          error: createApiErrorDetail(403, {
            message: `Role "${membership.role}" is not permitted for workspace demo session switching.`,
          }),
          requestId: generateRequestId("AUTH"),
        };
      }
      const org = runtimeOrganizations.find((o) => o.id === membership.orgId);
      if (!org || org.status !== "ACTIVE") {
        return {
          success: false,
          error: createApiErrorDetail(403, {
            message: `Organization is unavailable (${org?.status.toLowerCase() ?? "missing"}).`,
          }),
          requestId: generateRequestId("AUTH"),
        };
      }
      const orgProps = runtimeProperties.filter((p) => p.orgId === org.id);
      const firstPermitted =
        membership.propertyScopeMode === "ALL_ORG_PROPERTIES"
          ? orgProps[0]?.id ?? null
          : membership.assignedPropertyIds.find((id) =>
              orgProps.some((p) => p.id === id),
            ) ?? null;

      try {
        executeWithStoreRollback(this.captureSessionSnapshots(), () => {
          runtimeActiveSessionState.accountKind = "ORG_MEMBER";
          runtimeActiveSessionState.userId = membership.userId;
          runtimeActiveSessionState.orgId = org.id;
          runtimeActiveSessionState.membershipId = membership.membershipId;
          runtimeActiveSessionState.residentId = null;
          runtimeActiveSessionState.activePropertyId = firstPermitted;
          runtimeActiveSessionState.isPlatformSuperAdmin = false;
          runtimeActiveSessionState.sessionOrigin = "EXPLICIT_SWITCH";
          runtimeResidentSessionState.activeResidentId = null;
          persistRuntimeActiveSession();
        });
      } catch (error) {
        return {
          success: false,
          error: createApiErrorDetail(500, {
            message:
              error instanceof Error
                ? error.message
                : "Failed to persist demo session switch.",
          }),
          requestId: generateRequestId("AUTH"),
        };
      }
      return this.getActiveDemoSession();
    }

    // 3. Resident Portal account
    const resident = runtimeResidents.find((r) => r.id === cleanId);
    if (resident) {
      return this.switchDemoResidentSession(resident.id);
    }

    return {
      success: false,
      error: createApiErrorDetail(404, {
        message: "Selected demo account could not be found.",
      }),
      requestId: generateRequestId("AUTH"),
    };
  }

  async clearDemoSession(): Promise<ApiResponse<{ cleared: true }>> {
    hydrateRuntimeStore();
    try {
      executeWithStoreRollback(this.captureSessionSnapshots(), () => {
        runtimeActiveSessionState.accountKind = "NONE";
        runtimeActiveSessionState.userId = null;
        runtimeActiveSessionState.orgId = null;
        runtimeActiveSessionState.membershipId = null;
        runtimeActiveSessionState.residentId = null;
        runtimeActiveSessionState.activePropertyId = null;
        runtimeActiveSessionState.isPlatformSuperAdmin = false;
        runtimeActiveSessionState.sessionOrigin = "LOGGED_OUT";
        runtimeResidentSessionState.activeResidentId = null;
        persistRuntimeActiveSession();
      });
    } catch (error) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            error instanceof Error
              ? error.message
              : "Failed to persist logout state.",
        }),
        requestId: generateRequestId("AUTH"),
      };
    }
    return buildSuccess({ cleared: true });
  }

  async listDemoResidentAccounts(): Promise<ApiResponse<ResidentDemoAccountDto[]>> {
    hydrateRuntimeStore();
    const demoIds = new Set(["res_1001", "res_1003", "res_1002", "res_2001"]);
    const accounts: ResidentDemoAccountDto[] = runtimeResidents
      .filter(
        (r) =>
          (demoIds.has(r.id) ||
            (r.origin === "BOOKING" && r.residentStatus === "ACTIVE")) &&
          r.residentStatus !== "CANCELLED" &&
          r.residentStatus !== "INACTIVE",
      )
      .map((r) => {
        const parts = r.fullName.trim().split(/\s+/);
        const initials =
          parts.length >= 2
            ? `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase()
            : r.fullName.slice(0, 2).toUpperCase();
        return {
          userId: `usr_${r.id}`,
          orgId: r.orgId,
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
    const cleanResidentId = residentId.trim();
    if (!cleanResidentId) {
      return {
        success: false,
        error: createApiErrorDetail(422, {
          message: "Resident identifier is required before switching session.",
        }),
        requestId: generateRequestId("AUTH"),
      };
    }
    const found = runtimeResidents.find((r) => r.id === cleanResidentId);
    if (!found) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "Selected demo resident account does not exist.",
        }),
        requestId: generateRequestId("AUTH"),
      };
    }
    if (
      found.residentStatus === "CANCELLED" ||
      found.residentStatus === "INACTIVE"
    ) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message: `Selected resident account is ${found.residentStatus.toLowerCase()} and cannot sign in.`,
        }),
        requestId: generateRequestId("AUTH"),
      };
    }
    const org = runtimeOrganizations.find((o) => o.id === found.orgId);
    if (!org || org.status !== "ACTIVE") {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message: "Resident organization is currently unavailable.",
        }),
        requestId: generateRequestId("AUTH"),
      };
    }
    const prop = runtimeProperties.find(
      (p) => p.id === found.propertyId && p.orgId === found.orgId,
    );
    if (!prop) {
      return {
        success: false,
        error: createApiErrorDetail(403, {
          message: "Resident property record could not be verified within organization scope.",
        }),
        requestId: generateRequestId("AUTH"),
      };
    }
    try {
      executeWithStoreRollback(this.captureSessionSnapshots(), () => {
        runtimeResidentSessionState.activeResidentId = found.id;
        runtimeActiveSessionState.accountKind = "RESIDENT";
        runtimeActiveSessionState.userId = `usr_${found.id}`;
        runtimeActiveSessionState.orgId = found.orgId;
        runtimeActiveSessionState.membershipId = null;
        runtimeActiveSessionState.residentId = found.id;
        runtimeActiveSessionState.activePropertyId = prop.id;
        runtimeActiveSessionState.isPlatformSuperAdmin = false;
        runtimeActiveSessionState.sessionOrigin = "EXPLICIT_SWITCH";
        persistRuntimeActiveSession();
      });
    } catch (error) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            error instanceof Error
              ? error.message
              : "Failed to persist resident session switch.",
        }),
        requestId: generateRequestId("AUTH"),
      };
    }
    return this.getActiveDemoSession();
  }

  async clearDemoResidentSession(): Promise<ApiResponse<{ cleared: true }>> {
    hydrateRuntimeStore();
    try {
      executeWithStoreRollback(this.captureSessionSnapshots(), () => {
        runtimeResidentSessionState.activeResidentId = null;
        if (runtimeActiveSessionState.accountKind === "RESIDENT") {
          runtimeActiveSessionState.accountKind = "NONE";
          runtimeActiveSessionState.userId = null;
          runtimeActiveSessionState.orgId = null;
          runtimeActiveSessionState.membershipId = null;
          runtimeActiveSessionState.residentId = null;
          runtimeActiveSessionState.activePropertyId = null;
          runtimeActiveSessionState.isPlatformSuperAdmin = false;
          runtimeActiveSessionState.sessionOrigin = "LOGGED_OUT";
        }
        persistRuntimeResidentSession();
      });
    } catch (error) {
      return {
        success: false,
        error: createApiErrorDetail(500, {
          message:
            error instanceof Error
              ? error.message
              : "Failed to clear resident session.",
        }),
        requestId: generateRequestId("AUTH"),
      };
    }
    return buildSuccess({ cleared: true });
  }
}
