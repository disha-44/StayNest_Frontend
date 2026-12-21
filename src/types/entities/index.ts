import type {
  CurrencyCode,
  EntityId,
  ISODateString,
  PermissionCode,
  RoleCode,
} from "@/types/common";

export type OrganizationStatus =
  | "ONBOARDING"
  | "ACTIVE"
  | "SUSPENDED"
  | "ARCHIVED";

export type OrganizationPlanTierCode =
  | "DEMO"
  | "STARTER"
  | "GROWTH"
  | "ENTERPRISE";

export type OrganizationSubscriptionStatus =
  | "TRIAL"
  | "ACTIVE"
  | "PAST_DUE"
  | "SUSPENDED";

export interface OrganizationBrandingDto {
  displayName: string;
  tagline?: string;
  logoUrl?: string;
  primaryColorHex?: string;
}

export interface OrganizationSupportContactDto {
  phone?: string;
  email?: string;
  websiteUrl?: string;
  city?: string;
}

export interface OrganizationSubscriptionMetaDto {
  planTierCode: OrganizationPlanTierCode;
  planLabel: string;
  subscriptionStatus: OrganizationSubscriptionStatus;
  maxProperties: number;
  maxBeds: number;
  isBillingConfigured: false;
}

export interface OrganizationDto {
  id: EntityId;
  code: string;
  slug: string;
  name: string;
  legalName?: string;
  status: OrganizationStatus;
  currency: CurrencyCode;
  timezone: string;
  branding: OrganizationBrandingDto;
  supportContact: OrganizationSupportContactDto;
  subscriptionMeta: OrganizationSubscriptionMetaDto;
  createdAtIso: ISODateString;
  updatedAtIso: ISODateString;
  isDemoMock?: boolean;
}

export type OrgPropertyScopeMode =
  | "ALL_ORG_PROPERTIES"
  | "ASSIGNED_PROPERTIES";

export type OrgMembershipStatus =
  | "ACTIVE"
  | "INVITED"
  | "SUSPENDED"
  | "REVOKED";

export interface OrgMembershipDto {
  membershipId: EntityId;
  userId: EntityId;
  orgId: EntityId;
  displayName: string;
  email: string;
  avatarInitials: string;
  role: RoleCode;
  permissions: PermissionCode[];
  propertyScopeMode: OrgPropertyScopeMode;
  assignedPropertyIds: EntityId[];
  status: OrgMembershipStatus;
  staffProfileId?: EntityId;
  createdAtIso: ISODateString;
  updatedAtIso: ISODateString;
  isDemoMock?: boolean;
}

export interface PropertySummaryDto {
  id: EntityId;
  orgId: EntityId;
  code: string;
  name: string;
  slug: string;
  propertyTypeCode: string;
  city: string;
  locality: string;
  timezone: string;
  totalRooms: number;
  totalBeds: number;
  availableBeds: number;
  published: boolean;
  status: "ACTIVE" | "INACTIVE";
}

export type MasterGroupType =
  | "ROOM_CATEGORY"
  | "ROOM_TYPE"
  | "COOLING_TYPE"
  | "BED_TYPE"
  | "AMENITY"
  | "MEAL_SLOT"
  | "PROPERTY_TYPE"
  | "ACCOMMODATION_TYPE"
  | "SERVICE_CATEGORY"
  | "STAFF_ROLE"
  | "INVENTORY_CATEGORY"
  | "PAYMENT_MODE"
  | "PAYMENT_CATEGORY"
  | "EXPENSE_CATEGORY";

export interface DynamicMasterOptionDto {
  id: EntityId;
  orgId: EntityId;
  group: MasterGroupType;
  code: string;
  label: string;
  sortOrder: number;
  isActive: boolean;
  metadata?: {
    defaultCapacity?: number;
    icon?: string;
    timeWindow?: string;
  };
}

export interface UserSessionDto {
  userId: EntityId;
  orgId: EntityId;
  orgSlug?: string;
  orgName?: string;
  orgStatus?: OrganizationStatus;
  membershipId?: EntityId;
  propertyScopeMode?: OrgPropertyScopeMode;
  isPlatformSuperAdmin?: boolean;
  displayName: string;
  email: string;
  role: RoleCode;
  permissions: PermissionCode[];
  assignedPropertyIds: EntityId[];
  activePropertyId: EntityId;
  residentId?: EntityId;
  residentReference?: string;
  avatarInitials: string;
}

export type DemoAccountKind = "ORG_MEMBER" | "RESIDENT" | "PLATFORM_ADMIN";

export interface DemoSessionAccountDto {
  accountId: string;
  accountKind: DemoAccountKind;
  portalTarget: "owner" | "resident" | "staff" | "platform";
  userId: EntityId;
  orgId: EntityId;
  orgName: string;
  orgSlug: string;
  membershipId?: EntityId;
  residentId?: EntityId;
  displayName: string;
  email: string;
  role: RoleCode;
  roleLabel: string;
  propertyScopeMode: OrgPropertyScopeMode;
  assignedPropertyIds: EntityId[];
  propertySummary: string;
  isPlatformSuperAdmin: boolean;
  avatarInitials: string;
  isDemoMock: true;
}

export type BedAvailabilityState = "AVAILABLE" | "OCCUPIED" | "HELD" | "BLOCKED";

export type RoomListingStatus = "PUBLISHED" | "DRAFT" | "UNLISTED";

export interface RoomCatalogItemDto {
  id: EntityId;
  orgId: EntityId;
  propertyId: EntityId;
  propertyName: string;
  locality: string;
  roomNo: string;
  floorLabel: string;
  roomCategoryId?: EntityId;
  roomCategoryName?: string;
  roomTypeCode?: string;
  roomTypeLabel?: string;
  occupancyMode?: "PER_BED" | "EXCLUSIVE_ROOM";
  categoryCode: string;
  categoryLabel: string;
  coolingCode: string;
  coolingLabel: string;
  monthlyRent: number;
  depositAmount: number;
  currency: CurrencyCode;
  description: string;
  amenityCodes: string[];
  beds: {
    id: EntityId;
    bedCode: string;
    bedTypeLabel: string;
    state: BedAvailabilityState;
  }[];
  availableBedCount: number;
  listingStatus?: RoomListingStatus;
  published: boolean;
}

export interface PublicRoomCatalogItemDto {
  id: EntityId;
  propertyId: EntityId;
  propertyName: string;
  locality: string;
  roomCategoryId?: EntityId;
  roomCategoryName?: string;
  roomTypeCode?: string;
  roomTypeLabel?: string;
  occupancyMode?: "PER_BED" | "EXCLUSIVE_ROOM";
  categoryCode: string;
  categoryLabel: string;
  coolingCode: string;
  coolingLabel: string;
  monthlyRent: number;
  depositAmount: number;
  currency: CurrencyCode;
  description: string;
  amenityCodes: string[];
  totalBeds: number;
  published: true;
}

export interface OwnerRoomBedDto {
  id: EntityId;
  bedCode: string;
  bedLabel: string;
  bedTypeCode: string;
  bedTypeLabel: string;
  state: BedAvailabilityState;
}

export interface OwnerRoomCategoryOptionDto {
  id: EntityId;
  orgId: EntityId;
  propertyId: EntityId;
  slug: string;
  name: string;
  sharingCode: string;
  sharingLabel: string;
  coolingCode: string;
  coolingLabel: string;
  occupancyMode: "PER_BED" | "EXCLUSIVE_ROOM";
  monthlyRent: number;
  securityDeposit?: number;
  billingIntervalLabel: string;
}

export interface OwnerPhysicalRoomDto {
  id: EntityId;
  orgId: EntityId;
  propertyId: EntityId;
  propertyName: string;
  propertyCode: string;
  roomNo: string;
  floorLabel: string;
  roomCategoryId: EntityId;
  roomCategoryName: string;
  roomTypeCode: string;
  roomTypeLabel: string;
  sharingCode: string;
  sharingLabel: string;
  coolingCode: string;
  coolingLabel: string;
  occupancyMode: "PER_BED" | "EXCLUSIVE_ROOM";
  monthlyRent: number;
  categoryReferenceRent: number;
  currency: CurrencyCode;
  listingStatus: RoomListingStatus;
  description: string;
  amenityCodes: string[];
  beds: OwnerRoomBedDto[];
  bedSummary: {
    totalBeds: number;
    availableBeds: number;
    occupiedBeds: number;
    heldBeds: number;
    blockedBeds: number;
  };
  updatedAtIso: string;
  isDemoMock: true;
}

