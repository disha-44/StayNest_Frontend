import { z } from "zod";
import type {
  PublicPropertySearchParams,
  PublicPropertySortOption,
} from "@/types/entities";

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Returns today's calendar date in YYYY-MM-DD using the local calendar
 * to prevent UTC midnight timezone shifts.
 */
export function getTodayIsoDate(): string {
  const now = new Date();
  const year = String(now.getFullYear());
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Checks YYYY-MM-DD format and verifies the calendar date actually exists
 * (e.g. rejects 2027-02-29, 2027-04-31, 2027-13-01).
 */
export function isValidCalendarIsoDate(value: string): boolean {
  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

/**
 * Validates that a YYYY-MM-DD string represents a real today-or-future date.
 */
export function isUpcomingIsoDate(value: string): boolean {
  if (!isValidCalendarIsoDate(value)) return false;
  return value >= getTodayIsoDate();
}

/**
 * Sanitizes incoming URL/prop move-in dates safely without throwing or
 * propagating malformed, impossible, or past dates.
 */
export function sanitizeUpcomingIsoDate(
  rawValue: string | null | undefined,
): string | undefined {
  const trimmed = rawValue?.trim() ?? "";
  if (!trimmed) return undefined;
  return isUpcomingIsoDate(trimmed) ? trimmed : undefined;
}

/**
 * Shared optional upcoming date schema reused across public search, filters,
 * and availability/visit inquiry dialogs.
 */
export function optionalUpcomingIsoDateSchema(messages?: {
  invalidMessage?: string;
  pastMessage?: string;
}) {
  const invalidMessage =
    messages?.invalidMessage ?? "Enter a valid calendar date (YYYY-MM-DD)";
  const pastMessage = messages?.pastMessage ?? "Move-in date cannot be in the past";

  return z
    .string()
    .trim()
    .superRefine((val, ctx) => {
      if (!val) return;
      if (!isValidCalendarIsoDate(val)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: invalidMessage });
        return;
      }
      if (val < getTodayIsoDate()) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: pastMessage });
      }
    });
}

export const PUBLIC_SORT_OPTIONS: {
  value: PublicPropertySortOption;
  label: string;
}[] = [
  { value: "recommended", label: "Recommended" },
  { value: "rent_asc", label: "Rent: Low to High" },
  { value: "rent_desc", label: "Rent: High to Low" },
];

export const DEFAULT_PUBLIC_SEARCH_VALUES: PublicPropertySearchValues = {
  location: "ALL",
  maxBudget: "ANY",
  accommodationType: "ALL",
  sharing: "ALL",
  cooling: "ALL",
  amenities: [],
  moveInDate: "",
};

export const publicPropertySearchSchema = z.object({
  location: z.string().trim().max(120, "Location query is too long"),
  maxBudget: z.string().trim(),
  accommodationType: z.string().trim(),
  sharing: z.string().trim(),
  cooling: z.string().trim(),
  amenities: z.array(z.string()),
  moveInDate: optionalUpcomingIsoDateSchema({
    invalidMessage: "Enter a valid calendar move-in date",
    pastMessage: "Move-in date cannot be in the past",
  }),
});

export type PublicPropertySearchValues = z.infer<typeof publicPropertySearchSchema>;

export function buildPropertiesSearchUrl(
  values: PublicPropertySearchValues,
  options?: { sort?: PublicPropertySortOption; page?: number },
): string {
  const params = new URLSearchParams();

  if (values.location && values.location !== "ALL") {
    params.set("location", values.location);
  }
  if (values.maxBudget && values.maxBudget !== "ANY") {
    params.set("maxBudget", values.maxBudget);
  }
  if (values.accommodationType && values.accommodationType !== "ALL") {
    params.set("accommodationType", values.accommodationType);
  }
  if (values.sharing && values.sharing !== "ALL") {
    params.set("sharing", values.sharing);
  }
  if (values.cooling && values.cooling !== "ALL") {
    params.set("cooling", values.cooling);
  }
  if (values.amenities.length > 0) {
    params.set("amenities", values.amenities.join(","));
  }
  const safeMoveInDate = sanitizeUpcomingIsoDate(values.moveInDate);
  if (safeMoveInDate) {
    params.set("moveInDate", safeMoveInDate);
  }
  if (options?.sort && options.sort !== "recommended") {
    params.set("sort", options.sort);
  }
  if (options?.page && options.page > 1) {
    params.set("page", String(options.page));
  }

  const query = params.toString();
  return query ? `/properties?${query}` : "/properties";
}

