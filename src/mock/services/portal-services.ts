import { MockBookingRepository } from "@/mock/repositories/mock-booking.repository";
import { MockCmsRepository } from "@/mock/repositories/mock-cms.repository";
import { MockFinanceRepository } from "@/mock/repositories/mock-finance.repository";
import { MockInventoryRepository } from "@/mock/repositories/mock-inventory.repository";
import { MockMealsRepository } from "@/mock/repositories/mock-meals.repository";
import { MockReportsRepository } from "@/mock/repositories/mock-reports.repository";
import { MockResidentRepository } from "@/mock/repositories/mock-resident.repository";
import { MockResidentPortalRepository } from "@/mock/repositories/mock-resident-portal.repository";
import { MockSettingsRepository } from "@/mock/repositories/mock-settings.repository";
import { MockServiceRequestRepository } from "@/mock/repositories/mock-service-request.repository";
import { MockStaffRepository } from "@/mock/repositories/mock-staff.repository";
import {
  MockAuthSessionRepository,
  MockMasterRepository,
  MockPortalOverviewRepository,
  MockPropertyRepository,
  MockRoomCatalogRepository,
} from "@/mock/repositories/mock-repositories";
import type {
  IAuthSessionRepository,
  IBookingRepository,
  ICmsRepository,
  IFinanceRepository,
  IMasterRepository,
  IMealsRepository,
  IPortalOverviewRepository,
  IPropertyRepository,
  IReportsRepository,
  IResidentPortalRepository,
  IResidentRepository,
  IRoomCatalogRepository,
  IServiceRequestRepository,
  ISettingsRepository,
  IStaffRepository,
  IInventoryRepository,
} from "@/mock/repositories/interfaces";
import type { ApiResponse, ListQueryParams } from "@/types/api";
import type {
  AddResidentServiceFollowUpInput,
  AddServiceRequestWorkNoteInput,
  AssignServiceRequestStaffInput,
  CancelOwnerCheckoutInput,
  CmsGalleryAssetDto,
  CmsHomepageContentRecordDto,
  CmsPropertyContentRecordDto,
  CmsRoomCategoryPresentationDto,
  CmsSeoMetadataDto,
  CompleteOnboardingCheckInInput,
  CompleteOwnerCheckoutInput,
  CreateOwnerBookingInput,
  CreateOwnerMealSubscriptionInput,
  CreateOwnerServiceRequestInput,
  CreateResidentServiceRequestInput,
  DeleteDynamicMasterOptionInput,
  DemoSessionAccountDto,
  DiscardCmsDraftInput,
  DynamicMasterCategorySummaryDto,
  DynamicMasterOptionDto,
  MasterGroupType,
  OnboardResidentFromBookingInput,
  OwnerBookingDto,
  OwnerBookingListResultDto,
  OwnerBookingQueryParams,
  OwnerCheckoutEligibilityDto,
  OwnerCheckoutFilterStatus,
  OwnerCheckoutListResultDto,
  OwnerCheckoutSummaryItemDto,
  OwnerCmsWorkspaceDto,
  OwnerDashboardSummaryDto,
  OwnerExpenseRecordDto,
  OwnerFinanceQueryParams,
  OwnerFinanceResultDto,
  OwnerGeneralPreferencesDto,
  OwnerInventoryItemDto,
  OwnerInventoryListResultDto,
  OwnerInventoryQueryParams,
  OwnerInventoryTransactionDto,
  OwnerMealAttendanceDto,
  OwnerMealPlanDto,
  OwnerMealRequestListResultDto,
  OwnerMealScheduleEntryDto,
  OwnerMealSubscriptionDto,
  OwnerMealsQueryParams,
  OwnerMealsWorkspaceResultDto,
  OwnerMoveOutRequestListResultDto,
  OwnerNotificationPreferencesDto,
  OwnerOnboardingFilterStatus,
  OwnerOnboardingListResultDto,
  OwnerOnboardingSummaryItemDto,
  OwnerOperationalSettingsDto,
  OwnerRenewalFilterStatus,
  OwnerRenewalListResultDto,
  OwnerRenewalRequestViewDto,
  OwnerPaymentRecordDto,
  OwnerPhysicalRoomDto,
  OwnerPropertyMealConfigDto,
  OwnerPropertySettingsDto,
  OwnerPublicInquiryDto,
  OwnerReportsQueryParams,
  OwnerReportsWorkspaceDto,
  OwnerRequestReviewFilterStatus,
  OwnerResidentDto,
  OwnerResidentListResultDto,
  OwnerResidentMealRequestViewDto,
  OwnerResidentMoveOutRequestViewDto,
  OwnerResidentQueryParams,
  OwnerRoomInventoryQueryParams,
  OwnerRoomInventoryResultDto,
  OwnerServiceRequestDto,
  OwnerServiceRequestListResultDto,
  OwnerServiceRequestQueryParams,
  OwnerSettingsWorkspaceDto,
  OwnerStaffListResultDto,
  OwnerStaffMemberDto,
  OwnerStaffQueryParams,
  ExportOwnerReportCsvInput,
  PropertySummaryDto,
  PublishCmsContentInput,
  ReportCsvExportResultDto,
  RecordMealAttendanceInput,
  RecordOwnerPaymentInput,
  RecordResidentNoticeInput,
  RecordStockAdjustmentInput,
  RecordStockInInput,
  RecordStockOutInput,
  RemoveCmsGalleryAssetInput,
  ReorderCmsGalleryInput,
  RequestResidentMoveOutNoticeInput,
  ResidentDashboardDto,
  ResidentDemoAccountDto,
  ResidentMealRequestDto,
  ResidentMealsWorkspaceDto,
  ResidentMoveOutRequestDto,
  ResidentNoticesWorkspaceDto,
  ResidentPaymentsWorkspaceDto,
  ResidentPortalSummaryDto,
  ResidentProfileDto,
  ResidentRenewalRequestDto,
  ResidentServiceRequestDto,
  ResidentServiceRequestsWorkspaceDto,
  ResidentStayDetailsDto,
  PublicRoomCatalogItemDto,
  ReviewOwnerMealRequestInput,
  ReviewOwnerMoveOutRequestInput,
  ReviewOwnerRenewalInput,
  SaveCmsAmenitiesDraftInput,
  SaveCmsGalleryAssetInput,
  SaveCmsHomepageDraftInput,
  SaveCmsPropertyProfileDraftInput,
  SaveCmsRoomCategoryDraftInput,
  SaveCmsSeoDraftInput,
  SaveDynamicMasterOptionInput,
  SaveOwnerCheckoutProgressInput,
  SaveMealScheduleEntryInput,
  SaveOnboardingChecklistInput,
  SaveOwnerExpenseInput,
  SaveOwnerGeneralPreferencesInput,
  SaveOwnerInventoryItemInput,
  SaveOwnerMealPlanInput,
  SaveOwnerNotificationPreferencesInput,
  SaveOwnerOperationalSettingsInput,
  SaveOwnerPhysicalRoomInput,
  SaveOwnerPropertySettingsInput,
  SaveOwnerResidentInput,
  SaveOwnerStaffInput,
  SetCmsGalleryCoverInput,
  StaffPortalSummaryDto,
  SubmitResidentMealRequestInput,
  SubmitResidentRenewalInput,
  TransitionBookingStatusInput,
  TransitionMealSubscriptionInput,
  TransitionResidentStatusInput,
  TransitionServiceRequestStatusInput,
  TransitionStaffStatusInput,
  UnpublishCmsPropertyInput,
  UpdatePropertyMealConfigInput,
  UpdateOnboardingDocumentInput,
  UpdateResidentSelfProfileInput,
  UpdateServiceRequestPriorityInput,
  UserSessionDto,
  VerifyOnboardingAllocationInput,
  VerifyOnboardingPaymentInput,
  VerifyOnboardingResidentInput,
} from "@/types/entities";

