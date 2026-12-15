import type {
  PublicPropertyDetailDto,
  PublicPropertyHouseRulesDto,
  PublicPropertyImageDto,
  PublicPropertyPricingDto,
  PublicPropertyRoomCategoryDto,
  PublicRoomAvailabilityPresentationDto,
  PublicRoomCategoryImageDto,
  PublicRoomCategoryRequestContext,
} from "@/types/entities";

export function toRoomCategorySlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface RoomCategoryMediaConfig {
  approvedPhysicalRoomImages?: Array<PublicPropertyImageDto & { isPublicApproved: boolean }>;
  categoryImages?: PublicPropertyImageDto[];
  description?: string;
}

export interface PropertyDetailExtension {
  fullDescription: string;
  publicAddressNote: string;
  furnishingSummary?: string;
  gallery: PublicPropertyImageDto[];
  roomCategories: PublicPropertyRoomCategoryDto[];
  pricingBreakdown: PublicPropertyPricingDto;
  houseRules: PublicPropertyHouseRulesDto;
}

const SUPPORTING_IMAGES: Record<string, PublicPropertyImageDto> = {
  suite: {
    src: "/images/properties/hero-suite.png",
    alt: "Furnished private bedroom interior with study desk and natural light",
    width: 1200,
    height: 900,
  },
  twin: {
    src: "/images/properties/sunrise-residency.png",
    alt: "Twin-sharing room interior with individual beds and wardrobes",
    width: 1200,
    height: 900,
  },
  lounge: {
    src: "/images/properties/lakeside-coliving.png",
    alt: "Shared co-living lounge and dining common area",
    width: 1200,
    height: 900,
  },
  study: {
    src: "/images/properties/scholar-haven.png",
    alt: "Quiet study-oriented room interior with bookshelf and desk",
    width: 1200,
    height: 900,
  },
};

