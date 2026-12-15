import type { ApiResponse, ListQueryParams } from "@/types/api";
import type {
  AddResidentServiceFollowUpInput,
  AddServiceRequestWorkNoteInput,
  AssignServiceRequestStaffInput,
  CmsGalleryAssetDto,
  CmsHomepageContentRecordDto,
  CmsPropertyContentRecordDto,
  CmsRoomCategoryPresentationDto,
  CmsSeoMetadataDto,
  CreateOwnerBookingInput,
  CreateOwnerMealSubscriptionInput,
  CreateOwnerServiceRequestInput,
  CreateResidentServiceRequestInput,
  DeleteDynamicMasterOptionInput,
  DiscardCmsDraftInput,
  DynamicMasterCategorySummaryDto,
  DynamicMasterOptionDto,
  MasterGroupType,
  OwnerBookingDto,
  OwnerBookingListResultDto,
  OwnerBookingQueryParams,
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
  OwnerMealScheduleEntryDto,
  OwnerMealSubscriptionDto,
  OwnerMealsQueryParams,
  OwnerMealsWorkspaceResultDto,
  OwnerNotificationPreferencesDto,
  OwnerOperationalSettingsDto,
  OwnerPaymentRecordDto,
  OwnerPhysicalRoomDto,
  OwnerPropertyMealConfigDto,
  OwnerPropertySettingsDto,
  OwnerPublicInquiryDto,
  OwnerReportsQueryParams,
  OwnerReportsWorkspaceDto,
  OwnerResidentDto,
  OwnerResidentListResultDto,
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
  PropertySummaryDto,
  PublishCmsContentInput,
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
  ResidentServiceRequestDto,
  ResidentServiceRequestsWorkspaceDto,
  ResidentStayDetailsDto,
  RoomCatalogItemDto,
  SaveCmsAmenitiesDraftInput,
  SaveCmsGalleryAssetInput,
  SaveCmsHomepageDraftInput,
  SaveCmsPropertyProfileDraftInput,
  SaveCmsRoomCategoryDraftInput,
  SaveCmsSeoDraftInput,
  SaveDynamicMasterOptionInput,
  SaveMealScheduleEntryInput,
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
  TransitionBookingStatusInput,
  TransitionMealSubscriptionInput,
  TransitionResidentStatusInput,
  TransitionServiceRequestStatusInput,
  TransitionStaffStatusInput,
  UnpublishCmsPropertyInput,
  UpdatePropertyMealConfigInput,
  UpdateResidentSelfProfileInput,
  UpdateServiceRequestPriorityInput,
  UserSessionDto,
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
  }): Promise<ApiResponse<RoomCatalogItemDto[]>>;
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
}

export interface IReportsRepository {
  getOwnerReportsWorkspace(
    params: OwnerReportsQueryParams,
  ): Promise<ApiResponse<OwnerReportsWorkspaceDto>>;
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
  getDemoSession(portal: "owner" | "resident" | "staff"): Promise<ApiResponse<UserSessionDto>>;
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
