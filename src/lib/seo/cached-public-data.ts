import { publicContentService } from "@/mock/services/public-content.service";
import { publicPropertyService } from "@/mock/services/public-property.service";
import type { PublicPropertyDetailDto } from "@/types/entities";

export async function getCachedHomepageData() {
  "use cache";
  const [contentRes, filterRes, featuredRes, amenitiesRes] = await Promise.all([
    publicContentService.getHomepageContent(),
    publicPropertyService.getSearchFilterOptions(),
    publicPropertyService.listFeaturedProperties(),
    publicContentService.listPublicAmenities(),
  ]);
  return { contentRes, filterRes, featuredRes, amenitiesRes };
}

export async function getCachedFaqData() {
  "use cache";
  return publicContentService.getFaqContent();
}

export async function getCachedPropertyBySlug(slug: string) {
  "use cache";
  return publicPropertyService.getPropertyBySlug(slug);
}

export async function getCachedRoomCategoryBySlug(
  propertySlug: string,
  roomCategorySlug: string,
) {
  "use cache";
  return publicPropertyService.getRoomCategoryBySlug(propertySlug, roomCategorySlug);
}

export async function getCachedSitemapEntries() {
  "use cache";
  const allItems = [];
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const listRes = await publicPropertyService.searchProperties({
      page,
      pageSize: 24,
      sort: "recommended",
    });
    if (!listRes.success || listRes.data.length === 0) break;

    allItems.push(...listRes.data);
    hasMore = Boolean(listRes.meta?.pagination?.hasNextPage);
    page += 1;
    if (page > 100) break;
  }

  if (allItems.length === 0) return [];

  const detailResults = await Promise.all(
    allItems.map((item) => publicPropertyService.getPropertyBySlug(item.slug)),
  );
  const visibleDetails: PublicPropertyDetailDto[] = [];
  for (const res of detailResults) {
    if (res.success && res.data.seo?.noIndex !== true) {
      visibleDetails.push(res.data);
    }
  }
  return visibleDetails;
}

export async function getCachedListingInitialData() {
  "use cache";
  const [filterRes, listRes] = await Promise.all([
    publicPropertyService.getSearchFilterOptions(),
    publicPropertyService.searchProperties({
      page: 1,
      pageSize: 6,
      sort: "recommended",
    }),
  ]);
  return { filterRes, listRes };
}