export const MOCK_PROPERTY_DETAIL_EXTENSIONS: Record<string, PropertyDetailExtension> = {
  "sunrise-residency-salt-lake": {
    fullDescription:
      "Sunrise Residency offers bright, thoughtfully maintained Ladies PG accommodations in Salt Lake Sector V. Designed for students and working women, the residence combines private and shared room formats with daily meals, scheduled housekeeping, and dedicated study desks.",
    publicAddressNote:
      "Block EP & GP vicinity, Salt Lake Sector V, Kolkata (10 min walk to IT parks & metro corridor).",
    furnishingSummary:
      "Each bed includes an orthopedic mattress, individual wooden wardrobe, study table, chair, and overhead storage.",
    gallery: [
      {
        src: "/images/properties/sunrise-residency.png",
        alt: "Sunrise Residency twin-sharing AC room with wardrobes and natural light",
        width: 1200,
        height: 900,
      },
      SUPPORTING_IMAGES.suite,
      SUPPORTING_IMAGES.lounge,
    ],
    roomCategories: [
      {
        id: "rc_slk_triple",
        slug: "comfort-triple-sharing",
        name: "Comfort Triple Sharing",
        sharingLabel: "Triple",
        coolingLabel: "Non-AC",
        occupancyMode: "PER_BED",
        shortDescription:
          "Ventilated triple-occupancy student and intern layout with individual desks and storage.",
        furnishingDetails: "Three single beds, individual wardrobes, study desks",
        bathroomType: "Shared floor washroom",
        includedAmenityCodes: ["WIFI", "MEALS", "CLEANING", "POWER_BACKUP"],
        monthlyRent: 5800,
        billingIntervalLabel: "Monthly",
        securityDeposit: 5800,
      },
      {
        id: "rc_slk_double_ac",
        slug: "executive-twin-sharing-ac",
        name: "Executive Twin Sharing AC",
        sharingLabel: "Double",
        coolingLabel: "AC",
        occupancyMode: "PER_BED",
        shortDescription:
          "Air-conditioned twin bedroom balanced for remote work, study, and personal storage.",
        furnishingDetails: "Two single beds, study desks, ergonomic chairs, split AC",
        bathroomType: "Attached bathroom",
        includedAmenityCodes: ["WIFI", "MEALS", "CLEANING", "LAUNDRY", "POWER_BACKUP"],
        monthlyRent: 6800,
        billingIntervalLabel: "Monthly",
        securityDeposit: 6800,
      },
      {
        id: "rc_slk_single_ac",
        slug: "private-single-ac-room",
        name: "Private Single AC Room",
        sharingLabel: "Single",
        coolingLabel: "AC",
        occupancyMode: "EXCLUSIVE_ROOM",
        shortDescription:
          "Independent single-occupancy AC room leased exclusively with attached bath.",
        furnishingDetails: "Single bed, full wardrobe, study workstation, split AC",
        bathroomType: "Attached private bathroom",
        includedAmenityCodes: ["WIFI", "MEALS", "CLEANING", "LAUNDRY", "POWER_BACKUP"],
        monthlyRent: 9500,
        billingIntervalLabel: "Monthly",
        securityDeposit: 9500,
      },
    ],
    pricingBreakdown: {
      startingRent: 5800,
      billingIntervalLabel: "Monthly (per bed)",
      occupancyModeLabel: "Per bed & exclusive single options",
      securityDeposit: 5800,
      additionalCharges: [
        "AC electricity usage metered separately per room",
        "Optional guest meals billed per meal request",
      ],
      includedServices: [
        "High-speed Wi-Fi",
        "Daily meals (breakfast, lunch, snacks, dinner)",
        "Scheduled room housekeeping",
      ],
    },
    houseRules: {
      visitorPolicy: "Daytime visitors permitted in common lounge with reception sign-in.",
      entryTiming: "Standard resident gate hours until 10:30 PM; prior intimation for late return.",
      foodPolicy: "Three daily meals plus evening tea; external food permitted in dining area.",
      smokingPolicy: "Strictly non-smoking campus across rooms and balconies.",
      cancellationPolicy: "30-day advance notice required prior to scheduled checkout.",
    },
  },
  "lakeside-coliving-new-town": {
    fullDescription:
      "Lakeside Co-Living brings modern shared living to New Town Action Area I. Tailored for young professionals, it features air-conditioned private and twin suites, an airy coworking lounge, two-wheeler parking, and flexible meal subscriptions.",
    publicAddressNote:
      "Action Area I main arterial road vicinity, New Town, Kolkata (near Axis Mall & Biswa Bangla Gate).",
    furnishingSummary:
      "Fully furnished rooms with queen/single beds, study workstations, blackout curtains, and split air-conditioning.",
    gallery: [
      {
        src: "/images/properties/lakeside-coliving.png",
        alt: "Lakeside Co-Living bright shared dining and coworking lounge",
        width: 1200,
        height: 900,
      },
      SUPPORTING_IMAGES.suite,
      SUPPORTING_IMAGES.twin,
    ],
    roomCategories: [
      {
        id: "rc_nwt_double",
        slug: "co-living-twin-ac",
        name: "Co-Living Twin AC",
        sharingLabel: "Double",
        coolingLabel: "AC",
        occupancyMode: "PER_BED",
        shortDescription:
          "Twin-sharing AC suite with dedicated desk stations and access to coworking lounge.",
        furnishingDetails: "Two single beds, individual lockable wardrobes, work desk",
        bathroomType: "Attached bathroom",
        includedAmenityCodes: ["WIFI", "MEALS", "CLEANING", "LAUNDRY", "LOUNGE"],
        monthlyRent: 7200,
        billingIntervalLabel: "Monthly",
        securityDeposit: 7200,
      },
      {
        id: "rc_nwt_single",
        slug: "private-studio-suite",
        name: "Private Studio Suite",
        sharingLabel: "Single",
        coolingLabel: "AC",
        occupancyMode: "EXCLUSIVE_ROOM",
        shortDescription:
          "Private AC studio room designed for solo professionals with attached bath and balcony.",
        furnishingDetails: "Private bed, dedicated work desk, wardrobe, balcony access",
        bathroomType: "Private attached bathroom",
        includedAmenityCodes: ["WIFI", "MEALS", "CLEANING", "LAUNDRY", "LOUNGE", "PARKING"],
        monthlyRent: 11200,
        billingIntervalLabel: "Monthly",
        securityDeposit: 11200,
      },
    ],
    pricingBreakdown: {
      startingRent: 7200,
      billingIntervalLabel: "Monthly (per bed)",
      occupancyModeLabel: "Per bed & exclusive room options",
      securityDeposit: 7200,
      additionalCharges: [
        "Two-wheeler parking bay subject to property allocation",
        "Room AC power consumption billed per meter reading",
      ],
      includedServices: [
        "High-speed Wi-Fi",
        "Common lounge & coworking access",
        "Scheduled housekeeping & laundry plan",
      ],
    },
    houseRules: {
      visitorPolicy: "Registered daytime guests allowed in common areas until 9:00 PM.",
      entryTiming: "24/7 digital keycard/gate access for active residents.",
      foodPolicy: "In-house dining available; shared pantry microwave and refrigerator provided.",
      smokingPolicy: "No smoking inside indoor rooms or common lounges.",
      cancellationPolicy: "One month notice period for deposit settlement.",
    },
  },
  "scholar-haven-ballygunge": {
    fullDescription:
      "Scholar Haven is a calm, study-focused Ladies PG and student hostel in Ballygunge Place. Built around quiet academic routines, the property offers single, double, and triple rooms with bookshelves, study desks, and managed entry.",
    publicAddressNote:
      "Ballygunge Place neighborhood, South Kolkata (close to Ballygunge station and university corridors).",
    furnishingSummary:
      "Study desk, chair, bookshelf, single bed with storage, and personal cupboard per resident.",
    gallery: [
      {
        src: "/images/properties/scholar-haven.png",
        alt: "Scholar Haven quiet study room with desk and bookshelf",
        width: 1200,
        height: 900,
      },
      SUPPORTING_IMAGES.twin,
      SUPPORTING_IMAGES.lounge,
    ],
    roomCategories: [
      {
        id: "rc_bal_triple",
        slug: "student-triple-non-ac",
        name: "Student Triple Non-AC",
        sharingLabel: "Triple",
        coolingLabel: "Non-AC",
        occupancyMode: "PER_BED",
        shortDescription:
          "Economical study-first triple room designed for college students near Ballygunge.",
        furnishingDetails: "Three single beds, study tables, ceiling fans, bookshelf",
        bathroomType: "Shared floor bathroom",
        includedAmenityCodes: ["WIFI", "MEALS", "CLEANING", "GATE_DESK"],
        monthlyRent: 4900,
        billingIntervalLabel: "Monthly",
        securityDeposit: 4900,
      },
      {
        id: "rc_bal_double_ac",
        slug: "twin-study-ac",
        name: "Twin Study AC",
        sharingLabel: "Double",
        coolingLabel: "AC",
        occupancyMode: "PER_BED",
        shortDescription:
          "Quiet twin-sharing study room with split air-conditioning, reading lamps, and attached bath.",
        furnishingDetails: "Two single beds, study lamps, bookshelf, split AC",
        bathroomType: "Attached bathroom",
        includedAmenityCodes: ["WIFI", "MEALS", "CLEANING", "LOUNGE", "GATE_DESK"],
        monthlyRent: 6400,
        billingIntervalLabel: "Monthly",
        securityDeposit: 6400,
      },
    ],
    pricingBreakdown: {
      startingRent: 4900,
      billingIntervalLabel: "Monthly (per bed)",
      occupancyModeLabel: "Per bed",
      securityDeposit: 4900,
      additionalCharges: ["Optional cooler/AC surcharge based on selected room plan"],
      includedServices: ["High-speed Wi-Fi", "Daily meals", "Housekeeping", "Managed entry desk"],
    },
    houseRules: {
      visitorPolicy: "Female family visitors allowed during visiting hours with gate register entry.",
      entryTiming: "Quiet study hours from 10:00 PM; gate check-in tracked for safety.",
      foodPolicy: "Pure vegetarian and mixed meal options published weekly.",
      smokingPolicy: "No smoking or alcohol permitted on premises.",
      cancellationPolicy: "30 days written notice via resident portal.",
    },
  },
};

