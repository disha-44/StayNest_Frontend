import { roomCatalogService } from "@/mock/services/portal-services";
import type {
  BedAvailabilityState,
  OwnerPhysicalRoomDto,
  OwnerRoomBedDto,
  OwnerRoomCategoryOptionDto,
  OwnerRoomInventoryQueryParams,
  OwnerRoomInventoryResultDto,
  OwnerRoomSortOption,
  PublicRoomCatalogItemDto,
  RoomCatalogItemDto,
  RoomListingStatus,
  SaveOwnerPhysicalRoomInput,
} from "@/types/entities";

export { roomCatalogService };
export type {
  BedAvailabilityState,
  PublicRoomCatalogItemDto,
  RoomCatalogItemDto,
  OwnerPhysicalRoomDto,
  OwnerRoomBedDto,
  OwnerRoomCategoryOptionDto,
  OwnerRoomInventoryQueryParams,
  OwnerRoomInventoryResultDto,
  OwnerRoomSortOption,
  RoomListingStatus,
  SaveOwnerPhysicalRoomInput,
};

export const ROOMS_MODULE = {
  key: "rooms",
  label: "Rooms & Bed Inventory",
  permissions: ["room.publish"] as const,
} as const;
