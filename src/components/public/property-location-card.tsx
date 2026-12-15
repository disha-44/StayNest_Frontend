import { MapPin, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface PropertyLocationCardProps {
  propertyName: string;
  locality: string;
  city: string;
  publicAddressNote: string;
}

export function PropertyLocationCard({
  propertyName,
  locality,
  city,
  publicAddressNote,
}: PropertyLocationCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2" className="text-xl">Location &amp; neighborhood</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-start gap-3 rounded-[16px] border border-border bg-muted/35 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-secondary text-primary">
            <MapPin className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">
              {propertyName} · {locality}, {city}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">{publicAddressNote}</p>
          </div>
        </div>

        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            For resident privacy, exact room numbers, occupant rosters, and internal entry
            credentials are never displayed publicly.
          </span>
        </p>
      </CardContent>
    </Card>
  );
}
