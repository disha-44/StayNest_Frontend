import {
  ALLOWED_BOOKING_TRANSITIONS,
  createOwnerBookingSchema,
  getAllowedBookingTransitions,
  type CreateOwnerBookingValues,
} from "@/lib/validations/booking";
import { publicInquirySchema, type PublicInquiryValues } from "@/lib/validations/common";
import { bookingService } from "@/mock/services/portal-services";
import type {
  BookingActivityEntryDto,
  BookingInvoiceStatus,
  BookingPaymentStatus,
  CreateOwnerBookingInput,
  OwnerBookingDto,
  OwnerBookingListResultDto,
  OwnerBookingQueryParams,
  OwnerBookingSortOption,
  OwnerBookingStatus,
  OwnerBookingSummaryDto,
  OwnerPublicInquiryDto,
  TransitionBookingStatusInput,
} from "@/types/entities";

export type BookingStatus =
  | OwnerBookingStatus
  | "DRAFT"
  | "HELD"
  | "PAYMENT_PENDING"
  | "EXPIRED"
  | "NO_SHOW"
  | "REFUND_REVIEW";

export {
  bookingService,
  createOwnerBookingSchema,
  publicInquirySchema,
  ALLOWED_BOOKING_TRANSITIONS,
  getAllowedBookingTransitions,
};

export type {
  PublicInquiryValues,
  CreateOwnerBookingValues,
  OwnerBookingStatus,
  BookingPaymentStatus,
  BookingInvoiceStatus,
  OwnerPublicInquiryDto,
  BookingActivityEntryDto,
  OwnerBookingDto,
  OwnerBookingSortOption,
  OwnerBookingQueryParams,
  OwnerBookingSummaryDto,
  OwnerBookingListResultDto,
  CreateOwnerBookingInput,
  TransitionBookingStatusInput,
};

export const BOOKINGS_MODULE = {
  key: "bookings",
  label: "Bookings & Reservations",
  permissions: ["booking.create"] as const,
} as const;
