import { Ban, Clock, FileCheck2, Users, Utensils } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PublicPropertyHouseRulesDto } from "@/types/entities";

export interface PropertyPoliciesProps {
  rules: PublicPropertyHouseRulesDto;
}

export function PropertyPolicies({ rules }: PropertyPoliciesProps) {
  const rows = [
    rules.visitorPolicy && {
      key: "visitor",
      label: "Visitor policy",
      value: rules.visitorPolicy,
      icon: Users,
    },
    rules.entryTiming && {
      key: "entry",
      label: "Entry timing",
      value: rules.entryTiming,
      icon: Clock,
    },
    rules.foodPolicy && {
      key: "food",
      label: "Food policy",
      value: rules.foodPolicy,
      icon: Utensils,
    },
    rules.smokingPolicy && {
      key: "smoking",
      label: "Smoking policy",
      value: rules.smokingPolicy,
      icon: Ban,
    },
    rules.cancellationPolicy && {
      key: "cancellation",
      label: "Notice & cancellation policy",
      value: rules.cancellationPolicy,
      icon: FileCheck2,
    },
  ].filter(Boolean) as {
    key: string;
    label: string;
    value: string;
    icon: React.ComponentType<{ className?: string }>;
  }[];

  if (rows.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2" className="text-xl">House rules &amp; policies</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((row) => {
            const Icon = row.icon;
            return (
              <div
                key={row.key}
                className="flex items-start gap-3 rounded-[14px] border border-border bg-muted/25 p-4"
              >
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-secondary text-primary">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-foreground">{row.label}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {row.value}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
