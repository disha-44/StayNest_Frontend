"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  CalendarCheck,
  CalendarClock,
  Check,
  ChevronRight,
  Info,
  MapPin,
  SearchX,
  Send,
  ShieldCheck,
  Snowflake,
  Sofa,
} from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton, Skeleton } from "@/components/feedback/skeleton";
import type { InquiryActionMode } from "@/components/public/property-inquiry-dialog";

const PropertyInquiryDialog = dynamic(
  () =>
    import("@/components/public/property-inquiry-dialog").then(
      (mod) => mod.PropertyInquiryDialog,
    ),
  { ssr: false, loading: () => null },
);
import { PropertyRoomCategories } from "@/components/public/property-room-categories";
import { RoomCategoryGallery } from "@/components/public/room-category-gallery";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateLabel, formatWholeMoney } from "@/lib/utils/format";
import {
  buildPropertiesListingContextUrl,
  buildPropertyDetailUrl,
  parseRoomCategoryContext,
} from "@/lib/validations/public-search";
import { publicContentService } from "@/mock/services/public-content.service";
import { publicPropertyService } from "@/mock/services/public-property.service";
import type { PublicAmenityDto, PublicRoomCategoryDetailDto } from "@/types/entities";

export function RoomCategoryDetailView() {
  const params = useParams<{
    slug?: string | string[];
    roomCategorySlug?: string | string[];
  }>();
  const searchParams = useSearchParams();

  const rawSlug = Array.isArray(params?.slug) ? params.slug[0] ?? "" : params?.slug ?? "";
  const rawRoomCategorySlug = Array.isArray(params?.roomCategorySlug)
    ? params.roomCategorySlug[0] ?? ""
    : params?.roomCategorySlug ?? "";

  const parsedContext = React.useMemo(
    () => parseRoomCategoryContext(rawSlug, rawRoomCategorySlug, searchParams),
    [rawSlug, rawRoomCategorySlug, searchParams],
  );

  const [detail, setDetail] = React.useState<PublicRoomCategoryDetailDto | null>(null);
  const [amenities, setAmenities] = React.useState<PublicAmenityDto[]>([]);
  const [notFoundError, setNotFoundError] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = React.useState(true);
  const [refreshTick, setRefreshTick] = React.useState(0);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [dialogMode, setDialogMode] =
    React.useState<InquiryActionMode>("GENERAL_INQUIRY");

  const openInquiry = (mode: InquiryActionMode) => {
    setDialogMode(mode);
    setDialogOpen(true);
  };

  const retryLoad = () => {
    setIsLoading(true);
    setErrorMessage(null);
    setRefreshTick((t) => t + 1);
  };

  React.useEffect(() => {
    let active = true;

    async function loadRoomCategory() {
      if (!parsedContext.isValidRoute) {
        if (!active) return;
        setNotFoundError(true);
        setErrorMessage(null);
        setDetail(null);
        setIsLoading(false);
        return;
      }

      const [roomRes, amenityRes] = await Promise.all([
        publicPropertyService.getRoomCategoryBySlug(
          parsedContext.slug,
          parsedContext.roomCategorySlug,
          { moveInDate: parsedContext.moveInDate },
        ),
        publicContentService.listPublicAmenities(),
      ]);

      if (!active) return;

      if (!roomRes.success) {
        setRequestId(roomRes.requestId);
        if (roomRes.error.status === 404) {
          setNotFoundError(true);
          setErrorMessage(null);
        } else {
          setErrorMessage(roomRes.error.message);
        }
        setIsLoading(false);
        return;
      }

      setNotFoundError(false);
      setErrorMessage(null);
      setDetail(roomRes.data);
      setRequestId(roomRes.requestId);
      if (amenityRes.success) {
        setAmenities(amenityRes.data);
      }
      setIsLoading(false);
    }

    void loadRoomCategory();
    return () => {
      active = false;
    };
  }, [parsedContext, refreshTick]);

  if (isLoading) {
    return (
      <div className="space-y-8" aria-busy="true" aria-label="Loading room category details">
        <Skeleton className="h-24 w-full rounded-[20px]" />
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(340px,1fr)]">
          <Skeleton className="aspect-[16/10] w-full rounded-[20px]" />
          <CardSkeleton />
        </div>
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (errorMessage) {
    return (
      <ErrorState
        message={errorMessage}
        requestId={requestId}
        onRetry={retryLoad}
      />
    );
  }

  if (notFoundError || !detail) {
    const safeParentSlug = parsedContext.slug;
    const parentHref = safeParentSlug
      ? buildPropertyDetailUrl(safeParentSlug, parsedContext.moveInDate)
      : buildPropertiesListingContextUrl(parsedContext.moveInDate);

    return (
      <div className="mx-auto max-w-2xl py-8">
        <EmptyState
          headingAs="h1"
          icon={<SearchX className="h-6 w-6" aria-hidden="true" />}
          title="Room category not found"
          description="We could not find a room option matching this URL. Return to the property page to browse configured room categories."
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              {safeParentSlug && (
                <Button variant="primary" asChild>
                  <Link href={parentHref}>
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Back to Property
                  </Link>
                </Button>
              )}
              <Button variant={safeParentSlug ? "outline" : "primary"} asChild>
                <Link href="/properties">Explore All Properties</Link>
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  const { property, roomCategory, otherRoomCategories, allPropertyRoomCategories } = detail;
  const isExclusive = roomCategory.occupancyMode === "EXCLUSIVE_ROOM";
  const occupancyLabel = isExclusive ? "Exclusive room" : "Per bed";
  const rentUnitText = isExclusive ? "/ month (exclusive room)" : "/ month (per bed)";
  const amenityMap = Object.fromEntries(amenities.map((a) => [a.code, a]));
  const { availability } = roomCategory;
  const parentPropertyHref = buildPropertyDetailUrl(
    property.slug,
    parsedContext.moveInDate,
  );
  const propertiesHref = buildPropertiesListingContextUrl(parsedContext.moveInDate);

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Section A: Breadcrumb & Room Category Heading */}
      <div className="space-y-4 border-b border-border pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground sm:text-sm"
          >
            <Link href="/" className="transition-colors hover:text-primary">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <Link href={propertiesHref} className="transition-colors hover:text-primary">
              Explore PGs
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <Link href={parentPropertyHref} className="transition-colors hover:text-primary">
              {property.name}
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-semibold text-foreground">{roomCategory.name}</span>
          </nav>

          <Link
            href={parentPropertyHref}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary transition-colors hover:underline sm:text-sm"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Property
          </Link>
        </div>

        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="lime">{property.accommodationTypeLabel}</Badge>
              <Badge variant="lilac">{roomCategory.sharingLabel} sharing</Badge>
              <Badge variant="neutral">{roomCategory.coolingLabel}</Badge>
              <Badge variant={isExclusive ? "lilac" : "neutral"}>{occupancyLabel}</Badge>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              {roomCategory.name}
            </h1>
            <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-muted-foreground sm:text-base">
              <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>
                <Link
                  href={parentPropertyHref}
                  className="font-semibold text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
                >
                  {property.name}
                </Link>{" "}
                · {property.locality}, {property.city}
              </span>
            </p>
          </div>

          <div className="rounded-[16px] border border-border bg-card px-5 py-3.5 staynest-shadow-card">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Monthly Rent
            </span>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5">
              <strong className="staynest-money text-2xl font-extrabold text-foreground sm:text-3xl">
                {formatWholeMoney(roomCategory.monthlyRent)}
              </strong>
              <span className="text-xs font-medium text-muted-foreground">{rentUnitText}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Section B: Balanced Two-Column Gallery (~63%) & Pricing/Availability Action Panel (~37%) */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(340px,1fr)] lg:gap-8">
        <div className="min-w-0">
          <RoomCategoryGallery
            key={`${property.slug}-${roomCategory.slug}`}
            propertyName={property.name}
            roomCategoryName={roomCategory.name}
            images={roomCategory.gallery}
          />
        </div>

        <aside
          aria-label="Room category pricing and inquiry panel"
          className="min-w-0 lg:sticky lg:top-24"
        >
          <Card className="overflow-hidden">
            <CardHeader className="border-b border-border bg-muted/35 pb-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-primary">
                ROOM CATEGORY PRICING
              </p>
              <CardTitle as="h2" className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
                <span className="staynest-money text-3xl font-extrabold text-foreground">
                  {formatWholeMoney(roomCategory.monthlyRent)}
                </span>
                <span className="text-xs font-medium text-muted-foreground">{rentUnitText}</span>
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {roomCategory.sharingLabel} sharing · {roomCategory.coolingLabel} · {occupancyLabel}
              </p>
            </CardHeader>

            <CardContent className="space-y-4 pt-4">
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between gap-4 border-b border-border/70 pb-2">
                  <span className="text-muted-foreground">Billing interval</span>
                  <span className="font-semibold text-foreground">
                    {roomCategory.billingIntervalLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 border-b border-border/70 pb-2">
                  <span className="text-muted-foreground">Occupancy mode</span>
                  <span className="font-semibold text-foreground">{occupancyLabel}</span>
                </div>
                <div className="flex items-center justify-between gap-4 border-b border-border/70 pb-2">
                  <span className="text-muted-foreground">Security deposit</span>
                  <span className="staynest-money font-semibold text-foreground">
                    {roomCategory.securityDeposit !== undefined
                      ? formatWholeMoney(roomCategory.securityDeposit)
                      : "Confirmed on inquiry"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Availability status</span>
                  <Badge variant="neutral">{availability.statusLabel}</Badge>
                </div>
                {availability.requestedMoveInDate && (
                  <div className="flex items-center justify-between gap-4 border-t border-border/70 pt-2">
                    <span className="text-muted-foreground">Preferred move-in</span>
                    <span className="font-semibold text-primary">
                      {formatDateLabel(availability.requestedMoveInDate)}
                    </span>
                  </div>
                )}
              </div>

              {roomCategory.includedServices.length > 0 && (
                <div className="space-y-1.5">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Included services
                  </h2>
                  <ul className="space-y-1 text-xs text-foreground/90 sm:text-sm">
                    {roomCategory.includedServices.map((service) => (
                      <li key={service} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                        <span>{service}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {roomCategory.additionalCharges.length > 0 && (
                <div className="space-y-1.5 rounded-[12px] border border-border bg-muted/35 p-3">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Additional charges
                  </h2>
                  <ul className="space-y-1 text-xs text-muted-foreground">
                    {roomCategory.additionalCharges.map((charge) => (
                      <li key={charge} className="flex items-start gap-2">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                        <span>{charge}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid gap-2.5 pt-1">
                <Button
                  variant="primary"
                  size="default"
                  className="w-full"
                  onClick={() => openInquiry("GENERAL_INQUIRY")}
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Send Inquiry
                </Button>

                <Button
                  variant="outline"
                  size="default"
                  className="w-full border-primary/40 text-primary hover:border-primary hover:bg-secondary/60 hover:text-primary-hover"
                  onClick={() => openInquiry("VISIT_REQUEST")}
                >
                  <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                  Request a Visit
                </Button>
              </div>

              <p className="text-[11px] leading-relaxed text-muted-foreground">
                No payment or booking lock is created here. Actual bed or room availability for
                your preferred dates is verified by the property team on inquiry.
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>

      {/* Section C: Full-Width Room Category Specifications, Availability Presentation & Other Rooms */}
      <div className="space-y-6 sm:space-y-8">
        <Card>
          <CardHeader>
            <CardTitle as="h2" className="text-xl">
              Room specifications &amp; furnishings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <p className="text-sm leading-relaxed text-foreground/90 sm:text-base">
              {roomCategory.description}
            </p>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-[14px] border border-border bg-muted/25 p-4">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Sharing type
                </span>
                <p className="mt-1 flex items-center gap-2 text-sm font-bold text-foreground">
                  <BedDouble className="h-4 w-4 text-primary" aria-hidden="true" />
                  {roomCategory.sharingLabel} sharing
                </p>
              </div>

              <div className="rounded-[14px] border border-border bg-muted/25 p-4">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Cooling
                </span>
                <p className="mt-1 flex items-center gap-2 text-sm font-bold text-foreground">
                  <Snowflake className="h-4 w-4 text-primary" aria-hidden="true" />
                  {roomCategory.coolingLabel}
                </p>
              </div>

              <div className="rounded-[14px] border border-border bg-muted/25 p-4">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Occupancy mode
                </span>
                <p className="mt-1 text-sm font-bold text-foreground">{occupancyLabel}</p>
              </div>

              <div className="rounded-[14px] border border-border bg-muted/25 p-4">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Bathroom type
                </span>
                <p className="mt-1 flex items-center gap-2 text-sm font-bold text-foreground">
                  <Bath className="h-4 w-4 text-primary" aria-hidden="true" />
                  {roomCategory.bathroomType ?? "Configured per room plan"}
                </p>
              </div>
            </div>

            {roomCategory.furnishingDetails && (
              <div className="flex items-start gap-3 rounded-[14px] border border-border bg-muted/35 p-4">
                <Sofa className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-bold text-foreground">Furnishing details</h3>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {roomCategory.furnishingDetails}
                  </p>
                </div>
              </div>
            )}

            {roomCategory.includedAmenityCodes.length > 0 && (
              <div>
                <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted-foreground">
                  Room &amp; shared amenities
                </h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {roomCategory.includedAmenityCodes.map((code) => {
                    const amenity = amenityMap[code];
                    return (
                      <div
                        key={code}
                        className="rounded-[14px] border border-border bg-card px-4 py-3"
                      >
                        <p className="text-sm font-semibold text-foreground">
                          {amenity?.label ?? code}
                        </p>
                        {amenity?.description && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {amenity.description}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Availability Presentation Card */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <CardTitle as="h2" className="flex items-center gap-2 text-xl">
                  <CalendarClock className="h-5 w-5 text-primary" aria-hidden="true" />
                  Availability &amp; confirmation policy
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Clear separation between category catalog pricing and live inventory allocation.
                </p>
              </div>
              <Badge variant="lilac">{availability.statusLabel}</Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="flex flex-col justify-between gap-4 rounded-[16px] border border-primary/20 bg-secondary/50 p-5 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <p className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                  Confirmed during inquiry by the property team
                </p>
                <p className="text-xs leading-relaxed text-foreground/85 sm:text-sm">
                  {availability.confirmationNote}
                </p>
                {availability.requestedMoveInDate && (
                  <p className="pt-1 text-xs font-semibold text-primary">
                    Requested move-in context:{" "}
                    {formatDateLabel(availability.requestedMoveInDate)} (pre-filled in inquiry)
                  </p>
                )}
              </div>

              <Button
                variant="primary"
                className="shrink-0"
                onClick={() => openInquiry("AVAILABILITY_INQUIRY")}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                Inquire About Availability
              </Button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              <div className="rounded-[12px] border border-border bg-muted/20 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  1. Move-in date
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {availability.workflowStages.requestedMoveInDateNote}
                </p>
              </div>
              <div className="rounded-[12px] border border-border bg-muted/20 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  2. Availability status
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {availability.workflowStages.availabilityStatusNote}
                </p>
              </div>
              <div className="rounded-[12px] border border-border bg-muted/20 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  3. Reservation hold
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {availability.workflowStages.reservationHoldNote}
                </p>
              </div>
              <div className="rounded-[12px] border border-border bg-muted/20 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  4. Confirmed booking
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {availability.workflowStages.confirmedBookingNote}
                </p>
              </div>
              <div className="rounded-[12px] border border-border bg-muted/20 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  5. Unit allocation
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {availability.workflowStages.residentAllocationNote}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {otherRoomCategories.length > 0 && (
          <PropertyRoomCategories
            propertySlug={property.slug}
            roomCategories={otherRoomCategories}
            amenities={amenities}
            moveInDate={parsedContext.moveInDate}
            title={`Other room categories at ${property.name}`}
            subtitle="Compare alternate sharing or cooling formats configured at this property."
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-border bg-card px-5 py-4 staynest-shadow-card">
          <div>
            <p className="text-sm font-bold text-foreground">
              Want to review house rules, policies, or location details for {property.name}?
            </p>
            <p className="text-xs text-muted-foreground">
              {property.publicAddressNote}
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link href={parentPropertyHref}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to {property.name}
            </Link>
          </Button>
        </div>
      </div>

      <PropertyInquiryDialog
        key={`${dialogMode}-${roomCategory.id}-${parsedContext.moveInDate ?? "none"}`}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        mode={dialogMode}
        propertyId={property.id}
        propertySlug={property.slug}
        propertyName={property.name}
        roomCategories={allPropertyRoomCategories}
        initialRoomCategoryId={roomCategory.id}
        initialMoveInDate={parsedContext.moveInDate}
      />
    </div>
  );
}
