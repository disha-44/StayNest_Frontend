"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { type FieldErrors, useForm } from "react-hook-form";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Send,
} from "lucide-react";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton, Skeleton } from "@/components/feedback/skeleton";
import { useToast } from "@/components/feedback/toast";
import { FormField } from "@/components/forms/form-field";
import { PublicPageHeader } from "@/components/public/public-page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { publicContactSchema, type PublicContactValues } from "@/lib/validations/common";
import { publicContentService } from "@/mock/services/public-content.service";
import type { PublicContactPageDto, PublicContactReceiptDto } from "@/types/entities";

type SubmissionPhase = "idle" | "submitting" | "success" | "error";

const IN_FLIGHT_CONTACT_ATTEMPTS = new Set<string>();
const COMPLETED_CONTACT_ATTEMPTS = new Set<string>();

const CONTACT_DOM_IDS: Record<keyof PublicContactValues, string> = {
  fullName: "contact-name",
  phone: "contact-phone",
  email: "contact-email",
  subject: "contact-subject",
  message: "contact-message",
};

const CONTACT_FIELD_ORDER: (keyof PublicContactValues)[] = [
  "fullName",
  "phone",
  "email",
  "subject",
  "message",
];

export function ContactPageView() {
  const searchParams = useSearchParams();
  const intent = searchParams?.get("intent")?.trim() ?? "";
  const defaultSubject =
    intent === "list-property" ? "Property Listing Inquiry" : "";

  const { notify } = useToast();
  const instanceId = React.useId();
  const [attemptSeq, setAttemptSeq] = React.useState(0);

  const [pageData, setPageData] = React.useState<PublicContactPageDto | null>(null);
  const [isLoadingPage, setIsLoadingPage] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [loadRequestId, setLoadRequestId] = React.useState<string | undefined>(undefined);
  const [reloadTick, setReloadTick] = React.useState(0);

  const [phase, setPhase] = React.useState<SubmissionPhase>("idle");
  const [receipt, setReceipt] = React.useState<PublicContactReceiptDto | null>(null);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submitRequestId, setSubmitRequestId] = React.useState<string | undefined>(undefined);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    setFocus,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PublicContactValues>({
    resolver: zodResolver(publicContactSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    shouldFocusError: true,
    defaultValues: {
      fullName: "",
      phone: "",
      email: "",
      subject: defaultSubject,
      message: "",
    },
  });

  React.useEffect(() => {
    let active = true;
    async function load() {
      const res = await publicContentService.getContactPageContent();
      if (!active) return;
      if (!res.success) {
        setLoadError(res.error.message);
        setLoadRequestId(res.requestId);
        setIsLoadingPage(false);
        return;
      }
      setPageData(res.data);
      setIsLoadingPage(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, [reloadTick]);

  const focusFirstInvalid = (fieldErrors: FieldErrors<PublicContactValues>) => {
    for (const key of CONTACT_FIELD_ORDER) {
      if (fieldErrors[key]) {
        setFocus(key);
        const domId = CONTACT_DOM_IDS[key];
        requestAnimationFrame(() => {
          document.getElementById(domId)?.focus();
        });
        break;
      }
    }
  };

  const onSubmit = async (values: PublicContactValues) => {
    const attemptKey = `${instanceId}-${attemptSeq}`;
    if (
      phase === "submitting" ||
      phase === "success" ||
      IN_FLIGHT_CONTACT_ATTEMPTS.has(attemptKey) ||
      COMPLETED_CONTACT_ATTEMPTS.has(attemptKey)
    ) {
      return;
    }

    IN_FLIGHT_CONTACT_ATTEMPTS.add(attemptKey);
    setPhase("submitting");
    setSubmitError(null);
    setSubmitRequestId(undefined);

    try {
      const res = await publicContentService.submitContactMessage({
        fullName: values.fullName,
        phone: values.phone,
        email: values.email?.trim() || undefined,
        subject: values.subject,
        message: values.message,
        idempotencyKey: attemptKey,
      });

      if (!res.success) {
        if (res.error.fieldErrors) {
          for (const [key, messages] of Object.entries(res.error.fieldErrors)) {
            if (messages?.[0] && key in CONTACT_DOM_IDS) {
              setError(key as keyof PublicContactValues, { message: messages[0] });
            }
          }
        }
        setPhase("error");
        setSubmitError(res.error.message);
        setSubmitRequestId(res.requestId);
        return;
      }

      COMPLETED_CONTACT_ATTEMPTS.add(attemptKey);
      setReceipt(res.data);
      setPhase("success");
      notify({
        title: res.data.confirmationHeading,
        description: `Reference ID: ${res.data.contactReferenceId}`,
        variant: "success",
      });
    } catch {
      setPhase("error");
      setSubmitError(
        "Unable to submit your message right now. Your entered details are preserved—please retry.",
      );
    } finally {
      IN_FLIGHT_CONTACT_ATTEMPTS.delete(attemptKey);
    }
  };

  const handleStartAnother = () => {
    COMPLETED_CONTACT_ATTEMPTS.delete(`${instanceId}-${attemptSeq}`);
    setAttemptSeq((s) => s + 1);
    setPhase("idle");
    setReceipt(null);
    setSubmitError(null);
    setSubmitRequestId(undefined);
    reset({
      fullName: "",
      phone: "",
      email: "",
      subject: defaultSubject,
      message: "",
    });
  };

  if (isLoadingPage) {
    return (
      <div className="space-y-8" aria-busy="true" aria-label="Loading Contact page">
        <Skeleton className="h-36 w-full rounded-[20px]" />
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    );
  }

  if (loadError || !pageData) {
    return (
      <ErrorState
        message={loadError ?? "Unable to load Contact page content."}
        requestId={loadRequestId}
        onRetry={() => {
          setIsLoadingPage(true);
          setLoadError(null);
          setReloadTick((t) => t + 1);
        }}
      />
    );
  }

  const isBusy = phase === "submitting" || isSubmitting;

  return (
    <div className="space-y-8 sm:space-y-10">
      <PublicPageHeader
        breadcrumbLabel="Contact"
        eyebrow={pageData.eyebrow}
        title={pageData.title}
        subtitle={pageData.subtitle}
        demoNotice={pageData.demoNotice}
      />

      {intent === "list-property" && (
        <div
          role="region"
          aria-label="Property owner listing enquiry link"
          className="flex flex-col justify-between gap-4 rounded-[16px] border border-primary/25 bg-secondary/55 p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-foreground">
                Looking to list your PG, hostel, or co-living property?
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Use our dedicated Owner Property Enquiry form to share property location, room
                count, and accommodation type cleanly.
              </p>
            </div>
          </div>

          <Button variant="primary" asChild className="shrink-0">
            <Link href="/list-your-property">
              Go to List Your Property
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)] lg:gap-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Send a message</CardTitle>
            <p className="text-sm text-muted-foreground">
              Required fields are marked with *. Your message stays local to this mock demo session.
            </p>
          </CardHeader>

          <CardContent>
            {phase === "success" && receipt ? (
              <div className="space-y-4" data-testid="contact-success-receipt">
                <div className="flex items-start gap-3 rounded-[16px] border border-success/35 bg-success-surface/65 p-5">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-success"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1 space-y-3 text-xs sm:text-sm">
                    <div>
                      <p className="text-base font-bold text-foreground">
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
                          {receipt.contactReferenceId}
                        </dd>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <dt className="font-semibold text-muted-foreground">Name</dt>
                        <dd className="font-semibold text-foreground">{receipt.fullName}</dd>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <dt className="font-semibold text-muted-foreground">Phone</dt>
                        <dd className="font-semibold text-foreground">{receipt.phone}</dd>
                      </div>
                      {receipt.email && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <dt className="font-semibold text-muted-foreground">Email</dt>
                          <dd className="font-semibold text-foreground">{receipt.email}</dd>
                        </div>
                      )}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <dt className="font-semibold text-muted-foreground">Subject</dt>
                        <dd className="font-semibold text-foreground">{receipt.subject}</dd>
                      </div>
                    </dl>

                    <p className="text-xs leading-relaxed text-foreground/85">
                      {receipt.nextStepMessage}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button variant="primary" onClick={handleStartAnother}>
                    Send Another Message
                  </Button>
                  <Button variant="outline" asChild>
                    <Link href="/properties">Explore Properties</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit(onSubmit, focusFirstInvalid)}
                noValidate
                aria-busy={isBusy || undefined}
                className="space-y-4"
              >
                {phase === "error" && submitError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-[12px] border border-danger/35 bg-danger-surface p-3.5 text-xs text-foreground"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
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

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    id="contact-name"
                    label="Full name"
                    required
                    error={errors.fullName?.message}
                  >
                    <Input
                      id="contact-name"
                      placeholder="Enter your full name"
                      disabled={isBusy}
                      hasError={Boolean(errors.fullName)}
                      aria-describedby={errors.fullName ? "contact-name-error" : undefined}
                      {...register("fullName")}
                    />
                  </FormField>

                  <FormField
                    id="contact-phone"
                    label="Phone number"
                    required
                    hint="10-digit Indian mobile number"
                    error={errors.phone?.message}
                  >
                    <Input
                      id="contact-phone"
                      type="tel"
                      inputMode="numeric"
                      placeholder="9876543210"
                      disabled={isBusy}
                      hasError={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? "contact-phone-error" : "contact-phone-hint"}
                      {...register("phone")}
                    />
                  </FormField>
                </div>

                <FormField
                  id="contact-email"
                  label="Email address (optional)"
                  error={errors.email?.message}
                >
                  <Input
                    id="contact-email"
                    type="email"
                    placeholder="name@example.com"
                    disabled={isBusy}
                    hasError={Boolean(errors.email)}
                    aria-describedby={errors.email ? "contact-email-error" : undefined}
                    {...register("email")}
                  />
                </FormField>

                <div className="space-y-2">
                  <FormField
                    id="contact-subject"
                    label="Subject"
                    required
                    error={errors.subject?.message}
                  >
                    <Input
                      id="contact-subject"
                      placeholder="What can we help you with?"
                      disabled={isBusy}
                      hasError={Boolean(errors.subject)}
                      aria-describedby={errors.subject ? "contact-subject-error" : undefined}
                      {...register("subject")}
                    />
                  </FormField>

                  <div className="flex flex-wrap gap-1.5" aria-label="Suggested subjects">
                    {pageData.subjectSuggestions.map((topic) => (
                      <button
                        key={topic}
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          setValue("subject", topic, {
                            shouldValidate: true,
                            shouldDirty: true,
                          })
                        }
                        className="min-h-[34px] rounded-full border border-border bg-muted/45 px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-secondary/60 staynest-focus cursor-pointer disabled:opacity-50"
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                </div>

                <FormField
                  id="contact-message"
                  label="Message"
                  required
                  hint="Minimum 10 characters"
                  error={errors.message?.message}
                >
                  <Textarea
                    id="contact-message"
                    rows={4}
                    placeholder="Share your questions about rooms, property listings, or onboarding..."
                    disabled={isBusy}
                    hasError={Boolean(errors.message)}
                    aria-describedby={
                      errors.message ? "contact-message-error" : "contact-message-hint"
                    }
                    {...register("message")}
                  />
                </FormField>

                <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    disabled={isBusy}
                    isLoading={isBusy}
                  >
                    {!isBusy &&
                      (phase === "error" ? (
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Send className="h-4 w-4" aria-hidden="true" />
                      ))}
                    {isBusy
                      ? "Sending Message..."
                      : phase === "error"
                        ? "Retry Message"
                        : "Send Message"}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        <aside aria-label="Demo contact information" className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{pageData.demoContact.label}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Sample Desk Address
                  </p>
                  <p className="mt-0.5 font-medium text-foreground">
                    {pageData.demoContact.address}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Demo Email
                  </p>
                  <p className="mt-0.5 font-medium text-foreground">
                    {pageData.demoContact.email}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Demo Helpline
                  </p>
                  <p className="mt-0.5 font-medium text-foreground">
                    {pageData.demoContact.phone}
                  </p>
                </div>
              </div>

              <p className="rounded-[12px] border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
                {pageData.responseNote}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Helpful Quick Links</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2.5">
              <Button variant="secondary" className="w-full justify-start" asChild>
                <Link href="/list-your-property">List Your Property on StayNest</Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href="/properties">Browse Available Sample Properties</Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href="/faq">Read Frequently Asked Questions</Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href="/rules">Review Sample House Rules</Link>
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
