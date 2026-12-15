export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral" | "lilac";

export interface StatusPresentation {
  label: string;
  tone: StatusTone;
}

const STATUS_MAP: Record<string, StatusPresentation> = {
  AVAILABLE: { label: "Available", tone: "success" },
  ACTIVE: { label: "Active", tone: "success" },
  RECORDED: { label: "Recorded", tone: "success" },
  SETTLED: { label: "Settled", tone: "success" },
  UPCOMING: { label: "Upcoming", tone: "info" },
  NOT_SET: { label: "No due date", tone: "neutral" },
  RESERVED: { label: "Reserved", tone: "lilac" },
  NOTICE_PERIOD: { label: "Notice period", tone: "warning" },
  ON_LEAVE: { label: "On leave", tone: "warning" },
  MOVED_OUT: { label: "Moved out", tone: "neutral" },
  PAID: { label: "Paid", tone: "success" },
  NO_LINKED_BOOKING: { label: "No linked booking", tone: "neutral" },
  COMPLETED: { label: "Completed", tone: "success" },
  PROCESSED: { label: "Completed", tone: "success" },
  AWAITING_CHECKOUT: { label: "Awaiting checkout", tone: "warning" },
  CHECKOUT_IN_PROGRESS: { label: "Checkout in progress", tone: "info" },
  AWAITING_ONBOARDING: { label: "Awaiting onboarding", tone: "warning" },
  DOCUMENTS_PENDING: { label: "Documents pending", tone: "warning" },
  PAYMENT_REVIEW: { label: "Payment review", tone: "info" },
  READY_FOR_CHECKIN: { label: "Ready for check-in", tone: "lilac" },
  NOT_SUBMITTED: { label: "Not submitted", tone: "neutral" },
  SUBMITTED: { label: "Submitted", tone: "info" },
  VERIFIED: { label: "Verified", tone: "success" },
  EXPIRED: { label: "Expired", tone: "neutral" },
  BALANCE_DUE: { label: "Balance due", tone: "warning" },
  REFUNDABLE_DEPOSIT: { label: "Refundable deposit", tone: "info" },
  MANUAL_REVIEW_REQUIRED: { label: "Manual review required", tone: "warning" },
  CONFIRMED: { label: "Confirmed", tone: "success" },
  APPROVED: { label: "Approved", tone: "success" },
  PUBLISHED: { label: "Published", tone: "success" },
  RESOLVED: { label: "Resolved", tone: "success" },
  PENDING_OWNER_REVIEW: { label: "Pending review", tone: "warning" },
  WITHDRAWN: { label: "Withdrawn", tone: "neutral" },
  CANCELLED_BY_RESIDENT: { label: "Withdrawn", tone: "neutral" },
  CHECKED_IN: { label: "Checked in", tone: "success" },
  CHECKED_OUT: { label: "Checked out", tone: "neutral" },
  INQUIRY: { label: "Inquiry", tone: "info" },
  CONVERTED: { label: "Converted", tone: "success" },
  NEW: { label: "New inquiry", tone: "info" },
  NEW_REQUEST: { label: "New", tone: "info" },
  ASSIGNED: { label: "Assigned", tone: "lilac" },
  ON_HOLD: { label: "On hold", tone: "warning" },
  CLOSED: { label: "Closed", tone: "neutral" },
  PRIORITY_LOW: { label: "Low", tone: "neutral" },
  PRIORITY_MEDIUM: { label: "Medium", tone: "info" },
  PRIORITY_HIGH: { label: "High", tone: "warning" },
  PRIORITY_URGENT: { label: "Urgent", tone: "danger" },
  OCCUPIED: { label: "Occupied", tone: "lilac" },
  HELD: { label: "Held", tone: "warning" },
  DUE: { label: "Payment due", tone: "warning" },
  UNPAID: { label: "Unpaid", tone: "warning" },
  PART_PAID: { label: "Partially paid", tone: "warning" },
  REFUNDED: { label: "Refunded", tone: "neutral" },
  NOT_ISSUED: { label: "Not issued", tone: "neutral" },
  PENDING: { label: "Pending", tone: "warning" },
  SCHEDULED: { label: "Scheduled", tone: "info" },
  IN_PROGRESS: { label: "In progress", tone: "info" },
  OPEN: { label: "Open", tone: "warning" },
  IN_STOCK: { label: "In stock", tone: "success" },
  LOW_STOCK: { label: "Low stock", tone: "warning" },
  OPENING: { label: "Opening balance", tone: "info" },
  STOCK_IN: { label: "Stock in", tone: "success" },
  STOCK_OUT: { label: "Stock out", tone: "warning" },
  ADJUSTMENT: { label: "Adjustment", tone: "lilac" },
  DRAFT: { label: "Draft", tone: "neutral" },
  UNPUBLISHED: { label: "Unpublished", tone: "warning" },
  UNLISTED: { label: "Unlisted", tone: "neutral" },
  PAUSED: { label: "Paused", tone: "neutral" },
  EXPIRED: { label: "Expired", tone: "neutral" },
  PRESENT: { label: "Present", tone: "success" },
  SKIPPED: { label: "Skipped", tone: "neutral" },
  GUEST_MEAL: { label: "Guest meal", tone: "lilac" },
  DIET_VEG: { label: "Veg", tone: "success" },
  DIET_NON_VEG: { label: "Non-Veg", tone: "warning" },
  DIET_VEG_AND_NON_VEG: { label: "Veg & Non-Veg", tone: "lilac" },
  INACTIVE: { label: "Inactive", tone: "neutral" },
  BLOCKED: { label: "Blocked", tone: "danger" },
  OVERDUE: { label: "Overdue", tone: "danger" },
  CANCELLED: { label: "Cancelled", tone: "danger" },
  REJECTED: { label: "Rejected", tone: "danger" },
  SUSPENDED: { label: "Suspended", tone: "danger" },
  OUT_OF_STOCK: { label: "Out of stock", tone: "danger" },
};

export function getStatusPresentation(status: string): StatusPresentation {
  const normalized = status.trim().toUpperCase().replace(/\s+/g, "_");
  if (STATUS_MAP[normalized]) {
    return STATUS_MAP[normalized];
  }
  const readable = status
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
  return {
    label: readable || "Unknown",
    tone: "neutral",
  };
}