export type OwnerRoomSortOption =
  | "room_asc"
  | "room_desc"
  | "rent_asc"
  | "rent_desc"
  | "available_desc";

export interface OwnerRoomInventoryQueryParams {
  propertyId: EntityId;
  search?: string;
  roomTypeCode?: string;
  sharingCode?: string;
  coolingCode?: string;
  listingStatus?: RoomListingStatus | "ALL";
  sort?: OwnerRoomSortOption;
  page?: number;
  pageSize?: number;
}

export interface OwnerRoomInventorySummaryDto {
  property: PropertySummaryDto;
  totalRooms: number;
  publishedRooms: number;
  draftOrUnlistedRooms: number;
  totalBeds: number;
  availableBeds: number;
  occupiedBeds: number;
  heldBeds: number;
  blockedBeds: number;
}

export interface OwnerRoomInventoryResultDto {
  items: OwnerPhysicalRoomDto[];
  summary: OwnerRoomInventorySummaryDto;
  roomCategories: OwnerRoomCategoryOptionDto[];
}

export interface SaveOwnerPhysicalRoomInput {
  propertyId: EntityId;
  roomId?: EntityId;
  roomNo: string;
  floorLabel?: string;
  roomCategoryId: EntityId;
  roomTypeCode: string;
  sharingCode: string;
  coolingCode: string;
  totalBeds: number;
  monthlyRent: number;
  listingStatus: RoomListingStatus;
  description?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface OccupancyStatsDto {
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  heldBeds: number;
  blockedBeds: number;
  occupancyPercent: number;
}

export interface MonthlyRevenuePointDto {
  month: string;
  billed: number;
  collected: number;
}

export interface DynamicMasterCategorySummaryDto {
  id: EntityId;
  orgId: EntityId;
  code: string;
  name: string;
  description: string;
  configuredCount: number;
  sampleItems: string[];
  isDemo: boolean;
  sortOrder: number;
}

export interface WorkspaceNotificationDto {
  id: EntityId;
  title: string;
  detail: string;
  severity: "info" | "warning" | "danger";
  href: string;
  timestampLabel: string;
  isDemo: boolean;
}

export interface OwnerDashboardSummaryDto {
  property: PropertySummaryDto;
  occupancy: OccupancyStatsDto;
  collectedThisMonth: number;
  outstandingBalance: number;
  collectionPeriodLabel: string;
  openServiceRequests: number;
  lowStockItems: number;
  confirmedArrivalsCount: number;
  revenueTrend: MonthlyRevenuePointDto[];
  attentionItems: {
    id: EntityId;
    title: string;
    detail: string;
    severity: "info" | "warning" | "danger";
    href: string;
  }[];
  notifications: WorkspaceNotificationDto[];
}

export interface ResidentPortalSummaryDto {
  residentName: string;
  propertyName: string;
  roomLabel: string;
  bedLabel: string;
  categoryLabel: string;
  nextDueInvoice: {
    id: EntityId;
    invoiceNo: string;
    periodLabel: string;
    dueDate: ISODateString;
    outstandingAmount: number;
    status: "DUE" | "PAID" | "OVERDUE" | "PART_PAID";
  } | null;
  wifiStatus: "ACTIVE" | "SUSPENDED";
  mealPlanStatus: "ACTIVE" | "PAUSED";
  todayMeals: {
    id: EntityId;
    slotCode: string;
    slotLabel: string;
    timeWindow: string;
    dishSummary: string;
    dietaryNote: string;
    status: "PUBLISHED" | "DRAFT";
  }[];
  recentRequests: {
    id: EntityId;
    title: string;
    category: string;
    createdAt: ISODateString;
    status: "OPEN" | "SCHEDULED" | "IN_PROGRESS" | "RESOLVED";
  }[];
}

export interface StaffPortalSummaryDto {
  staffName: string;
  roleLabel: string;
  propertyName: string;
  shiftLabel: string;
  completedTasks: number;
  totalTasks: number;
  assignments: {
    id: EntityId;
    title: string;
    locationLabel: string;
    taskType: string;
    dueTime: string;
    status: "SCHEDULED" | "IN_PROGRESS" | "COMPLETED";
    checklistTotal: number;
    checklistDone: number;
  }[];
}

// ---------------------------------------------------------------------------
// Owner Booking Management & Inquiry-to-Booking DTOs (Phase 03 / Prompt 15)
// ---------------------------------------------------------------------------

export type OwnerBookingStatus =
  | "INQUIRY"
  | "PENDING"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CHECKED_OUT"
  | "CANCELLED"
  | "REJECTED";

export type BookingPaymentStatus = "UNPAID" | "PART_PAID" | "PAID" | "REFUNDED";

export type BookingInvoiceStatus = "NOT_ISSUED" | "DRAFT" | "DUE" | "PAID";

export interface OwnerPublicInquiryDto {
  id: EntityId;
  inquiryReferenceId: string;
  orgId: EntityId;
  mode: "GENERAL_INQUIRY" | "AVAILABILITY_INQUIRY" | "VISIT_REQUEST";
  modeLabel: string;
  propertyId: EntityId;
  propertySlug: string;
  propertyName: string;
  roomCategoryId: EntityId;
  roomCategoryName: string;
  fullName: string;
  phone: string;
  preferredMoveInDate?: ISODateString;
  notes?: string;
  conversionStatus: "NEW" | "CONVERTED";
  convertedBookingId?: EntityId;
  convertedBookingReference?: string;
  createdAtIso: string;
  isDemoMock: true;
}

export interface BookingActivityEntryDto {
  id: EntityId;
  timestampIso: string;
  actorLabel: string;
  action: string;
  fromStatus?: OwnerBookingStatus;
  toStatus?: OwnerBookingStatus;
  note?: string;
}

export interface OwnerBookingDto {
  id: EntityId;
  bookingReference: string;
  orgId: EntityId;
  propertyId: EntityId;
  propertyName: string;
  propertyCode: string;
  guestName: string;
  guestPhone: string;
  guestEmail?: string;
  roomCategoryId: EntityId;
  roomCategoryName: string;
  occupancyMode: "PER_BED" | "EXCLUSIVE_ROOM";
  sharingLabel: string;
  assignedRoomId?: EntityId;
  assignedRoomNo?: string;
  assignedBedId?: EntityId;
  assignedBedLabel?: string;
  assignedBedCode?: string;
  moveInDate: ISODateString;
  expectedMoveOutDate?: ISODateString;
  pricing: {
    monthlyRent: number;
    securityDeposit: number;
    additionalCharges: number;
    additionalChargesLabel?: string;
    totalPayable: number;
    currency: CurrencyCode;
  };
  bookingStatus: OwnerBookingStatus;
  paymentStatus: BookingPaymentStatus;
  invoiceStatus: BookingInvoiceStatus;
  sourceInquiryId?: EntityId;
  sourceInquiryReference?: string;
  notes?: string;
  activityLog: BookingActivityEntryDto[];
  createdAtIso: string;
  updatedAtIso: string;
  isDemoMock: true;
}

export type OwnerBookingSortOption =
  | "created_desc"
  | "move_in_asc"
  | "move_in_desc"
  | "rent_asc"
  | "rent_desc";

export interface OwnerBookingQueryParams {
  propertyId: EntityId;
  search?: string;
  bookingStatus?: OwnerBookingStatus | "ALL";
  paymentStatus?: BookingPaymentStatus | "ALL";
  roomCategoryId?: string;
  moveInDateFilter?: string;
  sort?: OwnerBookingSortOption;
  page?: number;
  pageSize?: number;
}

export interface OwnerBookingSummaryDto {
  property: PropertySummaryDto;
  totalBookings: number;
  pendingCount: number;
  confirmedCount: number;
  upcomingCheckInsCount: number;
  upcomingCheckOutsCount: number;
  unconvertedInquiriesCount: number;
}

export interface OwnerBookingListResultDto {
  items: OwnerBookingDto[];
  inquiries: OwnerPublicInquiryDto[];
  summary: OwnerBookingSummaryDto;
  roomCategories: OwnerRoomCategoryOptionDto[];
}

export interface CreateOwnerBookingInput {
  propertyId: EntityId;
  sourceInquiryId?: EntityId;
  guestName: string;
  guestPhone: string;
  guestEmail?: string;
  roomCategoryId: EntityId;
  moveInDate: ISODateString;
  expectedMoveOutDate?: ISODateString;
  assignedRoomId?: EntityId;
  assignedBedId?: EntityId;
  monthlyRent: number;
  securityDeposit: number;
  additionalCharges?: number;
  additionalChargesLabel?: string;
  initialStatus?: "PENDING" | "CONFIRMED";
  notes?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface TransitionBookingStatusInput {
  propertyId: EntityId;
  bookingId: EntityId;
  targetStatus: OwnerBookingStatus;
  assignedRoomId?: EntityId;
  assignedBedId?: EntityId;
  note?: string;
  idempotencyKey?: string;
}

export type OwnerResidentStatus =
  | "RESERVED"
  | "ACTIVE"
  | "NOTICE_PERIOD"
  | "MOVED_OUT"
  | "CANCELLED"
  | "INACTIVE";

export type OwnerResidentOrigin = "BOOKING" | "MANUAL";

export interface ResidentEmergencyContactDto {
  name: string;
  phone: string;
  relation?: string;
}

export interface ResidentActivityEntryDto {
  id: string;
  timestampIso: ISODateString;
  actorLabel: string;
  action: string;
  fromStatus?: OwnerResidentStatus;
  toStatus?: OwnerResidentStatus;
  note?: string;
}

export interface OwnerResidentDto {
  id: EntityId;
  residentReference: string;
  orgId: EntityId;
  origin: OwnerResidentOrigin;
  propertyId: EntityId;
  propertyName: string;
  propertyCode: string;
  sourceBookingId?: EntityId;
  sourceBookingReference?: string;
  sourceInquiryReference?: string;
  fullName: string;
  phone: string;
  email?: string;
  dateOfBirth?: ISODateString;
  permanentAddress?: string;
  emergencyContact: ResidentEmergencyContactDto;
  roomCategoryId: EntityId;
  roomCategoryName: string;
  occupancyMode: "PER_BED" | "EXCLUSIVE_ROOM";
  sharingLabel: string;
  assignedRoomId?: EntityId;
  assignedRoomNo?: string;
  assignedBedId?: EntityId;
  assignedBedLabel?: string;
  assignedBedCode?: string;
  moveInDate: ISODateString;
  expectedMoveOutDate?: ISODateString;
  actualMoveOutDate?: ISODateString;
  noticeDate?: ISODateString;
  noticeReason?: string;
  monthlyRent: number;
  securityDeposit?: number;
  residentStatus: OwnerResidentStatus;
  notes?: string;
  activityLog: ResidentActivityEntryDto[];
  createdAtIso: ISODateString;
  updatedAtIso: ISODateString;
  isDemoMock?: boolean;
}

export type OwnerResidentSortOption =
  | "updated_desc"
  | "movein_asc"
  | "movein_desc"
  | "moveout_asc"
  | "name_asc";

export interface OwnerResidentQueryParams {
  propertyId: string;
  search?: string;
  residentStatus?: OwnerResidentStatus | "ALL";
  roomCategoryId?: string;
  moveInFrom?: string;
  moveInTo?: string;
  moveOutFrom?: string;
  moveOutTo?: string;
  sort?: OwnerResidentSortOption;
  page?: number;
  pageSize?: number;
}

export interface OwnerResidentSummaryDto {
  property: PropertySummaryDto;
  totalResidents: number;
  activeCount: number;
  reservedCount: number;
  noticePeriodCount: number;
  upcomingMoveInsCount: number;
  upcomingMoveOutsCount: number;
  inactiveOrMovedOutCount: number;
}

export interface OwnerResidentListResultDto {
  items: OwnerResidentDto[];
  eligibleBookings: OwnerBookingDto[];
  summary: OwnerResidentSummaryDto;
  roomCategories: OwnerRoomCategoryOptionDto[];
}

export interface OnboardResidentFromBookingInput {
  propertyId: EntityId;
  bookingId: EntityId;
  fullName: string;
  phone: string;
  email?: string;
  dateOfBirth?: ISODateString;
  permanentAddress?: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelation?: string;
  expectedMoveOutDate?: ISODateString;
  notes?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface SaveOwnerResidentInput {
  id?: EntityId;
  propertyId: EntityId;
  fullName: string;
  phone: string;
  email?: string;
  dateOfBirth?: ISODateString;
  permanentAddress?: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelation?: string;
  roomCategoryId: EntityId;
  assignedRoomId?: EntityId;
  assignedBedId?: EntityId;
  moveInDate: ISODateString;
  expectedMoveOutDate?: ISODateString;
  monthlyRent: number;
  securityDeposit?: number;
  initialStatus?: "RESERVED" | "ACTIVE";
  notes?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface RecordResidentNoticeInput {
  propertyId: EntityId;
  residentId: EntityId;
  expectedMoveOutDate: ISODateString;
  noticeDate?: ISODateString;
  noticeReason?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface TransitionResidentStatusInput {
  propertyId: EntityId;
  residentId: EntityId;
  targetStatus: OwnerResidentStatus;
  note?: string;
  idempotencyKey?: string;
}

export type OwnerStaffStatus = "ACTIVE" | "ON_LEAVE" | "INACTIVE";

export type OwnerStaffRoleCode =
  | "PROPERTY_MANAGER"
  | "RECEPTIONIST"
  | "HOUSEKEEPING"
  | "MAINTENANCE"
  | "SECURITY"
  | "KITCHEN_STAFF";

export interface StaffActivityEntryDto {
  id: string;
  timestampIso: ISODateString;
  actorLabel: string;
  action: string;
  fromStatus?: OwnerStaffStatus;
  toStatus?: OwnerStaffStatus;
  note?: string;
}

export interface OwnerStaffMemberDto {
  id: EntityId;
  staffReference: string;
  orgId: EntityId;
  propertyId: EntityId;
  propertyName: string;
  propertyCode: string;
  fullName: string;
  phone: string;
  email?: string;
  roleCode: OwnerStaffRoleCode;
  roleLabel: string;
  jobTitle: string;
  responsibilities?: string;
  joiningDate: ISODateString;
  employmentStatus: OwnerStaffStatus;
  activityLog: StaffActivityEntryDto[];
  createdAtIso: ISODateString;
  updatedAtIso: ISODateString;
  isDemoMock?: boolean;
}

export type OwnerStaffSortOption =
  | "name_asc"
  | "name_desc"
  | "joining_desc"
  | "joining_asc"
  | "updated_desc";

export interface OwnerStaffQueryParams {
  propertyId: string;
  search?: string;
  employmentStatus?: OwnerStaffStatus | "ALL";
  roleCode?: OwnerStaffRoleCode | "ALL";
  sort?: OwnerStaffSortOption;
  page?: number;
  pageSize?: number;
}

export interface OwnerStaffSummaryDto {
  property: PropertySummaryDto;
  totalStaff: number;
  activeCount: number;
  onLeaveCount: number;
  inactiveCount: number;
}

export interface OwnerStaffListResultDto {
  items: OwnerStaffMemberDto[];
  summary: OwnerStaffSummaryDto;
  roleOptions: DynamicMasterOptionDto[];
}

export interface SaveOwnerStaffInput {
  id?: EntityId;
  propertyId: EntityId;
  fullName: string;
  phone: string;
  email?: string;
  roleCode: OwnerStaffRoleCode;
  jobTitle: string;
  responsibilities?: string;
  joiningDate: ISODateString;
  employmentStatus?: OwnerStaffStatus;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface TransitionStaffStatusInput {
  propertyId: EntityId;
  staffId: EntityId;
  targetStatus: OwnerStaffStatus;
  note?: string;
  idempotencyKey?: string;
}

export type InventoryStockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

export type InventoryItemStatus = "ACTIVE" | "INACTIVE";

export type InventoryUnitCode =
  | "PIECES"
  | "PACKS"
  | "KILOGRAMS"
  | "LITRES"
  | "BOTTLES"
  | "BOXES";

export type InventoryTransactionType =
  | "OPENING"
  | "STOCK_IN"
  | "STOCK_OUT"
  | "ADJUSTMENT";

export type InventoryStockOutPurpose =
  | "HOUSEKEEPING"
  | "MAINTENANCE"
  | "KITCHEN"
  | "RESIDENT_USE"
  | "GENERAL_OPERATIONS"
  | "OTHER";

export interface OwnerInventoryItemDto {
  id: EntityId;
  sku: string;
  orgId: EntityId;
  name: string;
  categoryCode: string;
  categoryLabel: string;
  description?: string;
  propertyId: EntityId;
  propertyName: string;
  propertyCode: string;
  unitCode: InventoryUnitCode;
  unitLabel: string;
  unitShortLabel: string;
  currentStock: number;
  reorderLevel: number;
  stockStatus: InventoryStockStatus;
  unitCost?: number;
  supplierReference?: string;
  itemStatus: InventoryItemStatus;
  transactionCount: number;
  hasMovements: boolean;
  createdAtIso: ISODateString;
  updatedAtIso: ISODateString;
  isDemoMock?: boolean;
}

export interface OwnerInventoryTransactionDto {
  id: EntityId;
  transactionRef: string;
  orgId: EntityId;
  itemId: EntityId;
  itemSku: string;
  itemName: string;
  propertyId: EntityId;
  unitCode: InventoryUnitCode;
  unitShortLabel: string;
  transactionType: InventoryTransactionType;
  quantityDelta: number;
  previousBalance: number;
  resultingBalance: number;
  transactionDate: ISODateString;
  referenceNo?: string;
  purposeCode?: InventoryStockOutPurpose;
  purposeLabel?: string;
  supplierReference?: string;
  reason?: string;
  notes?: string;
  actorLabel: string;
  createdAtIso: ISODateString;
  isDemoMock?: boolean;
}

export type OwnerInventorySortOption =
  | "name_asc"
  | "name_desc"
  | "stock_asc"
  | "stock_desc"
  | "updated_desc";

export interface OwnerInventoryQueryParams {
  propertyId: string;
  search?: string;
  categoryCode?: string;
  stockStatus?: InventoryStockStatus | "ALL";
  itemStatus?: InventoryItemStatus | "ALL";
  sort?: OwnerInventorySortOption;
  page?: number;
  pageSize?: number;
  txItemId?: string;
  txType?: InventoryTransactionType | "ALL";
  txDateFrom?: string;
  txDateTo?: string;
}

export interface OwnerInventorySummaryDto {
  property: PropertySummaryDto;
  totalItems: number;
  activeItemsCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  totalStockValue: number | null;
  costedItemsCount: number;
}

export interface OwnerInventoryListResultDto {
  items: OwnerInventoryItemDto[];
  lowStockAlerts: OwnerInventoryItemDto[];
  allPropertyItems: OwnerInventoryItemDto[];
  transactions: OwnerInventoryTransactionDto[];
  summary: OwnerInventorySummaryDto;
  categoryOptions: DynamicMasterOptionDto[];
}

export interface SaveOwnerInventoryItemInput {
  id?: EntityId;
  propertyId: EntityId;
  sku?: string;
  name: string;
  categoryCode: string;
  description?: string;
  unitCode: InventoryUnitCode;
  openingStock?: number;
  reorderLevel: number;
  unitCost?: number;
  supplierReference?: string;
  itemStatus?: InventoryItemStatus;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface RecordStockInInput {
  propertyId: EntityId;
  itemId: EntityId;
  quantity: number;
  transactionDate: ISODateString;
  referenceNo?: string;
  supplierReference?: string;
  notes?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface RecordStockOutInput {
  propertyId: EntityId;
  itemId: EntityId;
  quantity: number;
  transactionDate: ISODateString;
  purposeCode: InventoryStockOutPurpose;
  referenceNo?: string;
  notes?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface RecordStockAdjustmentInput {
  propertyId: EntityId;
  itemId: EntityId;
  correctedQuantity: number;
  transactionDate: ISODateString;
  reason: string;
  notes?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export type FinanceReportingPeriod =
  | "THIS_MONTH"
  | "LAST_MONTH"
  | "LAST_3_MONTHS"
  | "THIS_YEAR"
  | "CUSTOM";

export type OwnerPaymentCategoryCode =
  | "RENT"
  | "SECURITY_DEPOSIT"
  | "MAINTENANCE_CHARGE"
  | "OTHER";

export type OwnerPaymentModeCode =
  | "UPI"
  | "BANK_TRANSFER"
  | "CARD"
  | "CASH"
  | "CHEQUE";

export type OwnerExpenseStatus = "PAID" | "PENDING";

export type ObligationDueStatus = "NOT_SET" | "UPCOMING" | "OVERDUE" | "SETTLED";

export interface OwnerPaymentRecordDto {
  id: EntityId;
  paymentReference: string;
  orgId: EntityId;
  propertyId: EntityId;
  propertyName: string;
  propertyCode: string;
  bookingId?: EntityId;
  bookingReference?: string;
  residentId?: EntityId;
  payerName: string;
  categoryCode: OwnerPaymentCategoryCode;
  categoryLabel: string;
  amount: number;
  paymentDate: ISODateString;
  paymentModeCode: OwnerPaymentModeCode;
  paymentModeLabel: string;
  externalReference?: string;
  notes?: string;
  recordedBy: string;
  recordedStatus: "RECORDED";
  createdAtIso: ISODateString;
  isDemoMock?: boolean;
}

export interface OwnerExpenseRecordDto {
  id: EntityId;
  expenseReference: string;
  orgId: EntityId;
  propertyId: EntityId;
  propertyName: string;
  propertyCode: string;
  categoryCode: string;
  categoryLabel: string;
  description: string;
  amount: number;
  expenseDate: ISODateString;
  paymentModeCode?: OwnerPaymentModeCode;
  paymentModeLabel?: string;
  supplierOrPayee?: string;
  referenceNo?: string;
  notes?: string;
  expenseStatus: OwnerExpenseStatus;
  createdAtIso: ISODateString;
  updatedAtIso: ISODateString;
  isDemoMock?: boolean;
}

export interface OwnerRentObligationDto {
  bookingId: EntityId;
  bookingReference: string;
  orgId: EntityId;
  propertyId: EntityId;
  propertyName: string;
  guestName: string;
  roomCategoryName: string;
  assignedRoomLabel?: string;
  bookingStatus: OwnerBookingStatus;
  moveInDate: ISODateString;
  dueDate?: ISODateString;
  dueStatus: ObligationDueStatus;
  payableAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  paymentStatus: BookingPaymentStatus;
  linkedPaymentCount: number;
  linkedPayments: OwnerPaymentRecordDto[];
}

export interface MonthlyFinancePointDto {
  monthKey: string;
  monthLabel: string;
  income: number;
  expenses: number;
  netBalance: number;
}

export interface FinanceCategoryTotalDto {
  categoryCode: string;
  categoryLabel: string;
  totalAmount: number;
  recordCount: number;
}

export type OwnerPaymentSortOption =
  | "date_desc"
  | "date_asc"
  | "amount_desc"
  | "amount_asc";

export type OwnerExpenseSortOption =
  | "date_desc"
  | "date_asc"
  | "amount_desc"
  | "amount_asc";

export type OwnerObligationSortOption =
  | "outstanding_desc"
  | "outstanding_asc"
  | "movein_asc";

export interface OwnerFinanceQueryParams {
  propertyId: string;
  period?: FinanceReportingPeriod;
  customDateFrom?: string;
  customDateTo?: string;
  // Payment filters
  paymentSearch?: string;
  paymentCategory?: OwnerPaymentCategoryCode | "ALL";
  paymentMode?: OwnerPaymentModeCode | "ALL";
  paymentDateFrom?: string;
  paymentDateTo?: string;
  paymentSort?: OwnerPaymentSortOption;
  paymentPage?: number;
  // Obligation filters
  obligationSearch?: string;
  obligationStatus?: BookingPaymentStatus | "ALL";
  obligationDueStatus?: ObligationDueStatus | "ALL";
  obligationSort?: OwnerObligationSortOption;
  // Expense filters
  expenseSearch?: string;
  expenseCategory?: string;
  expenseStatus?: OwnerExpenseStatus | "ALL";
  expenseDateFrom?: string;
  expenseDateTo?: string;
  expenseSort?: OwnerExpenseSortOption;
  expensePage?: number;
  pageSize?: number;
}

export interface OwnerFinanceSummaryDto {
  property: PropertySummaryDto;
  period: {
    key: FinanceReportingPeriod;
    label: string;
    fromDate: ISODateString;
    toDate: ISODateString;
  };
  totalIncomeCollected: number;
  totalExpensesPaid: number;
  pendingExpensesTotal: number;
  pendingExpensesCount: number;
  netOperatingBalance: number;
  outstandingRentTotal: number;
  unpaidObligationsCount: number;
  partialObligationsCount: number;
  overdueObligationsCount: number;
}

export interface OwnerFinanceResultDto {
  summary: OwnerFinanceSummaryDto;
  payments: OwnerPaymentRecordDto[];
  allPropertyBookingsForPayment: OwnerBookingDto[];
  obligations: OwnerRentObligationDto[];
  expenses: OwnerExpenseRecordDto[];
  recentPayments: OwnerPaymentRecordDto[];
  recentExpenses: OwnerExpenseRecordDto[];
  attentionObligations: OwnerRentObligationDto[];
  monthlySeries: MonthlyFinancePointDto[];
  incomeByCategory: FinanceCategoryTotalDto[];
  expensesByCategory: FinanceCategoryTotalDto[];
  paymentCategories: DynamicMasterOptionDto[];
  paymentModes: DynamicMasterOptionDto[];
  expenseCategories: DynamicMasterOptionDto[];
  paymentPagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  expensePagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface RecordOwnerPaymentInput {
  propertyId: EntityId;
  bookingId?: EntityId;
  payerName: string;
  categoryCode: OwnerPaymentCategoryCode;
  amount: number;
  paymentDate: ISODateString;
  paymentModeCode: OwnerPaymentModeCode;
  externalReference?: string;
  notes?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface SaveOwnerExpenseInput {
  id?: EntityId;
  propertyId: EntityId;
  categoryCode: string;
  description: string;
  amount: number;
  expenseDate: ISODateString;
  expenseStatus: OwnerExpenseStatus;
  paymentModeCode?: OwnerPaymentModeCode;
  supplierOrPayee?: string;
  referenceNo?: string;
  notes?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export type ServiceRequestPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type ServiceRequestStatus =
  | "NEW"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "ON_HOLD"
  | "RESOLVED"
  | "CLOSED"
  | "CANCELLED";

export type ServiceRequestActivityType =
  | "CREATED"
  | "ASSIGNMENT"
  | "STATUS_CHANGE"
  | "PRIORITY_CHANGE"
  | "WORK_NOTE"
  | "RESOLUTION"
  | "REOPENED";

export interface ServiceRequestActivityEntryDto {
  id: string;
  requestId: EntityId;
  entryType: ServiceRequestActivityType;
  action: string;
  fromStatus?: ServiceRequestStatus;
  toStatus?: ServiceRequestStatus;
  assignedStaffId?: EntityId;
  assignedStaffReference?: string;
  assignedStaffName?: string;
  noteText?: string;
  timestampIso: ISODateString;
  actorLabel: string;
  authorKind?: "RESIDENT" | "STAFF" | "OWNER" | "SYSTEM";
  authorResidentId?: EntityId;
  visibility?: "RESIDENT_VISIBLE" | "INTERNAL_ONLY";
}

export interface OwnerServiceRequestDto {
  id: EntityId;
  requestReference: string;
  orgId: EntityId;
  propertyId: EntityId;
  propertyName: string;
  propertyCode: string;
  title: string;
  description: string;
  categoryCode: string;
  categoryLabel: string;
  priority: ServiceRequestPriority;
  status: ServiceRequestStatus;
  residentId?: EntityId;
  residentReference?: string;
  residentName?: string;
  roomId?: EntityId;
  roomNo?: string;
  assignedStaffId?: EntityId;
  assignedStaffReference?: string;
  assignedStaffName?: string;
  assignedStaffRoleLabel?: string;
  reportedDate: ISODateString;
  reportedAtIso: ISODateString;
  targetResolutionDate?: ISODateString;
  isOverdue: boolean;
  resolvedAtIso?: ISODateString;
  resolutionNotes?: string;
  createdBy: string;
  createdByKind?: "RESIDENT" | "STAFF" | "OWNER";
  createdByResidentId?: EntityId;
  updatedBy: string;
  createdAtIso: ISODateString;
  updatedAtIso: ISODateString;
  activityLog: ServiceRequestActivityEntryDto[];
  isDemoMock?: boolean;
}

export type OwnerServiceRequestSortOption =
  | "reported_desc"
  | "reported_asc"
  | "priority_desc"
  | "target_asc"
  | "updated_desc";

export interface OwnerServiceRequestQueryParams {
  propertyId: string;
  search?: string;
  status?: ServiceRequestStatus | "ALL";
  priority?: ServiceRequestPriority | "ALL";
  categoryCode?: string;
  assignedStaffId?: string;
  reportedDateFrom?: string;
  reportedDateTo?: string;
  sort?: OwnerServiceRequestSortOption;
  page?: number;
  pageSize?: number;
}

export interface OwnerServiceRequestSummaryDto {
  property: PropertySummaryDto;
  totalRequests: number;
  newCount: number;
  inProgressCount: number;
  onHoldCount: number;
  resolvedCount: number;
  highUrgentCount: number;
  overdueCount: number;
}

export interface ServiceRequestResidentOptionDto {
  id: EntityId;
  residentReference: string;
  fullName: string;
  assignedRoomId?: EntityId;
  assignedRoomNo?: string;
  residentStatus: OwnerResidentStatus;
}

export interface ServiceRequestRoomOptionDto {
  id: EntityId;
  roomNo: string;
  floorLabel: string;
}

export interface ServiceRequestStaffOptionDto {
  id: EntityId;
  staffReference: string;
  fullName: string;
  roleLabel: string;
  jobTitle: string;
}

export interface OwnerServiceRequestListResultDto {
  items: OwnerServiceRequestDto[];
  summary: OwnerServiceRequestSummaryDto;
  categoryOptions: DynamicMasterOptionDto[];
  residentOptions: ServiceRequestResidentOptionDto[];
  roomOptions: ServiceRequestRoomOptionDto[];
  eligibleStaffOptions: ServiceRequestStaffOptionDto[];
  filterStaffOptions: ServiceRequestStaffOptionDto[];
}

export interface CreateOwnerServiceRequestInput {
  propertyId: EntityId;
  title: string;
  description: string;
  categoryCode: string;
  priority: ServiceRequestPriority;
  residentId?: EntityId;
  roomId?: EntityId;
  assignedStaffId?: EntityId;
  targetResolutionDate?: ISODateString;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface AssignServiceRequestStaffInput {
  propertyId: EntityId;
  requestId: EntityId;
  staffId: EntityId;
  note?: string;
  idempotencyKey?: string;
}

export interface UpdateServiceRequestPriorityInput {
  propertyId: EntityId;
  requestId: EntityId;
  priority: ServiceRequestPriority;
  note?: string;
  idempotencyKey?: string;
}

export interface TransitionServiceRequestStatusInput {
  propertyId: EntityId;
  requestId: EntityId;
  targetStatus: ServiceRequestStatus;
  resolutionNotes?: string;
  note?: string;
  idempotencyKey?: string;
}

export interface AddServiceRequestWorkNoteInput {
  propertyId: EntityId;
  requestId: EntityId;
  noteText: string;
  idempotencyKey?: string;
}

// ---------------------------------------------------------------------------
// Owner Meals, Meal Plans, Subscriptions & Attendance DTOs (Phase 03 / Prompt 21)
// ---------------------------------------------------------------------------

export type MealPublishStatus = "DRAFT" | "PUBLISHED";

export type MealSlotCode = "BREAKFAST" | "LUNCH" | "SNACKS" | "DINNER";

export type MealDietType = "VEG" | "NON_VEG" | "VEG_AND_NON_VEG";

export type MealDayCode = "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT" | "SUN";

export type OwnerMealPlanBillingInterval = "MONTHLY" | "WEEKLY";

export type OwnerMealPlanStatus = "ACTIVE" | "INACTIVE";

export type MealSubscriptionStatus =
  | "ACTIVE"
  | "PAUSED"
  | "CANCELLED"
  | "EXPIRED";

export type MealAttendanceStatus = "PRESENT" | "SKIPPED" | "GUEST_MEAL";

export interface OwnerPropertyMealConfigDto {
  orgId: EntityId;
  propertyId: EntityId;
  mealsServiceEnabled: boolean;
  mealPolicyNote: string;
  updatedAtIso: ISODateString;
  updatedBy: string;
  isDemoMock?: boolean;
}

export interface OwnerMealScheduleEntryDto {
  id: EntityId;
  scheduleReference: string;
  orgId: EntityId;
  propertyId: EntityId;
  propertyName: string;
  propertyCode: string;
  scheduleDate: ISODateString;
  dayCode: MealDayCode;
  dayLabel: string;
  slotCode: MealSlotCode;
  slotLabel: string;
  timeWindow: string;
  mealName: string;
  description: string;
  dietType: MealDietType;
  dietLabel: string;
  publishStatus: MealPublishStatus;
  createdAtIso: ISODateString;
  updatedAtIso: ISODateString;
  isDemoMock?: boolean;
}

export interface OwnerMealPlanDto {
  id: EntityId;
  planReference: string;
  orgId: EntityId;
  propertyId: EntityId;
  propertyName: string;
  propertyCode: string;
  name: string;
  description: string;
  includedSlots: MealSlotCode[];
  dietType: MealDietType;
  monthlyPrice: number;
  billingInterval: OwnerMealPlanBillingInterval;
  status: OwnerMealPlanStatus;
  createdAtIso: ISODateString;
  updatedAtIso: ISODateString;
  isDemoMock?: boolean;
}

export interface MealSubscriptionActivityDto {
  id: string;
  action: string;
  fromStatus?: MealSubscriptionStatus;
  toStatus?: MealSubscriptionStatus;
  note?: string;
  timestampIso: ISODateString;
  actorLabel: string;
}

export interface OwnerMealSubscriptionDto {
  id: EntityId;
  subscriptionReference: string;
  orgId: EntityId;
  propertyId: EntityId;
  propertyName: string;
  residentId: EntityId;
  residentReference: string;
  residentName: string;
  assignedRoomNo?: string;
  mealPlanId: EntityId;
  mealPlanReference: string;
  mealPlanName: string;
  planPrice: number;
  billingInterval: OwnerMealPlanBillingInterval;
  startDate: ISODateString;
  endDate?: ISODateString;
  status: MealSubscriptionStatus;
  notes?: string;
  activityLog: MealSubscriptionActivityDto[];
  createdAtIso: ISODateString;
  updatedAtIso: ISODateString;
  isDemoMock?: boolean;
}

export interface OwnerMealAttendanceDto {
  id: EntityId;
  attendanceReference: string;
  orgId: EntityId;
  propertyId: EntityId;
  attendanceDate: ISODateString;
  slotCode: MealSlotCode;
  slotLabel: string;
  residentId: EntityId;
  residentReference: string;
  residentName: string;
  assignedRoomNo?: string;
  subscriptionId?: EntityId;
  status: MealAttendanceStatus;
  notes?: string;
  recordedAtIso: ISODateString;
  recordedBy: string;
  isDemoMock?: boolean;
}

export interface MealResidentOptionDto {
  id: EntityId;
  residentReference: string;
  fullName: string;
  assignedRoomNo?: string;
  residentStatus: OwnerResidentStatus;
}

export interface OwnerMealsSummaryDto {
  property: PropertySummaryDto;
  mealsServiceEnabled: boolean;
  activePlansCount: number;
  totalPlansCount: number;
  activeSubscriptionsCount: number;
  pausedSubscriptionsCount: number;
  todayScheduledMealsCount: number;
  todayPublishedMealsCount: number;
  todayAttendanceLoggedCount: number;
  todayAttendancePresentCount: number;
}

export interface OwnerMealsQueryParams {
  propertyId: string;
  scheduleSearch?: string;
  scheduleDate?: string;
  scheduleSlot?: MealSlotCode | "ALL";
  scheduleStatus?: MealPublishStatus | "ALL";
  subscriptionSearch?: string;
  subscriptionStatus?: MealSubscriptionStatus | "ALL";
  attendanceDate?: string;
  attendanceSlot?: MealSlotCode | "ALL";
}

export interface OwnerMealsWorkspaceResultDto {
  config: OwnerPropertyMealConfigDto;
  summary: OwnerMealsSummaryDto;
  slotOptions: DynamicMasterOptionDto[];
  schedules: OwnerMealScheduleEntryDto[];
  plans: OwnerMealPlanDto[];
  subscriptions: OwnerMealSubscriptionDto[];
  attendance: OwnerMealAttendanceDto[];
  eligibleResidents: MealResidentOptionDto[];
  attendanceResidents: MealResidentOptionDto[];
}

export interface UpdatePropertyMealConfigInput {
  propertyId: EntityId;
  mealsServiceEnabled: boolean;
  mealPolicyNote: string;
  idempotencyKey?: string;
}

export interface SaveMealScheduleEntryInput {
  propertyId: EntityId;
  scheduleId?: EntityId;
  scheduleDate: ISODateString;
  slotCode: MealSlotCode;
  mealName: string;
  description: string;
  dietType: MealDietType;
  publishStatus: MealPublishStatus;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface SaveOwnerMealPlanInput {
  propertyId: EntityId;
  planId?: EntityId;
  name: string;
  description: string;
  includedSlots: MealSlotCode[];
  dietType: MealDietType;
  monthlyPrice: number;
  billingInterval: OwnerMealPlanBillingInterval;
  status: OwnerMealPlanStatus;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface CreateOwnerMealSubscriptionInput {
  propertyId: EntityId;
  residentId: EntityId;
  mealPlanId: EntityId;
  startDate: ISODateString;
  endDate?: ISODateString;
  notes?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface TransitionMealSubscriptionInput {
  propertyId: EntityId;
  subscriptionId: EntityId;
  targetStatus?: MealSubscriptionStatus;
  newMealPlanId?: EntityId;
  endDate?: ISODateString;
  note?: string;
  idempotencyKey?: string;
}

export interface RecordMealAttendanceInput {
  propertyId: EntityId;
  attendanceDate: ISODateString;
  slotCode: MealSlotCode;
  residentId: EntityId;
  status: MealAttendanceStatus;
  notes?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

// ---------------------------------------------------------------------------
// Owner Reports & Analytics DTOs (Phase 03 / Prompt 22)
// ---------------------------------------------------------------------------

export type ReportPeriodKey =
  | "TODAY"
  | "LAST_7_DAYS"
  | "LAST_30_DAYS"
  | "THIS_MONTH"
  | "PREVIOUS_MONTH"
  | "CUSTOM";

export type ReportCategoryKey =
  | "OCCUPANCY"
  | "BOOKINGS_RESIDENTS"
  | "INCOME_EXPENSES"
  | "INVENTORY"
  | "SERVICES"
  | "MEALS";

export interface OwnerReportsQueryParams {
  propertyId: string;
  period?: ReportPeriodKey;
  customDateFrom?: string;
  customDateTo?: string;
}

export interface ExportOwnerReportCsvInput extends OwnerReportsQueryParams {
  category: ReportCategoryKey;
  bookingsSubTab?: "bookings" | "residents";
  financeSubTab?: "payments" | "expenses";
}

export interface ReportCsvExportResultDto {
  filename: string;
  csvContent: string;
  rowCount: number;
}

export interface RoomCategoryOccupancyPointDto {
  categoryName: string;
  totalRooms: number;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  heldBeds: number;
  blockedBeds: number;
  occupancyPercent: number;
}

export interface ReportRoomOccupancyRowDto {
  id: EntityId;
  roomNo: string;
  floorLabel: string;
  roomCategoryName: string;
  sharingLabel: string;
  coolingLabel: string;
  listingStatus: RoomListingStatus;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  heldBeds: number;
  blockedBeds: number;
  occupancyPercent: number;
  monthlyRent: number;
}

export interface OwnerOccupancyReportDto {
  scopeLabel: string;
  snapshotNote: string;
  isRestricted?: boolean;
  restrictedReason?: string;
  totalRooms: number;
  publishedRooms: number;
  draftOrUnlistedRooms: number;
  totalBedCapacity: number;
  occupiedBeds: number;
  availableBeds: number;
  heldBeds: number;
  blockedBeds: number;
  occupancyPercent: number;
  byRoomCategory: RoomCategoryOccupancyPointDto[];
  roomRows: ReportRoomOccupancyRowDto[];
}

export interface ReportStatusCountDto {
  code: string;
  label: string;
  count: number;
}

export interface ReportBookingTrendPointDto {
  date: ISODateString;
  label: string;
  bookingsCreated: number;
  inquiriesCreated: number;
}

export interface ReportResidentCategoryPointDto {
  categoryName: string;
  activeCount: number;
  reservedCount: number;
  noticeCount: number;
  totalOperational: number;
}

export interface ReportBookingRowDto {
  id: EntityId;
  bookingReference: string;
  guestName: string;
  roomCategoryName: string;
  moveInDate: ISODateString;
  expectedMoveOutDate?: ISODateString;
  bookingStatus: OwnerBookingStatus;
  paymentStatus: BookingPaymentStatus;
  monthlyRent: number;
  createdDate: ISODateString;
}

export interface ReportResidentRowDto {
  id: EntityId;
  residentReference: string;
  fullName: string;
  origin: "BOOKING" | "MANUAL";
  roomCategoryName: string;
  assignedRoomNo?: string;
  moveInDate: ISODateString;
  expectedMoveOutDate?: ISODateString;
  residentStatus: OwnerResidentStatus;
  sourceBookingReference?: string;
}

export interface OwnerBookingsResidentsReportDto {
  bookingsScopeLabel: string;
  residentsSnapshotNote: string;
  isRestricted?: boolean;
  restrictedReason?: string;
  bookingsRestricted?: boolean;
  residentsRestricted?: boolean;
  totalBookingsInPeriod: number;
  confirmedBookingsInPeriod: number;
  checkInsInPeriod: number;
  checkOutsInPeriod: number;
  cancelledOrRejectedInPeriod: number;
  inquiriesInPeriod: number;
  convertedInquiriesInPeriod: number;
  totalUniqueResidents: number;
  activeResidents: number;
  reservedResidents: number;
  noticePeriodResidents: number;
  movedOutResidents: number;
  moveInsInPeriod: number;
  statusDistribution: ReportStatusCountDto[];
  bookingsTrendByDate: ReportBookingTrendPointDto[];
  residentsByCategory: ReportResidentCategoryPointDto[];
  bookingRows: ReportBookingRowDto[];
  residentRows: ReportResidentRowDto[];
}

export interface ReportPaymentModePointDto {
  modeCode: string;
  modeLabel: string;
  totalAmount: number;
  count: number;
}

export interface ReportPaymentRowDto {
  id: EntityId;
  paymentReference: string;
  bookingReference?: string;
  payerName: string;
  categoryLabel: string;
  paymentModeLabel: string;
  amount: number;
  paymentDate: ISODateString;
  recordedStatus: "RECORDED";
}

export interface ReportExpenseRowDto {
  id: EntityId;
  expenseReference: string;
  categoryLabel: string;
  description: string;
  amount: number;
  expenseDate: ISODateString;
  paymentModeLabel?: string;
  expenseStatus: OwnerExpenseStatus;
}

export interface OwnerIncomeExpenseReportDto {
  scopeLabel: string;
  depositNotice: string;
  isRestricted?: boolean;
  restrictedReason?: string;
  totalIncomeCollected: number;
  rentCollected: number;
  depositCollected: number;
  otherIncomeCollected: number;
  totalExpensesPaid: number;
  pendingExpensesTotal: number;
  pendingExpensesCount: number;
  netOperatingBalance: number;
  outstandingRentTotal: number;
  unpaidObligationsCount: number;
  monthlySeries: MonthlyFinancePointDto[];
  collectionsByMode: ReportPaymentModePointDto[];
  incomeByCategory: FinanceCategoryTotalDto[];
  expensesByCategory: FinanceCategoryTotalDto[];
  paymentRows: ReportPaymentRowDto[];
  expenseRows: ReportExpenseRowDto[];
}

export interface ReportInventoryCategoryPointDto {
  categoryCode: string;
  categoryLabel: string;
  itemCount: number;
  totalQuantityUnits: number;
  lowOrOutCount: number;
}

export interface ReportInventoryReconciliationRowDto {
  id: EntityId;
  sku: string;
  name: string;
  categoryLabel: string;
  unitLabel: string;
  currentStock: number;
  ledgerSum: number;
  isReconciled: boolean;
  reorderLevel: number;
  stockStatus: InventoryStockStatus;
  unitCost?: number;
}

export interface ReportInventoryMovementRowDto {
  id: EntityId;
  transactionRef: string;
  itemId: EntityId;
  itemSku: string;
  itemName: string;
  unitShortLabel: string;
  transactionType: InventoryTransactionType;
  quantityDelta: number;
  previousBalance: number;
  resultingBalance: number;
  transactionDate: ISODateString;
  purposeLabel?: string;
  supplierReference?: string;
}

export interface OwnerInventoryReportDto {
  stockSnapshotNote: string;
  movementsScopeLabel: string;
  isRestricted?: boolean;
  restrictedReason?: string;
  hasCostAccess?: boolean;
  totalItems: number;
  activeItemsCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  reconciledItemsCount: number;
  mismatchedItemsCount: number;
  costedStockValue: number | null;
  periodMovementsCount: number;
  stockInUnitsInPeriod: number;
  stockOutUnitsInPeriod: number;
  adjustmentNetInPeriod: number;
  stockByCategory: ReportInventoryCategoryPointDto[];
  reconciliationRows: ReportInventoryReconciliationRowDto[];
  movementRows: ReportInventoryMovementRowDto[];
}

export interface ReportServiceCategoryPointDto {
  categoryCode: string;
  categoryLabel: string;
  total: number;
  unresolved: number;
}

export interface ReportServiceRowDto {
  id: EntityId;
  requestReference: string;
  title: string;
  categoryLabel: string;
  priority: ServiceRequestPriority;
  status: ServiceRequestStatus;
  reportedDate: ISODateString;
  targetResolutionDate?: ISODateString;
  isOverdue: boolean;
  roomNo?: string;
  residentName?: string;
  assignedStaffName?: string;
}

export interface OwnerServicesReportDto {
  scopeLabel: string;
  isRestricted?: boolean;
  restrictedReason?: string;
  totalRequestsInPeriod: number;
  newCount: number;
  assignedCount: number;
  inProgressCount: number;
  onHoldCount: number;
  resolvedCount: number;
  closedAndCancelledCount: number;
  highUrgentUnresolvedCount: number;
  overdueUnresolvedCount: number;
  byCategory: ReportServiceCategoryPointDto[];
  byStatus: ReportStatusCountDto[];
  requestRows: ReportServiceRowDto[];
}

export interface ReportMealSlotAttendancePointDto {
  slotCode: MealSlotCode;
  slotLabel: string;
  presentCount: number;
  skippedCount: number;
  guestMealCount: number;
  totalLogged: number;
}

export interface ReportMealAttendanceTrendPointDto {
  date: ISODateString;
  label: string;
  present: number;
  skipped: number;
  guestMeal: number;
}

export interface ReportMealAttendanceRowDto {
  id: EntityId;
  attendanceReference: string;
  attendanceDate: ISODateString;
  slotCode: MealSlotCode;
  slotLabel: string;
  residentReference: string;
  residentName: string;
  assignedRoomNo?: string;
  status: MealAttendanceStatus;
  isSubscribed: boolean;
}

export interface OwnerMealsReportDto {
  scopeLabel: string;
  isRestricted?: boolean;
  restrictedReason?: string;
  mealsServiceEnabled: boolean;
  activePlansCount: number;
  activeSubscriptionsCount: number;
  pausedSubscriptionsCount: number;
  scheduledMealsInPeriod: number;
  publishedMealsInPeriod: number;
  draftMealsInPeriod: number;
  attendanceTotalInPeriod: number;
  presentCountInPeriod: number;
  skippedCountInPeriod: number;
  guestMealCountInPeriod: number;
  attendanceBySlot: ReportMealSlotAttendancePointDto[];
  attendanceTrendByDate: ReportMealAttendanceTrendPointDto[];
  attendanceRows: ReportMealAttendanceRowDto[];
}

export interface OwnerReportsWorkspaceDto {
  property: PropertySummaryDto;
  period: {
    key: ReportPeriodKey;
    label: string;
    fromDate: ISODateString;
    toDate: ISODateString;
  };
  generatedAtIso: ISODateString;
  occupancy: OwnerOccupancyReportDto;
  bookingsResidents: OwnerBookingsResidentsReportDto;
  incomeExpenses: OwnerIncomeExpenseReportDto;
  inventory: OwnerInventoryReportDto;
  services: OwnerServicesReportDto;
  meals: OwnerMealsReportDto;
}

// ---------------------------------------------------------------------------
// Owner Settings & Configuration Management DTOs (Phase 03 / Prompt 23)
// ---------------------------------------------------------------------------

export type SettingsCategoryKey =
  | "PROPERTY"
  | "GENERAL"
  | "OPERATIONAL"
  | "MASTERS"
  | "NOTIFICATIONS"
  | "ACCOUNT";

export type SettingsScopeType = "PROPERTY" | "GLOBAL" | "PREFERENCES";

export type SettingsDateFormatPreference =
  | "DD MMM YYYY"
  | "YYYY-MM-DD"
  | "DD/MM/YYYY";

export type SettingsCurrencyFormatPreference = "INR_SYMBOL" | "INR_CODE";

export interface OwnerPropertySettingsDto {
  propertyId: EntityId;
  propertyCode: string;
  slug: string;
  orgId: EntityId;
  name: string;
  propertyTypeCode: string;
  accommodationType: "LADIES" | "GENTS" | "CO_LIVING";
  locality: string;
  city: string;
  addressLine: string;
  contactPhone: string;
  contactEmail: string;
  shortDescription: string;
  operatingStatus: "ACTIVE" | "INACTIVE";
  published: boolean;
  updatedAtIso: ISODateString;
  updatedBy: string;
  isDemoMock?: boolean;
}

export interface OwnerGeneralPreferencesDto {
  orgId: EntityId;
  defaultReportPeriod: Exclude<ReportPeriodKey, "CUSTOM">;
  dateFormat: SettingsDateFormatPreference;
  currencyDisplay: SettingsCurrencyFormatPreference;
  defaultTablePageSize: 4 | 5 | 10;
  compactTables: boolean;
  showDemoBadges: boolean;
  updatedAtIso: ISODateString;
  updatedBy: string;
  isDemoMock?: boolean;
}

export interface OwnerOperationalSettingsDto {
  orgId: EntityId;
  propertyId: EntityId;
  mealsServiceEnabled: boolean;
  mealPolicyNote: string;
  defaultBillingDay: number;
  defaultNoticePeriodDays: 15 | 30 | 45 | 60;
  requireNoticeBeforeCheckout: boolean;
  allowPublicVisitRequests: boolean;
  serviceRequestSlaDays: number;
  updatedAtIso: ISODateString;
  updatedBy: string;
  isDemoMock?: boolean;
}

export interface OwnerNotificationPreferencesDto {
  orgId: EntityId;
  bookingAlerts: boolean;
  paymentAlerts: boolean;
  serviceRequestAlerts: boolean;
  lowStockAlerts: boolean;
  mealAlerts: boolean;
  deliveryModeLabel: string;
  updatedAtIso: ISODateString;
  updatedBy: string;
  isDemoMock?: boolean;
}

export interface OwnerDynamicMasterRecordDto extends DynamicMasterOptionDto {
  referenceCount: number;
  referenceSummary: string;
  isSeedDefault: boolean;
}

export interface OwnerSettingsAuditEntryDto {
  id: string;
  orgId: EntityId;
  scope: SettingsScopeType;
  propertyId?: EntityId;
  propertyCode?: string;
  categoryLabel: string;
  settingChanged: string;
  previousValue: string;
  newValue: string;
  reason?: string;
  timestampIso: ISODateString;
  actorLabel: string;
  isDemoMock?: boolean;
}

export interface OwnerSettingsWorkspaceDto {
  property: PropertySummaryDto;
  canManagePropertySettings?: boolean;
  canManageOrgSettings?: boolean;
  propertySettingsRestrictedReason?: string;
  orgSettingsRestrictedReason?: string;
  propertySettings?: OwnerPropertySettingsDto;
  generalPreferences?: OwnerGeneralPreferencesDto;
  operationalSettings?: OwnerOperationalSettingsDto;
  notificationPreferences?: OwnerNotificationPreferencesDto;
  masterCategories: DynamicMasterCategorySummaryDto[];
  masters: OwnerDynamicMasterRecordDto[];
  auditHistory: OwnerSettingsAuditEntryDto[];
}

export interface SaveOwnerPropertySettingsInput {
  propertyId: EntityId;
  name: string;
  propertyTypeCode: string;
  accommodationType: "LADIES" | "GENTS" | "CO_LIVING";
  locality: string;
  city: string;
  addressLine: string;
  contactPhone: string;
  contactEmail: string;
  shortDescription: string;
  operatingStatus: "ACTIVE" | "INACTIVE";
  published: boolean;
  reason?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface SaveOwnerGeneralPreferencesInput {
  defaultReportPeriod: Exclude<ReportPeriodKey, "CUSTOM">;
  dateFormat: SettingsDateFormatPreference;
  currencyDisplay: SettingsCurrencyFormatPreference;
  defaultTablePageSize: 4 | 5 | 10;
  compactTables: boolean;
  showDemoBadges: boolean;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface SaveOwnerOperationalSettingsInput {
  propertyId: EntityId;
  mealsServiceEnabled: boolean;
  mealPolicyNote: string;
  defaultBillingDay: number;
  defaultNoticePeriodDays: 15 | 30 | 45 | 60;
  requireNoticeBeforeCheckout: boolean;
  allowPublicVisitRequests: boolean;
  serviceRequestSlaDays: number;
  reason?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface SaveOwnerNotificationPreferencesInput {
  bookingAlerts: boolean;
  paymentAlerts: boolean;
  serviceRequestAlerts: boolean;
  lowStockAlerts: boolean;
  mealAlerts: boolean;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface SaveDynamicMasterOptionInput {
  masterId?: EntityId;
  group: MasterGroupType;
  code: string;
  label: string;
  sortOrder: number;
  isActive: boolean;
  reason?: string;
  simulateFailure?: boolean;
  idempotencyKey?: string;
}

export interface DeleteDynamicMasterOptionInput {
  masterId: EntityId;
  reason?: string;
  idempotencyKey?: string;
}

export * from "./public";
export * from "./cms";
export * from "./resident-portal";
