import { publicContentService } from "@/mock/services/public-content.service";
import { publicPropertyService } from "@/mock/services/public-property.service";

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
  const listRes = await publicPropertyService.searchProperties({
    page: 1,
    pageSize: 24,
    sort: "recommended",
  });
  if (!listRes.success) return [];

  const detailResults = await Promise.all(
    listRes.data.map((item) => publicPropertyService.getPropertyBySlug(item.slug)),
  );
  return detailResults
    .filter((res) => res.success)
    .map((res) => res.data);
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
