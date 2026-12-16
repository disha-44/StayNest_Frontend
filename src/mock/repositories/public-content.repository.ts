import { generateRequestId } from "@/lib/api/client";
import { createApiErrorDetail } from "@/lib/api/errors";
import { appConfig } from "@/lib/config/env";
import {
  OWNER_ACCOMMODATION_TYPE_VALUES,
  OWNER_PROPERTY_TYPE_VALUES,
  emailSchema,
} from "@/lib/validations/common";
import { MOCK_HOMEPAGE_CONTENT } from "@/mock/data/public/homepage-content";
import {
  MOCK_ABOUT_CONTENT,
  MOCK_CONTACT_PAGE,
  MOCK_FAQ_PAGE,
  MOCK_HOUSE_RULES_PAGE,
  MOCK_LIST_PROPERTY_PAGE,
  MOCK_MEAL_MENU_PAGE,
} from "@/mock/data/public/public-info-pages";
import { MOCK_PUBLIC_POLICIES } from "@/mock/data/public/public-policies";
import { MOCK_PUBLIC_AMENITIES } from "@/mock/data/public/public-amenities";
import { MOCK_PROPERTIES } from "@/mock/data/seed";
import {
  getCmsHomepageForOrg,
  hydrateRuntimeStore,
  runtimeMealSchedules,
  runtimePropertyMealConfigs,
} from "@/mock/repositories/booking-inventory-store";
import type { ApiResponse } from "@/types/api";
import type {
  PublicAboutContentDto,
  PublicAmenityDto,
  PublicContactPageDto,
  PublicContactReceiptDto,
  PublicContactSubmissionDto,
  PublicFaqPageDto,
  PublicHomepageContentDto,
  PublicHouseRulesPageDto,
  PublicListPropertyPageDto,
  PublicMealMenuPageDto,
  PublicOwnerLeadReceiptDto,
  PublicOwnerLeadSubmissionDto,
  PublicPolicyPageDto,
  PublicPolicySlug,
} from "@/types/entities";

export interface IPublicContentRepository {
  getHomepageContent(): Promise<ApiResponse<PublicHomepageContentDto>>;
  listPublicAmenities(): Promise<ApiResponse<PublicAmenityDto[]>>;
  getAboutContent(): Promise<ApiResponse<PublicAboutContentDto>>;
  getContactPageContent(): Promise<ApiResponse<PublicContactPageDto>>;
  submitContactMessage(
    payload: PublicContactSubmissionDto,
  ): Promise<ApiResponse<PublicContactReceiptDto>>;
  getFaqContent(): Promise<ApiResponse<PublicFaqPageDto>>;
  getHouseRulesContent(): Promise<ApiResponse<PublicHouseRulesPageDto>>;
  getMealMenuContent(): Promise<ApiResponse<PublicMealMenuPageDto>>;
  getListPropertyPageContent(): Promise<ApiResponse<PublicListPropertyPageDto>>;
  submitOwnerLead(
    payload: PublicOwnerLeadSubmissionDto,
  ): Promise<ApiResponse<PublicOwnerLeadReceiptDto>>;
  getPolicyBySlug(slug: PublicPolicySlug): Promise<ApiResponse<PublicPolicyPageDto>>;
}

function buildMockSuccess<T>(data: T): ApiResponse<T> {
  return {
    success: true,
    data: structuredClone(data),
    meta: {
      source: "mock",
      timestamp: new Date().toISOString(),
    },
    requestId: generateRequestId("CMS"),
  };
}

const CONTACT_IDEMPOTENCY_STORE = new Map<string, PublicContactReceiptDto>();
const CONTACT_IN_FLIGHT_STORE = new Map<
  string,
  Promise<ApiResponse<PublicContactReceiptDto>>
>();

const OWNER_LEAD_IDEMPOTENCY_STORE = new Map<string, PublicOwnerLeadReceiptDto>();
const OWNER_LEAD_IN_FLIGHT_STORE = new Map<
  string,
  Promise<ApiResponse<PublicOwnerLeadReceiptDto>>
>();

export class MockPublicContentRepository implements IPublicContentRepository {
  async getHomepageContent(): Promise<ApiResponse<PublicHomepageContentDto>> {
    hydrateRuntimeStore();
    const homepageRecord = getCmsHomepageForOrg();
    if (homepageRecord.publicationStatus === "PUBLISHED") {
      const publishedHomepage = structuredClone(homepageRecord.published);
      publishedHomepage.seo = structuredClone(homepageRecord.seoPublished);
      return buildMockSuccess(publishedHomepage);
    }
    const fallback = structuredClone(MOCK_HOMEPAGE_CONTENT);
    fallback.seo = structuredClone(homepageRecord.seoPublished);
    return buildMockSuccess(fallback);
  }