/**
 * Service registry decouples UI components from concrete repository implementations.
 * In future phases, swap Mock*Repository with Api*Repository based on appConfig.dataSourceMode.
 */
const propertyRepo: IPropertyRepository = new MockPropertyRepository();
const masterRepo: IMasterRepository = new MockMasterRepository();
const roomRepo: IRoomCatalogRepository = new MockRoomCatalogRepository();
const bookingRepo: IBookingRepository = new MockBookingRepository();
const residentRepo: IResidentRepository = new MockResidentRepository();
const staffRepo: IStaffRepository = new MockStaffRepository();
const inventoryRepo: IInventoryRepository = new MockInventoryRepository();
const financeRepo: IFinanceRepository = new MockFinanceRepository();
const serviceRequestRepo: IServiceRequestRepository =
  new MockServiceRequestRepository();
const mealsRepo: IMealsRepository = new MockMealsRepository();
const reportsRepo: IReportsRepository = new MockReportsRepository();
const settingsRepo: ISettingsRepository = new MockSettingsRepository();
const cmsRepo: ICmsRepository = new MockCmsRepository();
const portalOverviewRepo: IPortalOverviewRepository = new MockPortalOverviewRepository();
const residentPortalRepo: IResidentPortalRepository =
  new MockResidentPortalRepository();
