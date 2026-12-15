"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BedDouble,
  Building2,
  Calendar,
  CreditCard,
  ShieldAlert,
  Utensils,
  Wallet,
  Wrench,
} from "lucide-react";
import { useResidentPortal } from "@/app/(resident)/portal/resident-context";
import { EmptyState } from "@/components/feedback/empty-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateLabel, formatMoney, formatWholeMoney } from "@/lib/utils/format";

export function ResidentDashboardView() {
  const { dashboard, isLoading, errorMessage, refreshResidentContext } =
    useResidentPortal();

  if (isLoading && !dashboard) {
    return (
      <div className="space-y-5">
        <CardSkeleton />
        <div className="grid gap-5 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <CardSkeleton />
      </div>
    );
  }

  if (errorMessage || !dashboard) {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-6 w-6 text-warning" />}
        title="Resident session unavailable"
        description={
          errorMessage ??
          "Sign in with a verified demo resident account to view your stay details, payment ledger, meals, and requests."
        }
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Button variant="primary" asChild>
              <Link href="/login">Go to Demo Sign In</Link>
            </Button>
            <Button variant="outline" onClick={() => void refreshResidentContext()}>
              Retry
            </Button>
          </div>
        }
      />
    );
  }

  const { resident, property, stay, billing, meals, serviceRequests } = dashboard;
  const isSettled = billing.hasLinkedBooking && billing.outstandingAmount === 0;

  return (
    <div className="space-y-6">
      {/* Warm Welcome Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            {property.name} · {resident.residentReference}
          </p>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Welcome back, {resident.firstName}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your stay summary, linked payments, dining schedule, and support requests in one place.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={resident.residentStatus} />
          <Badge variant="lilac">{property.accommodationTypeLabel}</Badge>
        </div>
      </div>

      {/* Hero Rent Summary + Your Stay Summary */}
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <section className="staynest-hero flex flex-col justify-between p-6 sm:p-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.13em] text-brand-lime">
                ACCOUNT BALANCE OVERVIEW
              </span>
              {billing.hasLinkedBooking ? (
                <StatusBadge status={billing.paymentStatus} />
              ) : (
                <Badge variant="neutral" className="bg-white/15 text-white border-white/25">
                  Manual / Walk-in Ledger
                </Badge>
              )}
            </div>

            <h2 className="mt-3 staynest-money text-4xl font-extrabold text-white sm:text-5xl">
              {billing.hasLinkedBooking
                ? formatMoney(billing.outstandingAmount)
                : formatWholeMoney(stay.monthlyRent)}
            </h2>

            <p className="mt-2 text-sm text-white/85">
              {billing.hasLinkedBooking ? (
                isSettled ? (
                  `Linked booking ${billing.linkedBookingReference ?? ""} settled (${formatWholeMoney(billing.totalPaid)} recorded).`
                ) : billing.nextPaymentDueDate ? (
                  `Due from ${formatDateLabel(billing.nextPaymentDueDate)} · Linked booking ${billing.linkedBookingReference ?? ""}`
                ) : (
                  `Remaining balance on booking ${billing.linkedBookingReference ?? ""}`
                )
              ) : (
                `Monthly tariff ${formatWholeMoney(stay.monthlyRent)}/month · No linked online booking ledger on file.`
              )}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button variant="lime" asChild>
              <Link href="/portal/payments">
                View Payment History
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <span className="text-xs text-white/75">
              Monthly Rent: <strong className="text-white">{formatWholeMoney(stay.monthlyRent)}</strong>
            </span>
          </div>
        </section>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Current Room &amp; Stay
              </p>
              <StatusBadge status={resident.residentStatus} />
            </div>
            <CardTitle className="text-xl sm:text-2xl">
              {stay.assignedRoomNo
                ? `${stay.assignedRoomNo}${stay.assignedBedLabel ? ` · ${stay.assignedBedLabel}` : ""}`
                : stay.roomCategoryName}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {stay.roomCategoryName} · {stay.sharingLabel}
            </p>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between border-b border-border py-2">
              <span className="text-muted-foreground">
                {stay.actualCheckInDate ? "Actual check-in date" : "Move-in date"}
              </span>
              <span className="font-semibold text-foreground">
                {formatDateLabel(stay.actualCheckInDate ?? stay.moveInDate)}
              </span>
            </div>
            {stay.onboardingStatusLabel && (
              <div className="flex items-center justify-between border-b border-border py-2">
                <span className="text-muted-foreground">Onboarding status</span>
                <span className="font-semibold text-foreground">
                  {stay.onboardingStatusLabel}
                </span>
              </div>
            )}
            {stay.expectedMoveOutDate && (
              <div className="flex items-center justify-between border-b border-border py-2">
                <span className="text-muted-foreground">Expected move-out</span>
                <span className="font-semibold text-foreground">
                  {formatDateLabel(stay.expectedMoveOutDate)}
                </span>
              </div>
            )}
            {stay.actualMoveOutDate && (
              <div className="flex items-center justify-between border-b border-border py-2">
                <span className="text-muted-foreground">Actual checkout date</span>
                <span className="font-semibold text-foreground">
                  {formatDateLabel(stay.actualMoveOutDate)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between py-2">
              <span className="text-muted-foreground">Meal subscription</span>
              {meals.mealsServiceEnabled ? (
                meals.activeSubscription ? (
                  <StatusBadge status={meals.activeSubscription.status} />
                ) : (
                  <Badge variant="neutral">Not subscribed</Badge>
                )
              ) : (
                <Badge variant="neutral">Meal service off</Badge>
              )}
            </div>
            <div className="pt-1">
              <Button variant="outline" size="sm" className="w-full" asChild>
                <Link href="/portal/stay">
                  <BedDouble className="h-4 w-4" />
                  View Full Stay Details
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {dashboard.pendingMoveOutRequest && (
        <Card className="border-amber-300 bg-amber-50/70">
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <div className="flex items-center gap-2.5">
              <Calendar className="h-4 w-4 text-amber-700" />
              <span>
                Move-out notice request{" "}
                <strong className="font-mono">
                  {dashboard.pendingMoveOutRequest.requestReference}
                </strong>{" "}
                (target {formatDateLabel(dashboard.pendingMoveOutRequest.expectedMoveOutDate)}) is pending owner review. Your bed remains reserved until check-out.
              </span>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/portal/stay">View Stay</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Quick Self-Service Actions */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-foreground">Quick actions</h2>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              href: "/portal/payments",
              title: "Payment history",
              detail: "View rent & deposit ledger",
              icon: <Wallet className="h-5 w-5" aria-hidden="true" />,
              tone: "bg-secondary text-primary",
            },
            {
              href: "/portal/service-requests?new=1",
              title: "Raise a service request",
              detail: `${serviceRequests.openCount} open request(s)`,
              icon: <Wrench className="h-5 w-5" aria-hidden="true" />,
              tone: "bg-warning-surface text-warning",
            },
            {
              href: "/portal/meals",
              title: "View meal plan",
              detail: meals.activeSubscription
                ? meals.activeSubscription.mealPlanName
                : "Menus & dining plans",
              icon: <Utensils className="h-5 w-5" aria-hidden="true" />,
              tone: "bg-brand-lime/70 text-brand-lime-foreground",
            },
            {
              href: "/portal/stay",
              title: "View stay details",
              detail: stay.assignedRoomNo ?? "Room & rules summary",
              icon: <Building2 className="h-5 w-5" aria-hidden="true" />,
              tone: "bg-success-surface text-success",
            },
          ].map((tile) => (
            <Link
              key={tile.href}
              href={tile.href}
              className="flex min-h-[84px] items-center gap-3.5 rounded-[18px] border border-border bg-card p-4 transition-colors hover:border-primary staynest-shadow-card staynest-focus"
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] ${tile.tone}`}
              >
                {tile.icon}
              </span>
              <span className="min-w-0">
                <strong className="block truncate text-sm font-bold text-foreground">
                  {tile.title}
                </strong>
                <span className="block truncate text-xs text-muted-foreground">
                  {tile.detail}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Open Service Requests + Recent Payments Activity */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base">Open Service Requests</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/portal/service-requests">View all</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {serviceRequests.recentRequests.length === 0 ? (
              <p className="rounded-[12px] border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
                No service requests logged for your room yet.
              </p>
            ) : (
              serviceRequests.recentRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between gap-3 rounded-[14px] border border-border bg-muted/25 px-3.5 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {req.title}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      <span className="font-mono">{req.requestReference}</span> · {req.categoryLabel} ·{" "}
                      {formatDateLabel(req.reportedDate)}
                    </p>
                  </div>
                  <StatusBadge status={req.status} />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base">Recent Payment Activity</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/portal/payments">Full ledger</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {billing.recentPayments.length === 0 ? (
              <p className="rounded-[12px] border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
                No recorded payments found under your resident account yet.
              </p>
            ) : (
              billing.recentPayments.map((pay) => (
                <div
                  key={pay.id}
                  className="flex items-center justify-between gap-3 rounded-[14px] border border-border bg-muted/25 px-3.5 py-3"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <CreditCard className="h-3.5 w-3.5 text-primary" />
                      <span>{pay.categoryLabel}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      <span className="font-mono">{pay.paymentReference}</span> ·{" "}
                      {pay.paymentModeLabel} · {formatDateLabel(pay.paymentDate)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="staynest-money text-sm font-bold text-foreground">
                      {formatWholeMoney(pay.amount)}
                    </p>
                    <StatusBadge status={pay.recordedStatus} showDot={false} />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Published Meal Plan Snapshot */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">Meal Plan &amp; Menu Highlights</CardTitle>
            <p className="text-xs text-muted-foreground">
              {meals.mealsServiceEnabled
                ? meals.activeSubscription
                  ? `Subscribed to ${meals.activeSubscription.mealPlanName} (${meals.activeSubscription.status})`
                  : "Browse published menus and submit a meal plan request."
                : "In-house meal service is currently turned off for your residence."}
            </p>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/portal/meals">Open Meals &amp; Menu</Link>
          </Button>
        </CardHeader>
        {meals.mealsServiceEnabled && meals.todayPublishedMeals.length > 0 && (
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {meals.todayPublishedMeals.map((slot) => (
              <div
                key={slot.id}
                className="rounded-[14px] border border-border bg-muted/20 p-3.5"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  {slot.slotLabel} · {slot.dayLabel}
                </p>
                <p className="mt-1 text-sm font-bold text-foreground">{slot.mealName}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{slot.timeWindow}</p>
              </div>
            ))}
          </CardContent>
        )}
      </Card>
    </div>
  );
}
