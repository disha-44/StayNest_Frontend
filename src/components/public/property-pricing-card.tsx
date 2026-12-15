"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Calendar, CalendarCheck, Check, Info, Send } from "lucide-react";
import type { InquiryActionMode } from "@/components/public/property-inquiry-dialog";

const PropertyInquiryDialog = dynamic(
  () =>
    import("@/components/public/property-inquiry-dialog").then(
      (mod) => mod.PropertyInquiryDialog,
    ),
  { ssr: false, loading: () => null },
);
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateLabel, formatWholeMoney } from "@/lib/utils/format";
import type { PublicPropertyDetailDto } from "@/types/entities";

export interface PropertyPricingCardProps {
  property: PublicPropertyDetailDto;
  moveInDate?: string;
}

export function PropertyPricingCard({ property, moveInDate }: PropertyPricingCardProps) {
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [dialogMode, setDialogMode] =
    React.useState<InquiryActionMode>("GENERAL_INQUIRY");

  const openAction = (mode: InquiryActionMode) => {
    setDialogMode(mode);
    setDialogOpen(true);
  };

  const { pricingBreakdown } = property;

  return (
    <aside aria-label="Pricing summary and inquiry actions" className="lg:sticky lg:top-24">
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border bg-muted/35 pb-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-primary">
            PRICING SUMMARY
          </p>
          <CardTitle as="h2" className="mt-1 flex items-baseline gap-1.5">
            <span className="staynest-money text-3xl font-extrabold text-foreground">
              {formatWholeMoney(pricingBreakdown.startingRent)}
            </span>
            <span className="text-xs font-medium text-muted-foreground">
              / {pricingBreakdown.billingIntervalLabel.toLowerCase().replace(/^monthly/, "month")}
            </span>
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            {pricingBreakdown.occupancyModeLabel}
          </p>
        </CardHeader>

        <CardContent className="space-y-5 p-5">
          <div className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
              <span className="text-muted-foreground">Billing interval</span>
              <strong className="text-foreground">
                {pricingBreakdown.billingIntervalLabel}
              </strong>
            </div>

            <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
              <span className="text-muted-foreground">Security deposit</span>
              <strong className="staynest-money text-right text-foreground">
                {pricingBreakdown.securityDeposit !== undefined
                  ? formatWholeMoney(pricingBreakdown.securityDeposit)
                  : "Confirmed per room plan"}
              </strong>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Accommodation type</span>
              <strong className="text-foreground">{property.accommodationTypeLabel}</strong>
            </div>

            {moveInDate && (
              <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <Calendar className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Preferred move-in
                </span>
                <strong className="text-right text-primary">
                  {formatDateLabel(moveInDate)}
                </strong>
              </div>
            )}
          </div>

          {pricingBreakdown.includedServices &&
            pricingBreakdown.includedServices.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Included services
                </h3>
                <ul className="space-y-1.5 text-xs text-foreground/90">
                  {pricingBreakdown.includedServices.map((service) => (
                    <li key={service} className="flex items-start gap-2">
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success"
                        aria-hidden="true"
                      />
                      <span>{service}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

          {pricingBreakdown.additionalCharges &&
            pricingBreakdown.additionalCharges.length > 0 && (
              <div className="space-y-2 rounded-[12px] border border-border bg-muted/35 p-3.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Additional charges
                </h3>
                <ul className="space-y-1.5 text-xs text-muted-foreground">
                  {pricingBreakdown.additionalCharges.map((charge) => (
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
              size="lg"
              className="w-full"
              onClick={() => openAction("GENERAL_INQUIRY")}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Send Inquiry
            </Button>

            <Button
              variant="secondary"
              size="lg"
              className="w-full"
              onClick={() => openAction("AVAILABILITY_INQUIRY")}
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
              Inquire About Availability
            </Button>

            <Button
              variant="outline"
              size="lg"
              className="w-full"
              onClick={() => openAction("VISIT_REQUEST")}
            >
              <CalendarCheck className="h-4 w-4" aria-hidden="true" />
              Request a Visit
            </Button>
          </div>

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            No payment is collected here. Final room availability and rate terms are
            verified by the property team on inquiry.
          </p>
        </CardContent>
      </Card>

      <PropertyInquiryDialog
        key={`${dialogMode}-${moveInDate ?? "none"}`}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        mode={dialogMode}
        propertyId={property.id}
        propertySlug={property.slug}
        propertyName={property.name}
        roomCategories={property.roomCategories}
        initialMoveInDate={moveInDate}
      />
    </aside>
  );
}