const authRepo: IAuthSessionRepository = new MockAuthSessionRepository();

export const propertyService = {
  listProperties(params?: ListQueryParams): Promise<ApiResponse<PropertySummaryDto[]>> {
    return propertyRepo.listProperties(params);
  },
  getPropertyById(propertyId: string): Promise<ApiResponse<PropertySummaryDto>> {
    return propertyRepo.getPropertyById(propertyId);
  },
};

export const masterService = {
  listByGroup(
    group?: MasterGroupType,
    onlyActive = true,
  ): Promise<ApiResponse<DynamicMasterOptionDto[]>> {
    return masterRepo.listMasters(group, onlyActive);
  },
  listMasterCategories(): Promise<ApiResponse<DynamicMasterCategorySummaryDto[]>> {
    return masterRepo.listMasterCategories();
  },
};

export const roomCatalogService = {
  listPublicRooms(params?: {
    propertyId?: string;
    categoryCode?: string;
    coolingCode?: string;
    search?: string;
  }): Promise<ApiResponse<PublicRoomCatalogItemDto[]>> {
    return roomRepo.listPublicRooms(params);
  },
  listOwnerRooms(
    params: OwnerRoomInventoryQueryParams,
  ): Promise<ApiResponse<OwnerRoomInventoryResultDto>> {
    return roomRepo.listOwnerRooms(params);
  },
  getOwnerRoomById(
    propertyId: string,
    roomId: string,
  ): Promise<ApiResponse<OwnerPhysicalRoomDto>> {
    return roomRepo.getOwnerRoomById(propertyId, roomId);
  },
  createOwnerRoom(
    input: Omit<SaveOwnerPhysicalRoomInput, "roomId">,
  ): Promise<ApiResponse<OwnerPhysicalRoomDto>> {
    return roomRepo.saveOwnerRoom(input);
  },
  updateOwnerRoom(
    input: SaveOwnerPhysicalRoomInput & { roomId: string },
  ): Promise<ApiResponse<OwnerPhysicalRoomDto>> {
    return roomRepo.saveOwnerRoom(input);
  },
};

export const portalOverviewService = {
  getOwnerDashboard(propertyId: string): Promise<ApiResponse<OwnerDashboardSummaryDto>> {
    return portalOverviewRepo.getOwnerDashboard(propertyId);
  },
  getResidentSummary(): Promise<ApiResponse<ResidentPortalSummaryDto>> {
    return portalOverviewRepo.getResidentSummary();
  },
  getStaffSummary(): Promise<ApiResponse<StaffPortalSummaryDto>> {
    return portalOverviewRepo.getStaffSummary();
  },
};

export const bookingService = {
  listOwnerBookings(
    params: OwnerBookingQueryParams,
  ): Promise<ApiResponse<OwnerBookingListResultDto>> {
    return bookingRepo.listOwnerBookings(params);
  },
  getOwnerBookingById(
    propertyId: string,
    bookingId: string,
  ): Promise<ApiResponse<OwnerBookingDto>> {
    return bookingRepo.getOwnerBookingById(propertyId, bookingId);
  },
  listPropertyInquiries(
    propertyId: string,
  ): Promise<ApiResponse<OwnerPublicInquiryDto[]>> {
    return bookingRepo.listPropertyInquiries(propertyId);
  },
  createOwnerBooking(
    input: CreateOwnerBookingInput,
  ): Promise<ApiResponse<OwnerBookingDto>> {
    return bookingRepo.createOwnerBooking(input);
  },
  transitionBookingStatus(
    input: TransitionBookingStatusInput,
  ): Promise<ApiResponse<OwnerBookingDto>> {
    return bookingRepo.transitionBookingStatus(input);
  },
};

