"use client";

import * as React from "react";
import { PropertyGallery } from "@/components/public/property-gallery";
import type { PublicRoomCategoryImageDto } from "@/types/entities";

const IMAGE_TIER_LABELS: Record<PublicRoomCategoryImageDto["sourceTier"], string> = {
  APPROVED_PHYSICAL_ROOM: "Approved room showcase",
  ROOM_CATEGORY: "Category layout",
  PROPERTY_FALLBACK: "Property showcase",
};

export interface RoomCategoryGalleryProps {
  propertyName: string;
  roomCategoryName: string;
  images: PublicRoomCategoryImageDto[];
}

export function RoomCategoryGallery({
  propertyName,
  roomCategoryName,
  images,
}: RoomCategoryGalleryProps) {
  const publicImages = React.useMemo(
    () => images.filter((img) => img.isPublicApproved),
    [images],
  );

  const getImageBadge = React.useCallback(
    (index: number) => {
      const item = publicImages[index];
      return item ? IMAGE_TIER_LABELS[item.sourceTier] : null;
    },
    [publicImages],
  );

  return (
    <PropertyGallery
      propertyName={`${propertyName} ${roomCategoryName}`}
      images={publicImages}
      getImageBadge={getImageBadge}
      disclosureText="Images follow public approval order (public-approved room layout, room category, or property fallback). Photos never represent live bed availability or occupied rooms."
    />
  );
}