export function buildDetailExtensionFallback(
  property: Pick<
    PublicPropertyDetailDto,
    | "name"
    | "locality"
    | "city"
    | "shortSummary"
    | "coverImage"
    | "sharingOptions"
    | "coolingOptions"
    | "startingMonthlyRent"
    | "amenityCodes"
    | "accommodationTypeLabel"
  >,
): PropertyDetailExtension {
  const defaultCooling = property.coolingOptions[0]?.label ?? "AC";
  const hasOnlySingle =
    property.sharingOptions.length === 1 && property.sharingOptions[0]?.code === "SINGLE";
  const roomCategories: PublicPropertyRoomCategoryDto[] = property.sharingOptions.map(
    (sh, idx) => {
      const isSingle = sh.code === "SINGLE";
      const rentOffset = hasOnlySingle ? 0 : isSingle ? 2800 : idx * 600;
      const roomName = isSingle
        ? hasOnlySingle
          ? `Private Single Room (${defaultCooling})`
          : `Single Private (${defaultCooling})`
        : `${sh.label} Sharing (${defaultCooling})`;
      return {
        id: `rc_${sh.code.toLowerCase()}`,
        slug: toRoomCategorySlug(roomName),
        name: roomName,
        sharingLabel: sh.label,
        coolingLabel: defaultCooling,
        occupancyMode: isSingle ? "EXCLUSIVE_ROOM" : "PER_BED",
        shortDescription: isSingle
          ? `Private exclusive ${defaultCooling} room format at ${property.name} with study workspace and storage.`
          : `${sh.label}-occupancy ${defaultCooling} room option billed per bed with managed housekeeping.`,
        furnishingDetails: "Single bed, wardrobe, study desk, and chair",
        bathroomType: isSingle ? "Attached bathroom" : "Attached or shared washroom",
        includedAmenityCodes: property.amenityCodes,
        monthlyRent: property.startingMonthlyRent + rentOffset,
        billingIntervalLabel: "Monthly",
      };
    },
  );

  return {
    fullDescription: `${property.shortSummary} Operated as a ${property.accommodationTypeLabel} property in ${property.locality}, ${property.city}, with structured billing, scheduled housekeeping, and resident portal support.`,
    publicAddressNote: `${property.locality}, ${property.city} (exact street address shared upon tour confirmation).`,
    furnishingSummary:
      "Furnished rooms equipped with beds, mattresses, storage cupboards, and work tables.",
    gallery: [property.coverImage, SUPPORTING_IMAGES.suite, SUPPORTING_IMAGES.lounge],
    roomCategories,
    pricingBreakdown: {
      startingRent: property.startingMonthlyRent,
      billingIntervalLabel: hasOnlySingle ? "Monthly (exclusive room)" : "Monthly (per bed)",
      occupancyModeLabel: hasOnlySingle
        ? "Exclusive room"
        : property.sharingOptions.some((s) => s.code === "SINGLE")
          ? "Per bed & exclusive single room options"
          : "Per bed",
      additionalCharges: ["Utility/electricity charges applied per property policy"],
      includedServices: ["Wi-Fi access", "Scheduled housekeeping"],
    },
    houseRules: {
      visitorPolicy: "Visitors must register at the property desk during daytime hours.",
      smokingPolicy: "Smoking is prohibited inside resident bedrooms and indoor lounges.",
      cancellationPolicy: "Standard notice period applies per stay agreement.",
    },
  };
}

