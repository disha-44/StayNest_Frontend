"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, type FieldErrors, useForm } from "react-hook-form";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Info,
  RotateCcw,
  Send,
  ShieldCheck,
  User,
} from "lucide-react";
import { useToast } from "@/components/feedback/toast";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  publicOwnerLeadSchema,
  type PublicOwnerLeadValues,
} from "@/lib/validations/common";
import { publicContentService } from "@/mock/services/public-content.service";
import type {
  PublicListPropertyPageDto,
  PublicOwnerLeadReceiptDto,
} from "@/types/entities";

type SubmissionPhase = "idle" | "submitting" | "success" | "error";

const IN_FLIGHT_OWNER_LEAD_ATTEMPTS = new Set<string>();
const COMPLETED_OWNER_LEAD_ATTEMPTS = new Set<string>();

const OWNER_LEAD_DOM_IDS: Record<keyof PublicOwnerLeadValues, string> = {
  fullName: "owner-name",
  phone: "owner-phone",
  email: "owner-email",
  propertyName: "owner-property-name",
  city: "owner-city",
  locality: "owner-locality",
  propertyType: "owner-property-type",
  accommodationType: "owner-accommodation-type",
  approximateRooms: "owner-rooms",
  notes: "owner-notes",
};

const OWNER_LEAD_FIELD_ORDER: (keyof PublicOwnerLeadValues)[] = [
  "fullName",
  "phone",
  "email",
  "propertyName",
  "city",
  "locality",
  "propertyType",
  "accommodationType",
  "approximateRooms",
  "notes",
];

export interface OwnerLeadFormProps {
  propertyTypeOptions: PublicListPropertyPageDto["propertyTypeOptions"];
  accommodationTypeOptions: PublicListPropertyPageDto["accommodationTypeOptions"];
  privacyNote: string;
}

