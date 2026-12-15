import {
  Car,
  Shield,
  Shirt,
  Sofa,
  Sparkles,
  Utensils,
  Wifi,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { PublicAmenityDto, PublicAmenityIconKey } from "@/types/entities";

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

export interface AmenitiesSectionProps {
  amenities: PublicAmenityDto[];
}

export function AmenitiesSection({ amenities }: AmenitiesSectionProps) {
  return (
    <section aria-labelledby="amenities-heading" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">
            INCLUDED &amp; CONFIGURABLE AMENITIES
          </p>
          <h2
            id="amenities-heading"
            className="mt-1.5 text-2xl font-extrabold text-foreground sm:text-3xl"
          >
            Everyday essentials, thoughtfully organized
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
            Amenities are configured dynamically per property and room category.
          </p>
        </div>

        <Badge variant="lilac" className="staynest-money">
          {amenities.length} configurable amenities
        </Badge>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {amenities.map((amenity) => {
          const Icon = AMENITY_ICONS[amenity.iconKey];
          return (
            <Card key={amenity.id} className="flex items-start gap-3.5 p-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-secondary text-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {amenity.category}
                </p>
                <h3 className="mt-0.5 text-base font-bold text-foreground">
                  {amenity.label}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {amenity.description}
                </p>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
