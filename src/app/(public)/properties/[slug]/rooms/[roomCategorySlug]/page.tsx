import type { Metadata } from "next";
import { Suspense } from "react";
import { CardSkeleton, Skeleton } from "@/components/feedback/skeleton";
import { RoomCategoryDetailView } from "@/components/public/room-category-detail-view";
import { JsonLdScript } from "@/components/shared/json-ld";
import {
  buildBreadcrumbJsonLd,
  buildNoIndexMetadata,
  buildPublicMetadata,
} from "@/lib/config/seo";
import { formatWholeMoney } from "@/lib/utils/format";
import {
  getCachedPropertyBySlug,
  getCachedRoomCategoryBySlug,
} from "@/lib/seo/cached-public-data";

interface RoomCategoryDetailsPageProps {
  params: Promise<{ slug: string; roomCategorySlug: string }>;
}

export async function generateMetadata({
  params,
}: RoomCategoryDetailsPageProps): Promise<Metadata> {
  const { slug, roomCategorySlug } = await params;
  const [res, propertyRes] = await Promise.all([
    getCachedRoomCategoryBySlug(slug, roomCategorySlug),
    getCachedPropertyBySlug(slug),
  ]);

  if (!res.success) {
    return buildNoIndexMetadata(
      "Room Category Not Found",
      "The requested room category could not be found on StayNest.",
    );
  }

  const { property, roomCategory } = res.data;
  const occupancyUnit =
    roomCategory.occupancyMode === "EXCLUSIVE_ROOM" ? "exclusive room" : "per bed";
  const rentText = formatWholeMoney(roomCategory.monthlyRent);
  const title = `${roomCategory.name} — ${property.name}, ${property.locality}`;
  const description = `${roomCategory.sharingLabel} sharing · ${roomCategory.coolingLabel} · ${occupancyUnit} (${rentText}/month) at ${property.name} (${property.accommodationTypeLabel}). Live room and bed availability is confirmed on inquiry.`;

  const primaryImage = roomCategory.gallery[0] ?? property.coverImage;
  const noIndex = propertyRes.success ? Boolean(propertyRes.data.seo?.noIndex) : true;

  return buildPublicMetadata({
    title,
    description,
    canonicalPath: `/properties/${property.slug}/rooms/${roomCategory.slug}`,
    noIndex,
    imagePath: primaryImage.src,
    imageAlt: primaryImage.alt,
  });
}

async function RoomCategoryStructuredData({
  params,
}: {
  params: Promise<{ slug: string; roomCategorySlug: string }>;
}) {
  const { slug, roomCategorySlug } = await params;
  const res = await getCachedRoomCategoryBySlug(slug, roomCategorySlug);
  if (!res.success) return null;

  const { property, roomCategory } = res.data;
  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Explore PGs", path: "/properties" },
    { name: property.name, path: `/properties/${property.slug}` },
    {
      name: roomCategory.name,
      path: `/properties/${property.slug}/rooms/${roomCategory.slug}`,
    },
  ]);

  return <JsonLdScript data={breadcrumb} />;
}

function RoomCategoryDetailFallback() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading room category details">
      <Skeleton className="h-24 w-full rounded-[20px]" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(340px,1fr)]">
        <Skeleton className="aspect-[16/10] w-full rounded-[20px]" />
        <CardSkeleton />
      </div>
      <CardSkeleton />
    </div>
  );
}

export default function RoomCategoryDetailsPage({ params }: RoomCategoryDetailsPageProps) {
  return (
    <>
      <Suspense fallback={null}>
        <RoomCategoryStructuredData params={params} />
      </Suspense>
      <Suspense fallback={<RoomCategoryDetailFallback />}>
        <RoomCategoryDetailView />
      </Suspense>
    </>
  );
}