export interface ParsedPropertiesQuery {
  filters: PublicPropertySearchValues;
  sort: PublicPropertySortOption;
  page: number;
}

export function serializeSearchFilters(values: PublicPropertySearchValues): string {
  const sortedAmenities = [...values.amenities].sort();
  return JSON.stringify({
    location: values.location || "ALL",
    maxBudget: values.maxBudget || "ANY",
    accommodationType: values.accommodationType || "ALL",
    sharing: values.sharing || "ALL",
    cooling: values.cooling || "ALL",
    amenities: sortedAmenities,
    moveInDate: values.moveInDate || "",
  });
}

export function parsePropertiesQuery(
  searchParams: { get(name: string): string | null },
  allowlists?: {
    locations?: string[];
    budgets?: string[];
    accommodationTypes?: string[];
    sharing?: string[];
    cooling?: string[];
    amenities?: string[];
  },
): ParsedPropertiesQuery {
  const rawLocation = searchParams.get("location")?.trim() ?? "";
  const rawBudget = searchParams.get("maxBudget")?.trim() ?? "";
  const rawAccommodationType =
    searchParams.get("accommodationType")?.trim().toUpperCase() ?? "";
  const rawSharing = searchParams.get("sharing")?.trim().toUpperCase() ?? "";
  const rawCooling = searchParams.get("cooling")?.trim().toUpperCase() ?? "";
  const rawAmenities = searchParams.get("amenities")?.trim() ?? "";
  const rawMoveInDate = searchParams.get("moveInDate")?.trim() ?? "";
  const rawSort = searchParams.get("sort")?.trim() ?? "";
  const rawPage = searchParams.get("page")?.trim() ?? "";

  let location = "ALL";
  if (rawLocation && rawLocation !== "ALL") {
    if (!allowlists?.locations) {
      location = rawLocation;
    } else {
      const matchedLoc = allowlists.locations.find(
        (loc) => loc.toLowerCase() === rawLocation.toLowerCase(),
      );
      if (matchedLoc) {
        location = matchedLoc;
      }
    }
  }

  const parsedBudgetNum = Number(rawBudget);
  const maxBudget =
    rawBudget &&
    rawBudget !== "ANY" &&
    Number.isFinite(parsedBudgetNum) &&
    parsedBudgetNum > 0 &&
    (!allowlists?.budgets || allowlists.budgets.includes(rawBudget))
      ? rawBudget
      : "ANY";

  const accommodationType =
    rawAccommodationType &&
    rawAccommodationType !== "ALL" &&
    (!allowlists?.accommodationTypes ||
      allowlists.accommodationTypes.includes(rawAccommodationType))
      ? rawAccommodationType
      : "ALL";

  const sharing =
    rawSharing &&
    rawSharing !== "ALL" &&
    (!allowlists?.sharing || allowlists.sharing.includes(rawSharing))
      ? rawSharing
      : "ALL";

  const cooling =
    rawCooling &&
    rawCooling !== "ALL" &&
    (!allowlists?.cooling || allowlists.cooling.includes(rawCooling))
      ? rawCooling
      : "ALL";

  const amenities = rawAmenities
    ? Array.from(
        new Set(
          rawAmenities
            .split(",")
            .map((code) => code.trim().toUpperCase())
            .filter(
              (code) =>
                Boolean(code) &&
                (!allowlists?.amenities || allowlists.amenities.includes(code)),
            ),
        ),
      )
    : [];

  const moveInDate = sanitizeUpcomingIsoDate(rawMoveInDate) ?? "";

  const sort: PublicPropertySortOption =
    rawSort === "rent_asc" || rawSort === "rent_desc" || rawSort === "recommended"
      ? rawSort
      : "recommended";

  const parsedPage = Number.parseInt(rawPage, 10);
  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

  return {
    filters: {
      location,
      maxBudget,
      accommodationType,
      sharing,
      cooling,
      amenities,
      moveInDate,
    },
    sort,
    page,
  };
}

