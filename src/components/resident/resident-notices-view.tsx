"use client";

import * as React from "react";
import { BellOff, Building2, Mail, MapPin, Phone, ShieldCheck, Utensils } from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  residentPortalService,
  type ResidentNoticesWorkspaceDto,
} from "@/modules/residents";

export function ResidentNoticesView() {
  const [data, setData] = React.useState<ResidentNoticesWorkspaceDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);

  const loadNotices = React.useCallback(async () => {
    const res = await residentPortalService.getNoticesWorkspace();
    if (!res.success) {
      setErrorMessage(res.error.message);
      setRequestId(res.requestId);
      setIsLoading(false);
      return;
    }
    setErrorMessage(null);
    setData(res.data);
    setRequestId(res.requestId);
    setIsLoading(false);
  }, []);

  React.useEffect(() => {
    let active = true;
    async function init() {
      const res = await residentPortalService.getNoticesWorkspace();
      if (!active) return;
      if (!res.success) {
        setErrorMessage(res.error.message);
        setRequestId(res.requestId);
        setIsLoading(false);
        return;
      }
      setErrorMessage(null);
      setData(res.data);
      setRequestId(res.requestId);
      setIsLoading(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  if (isLoading && !data) {
    return (
      <div className="space-y-4">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (errorMessage || !data) {
    return (
      <ErrorState
        message={errorMessage ?? "Unable to load residence notices and property info."}
        requestId={requestId}
        onRetry={() => void loadNotices()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
          Residence Guide · {data.property.name}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          Notices &amp; Property Information
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Published house guidelines, facilities, meal policy notes, and residence desk contacts.
        </p>
      </div>

      {/* Announcements (Honest empty state — no announcement CMS exists yet) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Property Announcements</CardTitle>
        </CardHeader>
        <CardContent>
          {data.announcements.length === 0 ? (
            <EmptyState
              icon={<BellOff className="h-5 w-5 text-muted-foreground" />}
              title="No new property announcements"
              description="Direct broadcast notices from your property owner will appear here when residence announcements are enabled."
            />
          ) : (
            <div className="space-y-2.5">
              {data.announcements.map((item) => (
                <div key={item.id} className="rounded-[12px] border border-border p-3.5">
                  <p className="font-semibold text-foreground">{item.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{item.summary}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* House Rules & Highlights */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-primary" />
              House Rules &amp; Conduct Guidelines
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {[
              { label: "Visitor Policy", value: data.houseRules.visitorPolicy },
              { label: "Entry & Gate Timing", value: data.houseRules.entryTiming },
              { label: "Food & Dining", value: data.houseRules.foodPolicy },
              { label: "Smoking Policy", value: data.houseRules.smokingPolicy },
              { label: "Notice & Cancellation", value: data.houseRules.cancellationPolicy },
            ]
              .filter((r) => r.value)
              .map((rule) => (
                <div
                  key={rule.label}
                  className="rounded-[12px] border border-border bg-muted/20 p-3"
                >
                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    {rule.label}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-foreground">{rule.value}</p>
                </div>
              ))}

            {data.customRuleHighlights.map((hl) => (
              <div
                key={hl.id}
                className="rounded-[12px] border border-primary/20 bg-primary/5 p-3"
              >
                <p className="text-xs font-bold text-primary">{hl.title}</p>
                <p className="mt-1 text-xs text-foreground">{hl.summary}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Meals, Facilities & Property Contact */}
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Utensils className="h-4 w-4 text-primary" />
                Dining &amp; Included Facilities
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-[12px] border border-border bg-muted/25 p-3 text-xs">
                <p className="font-semibold text-foreground">
                  Meal Service Status: {data.mealsServiceEnabled ? "Active" : "Currently Inactive"}
                </p>
                <p className="mt-1 text-muted-foreground">{data.mealPolicyNote}</p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Available Facilities
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {data.facilities.map((am) => (
                    <Badge key={am.code} variant="lilac">
                      {am.label}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Building2 className="h-4 w-4 text-primary" />
                Property Desk Contact
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm">
              <p className="flex items-start gap-2 text-xs text-muted-foreground">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                <span>{data.property.publicAddressNote}</span>
              </p>
              <p className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <Phone className="h-3.5 w-3.5 text-primary" />
                <span>{data.property.contactPhone}</span>
              </p>
              {data.property.contactEmail && (
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Mail className="h-3.5 w-3.5 text-primary" />
                  <span>{data.property.contactEmail}</span>
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
