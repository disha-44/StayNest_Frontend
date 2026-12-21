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
  OnboardResidentFromBookingInput,
  ExportOwnerReportCsvInput,
  PropertySummaryDto,
  PublicRoomCatalogItemDto,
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

export interface IPropertyRepository {
  listProperties(params?: ListQueryParams): Promise<ApiResponse<PropertySummaryDto[]>>;
  getPropertyById(propertyId: string): Promise<ApiResponse<PropertySummaryDto>>;
}

export interface IMasterRepository {
  listMasters(
    group?: MasterGroupType,
    onlyActive?: boolean,
  ): Promise<ApiResponse<DynamicMasterOptionDto[]>>;
  listMasterCategories(): Promise<ApiResponse<DynamicMasterCategorySummaryDto[]>>;
}

export interface IRoomCatalogRepository {
  listPublicRooms(params?: {
    propertyId?: string;
    categoryCode?: string;
    coolingCode?: string;
    search?: string;
  }): Promise<ApiResponse<PublicRoomCatalogItemDto[]>>;
  listOwnerRooms(
    params: OwnerRoomInventoryQueryParams,
  ): Promise<ApiResponse<OwnerRoomInventoryResultDto>>;
  getOwnerRoomById(
    propertyId: string,
    roomId: string,
  ): Promise<ApiResponse<OwnerPhysicalRoomDto>>;
  saveOwnerRoom(
    input: SaveOwnerPhysicalRoomInput,
  ): Promise<ApiResponse<OwnerPhysicalRoomDto>>;
}

export interface IPortalOverviewRepository {
  getOwnerDashboard(propertyId: string): Promise<ApiResponse<OwnerDashboardSummaryDto>>;
  getResidentSummary(): Promise<ApiResponse<ResidentPortalSummaryDto>>;
  getStaffSummary(): Promise<ApiResponse<StaffPortalSummaryDto>>;
}

export interface IBookingRepository {
  listOwnerBookings(
    params: OwnerBookingQueryParams,
  ): Promise<ApiResponse<OwnerBookingListResultDto>>;
  getOwnerBookingById(
    propertyId: string,
    bookingId: string,
  ): Promise<ApiResponse<OwnerBookingDto>>;
  listPropertyInquiries(
    propertyId: string,
  ): Promise<ApiResponse<OwnerPublicInquiryDto[]>>;
  createOwnerBooking(
    input: CreateOwnerBookingInput,
  ): Promise<ApiResponse<OwnerBookingDto>>;
  transitionBookingStatus(
    input: TransitionBookingStatusInput,
  ): Promise<ApiResponse<OwnerBookingDto>>;
}