const MOCK_ROOM_CATEGORY_MEDIA: Record<string, RoomCategoryMediaConfig> = {
  rc_slk_double_ac: {
    approvedPhysicalRoomImages: [
      {
        src: "/images/properties/sunrise-residency.png",
        alt: "Approved public showcase of Executive Twin Sharing AC layout with desks and wardrobes",
        width: 1200,
        height: 900,
        isPublicApproved: true,
      },
      {
        src: "/images/properties/scholar-haven.png",
        alt: "Private occupant corner excluded from public gallery",
        width: 1200,
        height: 900,
        isPublicApproved: false,
      },
    ],
    categoryImages: [SUPPORTING_IMAGES.suite],
    description:
      "Designed for working professionals and senior students, Executive Twin Sharing AC pairs two spacious single beds with individual desks, lockable wardrobes, split AC, and an attached bathroom.",
  },
  rc_slk_single_ac: {
    approvedPhysicalRoomImages: [
      {
        src: "/images/properties/hero-suite.png",
        alt: "Approved public showcase of Private Single AC Room with workstation and attached bathroom",
        width: 1200,
        height: 900,
        isPublicApproved: true,
      },
    ],
    categoryImages: [SUPPORTING_IMAGES.lounge],
    description:
      "An independent single-occupancy AC room leased exclusively to one resident, offering privacy, a dedicated work desk, full-height storage, and private washroom access.",
  },
  rc_slk_triple: {
    categoryImages: [SUPPORTING_IMAGES.study, SUPPORTING_IMAGES.twin],
    description:
      "Bright triple-sharing room engineered for value without crowding, featuring three separate beds, personal wardrobes, study surfaces, and daily common-area upkeep.",
  },
  rc_nwt_double: {
    categoryImages: [SUPPORTING_IMAGES.twin, SUPPORTING_IMAGES.lounge],
    description:
      "Air-conditioned co-living twin room in New Town Action Area I combining structured desk ergonomics with access to the shared coworking lounge and pantry.",
  },
  rc_nwt_single: {
    approvedPhysicalRoomImages: [
      {
        src: "/images/properties/hero-suite.png",
        alt: "Approved public showcase of Private Studio Suite bedroom and workstation",
        width: 1200,
        height: 900,
        isPublicApproved: true,
      },
    ],
    categoryImages: [SUPPORTING_IMAGES.lounge],
    description:
      "Self-contained solo studio AC suite offering exclusive room privacy, balcony natural light, attached bathroom, and access to all co-living work zones.",
  },
  rc_bal_triple: {
    categoryImages: [SUPPORTING_IMAGES.study],
    description:
      "Quiet academic triple-sharing hostel layout near Ballygunge featuring full study tables, bookshelves, natural ventilation, and managed front-desk security.",
  },
  rc_bal_double_ac: {
    categoryImages: [SUPPORTING_IMAGES.twin, SUPPORTING_IMAGES.study],
    description:
      "Twin-sharing study AC room tailored for college students seeking air-conditioned focus spaces, dedicated reading lamps, bookshelves, and attached washroom convenience.",
  },
};

