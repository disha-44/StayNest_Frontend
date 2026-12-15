import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatWholeMoney } from "@/lib/utils/format";
import { buildPropertyDetailUrl } from "@/lib/validations/public-search";
import type { PublicAmenityDto, PublicFeaturedPropertyDto } from "@/types/entities";

export interface PublicPropertyCardProps {
  property: PublicFeaturedPropertyDto;
  amenityMap: Record<string, PublicAmenityDto>;
  moveInDate?: string;
}

export function PublicPropertyCard({
  property,
  amenityMap,
  moveInDate,
}: PublicPropertyCardProps) {
  const visibleAmenities = property.amenityCodes.slice(0, 3);
  const extraCount = Math.max(0, property.amenityCodes.length - visibleAmenities.length);

  return (
    <Card className="flex h-full flex-col overflow-hidden transition-shadow duration-[var(--duration-control)] hover:staynest-shadow-raised">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
        <Image
          src={property.coverImage.src}
          alt={property.coverImage.alt}
          width={property.coverImage.width}
          height={property.coverImage.height}
          unoptimized={!property.coverImage.src.startsWith("/images/")}
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
          className="h-full w-full object-cover"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge variant="lilac" className="bg-card/95 text-primary shadow-xs">
            {property.propertyTypeLabel}
          </Badge>
          <Badge variant="lime" className="shadow-xs">
            {property.accommodationTypeLabel}
          </Badge>
        </div>
      </div>

      <CardContent className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div className="space-y-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
              <span className="truncate">
                {property.locality}, {property.city}
              </span>
            </div>
            <h3 className="mt-1.5 text-lg font-bold text-foreground">{property.name}</h3>
            <p className="mt-0.5 text-xs font-medium text-muted-foreground">
              {property.accommodationTypeLabel} · {property.propertyTypeLabel}
            </p>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
              {property.shortSummary}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {property.sharingOptions.map((sh) => (
              <Badge key={sh.code} variant="neutral">
                {sh.label}
              </Badge>
            ))}
            {property.coolingOptions.map((cool) => (
              <Badge key={cool.code} variant="info">
                {cool.label}
              </Badge>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {visibleAmenities.map((code) => (
              <span
                key={code}
                className="rounded-md bg-muted px-2 py-1 text-[11px] font-medium text-muted-foreground"
              >
                {amenityMap[code]?.label ?? code}
              </span>
            ))}
            {extraCount > 0 && (
              <span className="rounded-md bg-muted px-2 py-1 text-[11px] font-medium text-muted-foreground">
                +{extraCount} more
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3 border-t border-border pt-4">
          <div className="min-w-0">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Starting from
            </span>
            <div className="flex flex-wrap items-baseline gap-x-1">
              <span className="staynest-money text-xl font-extrabold text-foreground sm:text-2xl">
                {formatWholeMoney(property.startingMonthlyRent)}
              </span>
              <span className="whitespace-nowrap text-xs text-muted-foreground">
                {property.sharingOptions.length === 1 && property.sharingOptions[0]?.code === "SINGLE"
                  ? "/ room / month"
                  : "/ bed / month"}
              </span>
            </div>
          </div>

          <Button variant="secondary" size="sm" asChild>
            <Link href={buildPropertyDetailUrl(property.slug, moveInDate)}>
              View Details
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
