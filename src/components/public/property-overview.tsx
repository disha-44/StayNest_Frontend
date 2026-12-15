import {
  Building2,
  Car,
  MapPin,
  Shield,
  Shirt,
  Sofa,
  Sparkles,
  Users,
  Utensils,
  Wifi,
  Zap,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  PublicAmenityDto,
  PublicAmenityIconKey,
  PublicPropertyDetailDto,
} from "@/types/entities";

const AMENITY_ICONS: Record<
  PublicAmenityIconKey,
  React.ComponentType<{ className?: string }>
> = {
  wifi: Wifi,
  shirt: Shirt,
  sparkles: Sparkles,
  utensils: Utensils,
  car: Car,
  sofa: Sofa,
  zap: Zap,
  shield: Shield,
};

export interface PropertyOverviewProps {
  property: PublicPropertyDetailDto;
  amenities: PublicAmenityDto[];
}

export function PropertyOverview({ property, amenities }: PropertyOverviewProps) {
  const amenityMap = Object.fromEntries(amenities.map((a) => [a.code, a]));
  const propertyAmenities = property.amenityCodes
    .map((code) => amenityMap[code])
    .filter((item): item is PublicAmenityDto => Boolean(item));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle as="h2" className="text-xl">Property overview</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-sm leading-relaxed text-foreground/90 sm:text-base">
            {property.fullDescription}
          </p>

          <div className="grid gap-3 rounded-[16px] border border-border bg-muted/35 p-4 sm:grid-cols-3">
            <div className="flex items-start gap-2.5">
              <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Property type
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {property.propertyTypeLabel}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Accommodation type
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {property.accommodationTypeLabel}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <span className="block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Location
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {property.locality}, {property.city}
                </span>
              </div>
            </div>
          </div>

          {property.furnishingSummary && (
            <div className="rounded-[14px] border border-border bg-card p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Furnishing details
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-foreground/90">
                {property.furnishingSummary}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle as="h2" className="text-xl">Amenities &amp; facilities</CardTitle>
        </CardHeader>
        <CardContent>
          {propertyAmenities.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Amenity list will be updated by the property team.
            </p>
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {propertyAmenities.map((amenity) => {
                const Icon = AMENITY_ICONS[amenity.iconKey];
                return (
                  <div
                    key={amenity.id}
                    className="flex items-start gap-3 rounded-[14px] border border-border bg-muted/30 p-3.5"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-secondary text-primary">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-foreground">{amenity.label}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        {amenity.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