/**
 * Resolves room-category gallery images in strict privacy & source hierarchy order:
 * 1. Physical room image (ONLY if explicitly flagged `isPublicApproved: true`)
 * 2. Room-category representative images
 * 3. Parent property gallery fallback
 */
export function resolveRoomCategoryGallery(
  category: PublicPropertyRoomCategoryDto,
  propertyDetail: Pick<PublicPropertyDetailDto, "name" | "gallery" | "coverImage">,
): PublicRoomCategoryImageDto[] {
  const config = MOCK_ROOM_CATEGORY_MEDIA[category.id];
  const resolved: PublicRoomCategoryImageDto[] = [];
  const seenSrc = new Set<string>();

  const pushUnique = (
    img: PublicPropertyImageDto,
    sourceTier: PublicRoomCategoryImageDto["sourceTier"],
    isPublicApproved: boolean,
    caption: string,
  ) => {
    if (seenSrc.has(img.src)) return;
    seenSrc.add(img.src);
    resolved.push({
      ...img,
      sourceTier,
      isPublicApproved,
      caption,
    });
  };

  // Tier 1: Explicitly public-approved physical room images only
  if (config?.approvedPhysicalRoomImages) {
    for (const physicalImg of config.approvedPhysicalRoomImages) {
      if (physicalImg.isPublicApproved === true) {
        pushUnique(
          physicalImg,
          "APPROVED_PHYSICAL_ROOM",
          true,
          "Public-approved room layout photo",
        );
      }
    }
  }

  // Tier 2: Room-category representative imagery
  if (config?.categoryImages) {
    for (const catImg of config.categoryImages) {
      pushUnique(catImg, "ROOM_CATEGORY", true, `${category.name} · Category illustration`);
    }
  } else {
    const inferredCategoryImg =
      category.occupancyMode === "EXCLUSIVE_ROOM"
        ? SUPPORTING_IMAGES.suite
        : category.sharingLabel.toLowerCase().includes("triple")
          ? SUPPORTING_IMAGES.study
          : SUPPORTING_IMAGES.twin;
    pushUnique(
      inferredCategoryImg,
      "ROOM_CATEGORY",
      true,
      `${category.name} · Category representation`,
    );
  }

  // Tier 3: Property-level fallback images
  const fallbackPool =
    propertyDetail.gallery.length > 0 ? propertyDetail.gallery : [propertyDetail.coverImage];
  for (const propImg of fallbackPool) {
    pushUnique(
      propImg,
      "PROPERTY_FALLBACK",
      true,
      `${propertyDetail.name} · Property showcase`,
    );
  }

  return resolved;
}