export interface IResidentRepository {
  listOwnerResidents(
    params: OwnerResidentQueryParams,
  ): Promise<ApiResponse<OwnerResidentListResultDto>>;
  getOwnerResidentById(
    propertyId: string,
    residentId: string,
  ): Promise<ApiResponse<OwnerResidentDto>>;
  onboardResidentFromBooking(
    input: OnboardResidentFromBookingInput,
  ): Promise<ApiResponse<OwnerResidentDto>>;
  saveOwnerResident(
    input: SaveOwnerResidentInput,
  ): Promise<ApiResponse<OwnerResidentDto>>;
  recordMoveOutNotice(
    input: RecordResidentNoticeInput,
  ): Promise<ApiResponse<OwnerResidentDto>>;
  transitionResidentStatus(
    input: TransitionResidentStatusInput,
  ): Promise<ApiResponse<OwnerResidentDto>>;
  listOwnerMoveOutRequests(
    propertyId: string,
    params?: {
      search?: string;
      status?: OwnerRequestReviewFilterStatus;
    },
  ): Promise<ApiResponse<OwnerMoveOutRequestListResultDto>>;
  reviewMoveOutRequest(
    input: ReviewOwnerMoveOutRequestInput,
  ): Promise<ApiResponse<OwnerResidentMoveOutRequestViewDto>>;
  listOwnerCheckouts(
    propertyId: string,
    params?: {
      search?: string;
      status?: OwnerCheckoutFilterStatus;
    },
  ): Promise<ApiResponse<OwnerCheckoutListResultDto>>;
  getResidentCheckoutDetail(
    propertyId: string,
    requestId: string,
  ): Promise<ApiResponse<OwnerCheckoutSummaryItemDto>>;
  checkResidentCheckoutEligibility(
    propertyId: string,
    residentId: string,
  ): Promise<ApiResponse<OwnerCheckoutEligibilityDto>>;
  initiateOrSaveCheckoutChecklist(
    input: SaveOwnerCheckoutProgressInput,
  ): Promise<ApiResponse<OwnerCheckoutSummaryItemDto>>;
  completeResidentCheckout(
    input: CompleteOwnerCheckoutInput,
  ): Promise<ApiResponse<OwnerCheckoutSummaryItemDto>>;
  cancelResidentCheckout(
    input: CancelOwnerCheckoutInput,
  ): Promise<ApiResponse<OwnerCheckoutSummaryItemDto>>;
  listOwnerOnboarding(
    propertyId: string,
    params?: {
      search?: string;
      status?: OwnerOnboardingFilterStatus;
    },
  ): Promise<ApiResponse<OwnerOnboardingListResultDto>>;
  getOnboardingDetail(
    propertyId: string,
    bookingId: string,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>>;
  verifyOrLinkOnboardingResident(
    input: VerifyOnboardingResidentInput,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>>;
  updateOnboardingDocument(
    input: UpdateOnboardingDocumentInput,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>>;
  verifyOnboardingRoomAllocation(
    input: VerifyOnboardingAllocationInput,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>>;
  verifyOnboardingPayment(
    input: VerifyOnboardingPaymentInput,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>>;
  saveOnboardingCheckInChecklist(
    input: SaveOnboardingChecklistInput,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>>;
  completeOnboardingCheckIn(
    input: CompleteOnboardingCheckInInput,
  ): Promise<ApiResponse<OwnerOnboardingSummaryItemDto>>;
  listOwnerRenewals(
    propertyId: string,
    params?: {
      search?: string;
      status?: OwnerRenewalFilterStatus;
    },
  ): Promise<ApiResponse<OwnerRenewalListResultDto>>;
  getOwnerRenewalById(
    propertyId: string,
    renewalId: string,
  ): Promise<ApiResponse<OwnerRenewalRequestViewDto>>;
  reviewResidentRenewal(
    input: ReviewOwnerRenewalInput,
  ): Promise<ApiResponse<OwnerRenewalRequestViewDto>>;
}

export interface IStaffRepository {
  listOwnerStaff(
    params: OwnerStaffQueryParams,
  ): Promise<ApiResponse<OwnerStaffListResultDto>>;
  getOwnerStaffById(
    propertyId: string,
    staffId: string,
  ): Promise<ApiResponse<OwnerStaffMemberDto>>;
  saveOwnerStaff(
    input: SaveOwnerStaffInput,
  ): Promise<ApiResponse<OwnerStaffMemberDto>>;
  transitionStaffStatus(
    input: TransitionStaffStatusInput,
  ): Promise<ApiResponse<OwnerStaffMemberDto>>;
}

export interface IInventoryRepository {
  listOwnerInventory(
    params: OwnerInventoryQueryParams,
  ): Promise<ApiResponse<OwnerInventoryListResultDto>>;
  getOwnerInventoryItemById(
    propertyId: string,
    itemId: string,
  ): Promise<
    ApiResponse<{
      item: OwnerInventoryItemDto;
      transactions: OwnerInventoryTransactionDto[];
    }>
  >;
  saveOwnerInventoryItem(
    input: SaveOwnerInventoryItemInput,
  ): Promise<ApiResponse<OwnerInventoryItemDto>>;
  recordStockIn(
    input: RecordStockInInput,
  ): Promise<
    ApiResponse<{
      item: OwnerInventoryItemDto;
      transaction: OwnerInventoryTransactionDto;
    }>
  >;
  recordStockOut(
    input: RecordStockOutInput,
  ): Promise<
    ApiResponse<{
      item: OwnerInventoryItemDto;
      transaction: OwnerInventoryTransactionDto;
    }>
  >;
  recordStockAdjustment(
    input: RecordStockAdjustmentInput,
  ): Promise<
    ApiResponse<{
      item: OwnerInventoryItemDto;
      transaction: OwnerInventoryTransactionDto;
    }>
  >;
}

export interface IFinanceRepository {
  listOwnerFinance(
    params: OwnerFinanceQueryParams,
  ): Promise<ApiResponse<OwnerFinanceResultDto>>;
  recordOwnerPayment(
    input: RecordOwnerPaymentInput,
  ): Promise<ApiResponse<OwnerPaymentRecordDto>>;
  saveOwnerExpense(
    input: SaveOwnerExpenseInput,
  ): Promise<ApiResponse<OwnerExpenseRecordDto>>;
}

export interface IServiceRequestRepository {
  listOwnerServiceRequests(
    params: OwnerServiceRequestQueryParams,
  ): Promise<ApiResponse<OwnerServiceRequestListResultDto>>;
  getOwnerServiceRequestById(
    propertyId: string,
    requestId: string,
  ): Promise<ApiResponse<OwnerServiceRequestDto>>;
  createOwnerServiceRequest(
    input: CreateOwnerServiceRequestInput,
  ): Promise<ApiResponse<OwnerServiceRequestDto>>;
  assignStaff(
    input: AssignServiceRequestStaffInput,
  ): Promise<ApiResponse<OwnerServiceRequestDto>>;
  updatePriority(
    input: UpdateServiceRequestPriorityInput,
  ): Promise<ApiResponse<OwnerServiceRequestDto>>;
  transitionStatus(
    input: TransitionServiceRequestStatusInput,
  ): Promise<ApiResponse<OwnerServiceRequestDto>>;
  addWorkNote(
    input: AddServiceRequestWorkNoteInput,
  ): Promise<ApiResponse<OwnerServiceRequestDto>>;
}

export interface IMealsRepository {
  getOwnerMealsWorkspace(
    params: OwnerMealsQueryParams,
  ): Promise<ApiResponse<OwnerMealsWorkspaceResultDto>>;
  updatePropertyMealConfig(
    input: UpdatePropertyMealConfigInput,
  ): Promise<ApiResponse<OwnerPropertyMealConfigDto>>;
  saveMealScheduleEntry(
    input: SaveMealScheduleEntryInput,
  ): Promise<ApiResponse<OwnerMealScheduleEntryDto>>;
  saveOwnerMealPlan(
    input: SaveOwnerMealPlanInput,
  ): Promise<ApiResponse<OwnerMealPlanDto>>;
  createOwnerMealSubscription(
    input: CreateOwnerMealSubscriptionInput,
  ): Promise<ApiResponse<OwnerMealSubscriptionDto>>;
  transitionMealSubscription(
    input: TransitionMealSubscriptionInput,
  ): Promise<ApiResponse<OwnerMealSubscriptionDto>>;
  recordMealAttendance(
    input: RecordMealAttendanceInput,
  ): Promise<ApiResponse<OwnerMealAttendanceDto>>;
  listOwnerResidentMealRequests(
    propertyId: string,
    params?: {
      search?: string;
      status?: OwnerRequestReviewFilterStatus;
    },
  ): Promise<ApiResponse<OwnerMealRequestListResultDto>>;
  reviewResidentMealRequest(
    input: ReviewOwnerMealRequestInput,
  ): Promise<ApiResponse<OwnerResidentMealRequestViewDto>>;
}

export interface IReportsRepository {
  getOwnerReportsWorkspace(
    params: OwnerReportsQueryParams,
  ): Promise<ApiResponse<OwnerReportsWorkspaceDto>>;
  exportOwnerReportCsv(
    input: ExportOwnerReportCsvInput,
  ): Promise<ApiResponse<ReportCsvExportResultDto>>;
}

export interface ISettingsRepository {
  getOwnerSettingsWorkspace(
    propertyId: string,
  ): Promise<ApiResponse<OwnerSettingsWorkspaceDto>>;
  savePropertySettings(
    input: SaveOwnerPropertySettingsInput,
  ): Promise<ApiResponse<OwnerPropertySettingsDto>>;
  saveGeneralPreferences(
    input: SaveOwnerGeneralPreferencesInput,
  ): Promise<ApiResponse<OwnerGeneralPreferencesDto>>;
  saveOperationalSettings(
    input: SaveOwnerOperationalSettingsInput,
  ): Promise<ApiResponse<OwnerOperationalSettingsDto>>;
  saveNotificationPreferences(
    input: SaveOwnerNotificationPreferencesInput,
  ): Promise<ApiResponse<OwnerNotificationPreferencesDto>>;
  saveDynamicMasterOption(
    input: SaveDynamicMasterOptionInput,
  ): Promise<ApiResponse<DynamicMasterOptionDto>>;
  deleteDynamicMasterOption(
    input: DeleteDynamicMasterOptionInput,
  ): Promise<ApiResponse<{ deletedId: string }>>;
}

export interface ICmsRepository {
  getOwnerCmsWorkspace(
    propertyId: string,
  ): Promise<ApiResponse<OwnerCmsWorkspaceDto>>;
  saveHomepageDraft(
    input: SaveCmsHomepageDraftInput,
  ): Promise<ApiResponse<CmsHomepageContentRecordDto>>;
  savePropertyProfileDraft(
    input: SaveCmsPropertyProfileDraftInput,
  ): Promise<ApiResponse<CmsPropertyContentRecordDto>>;
  saveRoomCategoryDraft(
    input: SaveCmsRoomCategoryDraftInput,
  ): Promise<ApiResponse<CmsRoomCategoryPresentationDto>>;
  saveGalleryAsset(
    input: SaveCmsGalleryAssetInput,
  ): Promise<ApiResponse<CmsGalleryAssetDto[]>>;
  reorderGalleryAssets(
    input: ReorderCmsGalleryInput,
  ): Promise<ApiResponse<CmsGalleryAssetDto[]>>;
  setGalleryCoverAsset(
    input: SetCmsGalleryCoverInput,
  ): Promise<ApiResponse<CmsGalleryAssetDto[]>>;
  removeGalleryAsset(
    input: RemoveCmsGalleryAssetInput,
  ): Promise<ApiResponse<CmsGalleryAssetDto[]>>;
  saveAmenitiesDraft(
    input: SaveCmsAmenitiesDraftInput,
  ): Promise<ApiResponse<CmsPropertyContentRecordDto>>;
  saveSeoDraft(
    input: SaveCmsSeoDraftInput,
  ): Promise<ApiResponse<CmsSeoMetadataDto>>;
  publishContent(
    input: PublishCmsContentInput,
  ): Promise<ApiResponse<OwnerCmsWorkspaceDto>>;
  unpublishProperty(
    input: UnpublishCmsPropertyInput,
  ): Promise<ApiResponse<OwnerCmsWorkspaceDto>>;
  discardDraftChanges(
    input: DiscardCmsDraftInput,
  ): Promise<ApiResponse<OwnerCmsWorkspaceDto>>;
}

export interface IAuthSessionRepository {
  getDemoSession(
    portal: "owner" | "resident" | "staff" | "platform-admin",
    options?: { pathname?: string; propertyId?: string },
  ): Promise<ApiResponse<UserSessionDto>>;
  getActiveDemoSession(): Promise<ApiResponse<UserSessionDto>>;
  listDemoAccounts(): Promise<ApiResponse<DemoSessionAccountDto[]>>;
  switchDemoAccount(accountId: string): Promise<ApiResponse<UserSessionDto>>;
  clearDemoSession(): Promise<ApiResponse<{ cleared: true }>>;
  listDemoResidentAccounts(): Promise<ApiResponse<ResidentDemoAccountDto[]>>;
  switchDemoResidentSession(residentId: string): Promise<ApiResponse<UserSessionDto>>;
  clearDemoResidentSession(): Promise<ApiResponse<{ cleared: true }>>;
}

export interface IResidentPortalRepository {
  getDashboard(): Promise<ApiResponse<ResidentDashboardDto>>;
  getStayDetails(): Promise<ApiResponse<ResidentStayDetailsDto>>;
  requestMoveOutNotice(
    input: RequestResidentMoveOutNoticeInput,
  ): Promise<ApiResponse<ResidentMoveOutRequestDto>>;
  cancelPendingMoveOutRequest(
    requestId: string,
  ): Promise<ApiResponse<ResidentMoveOutRequestDto>>;
  submitRenewalRequest(
    input: SubmitResidentRenewalInput,
  ): Promise<ApiResponse<ResidentRenewalRequestDto>>;
  cancelPendingRenewalRequest(
    requestId: string,
  ): Promise<ApiResponse<ResidentRenewalRequestDto>>;
  getPaymentsWorkspace(): Promise<ApiResponse<ResidentPaymentsWorkspaceDto>>;
  getServiceRequestsWorkspace(): Promise<ApiResponse<ResidentServiceRequestsWorkspaceDto>>;
  getServiceRequestById(
    requestId: string,
  ): Promise<ApiResponse<ResidentServiceRequestDto>>;
  createServiceRequest(
    input: CreateResidentServiceRequestInput,
  ): Promise<ApiResponse<ResidentServiceRequestDto>>;
  addServiceRequestFollowUp(
    input: AddResidentServiceFollowUpInput,
  ): Promise<ApiResponse<ResidentServiceRequestDto>>;
  getMealsWorkspace(): Promise<ApiResponse<ResidentMealsWorkspaceDto>>;
  submitMealRequest(
    input: SubmitResidentMealRequestInput,
  ): Promise<ApiResponse<ResidentMealRequestDto>>;
  cancelPendingMealRequest(
    requestId: string,
  ): Promise<ApiResponse<ResidentMealRequestDto>>;
  getNoticesWorkspace(): Promise<ApiResponse<ResidentNoticesWorkspaceDto>>;
  getProfile(): Promise<ApiResponse<ResidentProfileDto>>;
  updateSelfProfile(
    input: UpdateResidentSelfProfileInput,
  ): Promise<ApiResponse<ResidentProfileDto>>;
}