export const residentService = {
  listOwnerResidents(
    params: OwnerResidentQueryParams,
  ): Promise<ApiResponse<OwnerResidentListResultDto>> {
    return residentRepo.listOwnerResidents(params);
  },
  getOwnerResidentById(
    propertyId: string,
    residentId: string,
  ): Promise<ApiResponse<OwnerResidentDto>> {
    return residentRepo.getOwnerResidentById(propertyId, residentId);
  },
  onboardResidentFromBooking(
    input: OnboardResidentFromBookingInput,
  ): Promise<ApiResponse<OwnerResidentDto>> {
    return residentRepo.onboardResidentFromBooking(input);
  },
  saveOwnerResident(
    input: SaveOwnerResidentInput,
  ): Promise<ApiResponse<OwnerResidentDto>> {
    return residentRepo.saveOwnerResident(input);
  },
  recordMoveOutNotice(
    input: RecordResidentNoticeInput,
  ): Promise<ApiResponse<OwnerResidentDto>> {
    return residentRepo.recordMoveOutNotice(input);
  },
  transitionResidentStatus(
    input: TransitionResidentStatusInput,
  ): Promise<ApiResponse<OwnerResidentDto>> {
    return residentRepo.transitionResidentStatus(input);
  },
  listOwnerMoveOutRequests(
    propertyId: string,
    params?: {
      search?: string;
      status?: OwnerRequestReviewFilterStatus;
    },
  ): Promise<ApiResponse<OwnerMoveOutRequestListResultDto>> {
    return residentRepo.listOwnerMoveOutRequests(propertyId, params);
  },
  reviewMoveOutRequest(
    input: ReviewOwnerMoveOutRequestInput,
  ): Promise<ApiResponse<OwnerResidentMoveOutRequestViewDto>> {
    return residentRepo.reviewMoveOutRequest(input);
  },
  listOwnerCheckouts(
    propertyId: string,
    params?: {
      search?: string;
      status?: OwnerCheckoutFilterStatus;
    },
  ): Promise<ApiResponse<OwnerCheckoutListResultDto>> {
    return residentRepo.listOwnerCheckouts(propertyId, params);
  },
  getResidentCheckoutDetail(
    propertyId: string,
    requestId: string,
  ): Promise<ApiResponse<OwnerCheckoutSummaryItemDto>> {
    return residentRepo.getResidentCheckoutDetail(propertyId, requestId);
  },
  checkResidentCheckoutEligibility(
    propertyId: string,
    residentId: string,
  ): Promise<ApiResponse<OwnerCheckoutEligibilityDto>> {
    return residentRepo.checkResidentCheckoutEligibility(propertyId, residentId);
  },
  initiateOrSaveCheckoutChecklist(
    input: SaveOwnerCheckoutProgressInput,
  ): Promise<ApiResponse<OwnerCheckoutSummaryItemDto>> {
    return residentRepo.initiateOrSaveCheckoutChecklist(input);
  },
  completeResidentCheckout(
    input: CompleteOwnerCheckoutInput,
  ): Promise<ApiResponse<OwnerCheckoutSummaryItemDto>> {
    return residentRepo.completeResidentCheckout(input);
  },
  cancelResidentCheckout(
    input: CancelOwnerCheckoutInput,
  ): Promise<ApiResponse<OwnerCheckoutSummaryItemDto>> {
    return residentRepo.cancelResidentCheckout(input);
  },
  listOwnerOnboarding(
    propertyId: string,
    params?: {
      search?: string;
      status?: OwnerOnboardingFilterStatus;
    },
  ): Promise<ApiResponse<OwnerOnboardingListResultDto>> {
    return residentRepo.listOwnerOnboarding(propertyId, params);
  },
  getOnboardingDetail(
    propertyId: string,
    bookingId: string,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>> {
    return residentRepo.getOnboardingDetail(propertyId, bookingId);
  },
  verifyOrLinkOnboardingResident(
    input: VerifyOnboardingResidentInput,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>> {
    return residentRepo.verifyOrLinkOnboardingResident(input);
  },
  updateOnboardingDocument(
    input: UpdateOnboardingDocumentInput,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>> {
    return residentRepo.updateOnboardingDocument(input);
  },
  verifyOnboardingRoomAllocation(
    input: VerifyOnboardingAllocationInput,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>> {
    return residentRepo.verifyOnboardingRoomAllocation(input);
  },
  verifyOnboardingPayment(
    input: VerifyOnboardingPaymentInput,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>> {
    return residentRepo.verifyOnboardingPayment(input);
  },
  saveOnboardingCheckInChecklist(
    input: SaveOnboardingChecklistInput,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>> {
    return residentRepo.saveOnboardingCheckInChecklist(input);
  },
  completeOnboardingCheckIn(
    input: CompleteOnboardingCheckInInput,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>> {
    return residentRepo.completeOnboardingCheckIn(input);
  },
  listOwnerRenewals(
    propertyId: string,
    params?: {
      search?: string;
      status?: OwnerRenewalFilterStatus;
    },
  ): Promise<ApiResponse<OwnerRenewalListResultDto>> {
    return residentRepo.listOwnerRenewals(propertyId, params);
  },
  getOwnerRenewalById(
    propertyId: string,
    renewalId: string,
  ): Promise<ApiResponse<OwnerRenewalRequestViewDto>> {
    return residentRepo.getOwnerRenewalById(propertyId, renewalId);
  },
  reviewResidentRenewal(
    input: ReviewOwnerRenewalInput,
  ): Promise<ApiResponse<OwnerRenewalRequestViewDto>> {
    return residentRepo.reviewResidentRenewal(input);
  },
};

export const staffService = {
  listOwnerStaff(
    params: OwnerStaffQueryParams,
  ): Promise<ApiResponse<OwnerStaffListResultDto>> {
    return staffRepo.listOwnerStaff(params);
  },
  getOwnerStaffById(
    propertyId: string,
    staffId: string,
  ): Promise<ApiResponse<OwnerStaffMemberDto>> {
    return staffRepo.getOwnerStaffById(propertyId, staffId);
  },
  saveOwnerStaff(
    input: SaveOwnerStaffInput,
  ): Promise<ApiResponse<OwnerStaffMemberDto>> {
    return staffRepo.saveOwnerStaff(input);
  },
  transitionStaffStatus(
    input: TransitionStaffStatusInput,
  ): Promise<ApiResponse<OwnerStaffMemberDto>> {
    return staffRepo.transitionStaffStatus(input);
  },
};

export const inventoryService = {
  listOwnerInventory(
    params: OwnerInventoryQueryParams,
  ): Promise<ApiResponse<OwnerInventoryListResultDto>> {
    return inventoryRepo.listOwnerInventory(params);
  },
  getOwnerInventoryItemById(
    propertyId: string,
    itemId: string,
  ): Promise<
    ApiResponse<{
      item: OwnerInventoryItemDto;
      transactions: OwnerInventoryTransactionDto[];
    }>
  > {
    return inventoryRepo.getOwnerInventoryItemById(propertyId, itemId);
  },
  saveOwnerInventoryItem(
    input: SaveOwnerInventoryItemInput,
  ): Promise<ApiResponse<OwnerInventoryItemDto>> {
    return inventoryRepo.saveOwnerInventoryItem(input);
  },
  recordStockIn(
    input: RecordStockInInput,
  ): Promise<
    ApiResponse<{
      item: OwnerInventoryItemDto;
      transaction: OwnerInventoryTransactionDto;
    }>
  > {
    return inventoryRepo.recordStockIn(input);
  },
  recordStockOut(
    input: RecordStockOutInput,
  ): Promise<
    ApiResponse<{
      item: OwnerInventoryItemDto;
      transaction: OwnerInventoryTransactionDto;
    }>
  > {
    return inventoryRepo.recordStockOut(input);
  },
  recordStockAdjustment(
    input: RecordStockAdjustmentInput,
  ): Promise<
    ApiResponse<{
      item: OwnerInventoryItemDto;
      transaction: OwnerInventoryTransactionDto;
    }>
  > {
    return inventoryRepo.recordStockAdjustment(input);
  },
};

export const financeService = {
  listOwnerFinance(
    params: OwnerFinanceQueryParams,
  ): Promise<ApiResponse<OwnerFinanceResultDto>> {
    return financeRepo.listOwnerFinance(params);
  },
  recordOwnerPayment(
    input: RecordOwnerPaymentInput,
  ): Promise<ApiResponse<OwnerPaymentRecordDto>> {
    return financeRepo.recordOwnerPayment(input);
  },
  saveOwnerExpense(
    input: SaveOwnerExpenseInput,
  ): Promise<ApiResponse<OwnerExpenseRecordDto>> {
    return financeRepo.saveOwnerExpense(input);
  },
};

export const serviceRequestService = {
  listOwnerServiceRequests(
    params: OwnerServiceRequestQueryParams,
  ): Promise<ApiResponse<OwnerServiceRequestListResultDto>> {
    return serviceRequestRepo.listOwnerServiceRequests(params);
  },
  getOwnerServiceRequestById(
    propertyId: string,
    requestId: string,
  ): Promise<ApiResponse<OwnerServiceRequestDto>> {
    return serviceRequestRepo.getOwnerServiceRequestById(propertyId, requestId);
  },
  createOwnerServiceRequest(
    input: CreateOwnerServiceRequestInput,
  ): Promise<ApiResponse<OwnerServiceRequestDto>> {
    return serviceRequestRepo.createOwnerServiceRequest(input);
  },
  assignStaff(
    input: AssignServiceRequestStaffInput,
  ): Promise<ApiResponse<OwnerServiceRequestDto>> {
    return serviceRequestRepo.assignStaff(input);
  },
  updatePriority(
    input: UpdateServiceRequestPriorityInput,
  ): Promise<ApiResponse<OwnerServiceRequestDto>> {
    return serviceRequestRepo.updatePriority(input);
  },
  transitionStatus(
    input: TransitionServiceRequestStatusInput,
  ): Promise<ApiResponse<OwnerServiceRequestDto>> {
    return serviceRequestRepo.transitionStatus(input);
  },
  addWorkNote(
    input: AddServiceRequestWorkNoteInput,
  ): Promise<ApiResponse<OwnerServiceRequestDto>> {
    return serviceRequestRepo.addWorkNote(input);
  },
};

export const mealsService = {
  getOwnerMealsWorkspace(
    params: OwnerMealsQueryParams,
  ): Promise<ApiResponse<OwnerMealsWorkspaceResultDto>> {
    return mealsRepo.getOwnerMealsWorkspace(params);
  },
  updatePropertyMealConfig(
    input: UpdatePropertyMealConfigInput,
  ): Promise<ApiResponse<OwnerPropertyMealConfigDto>> {
    return mealsRepo.updatePropertyMealConfig(input);
  },
  saveMealScheduleEntry(
    input: SaveMealScheduleEntryInput,
  ): Promise<ApiResponse<OwnerMealScheduleEntryDto>> {
    return mealsRepo.saveMealScheduleEntry(input);
  },
  saveOwnerMealPlan(
    input: SaveOwnerMealPlanInput,
  ): Promise<ApiResponse<OwnerMealPlanDto>> {
    return mealsRepo.saveOwnerMealPlan(input);
  },
  createOwnerMealSubscription(
    input: CreateOwnerMealSubscriptionInput,
  ): Promise<ApiResponse<OwnerMealSubscriptionDto>> {
    return mealsRepo.createOwnerMealSubscription(input);
  },
  transitionMealSubscription(
    input: TransitionMealSubscriptionInput,
  ): Promise<ApiResponse<OwnerMealSubscriptionDto>> {
    return mealsRepo.transitionMealSubscription(input);
  },
  recordMealAttendance(
    input: RecordMealAttendanceInput,
  ): Promise<ApiResponse<OwnerMealAttendanceDto>> {
    return mealsRepo.recordMealAttendance(input);
  },
  listOwnerResidentMealRequests(
    propertyId: string,
    params?: {
      search?: string;
      status?: OwnerRequestReviewFilterStatus;
    },
  ): Promise<ApiResponse<OwnerMealRequestListResultDto>> {
    return mealsRepo.listOwnerResidentMealRequests(propertyId, params);
  },
  reviewResidentMealRequest(
    input: ReviewOwnerMealRequestInput,
  ): Promise<ApiResponse<OwnerResidentMealRequestViewDto>> {
    return mealsRepo.reviewResidentMealRequest(input);
  },
};

export const reportsService = {
  getOwnerReportsWorkspace(
    params: OwnerReportsQueryParams,
  ): Promise<ApiResponse<OwnerReportsWorkspaceDto>> {
    return reportsRepo.getOwnerReportsWorkspace(params);
  },
  exportOwnerReportCsv(
    input: ExportOwnerReportCsvInput,
  ): Promise<ApiResponse<ReportCsvExportResultDto>> {
    return reportsRepo.exportOwnerReportCsv(input);
  },
};

export const settingsService = {
  getOwnerSettingsWorkspace(
    propertyId: string,
  ): Promise<ApiResponse<OwnerSettingsWorkspaceDto>> {
    return settingsRepo.getOwnerSettingsWorkspace(propertyId);
  },
  savePropertySettings(
    input: SaveOwnerPropertySettingsInput,
  ): Promise<ApiResponse<OwnerPropertySettingsDto>> {
    return settingsRepo.savePropertySettings(input);
  },
  saveGeneralPreferences(
    input: SaveOwnerGeneralPreferencesInput,
  ): Promise<ApiResponse<OwnerGeneralPreferencesDto>> {
    return settingsRepo.saveGeneralPreferences(input);
  },
  saveOperationalSettings(
    input: SaveOwnerOperationalSettingsInput,
  ): Promise<ApiResponse<OwnerOperationalSettingsDto>> {
    return settingsRepo.saveOperationalSettings(input);
  },
  saveNotificationPreferences(
    input: SaveOwnerNotificationPreferencesInput,
  ): Promise<ApiResponse<OwnerNotificationPreferencesDto>> {
    return settingsRepo.saveNotificationPreferences(input);
  },
  saveDynamicMasterOption(
    input: SaveDynamicMasterOptionInput,
  ): Promise<ApiResponse<DynamicMasterOptionDto>> {
    return settingsRepo.saveDynamicMasterOption(input);
  },
  deleteDynamicMasterOption(
    input: DeleteDynamicMasterOptionInput,
  ): Promise<ApiResponse<{ deletedId: string }>> {
    return settingsRepo.deleteDynamicMasterOption(input);
  },
};

export const cmsService = {
  getOwnerCmsWorkspace(
    propertyId: string,
  ): Promise<ApiResponse<OwnerCmsWorkspaceDto>> {
    return cmsRepo.getOwnerCmsWorkspace(propertyId);
  },
  saveHomepageDraft(
    input: SaveCmsHomepageDraftInput,
  ): Promise<ApiResponse<CmsHomepageContentRecordDto>> {
    return cmsRepo.saveHomepageDraft(input);
  },
  savePropertyProfileDraft(
    input: SaveCmsPropertyProfileDraftInput,
  ): Promise<ApiResponse<CmsPropertyContentRecordDto>> {
    return cmsRepo.savePropertyProfileDraft(input);
  },
  saveRoomCategoryDraft(
    input: SaveCmsRoomCategoryDraftInput,
  ): Promise<ApiResponse<CmsRoomCategoryPresentationDto>> {
    return cmsRepo.saveRoomCategoryDraft(input);
  },
  saveGalleryAsset(
    input: SaveCmsGalleryAssetInput,
  ): Promise<ApiResponse<CmsGalleryAssetDto[]>> {
    return cmsRepo.saveGalleryAsset(input);
  },
  reorderGalleryAssets(
    input: ReorderCmsGalleryInput,
  ): Promise<ApiResponse<CmsGalleryAssetDto[]>> {
    return cmsRepo.reorderGalleryAssets(input);
  },
  setGalleryCoverAsset(
    input: SetCmsGalleryCoverInput,
  ): Promise<ApiResponse<CmsGalleryAssetDto[]>> {
    return cmsRepo.setGalleryCoverAsset(input);
  },
  removeGalleryAsset(
    input: RemoveCmsGalleryAssetInput,
  ): Promise<ApiResponse<CmsGalleryAssetDto[]>> {
    return cmsRepo.removeGalleryAsset(input);
  },
  saveAmenitiesDraft(
    input: SaveCmsAmenitiesDraftInput,
  ): Promise<ApiResponse<CmsPropertyContentRecordDto>> {
    return cmsRepo.saveAmenitiesDraft(input);
  },
  saveSeoDraft(
    input: SaveCmsSeoDraftInput,
  ): Promise<ApiResponse<CmsSeoMetadataDto>> {
    return cmsRepo.saveSeoDraft(input);
  },
  publishContent(
    input: PublishCmsContentInput,
  ): Promise<ApiResponse<OwnerCmsWorkspaceDto>> {
    return cmsRepo.publishContent(input);
  },
  unpublishProperty(
    input: UnpublishCmsPropertyInput,
  ): Promise<ApiResponse<OwnerCmsWorkspaceDto>> {
    return cmsRepo.unpublishProperty(input);
  },
  discardDraftChanges(
    input: DiscardCmsDraftInput,
  ): Promise<ApiResponse<OwnerCmsWorkspaceDto>> {
    return cmsRepo.discardDraftChanges(input);
  },
};

export const residentPortalService = {
  getDashboard(): Promise<ApiResponse<ResidentDashboardDto>> {
    return residentPortalRepo.getDashboard();
  },
  getStayDetails(): Promise<ApiResponse<ResidentStayDetailsDto>> {
    return residentPortalRepo.getStayDetails();
  },
  requestMoveOutNotice(
    input: RequestResidentMoveOutNoticeInput,
  ): Promise<ApiResponse<ResidentMoveOutRequestDto>> {
    return residentPortalRepo.requestMoveOutNotice(input);
  },
  cancelPendingMoveOutRequest(
    requestId: string,
  ): Promise<ApiResponse<ResidentMoveOutRequestDto>> {
    return residentPortalRepo.cancelPendingMoveOutRequest(requestId);
  },
  submitRenewalRequest(
    input: SubmitResidentRenewalInput,
  ): Promise<ApiResponse<ResidentRenewalRequestDto>> {
    return residentPortalRepo.submitRenewalRequest(input);
  },
  cancelPendingRenewalRequest(
    requestId: string,
  ): Promise<ApiResponse<ResidentRenewalRequestDto>> {
    return residentPortalRepo.cancelPendingRenewalRequest(requestId);
  },
  getPaymentsWorkspace(): Promise<ApiResponse<ResidentPaymentsWorkspaceDto>> {
    return residentPortalRepo.getPaymentsWorkspace();
  },
  getServiceRequestsWorkspace(): Promise<
    ApiResponse<ResidentServiceRequestsWorkspaceDto>
  > {
    return residentPortalRepo.getServiceRequestsWorkspace();
  },
  getServiceRequestById(
    requestId: string,
  ): Promise<ApiResponse<ResidentServiceRequestDto>> {
    return residentPortalRepo.getServiceRequestById(requestId);
  },
  createServiceRequest(
    input: CreateResidentServiceRequestInput,
  ): Promise<ApiResponse<ResidentServiceRequestDto>> {
    return residentPortalRepo.createServiceRequest(input);
  },
  addServiceRequestFollowUp(
    input: AddResidentServiceFollowUpInput,
  ): Promise<ApiResponse<ResidentServiceRequestDto>> {
    return residentPortalRepo.addServiceRequestFollowUp(input);
  },
  getMealsWorkspace(): Promise<ApiResponse<ResidentMealsWorkspaceDto>> {
    return residentPortalRepo.getMealsWorkspace();
  },
  submitMealRequest(
    input: SubmitResidentMealRequestInput,
  ): Promise<ApiResponse<ResidentMealRequestDto>> {
    return residentPortalRepo.submitMealRequest(input);
  },
  cancelPendingMealRequest(
    requestId: string,
  ): Promise<ApiResponse<ResidentMealRequestDto>> {
    return residentPortalRepo.cancelPendingMealRequest(requestId);
  },
  getNoticesWorkspace(): Promise<ApiResponse<ResidentNoticesWorkspaceDto>> {
    return residentPortalRepo.getNoticesWorkspace();
  },
  getProfile(): Promise<ApiResponse<ResidentProfileDto>> {
    return residentPortalRepo.getProfile();
  },
  updateSelfProfile(
    input: UpdateResidentSelfProfileInput,
  ): Promise<ApiResponse<ResidentProfileDto>> {
    return residentPortalRepo.updateSelfProfile(input);
  },
};

export const authService = {
  getDemoSession(
    portal: "owner" | "resident" | "staff" | "platform-admin",
    options?: { pathname?: string; propertyId?: string },
  ): Promise<ApiResponse<UserSessionDto>> {
    return authRepo.getDemoSession(portal, options);
  },
  getActiveDemoSession(): Promise<ApiResponse<UserSessionDto>> {
    return authRepo.getActiveDemoSession();
  },
  listDemoAccounts(): Promise<ApiResponse<DemoSessionAccountDto[]>> {
    return authRepo.listDemoAccounts();
  },
  switchDemoAccount(accountId: string): Promise<ApiResponse<UserSessionDto>> {
    return authRepo.switchDemoAccount(accountId);
  },
  clearDemoSession(): Promise<ApiResponse<{ cleared: true }>> {
    return authRepo.clearDemoSession();
  },
  listDemoResidentAccounts(): Promise<ApiResponse<ResidentDemoAccountDto[]>> {
    return authRepo.listDemoResidentAccounts();
  },
  switchDemoResidentSession(residentId: string): Promise<ApiResponse<UserSessionDto>> {
    return authRepo.switchDemoResidentSession(residentId);
  },
  clearDemoResidentSession(): Promise<ApiResponse<{ cleared: true }>> {
    return authRepo.clearDemoResidentSession();
  },
};