  async listPublicAmenities(): Promise<ApiResponse<PublicAmenityDto[]>> {
    const active = MOCK_PUBLIC_AMENITIES.filter((item) => item.isActive).sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );
    return buildMockSuccess(active);
  }

  async getAboutContent(): Promise<ApiResponse<PublicAboutContentDto>> {
    return buildMockSuccess(MOCK_ABOUT_CONTENT);
  }

  async getContactPageContent(): Promise<ApiResponse<PublicContactPageDto>> {
    return buildMockSuccess(MOCK_CONTACT_PAGE);
  }

  async submitContactMessage(
    payload: PublicContactSubmissionDto,
  ): Promise<ApiResponse<PublicContactReceiptDto>> {
    const dedupeKey = payload.idempotencyKey?.trim();
    if (dedupeKey) {
      const existing = CONTACT_IDEMPOTENCY_STORE.get(dedupeKey);
      if (existing) {
        return buildMockSuccess(existing);
      }
      const inFlight = CONTACT_IN_FLIGHT_STORE.get(dedupeKey);
      if (inFlight) {
        return inFlight;
      }
    }

    const work = (async (): Promise<ApiResponse<PublicContactReceiptDto>> => {
      await new Promise((resolve) => setTimeout(resolve, 260));

      // Optional QA fault-injection hook scoped strictly to mock mode
      if (appConfig.dataSourceMode === "mock" && typeof window !== "undefined") {
        try {
          if (window.sessionStorage.getItem("staynest:debug:failNextContact") === "1") {
            window.sessionStorage.removeItem("staynest:debug:failNextContact");
            return {
              success: false,
              error: createApiErrorDetail(500, {
                message:
                  "Unable to reach the contact desk right now (simulated failure). Your entered message is preserved—please retry.",
              }),
              requestId: generateRequestId("MSG"),
            };
          }
        } catch {
          // Ignore storage restrictions
        }
      }

      const fieldErrors: Record<string, string[]> = {};
      if (!payload.fullName.trim()) {
        fieldErrors.fullName = ["Full name is required"];
      }
      if (!/^[6-9]\d{9}$/.test(payload.phone.trim())) {
        fieldErrors.phone = ["Enter a valid 10-digit Indian mobile number"];
      }
      const cleanEmail = payload.email?.trim() ?? "";
      if (cleanEmail && !emailSchema.safeParse(cleanEmail).success) {
        fieldErrors.email = ["Enter a valid email address"];
      }
      if (!payload.subject.trim()) {
        fieldErrors.subject = ["Subject is required"];
      }
      if (payload.message.trim().length < 10) {
        fieldErrors.message = ["Message must be at least 10 characters"];
      }

      if (Object.keys(fieldErrors).length > 0) {
        return {
          success: false,
          error: createApiErrorDetail(422, {
            message: "Please fix the highlighted fields before sending.",
            fieldErrors,
          }),
          requestId: generateRequestId("MSG"),
        };
      }

      const receipt: PublicContactReceiptDto = {
        contactReferenceId: generateRequestId("MSG"),
        confirmationHeading: "Message Logged (Demo Preview)",
        fullName: payload.fullName.trim(),
        phone: payload.phone.trim(),
        email: cleanEmail || undefined,
        subject: payload.subject.trim(),
        statusLabel: "Recorded in browser session only (no live email/SMS sent)",
        nextStepMessage:
          "This confirmation verifies the frontend contact workflow using mock services. No message was transmitted to an external business inbox.",
        receivedAtIso: new Date().toISOString(),
        isDemoMock: true,
      };

      if (dedupeKey) {
        CONTACT_IDEMPOTENCY_STORE.set(dedupeKey, receipt);
      }

      return buildMockSuccess(receipt);
    })();

    if (dedupeKey) {
      CONTACT_IN_FLIGHT_STORE.set(dedupeKey, work);
    }

    try {
      return await work;
    } finally {
      if (dedupeKey) {
        CONTACT_IN_FLIGHT_STORE.delete(dedupeKey);
      }
    }
  }

  async getFaqContent(): Promise<ApiResponse<PublicFaqPageDto>> {
    return buildMockSuccess(MOCK_FAQ_PAGE);
  }

  async getHouseRulesContent(): Promise<ApiResponse<PublicHouseRulesPageDto>> {
    return buildMockSuccess(MOCK_HOUSE_RULES_PAGE);
  }

  async getMealMenuContent(): Promise<ApiResponse<PublicMealMenuPageDto>> {
    hydrateRuntimeStore();
    const dto = structuredClone(MOCK_MEAL_MENU_PAGE);

    for (const cfg of runtimePropertyMealConfigs) {
      const prop = MOCK_PROPERTIES.find((p) => p.id === cfg.propertyId);
      if (!prop) continue;

      if (!cfg.mealsServiceEnabled) {
        dto.propertiesWithMeals = dto.propertiesWithMeals.filter(
          (item) => item.propertySlug !== prop.slug,
        );
        if (
          !dto.propertiesWithoutIncludedMeals.some(
            (item) => item.propertySlug === prop.slug,
          )
        ) {
          dto.propertiesWithoutIncludedMeals.unshift({
            propertySlug: prop.slug,
            propertyName: prop.name,
            locality: prop.locality,
            note: "In-house meal service is currently not active for this property.",
          });
        }
      } else {
        dto.propertiesWithoutIncludedMeals =
          dto.propertiesWithoutIncludedMeals.filter(
            (item) => item.propertySlug !== prop.slug,
          );
        const existingMealProp = dto.propertiesWithMeals.find(
          (item) => item.propertySlug === prop.slug,
        );
        if (existingMealProp && cfg.mealPolicyNote) {
          existingMealProp.mealPolicyNote = cfg.mealPolicyNote;
        }
      }
    }

    const sunriseCfg = runtimePropertyMealConfigs.find(
      (c) => c.propertyId === "prop_saltlake_01",
    );
    if (!sunriseCfg || sunriseCfg.mealsServiceEnabled) {
      // Project ONLY PUBLISHED Sunrise schedule entries into public weekly view (no drafts, pricing, residents, or attendance).
      const publishedSunrise = runtimeMealSchedules
        .filter(
          (entry) =>
            entry.propertyId === "prop_saltlake_01" &&
            entry.publishStatus === "PUBLISHED",
        )
        .sort((a, b) => a.scheduleDate.localeCompare(b.scheduleDate));

      for (const entry of publishedSunrise) {
        const publicSlot =
          entry.slotCode === "SNACKS" ? "EVENING_SNACKS" : entry.slotCode;
        const day = dto.weeklySchedule.find(
          (d) => d.dayCode === entry.dayCode,
        );
        if (!day) continue;

        const targetSlot = day.meals.find((m) => m.slot === publicSlot);
        const publicMeal = {
          slot: publicSlot,
          slotLabel:
            entry.slotCode === "SNACKS" ? "Evening Snacks" : entry.slotLabel,
          timingLabel: entry.timeWindow,
          itemsSummary: `${entry.mealName} — ${entry.description}`,
          dietType: entry.dietType,
          dietLabel: entry.dietLabel,
        } as const;

        if (targetSlot) {
          Object.assign(targetSlot, publicMeal);
        } else {
          day.meals.push(publicMeal);
        }
      }
    }

    return buildMockSuccess(dto);
  }

  async getListPropertyPageContent(): Promise<ApiResponse<PublicListPropertyPageDto>> {
    return buildMockSuccess(MOCK_LIST_PROPERTY_PAGE);
  }

  async submitOwnerLead(
    payload: PublicOwnerLeadSubmissionDto,
  ): Promise<ApiResponse<PublicOwnerLeadReceiptDto>> {
    const dedupeKey = payload.idempotencyKey?.trim();
    if (dedupeKey) {
      const existing = OWNER_LEAD_IDEMPOTENCY_STORE.get(dedupeKey);
      if (existing) {
        return buildMockSuccess(existing);
      }
      const inFlight = OWNER_LEAD_IN_FLIGHT_STORE.get(dedupeKey);
      if (inFlight) {
        return inFlight;
      }
    }

    const work = (async (): Promise<ApiResponse<PublicOwnerLeadReceiptDto>> => {
      await new Promise((resolve) => setTimeout(resolve, 260));

      // Optional QA fault-injection hook scoped strictly to mock mode
      if (appConfig.dataSourceMode === "mock" && typeof window !== "undefined") {
        try {
          if (
            window.sessionStorage.getItem("staynest:debug:failNextOwnerLead") === "1"
          ) {
            window.sessionStorage.removeItem("staynest:debug:failNextOwnerLead");
            return {
              success: false,
              error: createApiErrorDetail(500, {
                message:
                  "Unable to record the owner enquiry right now (simulated failure). Your entered property details are preserved—please retry.",
              }),
              requestId: generateRequestId("OWN"),
            };
          }
        } catch {
          // Ignore storage restrictions
        }
      }

      const fieldErrors: Record<string, string[]> = {};
      if (!payload.fullName.trim()) {
        fieldErrors.fullName = ["Full name is required"];
      }
      if (!/^[6-9]\d{9}$/.test(payload.phone.trim())) {
        fieldErrors.phone = ["Enter a valid 10-digit Indian mobile number"];
      }
      const cleanEmail = payload.email?.trim() ?? "";
      if (cleanEmail && !emailSchema.safeParse(cleanEmail).success) {
        fieldErrors.email = ["Enter a valid email address"];
      }
      if (!payload.propertyName.trim()) {
        fieldErrors.propertyName = ["Property name is required"];
      }
      if (!payload.city.trim()) {
        fieldErrors.city = ["Property city is required"];
      }
      if (!payload.locality.trim()) {
        fieldErrors.locality = ["Locality or area is required"];
      }
      if (!OWNER_PROPERTY_TYPE_VALUES.includes(payload.propertyType)) {
        fieldErrors.propertyType = ["Select a valid property type"];
      }
      if (!OWNER_ACCOMMODATION_TYPE_VALUES.includes(payload.accommodationType)) {
        fieldErrors.accommodationType = ["Select a valid accommodation type"];
      }
      if (
        payload.approximateRooms !== undefined &&
        (!Number.isInteger(payload.approximateRooms) ||
          payload.approximateRooms < 1 ||
          payload.approximateRooms > 5000)
      ) {
        fieldErrors.approximateRooms = [
          "Enter a positive whole number of rooms (1–5000)",
        ];
      }

      if (Object.keys(fieldErrors).length > 0) {
        return {
          success: false,
          error: createApiErrorDetail(422, {
            message: "Please review the highlighted fields before submitting.",
            fieldErrors,
          }),
          requestId: generateRequestId("OWN"),
        };
      }

      const propertyTypeLabel =
        MOCK_LIST_PROPERTY_PAGE.propertyTypeOptions.find(
          (item) => item.value === payload.propertyType,
        )?.label ?? payload.propertyType;

      const accommodationTypeLabel =
        MOCK_LIST_PROPERTY_PAGE.accommodationTypeOptions.find(
          (item) => item.value === payload.accommodationType,
        )?.label ?? payload.accommodationType;

      const ownerName = payload.fullName.trim();
      const propName = payload.propertyName.trim();

      const receipt: PublicOwnerLeadReceiptDto = {
        leadReferenceId: generateRequestId("OWN"),
        confirmationHeading: "Enquiry Received",
        fullName: ownerName,
        phone: payload.phone.trim(),
        email: cleanEmail || undefined,
        propertyName: propName,
        city: payload.city.trim(),
        locality: payload.locality.trim(),
        propertyTypeLabel,
        accommodationTypeLabel,
        approximateRooms: payload.approximateRooms,
        statusLabel:
          "Recorded in demo workflow (review pending; not an approval or published listing)",
        nextStepMessage: `Thank you, ${ownerName}. Your enquiry for ${propName} has been recorded in the demo workflow. In a real deployment, the StayNest onboarding team would review these details and contact you for verification and next steps.`,
        demoDisclosureNote:
          "Demo disclosure: No real email, SMS, account creation, property publication, or database persistence occurs in this browser preview.",
        receivedAtIso: new Date().toISOString(),
        isDemoMock: true,
      };

      if (dedupeKey) {
        OWNER_LEAD_IDEMPOTENCY_STORE.set(dedupeKey, receipt);
      }

      return buildMockSuccess(receipt);
    })();

    if (dedupeKey) {
      OWNER_LEAD_IN_FLIGHT_STORE.set(dedupeKey, work);
    }

    try {
      return await work;
    } finally {
      if (dedupeKey) {
        OWNER_LEAD_IN_FLIGHT_STORE.delete(dedupeKey);
      }
    }
  }

  async getPolicyBySlug(
    slug: PublicPolicySlug,
  ): Promise<ApiResponse<PublicPolicyPageDto>> {
    const policy = MOCK_PUBLIC_POLICIES[slug];
    if (!policy) {
      return {
        success: false,
        error: createApiErrorDetail(404, {
          message: "The requested policy document could not be found.",
        }),
        requestId: generateRequestId("CMS"),
      };
    }
    return buildMockSuccess(policy);
  }
}
