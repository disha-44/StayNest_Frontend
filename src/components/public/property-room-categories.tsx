import Link from "next/link";
import { ArrowRight, BedDouble, Bath, Snowflake, Sofa } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatWholeMoney } from "@/lib/utils/format";
import { buildRoomCategoryUrl } from "@/lib/validations/public-search";
import type { PublicAmenityDto, PublicPropertyRoomCategoryDto } from "@/types/entities";

export interface PropertyRoomCategoriesProps {
  propertySlug: string;
  roomCategories: PublicPropertyRoomCategoryDto[];
  amenities: PublicAmenityDto[];
  moveInDate?: string;
  title?: string;
  subtitle?: string;
}

export function PropertyRoomCategories({
  propertySlug,
  roomCategories,
  amenities,
  moveInDate,
  title = "Room & sharing options",
  subtitle = "Configured room categories for this property. Live bed availability is confirmed during inquiry and not inferred from catalog listings.",
}: PropertyRoomCategoriesProps) {
  const amenityMap = Object.fromEntries(amenities.map((a) => [a.code, a]));

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2" className="text-xl">{title}</CardTitle>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </CardHeader>

      <CardContent>
        {roomCategories.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Room configuration details are available upon inquiry.
          </p>
        ) : (
          <div
            className={
              roomCategories.length >= 3
                ? "grid gap-4 md:grid-cols-2 xl:grid-cols-3"
                : roomCategories.length === 2
                  ? "grid gap-4 md:grid-cols-2"
                  : "grid gap-4"
            }
          >
            {roomCategories.map((room) => {
              const isExclusive = room.occupancyMode === "EXCLUSIVE_ROOM";
              return (
                <div
                  key={room.id}
                  className="flex flex-col justify-between gap-4 rounded-[16px] border border-border bg-muted/25 p-5"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-foreground sm:text-lg">
                        {room.name}
                      </h3>
                      <Badge variant={isExclusive ? "lilac" : "neutral"}>
                        {isExclusive ? "Exclusive room" : "Per bed"}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-medium text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <BedDouble className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        {room.sharingLabel} sharing
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Snowflake className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                        {room.coolingLabel}
                      </span>
                      {room.bathroomType && (
                        <span className="inline-flex items-center gap-1">
                          <Bath className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                          {room.bathroomType}
                        </span>
                      )}
                    </div>

                    {room.furnishingDetails && (
                      <p className="flex items-start gap-2 text-xs leading-relaxed text-foreground/85 sm:text-sm">
                        <Sofa className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        <span>{room.furnishingDetails}</span>
                      </p>
                    )}

                    {room.includedAmenityCodes.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {room.includedAmenityCodes.map((code) => (
                          <span
                            key={code}
                            className="rounded-md border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground"
                          >
                            {amenityMap[code]?.label ?? code}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-3 border-t border-border/80 pt-3.5">
                    <div className="flex flex-wrap items-end justify-between gap-2">
                      <div>
                        <div className="staynest-money text-xl font-extrabold text-foreground sm:text-2xl">
                          {formatWholeMoney(room.monthlyRent)}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {room.billingIntervalLabel} ·{" "}
                          {isExclusive ? "entire room" : "per bed"}
                        </p>
                      </div>

                      <p className="staynest-money text-xs font-medium text-muted-foreground">
                        {room.securityDeposit !== undefined
                          ? `Deposit: ${formatWholeMoney(room.securityDeposit)}`
                          : "Deposit: Confirmed on inquiry"}
                      </p>
                    </div>

                    <Button variant="outline" size="sm" asChild className="w-full">
                      <Link href={buildRoomCategoryUrl(propertySlug, room.slug, moveInDate)}>
                        View Room Details
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