export function toPropertySearchParams(
  parsed: ParsedPropertiesQuery,
  pageSize = 6,
): PublicPropertySearchParams {
  const budgetNum =
    parsed.filters.maxBudget && parsed.filters.maxBudget !== "ANY"
      ? Number(parsed.filters.maxBudget)
      : undefined;

  return {
    location:
      parsed.filters.location !== "ALL" ? parsed.filters.location : undefined,
    maxBudget:
      budgetNum !== undefined && Number.isFinite(budgetNum) ? budgetNum : undefined,
    accommodationType:
      parsed.filters.accommodationType !== "ALL"
        ? parsed.filters.accommodationType
        : undefined,
    sharing: parsed.filters.sharing !== "ALL" ? parsed.filters.sharing : undefined,
    cooling: parsed.filters.cooling !== "ALL" ? parsed.filters.cooling : undefined,
    amenities:
      parsed.filters.amenities.length > 0 ? parsed.filters.amenities : undefined,
    moveInDate: parsed.filters.moveInDate || undefined,
    sort: parsed.sort,
    page: parsed.page,
    pageSize,
  };
}

export const slugSegmentSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Slug is required")
  .max(140, "Slug is too long")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid URL slug format");

export const roomCategoryRouteParamsSchema = z.object({
  slug: slugSegmentSchema,
  roomCategorySlug: slugSegmentSchema,
});

export const roomCategoryRequestContextSchema = z.object({
  moveInDate: optionalUpcomingIsoDateSchema({
    invalidMessage: "Invalid move-in date format",
    pastMessage: "Move-in date cannot be in the past",
  }).optional(),
});

export interface ParsedRoomCategoryContext {
  isValidRoute: boolean;
  slug: string;
  roomCategorySlug: string;
  moveInDate?: string;
}

export function parseRoomCategoryContext(
  rawSlug: string,
  rawRoomCategorySlug: string,
  searchParams?: URLSearchParams | null,
): ParsedRoomCategoryContext {
  const routeResult = roomCategoryRouteParamsSchema.safeParse({
    slug: rawSlug,
    roomCategorySlug: rawRoomCategorySlug,
  });

  const moveInDate = sanitizeUpcomingIsoDate(searchParams?.get("moveInDate"));

  if (!routeResult.success) {
    return {
      isValidRoute: false,
      slug: rawSlug.trim().toLowerCase(),
      roomCategorySlug: rawRoomCategorySlug.trim().toLowerCase(),
      moveInDate,
    };
  }

  return {
    isValidRoute: true,
    slug: routeResult.data.slug,
    roomCategorySlug: routeResult.data.roomCategorySlug,
    moveInDate,
  };
}

export function buildPropertyDetailUrl(
  propertySlug: string,
  moveInDate?: string,
): string {
  const basePath = `/properties/${encodeURIComponent(propertySlug)}`;
  const safeDate = sanitizeUpcomingIsoDate(moveInDate);
  if (safeDate) {
    return `${basePath}?moveInDate=${encodeURIComponent(safeDate)}`;
  }
  return basePath;
}

export function buildPropertiesListingContextUrl(moveInDate?: string): string {
  const safeDate = sanitizeUpcomingIsoDate(moveInDate);
  if (!safeDate) return "/properties";
  return `/properties?moveInDate=${encodeURIComponent(safeDate)}`;
}

export function buildRoomCategoryUrl(
  propertySlug: string,
  roomCategorySlug: string,
  moveInDate?: string,
): string {
  const basePath = `/properties/${encodeURIComponent(propertySlug)}/rooms/${encodeURIComponent(roomCategorySlug)}`;
  const safeDate = sanitizeUpcomingIsoDate(moveInDate);
  if (safeDate) {
    return `${basePath}?moveInDate=${encodeURIComponent(safeDate)}`;
  }
  return basePath;
}