export function OwnerLeadForm({
  propertyTypeOptions,
  accommodationTypeOptions,
  privacyNote,
}: OwnerLeadFormProps) {
  const { notify } = useToast();
  const instanceId = React.useId();
  const [attemptSeq, setAttemptSeq] = React.useState(0);

  const [phase, setPhase] = React.useState<SubmissionPhase>("idle");
  const [receipt, setReceipt] = React.useState<PublicOwnerLeadReceiptDto | null>(null);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitRequestId, setSubmitRequestId] = React.useState<string | undefined>(
    undefined,
  );

  const {
    control,
    register,
    handleSubmit,
    setError,
    setFocus,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PublicOwnerLeadValues>({
    resolver: zodResolver(publicOwnerLeadSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    shouldFocusError: true,
    defaultValues: {
      fullName: "",
      phone: "",
      email: "",
      propertyName: "",
      city: "",
      locality: "",
      propertyType: "PG",
      accommodationType: "LADIES",
      approximateRooms: "",
      notes: "",
    },
  });

  const focusFirstInvalid = React.useCallback(
    (fieldErrors: FieldErrors<PublicOwnerLeadValues>) => {
      for (const key of OWNER_LEAD_FIELD_ORDER) {
        if (fieldErrors[key]) {
          if (key !== "propertyType" && key !== "accommodationType") {
            setFocus(key);
          }
          const domId = OWNER_LEAD_DOM_IDS[key];
          requestAnimationFrame(() => {
            document.getElementById(domId)?.focus();
          });
          break;
        }
      }
    },
    [setFocus],
  );

  const onSubmit = async (values: PublicOwnerLeadValues) => {
    const attemptKey = `${instanceId}-${attemptSeq}`;
    if (
      phase === "submitting" ||
      phase === "success" ||
      IN_FLIGHT_OWNER_LEAD_ATTEMPTS.has(attemptKey) ||
      COMPLETED_OWNER_LEAD_ATTEMPTS.has(attemptKey)
    ) {
      return;
    }

    IN_FLIGHT_OWNER_LEAD_ATTEMPTS.add(attemptKey);
    setPhase("submitting");
    setSubmitError(null);
    setSubmitRequestId(undefined);

    const parsedRooms = values.approximateRooms?.trim()
      ? Number.parseInt(values.approximateRooms.trim(), 10)
      : undefined;

    try {
      const res = await publicContentService.submitOwnerLead({
        fullName: values.fullName,
        phone: values.phone,
        email: values.email?.trim() || undefined,
        propertyName: values.propertyName,
        city: values.city,
        locality: values.locality,
        propertyType: values.propertyType,
        accommodationType: values.accommodationType,
        approximateRooms: parsedRooms,
        notes: values.notes?.trim() || undefined,
        idempotencyKey: attemptKey,
      });

      if (!res.success) {
        if (res.error.fieldErrors) {
          for (const [key, messages] of Object.entries(res.error.fieldErrors)) {
            if (messages?.[0] && key in OWNER_LEAD_DOM_IDS) {
              setError(key as keyof PublicOwnerLeadValues, { message: messages[0] });
            }
          }
        }
        setPhase("error");
        setSubmitError(res.error.message);
        setSubmitRequestId(res.requestId);
        return;
      }

      COMPLETED_OWNER_LEAD_ATTEMPTS.add(attemptKey);
      setReceipt(res.data);
      setPhase("success");
      notify({
        title: res.data.confirmationHeading,
        description: `${res.data.propertyName} (${res.data.leadReferenceId})`,
        variant: "success",
      });
    } catch {
      setPhase("error");
      setSubmitError(
        "Unable to submit your property enquiry right now. Your entered details are preserved—please retry.",
      );
    } finally {
      IN_FLIGHT_OWNER_LEAD_ATTEMPTS.delete(attemptKey);
    }
  };

  const handleSubmitAnother = () => {
    COMPLETED_OWNER_LEAD_ATTEMPTS.delete(`${instanceId}-${attemptSeq}`);
    setAttemptSeq((s) => s + 1);
    setPhase("idle");
    setReceipt(null);
    setSubmitError(null);
    setSubmitRequestId(undefined);
    reset({
      fullName: "",
      phone: "",
      email: "",
      propertyName: "",
      city: "",
      locality: "",
      propertyType: "PG",
      accommodationType: "LADIES",
      approximateRooms: "",
      notes: "",
    });
  };

  const isBusy = phase === "submitting" || isSubmitting;

  return (
    <Card id="owner-lead-form" className="scroll-mt-24">
      <CardHeader className="border-b border-border bg-muted/25">
        <CardTitle as="h2" className="text-xl sm:text-2xl">
          Submit Property Details
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Share your contact and property details below. Required fields are marked with *.
        </p>
      </CardHeader>

      <CardContent className="pt-6">
        {phase === "success" && receipt ? (
          <div className="space-y-5" data-testid="owner-lead-success-receipt">
            <div className="flex items-start gap-3 rounded-[16px] border border-success/35 bg-success-surface/65 p-5">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-success"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1 space-y-3 text-xs sm:text-sm">
                <div>
                  <p className="text-lg font-bold text-foreground">
                    {receipt.confirmationHeading}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {receipt.statusLabel}
                  </p>
                </div>

                <dl className="grid gap-1.5 rounded-[12px] border border-border bg-card/90 p-3.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <dt className="font-semibold text-muted-foreground">Reference ID</dt>
                    <dd className="font-mono font-bold text-foreground">
                      {receipt.leadReferenceId}
                    </dd>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <dt className="font-semibold text-muted-foreground">Owner name</dt>
                    <dd className="font-semibold text-foreground">{receipt.fullName}</dd>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <dt className="font-semibold text-muted-foreground">Mobile number</dt>
                    <dd className="font-semibold text-foreground">{receipt.phone}</dd>
                  </div>
                  {receipt.email && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <dt className="font-semibold text-muted-foreground">Email</dt>
                      <dd className="font-semibold text-foreground">{receipt.email}</dd>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <dt className="font-semibold text-muted-foreground">Property name</dt>
                    <dd className="font-semibold text-foreground">
                      {receipt.propertyName}
                    </dd>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <dt className="font-semibold text-muted-foreground">Location</dt>
                    <dd className="font-semibold text-foreground">
                      {receipt.locality}, {receipt.city}
                    </dd>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <dt className="font-semibold text-muted-foreground">Classification</dt>
                    <dd className="font-semibold text-foreground">
                      {receipt.propertyTypeLabel} · {receipt.accommodationTypeLabel}
                    </dd>
                  </div>
                  {receipt.approximateRooms !== undefined && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <dt className="font-semibold text-muted-foreground">
                        Approximate rooms
                      </dt>
                      <dd className="font-semibold text-foreground">
                        {receipt.approximateRooms}
                      </dd>
                    </div>
                  )}
                </dl>

                <p className="text-xs leading-relaxed text-foreground/90">
                  {receipt.nextStepMessage}
                </p>

                <div className="flex items-start gap-2 rounded-[10px] border border-border bg-card/85 p-3 text-[11px] leading-relaxed text-muted-foreground">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <p>{receipt.demoDisclosureNote}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" onClick={handleSubmitAnother}>
                Submit Another Property Enquiry
              </Button>
              <Button variant="outline" asChild>
                <Link href="/properties">Explore StayNest Catalog</Link>
              </Button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit(onSubmit, focusFirstInvalid)}
            noValidate
            aria-busy={isBusy || undefined}
            className="space-y-6"
          >
            {phase === "error" && submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-[12px] border border-danger/35 bg-danger-surface p-3.5 text-xs text-foreground"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-danger"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <p className="font-semibold text-danger">{submitError}</p>
                  {submitRequestId && (
                    <p className="font-mono text-[11px] text-muted-foreground">
                      Request ID: {submitRequestId}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Section 1: Owner details */}
            <div
              role="group"
              aria-labelledby="owner-details-heading"
              className="space-y-4"
            >
              <h3
                id="owner-details-heading"
                className="flex items-center gap-2 text-sm font-bold text-foreground"
              >
                <User className="h-4 w-4 text-primary" aria-hidden="true" />
                Owner details
              </h3>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <FormField
                  id="owner-name"
                  label="Full name"
                  required
                  error={errors.fullName?.message}
                >
                  <Input
                    id="owner-name"
                    placeholder="Enter your full name"
                    disabled={isBusy}
                    hasError={Boolean(errors.fullName)}
                    aria-describedby={errors.fullName ? "owner-name-error" : undefined}
                    {...register("fullName")}
                  />
                </FormField>

                <FormField
                  id="owner-phone"
                  label="Mobile number"
                  required
                  hint="10-digit Indian mobile number"
                  error={errors.phone?.message}
                >
                  <Input
                    id="owner-phone"
                    type="tel"
                    inputMode="numeric"
                    placeholder="9876543210"
                    disabled={isBusy}
                    hasError={Boolean(errors.phone)}
                    aria-describedby={
                      errors.phone ? "owner-phone-error" : "owner-phone-hint"
                    }
                    {...register("phone")}
                  />
                </FormField>

                <FormField
                  id="owner-email"
                  label="Email address (optional)"
                  error={errors.email?.message}
                  className="sm:col-span-2 lg:col-span-1"
                >
                  <Input
                    id="owner-email"
                    type="email"
                    placeholder="owner@example.com"
                    disabled={isBusy}
                    hasError={Boolean(errors.email)}
                    aria-describedby={errors.email ? "owner-email-error" : undefined}
                    {...register("email")}
                  />
                </FormField>
              </div>
            </div>

            {/* Section 2: Property details */}
            <div
              role="group"
              aria-labelledby="property-details-heading"
              className="space-y-4 border-t border-border pt-6"
            >
              <h3
                id="property-details-heading"
                className="flex items-center gap-2 text-sm font-bold text-foreground"
              >
                <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />
                Property details
              </h3>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <FormField
                  id="owner-property-name"
                  label="Property name"
                  required
                  error={errors.propertyName?.message}
                >
                  <Input
                    id="owner-property-name"
                    placeholder="e.g., Greenview PG Residence"
                    disabled={isBusy}
                    hasError={Boolean(errors.propertyName)}
                    aria-describedby={
                      errors.propertyName ? "owner-property-name-error" : undefined
                    }
                    {...register("propertyName")}
                  />
                </FormField>

                <FormField
                  id="owner-city"
                  label="Property city"
                  required
                  error={errors.city?.message}
                >
                  <Input
                    id="owner-city"
                    placeholder="e.g., Kolkata"
                    disabled={isBusy}
                    hasError={Boolean(errors.city)}
                    aria-describedby={errors.city ? "owner-city-error" : undefined}
                    {...register("city")}
                  />
                </FormField>

                <FormField
                  id="owner-locality"
                  label="Locality or area"
                  required
                  error={errors.locality?.message}
                >
                  <Input
                    id="owner-locality"
                    placeholder="e.g., Salt Lake Sector V"
                    disabled={isBusy}
                    hasError={Boolean(errors.locality)}
                    aria-describedby={
                      errors.locality ? "owner-locality-error" : undefined
                    }
                    {...register("locality")}
                  />
                </FormField>

                <FormField
                  id="owner-property-type"
                  label="Property type"
                  required
                  error={errors.propertyType?.message}
                >
                  <Controller
                    control={control}
                    name="propertyType"
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        disabled={isBusy}
                        onValueChange={(val) => {
                          if (val) field.onChange(val);
                        }}
                      >
                        <SelectTrigger
                          id="owner-property-type"
                          aria-label="Select property type"
                          aria-invalid={Boolean(errors.propertyType) || undefined}
                        >
                          <SelectValue placeholder="Choose property type" />
                        </SelectTrigger>
                        <SelectContent>
                          {propertyTypeOptions.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </FormField>

                <FormField
                  id="owner-accommodation-type"
                  label="Accommodation type"
                  required
                  error={errors.accommodationType?.message}
                >
                  <Controller
                    control={control}
                    name="accommodationType"
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        disabled={isBusy}
                        onValueChange={(val) => {
                          if (val) field.onChange(val);
                        }}
                      >
                        <SelectTrigger
                          id="owner-accommodation-type"
                          aria-label="Select accommodation type"
                          aria-invalid={Boolean(errors.accommodationType) || undefined}
                        >
                          <SelectValue placeholder="Choose accommodation type" />
                        </SelectTrigger>
                        <SelectContent>
                          {accommodationTypeOptions.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </FormField>

                <FormField
                  id="owner-rooms"
                  label="Approximate rooms (optional)"
                  hint="Whole number of rooms, e.g., 18"
                  error={errors.approximateRooms?.message}
                >
                  <Input
                    id="owner-rooms"
                    type="number"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    placeholder="e.g., 18"
                    disabled={isBusy}
                    hasError={Boolean(errors.approximateRooms)}
                    aria-describedby={
                      errors.approximateRooms ? "owner-rooms-error" : "owner-rooms-hint"
                    }
                    {...register("approximateRooms")}
                  />
                </FormField>
              </div>

              <FormField
                id="owner-notes"
                label="Additional message (optional)"
                hint="Share room configurations (Single/Double/Triple), AC availability, meals, or questions"
                error={errors.notes?.message}
              >
                <Textarea
                  id="owner-notes"
                  rows={4}
                  placeholder="Optional details about your rooms, facilities, or preferred callback times..."
                  disabled={isBusy}
                  hasError={Boolean(errors.notes)}
                  aria-describedby={
                    errors.notes ? "owner-notes-error" : "owner-notes-hint"
                  }
                  {...register("notes")}
                />
              </FormField>
            </div>

            <div className="flex flex-col gap-4 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="flex items-start gap-2 text-xs text-muted-foreground">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>{privacyNote}</span>
              </p>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={isBusy}
                isLoading={isBusy}
                className="w-full shrink-0 sm:w-auto"
              >
                {!isBusy &&
                  (phase === "error" ? (
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Send className="h-4 w-4" aria-hidden="true" />
                  ))}
                {isBusy
                  ? "Submitting Property Details..."
                  : phase === "error"
                    ? "Retry Submission"
                    : "Submit Property Details"}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