export function resolveRoomCategoryDescription(
  category: PublicPropertyRoomCategoryDto,
  propertyName: string,
): string {
  const configured = MOCK_ROOM_CATEGORY_MEDIA[category.id]?.description;
  if (configured) return configured;
  if (category.shortDescription) return category.shortDescription;
  return `${category.name} at ${propertyName} provides ${category.sharingLabel.toLowerCase()} ${category.coolingLabel} accommodation with ${category.occupancyMode === "EXCLUSIVE_ROOM" ? "exclusive room privacy" : "structured per-bed pricing"} and scheduled housekeeping.`;
}

export function buildRoomCategoryAvailability(
  context?: PublicRoomCategoryRequestContext,
): PublicRoomAvailabilityPresentationDto {
  return {
    statusCode: "REQUIRES_INQUIRY_CONFIRMATION",
    statusLabel: "Confirmation required on inquiry",
    requiresConfirmation: true,
    requestedMoveInDate: context?.moveInDate,
    confirmationNote:
      "Actual bed and room availability is confirmed directly by the property team during inquiry. Public catalog views never fabricate live bed counts or expose internal unit assignments.",
    workflowStages: {
      requestedMoveInDateNote: context?.moveInDate
        ? `Target move-in date: ${context.moveInDate} (carried into inquiry only; not a bed lock).`
        : "Select your preferred move-in date during inquiry so the property desk can verify upcoming openings.",
      availabilityStatusNote:
        "Catalog stage shows inquiry confirmation status. Date-window availability lookup connects when live backend sync goes live.",
      reservationHoldNote:
        "Browsing room categories does not create a temporary hold or reservation lock.",
      confirmedBookingNote:
        "Bookings are confirmed only after property verification and resident onboarding.",
      residentAllocationNote:
        "Individual physical room numbers and bed IDs are assigned privately at check-in.",
    },
  };
}
