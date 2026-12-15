"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, type FieldErrors, useForm } from "react-hook-form";
import { z } from "zod";
import { AlertCircle, Building2, CheckCircle2, RotateCcw, Send } from "lucide-react";
import { useToast } from "@/components/feedback/toast";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatDateLabel } from "@/lib/utils/format";
import { indianPhoneSchema, nonEmptyStringSchema } from "@/lib/validations/common";
import {
  getTodayIsoDate,
  optionalUpcomingIsoDateSchema,
  sanitizeUpcomingIsoDate,
} from "@/lib/validations/public-search";
import { publicPropertyService } from "@/mock/services/public-property.service";
import type {
  PublicInquiryActionMode,
  PublicInquiryReceiptDto,
  PublicPropertyRoomCategoryDto,
} from "@/types/entities";

export type InquiryActionMode = PublicInquiryActionMode;

type SubmissionPhase = "idle" | "submitting" | "success" | "error";

const inquiryDialogSchema = z.object({
  fullName: nonEmptyStringSchema("Full name", 100),
  phone: indianPhoneSchema,
  roomCategoryId: nonEmptyStringSchema("Room category"),
  preferredDate: optionalUpcomingIsoDateSchema({
    invalidMessage: "Enter a valid calendar date",
    pastMessage: "Select today or a future date",
  }).optional(),
  notes: z.string().trim().max(400, "Notes must be under 400 characters").optional(),
});

type InquiryDialogValues = z.infer<typeof inquiryDialogSchema>;

const FIELD_DOM_IDS: Record<keyof InquiryDialogValues, string> = {
  fullName: "inq-name",
  phone: "inq-phone",
  roomCategoryId: "inq-room",
  preferredDate: "inq-date",
  notes: "inq-notes",
};

const FIELD_ORDER: (keyof InquiryDialogValues)[] = [
  "fullName",
  "phone",
  "roomCategoryId",
  "preferredDate",
  "notes",
];

const IN_FLIGHT_DIALOG_ATTEMPTS = new Set<string>();
const COMPLETED_DIALOG_ATTEMPTS = new Set<string>();

export interface PropertyInquiryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: InquiryActionMode;
  propertyId?: string;
  propertySlug?: string;
  propertyName: string;
  roomCategories: PublicPropertyRoomCategoryDto[];
  initialRoomCategoryId?: string;
  initialMoveInDate?: string;
}

export function PropertyInquiryDialog({
  open,
  onOpenChange,
  mode,
  propertyId,
  propertySlug,
  propertyName,
  roomCategories,
  initialRoomCategoryId,
  initialMoveInDate,
}: PropertyInquiryDialogProps) {
  const { notify } = useToast();
  const formInstanceId = React.useId();
  const [attemptSeq, setAttemptSeq] = React.useState(0);
  const [phase, setPhase] = React.useState<SubmissionPhase>("idle");
  const [receipt, setReceipt] = React.useState<PublicInquiryReceiptDto | null>(null);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [errorRequestId, setErrorRequestId] = React.useState<string | undefined>(undefined);
  const [minDate, setMinDate] = React.useState("");

  React.useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      setMinDate(getTodayIsoDate());
    });
    return () => cancelAnimationFrame(rafId);
  }, []);

  const defaultCategoryId =
    initialRoomCategoryId && roomCategories.some((rc) => rc.id === initialRoomCategoryId)
      ? initialRoomCategoryId
      : (roomCategories[0]?.id ?? "general");

  const defaultMoveInDate = sanitizeUpcomingIsoDate(initialMoveInDate) ?? "";

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<InquiryDialogValues>({
    resolver: zodResolver(inquiryDialogSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    shouldFocusError: true,
    defaultValues: {
      fullName: "",
      phone: "",
      roomCategoryId: defaultCategoryId,
      preferredDate: defaultMoveInDate,
      notes: "",
    },
  });

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (phase === "submitting" && !nextOpen) {
      return;
    }
    if (!nextOpen) {
      COMPLETED_DIALOG_ATTEMPTS.delete(`${formInstanceId}-${mode}-${attemptSeq}`);
      setPhase("idle");
      setReceipt(null);
      setSubmitError(null);
      setErrorRequestId(undefined);
      setAttemptSeq((seq) => seq + 1);
      reset({
        fullName: "",
        phone: "",
        roomCategoryId: defaultCategoryId,
        preferredDate: defaultMoveInDate,
        notes: "",
      });
    }
    onOpenChange(nextOpen);
  };

  const focusFirstInvalidField = React.useCallback(
    (fieldErrors: FieldErrors<InquiryDialogValues>) => {
      for (const key of FIELD_ORDER) {
        if (fieldErrors[key]) {
          if (key !== "roomCategoryId") {
            setFocus(key);
          }
          const domId = FIELD_DOM_IDS[key];
          requestAnimationFrame(() => {
            document.getElementById(domId)?.focus();
          });
          break;
        }
      }
    },
    [setFocus],
  );

  const onSubmit = async (values: InquiryDialogValues) => {
    const requestAttemptKey = `${formInstanceId}-${mode}-${attemptSeq}`;
    if (
      phase === "submitting" ||
      phase === "success" ||
      IN_FLIGHT_DIALOG_ATTEMPTS.has(requestAttemptKey) ||
      COMPLETED_DIALOG_ATTEMPTS.has(requestAttemptKey)
    ) {
      return;
    }

    IN_FLIGHT_DIALOG_ATTEMPTS.add(requestAttemptKey);
    setPhase("submitting");
    setSubmitError(null);
    setErrorRequestId(undefined);

    const resolvedCategoryId = values.roomCategoryId || defaultCategoryId;
    const matchedRoom = roomCategories.find((rc) => rc.id === resolvedCategoryId);

    try {
      const res = await publicPropertyService.submitInquiry({
        mode,
        propertyId,
        propertySlug,
        propertyName,
        roomCategoryId: resolvedCategoryId,
        roomCategoryName: matchedRoom?.name ?? "General room inquiry",
        fullName: values.fullName,
        phone: values.phone,
        preferredDate: values.preferredDate?.trim() || undefined,
        notes: values.notes,
        idempotencyKey: requestAttemptKey,
      });

      if (!res.success) {
        if (res.error.fieldErrors) {
          for (const [key, messages] of Object.entries(res.error.fieldErrors)) {
            if (messages?.[0] && key in FIELD_DOM_IDS) {
              setError(key as keyof InquiryDialogValues, { message: messages[0] });
            }
          }
        }
        setPhase("error");
        setSubmitError(res.error.message);
        setErrorRequestId(res.requestId);
        return;
      }

      COMPLETED_DIALOG_ATTEMPTS.add(requestAttemptKey);
      setReceipt(res.data);
      setPhase("success");
      notify({
        title: res.data.confirmationHeading,
        description: `${res.data.propertyName} · ${res.data.roomCategoryName} (${res.data.inquiryReferenceId})`,
        variant: "success",
      });
    } catch {
      setPhase("error");
      setSubmitError(
        "Unable to submit your request right now. All entered details are preserved—please try again.",
      );
    } finally {
      IN_FLIGHT_DIALOG_ATTEMPTS.delete(requestAttemptKey);
    }
  };

  const isBusy = phase === "submitting" || isSubmitting;

  const title =
    mode === "VISIT_REQUEST"
      ? `Request a visit · ${propertyName}`
      : mode === "AVAILABILITY_INQUIRY"
        ? `Inquire about availability · ${propertyName}`
        : `Send inquiry · ${propertyName}`;

  const description =
    mode === "VISIT_REQUEST"
      ? "Share your details and preferred visit timeframe for a guided property walkthrough request."
      : mode === "AVAILABILITY_INQUIRY"
        ? "Confirm upcoming bed or room openings with the property team. Browsing never creates a bed hold."
        : "Share your details and preferred room category for a callback from the property desk.";

  const idleSubmitLabel =
    mode === "VISIT_REQUEST"
      ? "Submit Visit Request"
      : mode === "AVAILABILITY_INQUIRY"
        ? "Submit Availability Inquiry"
        : "Submit Inquiry";

  const loadingSubmitLabel =
    mode === "VISIT_REQUEST"
      ? "Submitting Visit Request..."
      : mode === "AVAILABILITY_INQUIRY"
        ? "Submitting Availability Inquiry..."
        : "Submitting Inquiry...";

  const submitButtonLabel = isBusy
    ? loadingSubmitLabel
    : phase === "error"
      ? "Retry Submission"
      : idleSubmitLabel;

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent aria-busy={isBusy || undefined}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {phase === "success" && receipt ? (
          <div className="space-y-4 py-2" data-testid="inquiry-success-receipt">
            <div className="flex items-start gap-3 rounded-[16px] border border-success/35 bg-success-surface/65 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
              <div className="min-w-0 flex-1 space-y-2 text-xs text-foreground/90 sm:text-sm">
                <p className="text-base font-bold text-foreground">
                  {receipt.confirmationHeading}
                </p>

                <dl className="grid gap-1.5 rounded-[12px] border border-border/80 bg-card/85 p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <dt className="font-semibold text-muted-foreground">Reference ID</dt>
                    <dd className="font-mono font-bold text-foreground">
                      {receipt.inquiryReferenceId}
                    </dd>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <dt className="font-semibold text-muted-foreground">Inquiry type</dt>
                    <dd className="font-semibold text-foreground">{receipt.inquiryTypeLabel}</dd>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <dt className="font-semibold text-muted-foreground">Property</dt>
                    <dd className="font-semibold text-foreground">{receipt.propertyName}</dd>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <dt className="font-semibold text-muted-foreground">Room category</dt>
                    <dd className="font-semibold text-foreground">{receipt.roomCategoryName}</dd>
                  </div>
                  {receipt.preferredDate && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <dt className="font-semibold text-muted-foreground">
                        {mode === "VISIT_REQUEST" ? "Preferred visit date" : "Preferred move-in"}
                      </dt>
                      <dd className="font-semibold text-foreground">
                        {formatDateLabel(receipt.preferredDate)} ({receipt.preferredDate})
                      </dd>
                    </div>
                  )}
                </dl>

                <p className="text-xs leading-relaxed text-foreground/85">
                  {receipt.nextStepMessage}
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button variant="primary" onClick={() => handleDialogOpenChange(false)}>
                Done
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit(onSubmit, focusFirstInvalidField)}
            noValidate
            className="space-y-4"
          >
            <div className="flex items-center gap-2.5 rounded-[12px] border border-border bg-secondary/45 px-3.5 py-2.5 text-xs">
              <Building2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <div className="min-w-0">
                <span className="font-semibold text-muted-foreground">Property: </span>
                <span className="font-bold text-foreground">{propertyName}</span>
              </div>
            </div>

            {phase === "error" && submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-[12px] border border-danger/35 bg-danger-surface p-3 text-xs text-foreground"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
                <div className="space-y-0.5">
                  <p className="font-semibold text-danger">{submitError}</p>
                  {errorRequestId && (
                    <p className="font-mono text-[11px] text-muted-foreground">
                      Request ID: {errorRequestId}
                    </p>
                  )}
                </div>
              </div>
            )}

            <FormField
              id="inq-name"
              label="Full name"
              required
              error={errors.fullName?.message}
            >
              <Input
                id="inq-name"
                placeholder="Enter your name"
                disabled={isBusy}
                hasError={Boolean(errors.fullName)}
                aria-describedby={errors.fullName ? "inq-name-error" : undefined}
                {...register("fullName")}
              />
            </FormField>

            <FormField
              id="inq-phone"
              label="Mobile number"
              required
              hint="10-digit Indian mobile number"
              error={errors.phone?.message}
            >
              <Input
                id="inq-phone"
                type="tel"
                inputMode="numeric"
                placeholder="9876543210"
                disabled={isBusy}
                hasError={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "inq-phone-error" : "inq-phone-hint"}
                {...register("phone")}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="inq-room"
                label="Room category"
                required
                error={errors.roomCategoryId?.message}
              >
                <Controller
                  control={control}
                  name="roomCategoryId"
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      disabled={isBusy}
                      onValueChange={(val) => {
                        if (val) field.onChange(val);
                      }}
                    >
                      <SelectTrigger
                        id="inq-room"
                        aria-label="Select room category"
                        aria-invalid={Boolean(errors.roomCategoryId) || undefined}
                      >
                        <SelectValue placeholder="Choose room category" />
                      </SelectTrigger>
                      <SelectContent>
                        {roomCategories.length > 0 ? (
                          roomCategories.map((rc) => (
                            <SelectItem key={rc.id} value={rc.id}>
                              {rc.name}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="general">General room inquiry</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              <FormField
                id="inq-date"
                label={
                  mode === "VISIT_REQUEST"
                    ? "Preferred visit date (optional)"
                    : "Preferred move-in (optional)"
                }
                error={errors.preferredDate?.message}
              >
                <Input
                  id="inq-date"
                  type="date"
                  min={minDate || undefined}
                  disabled={isBusy}
                  hasError={Boolean(errors.preferredDate)}
                  aria-describedby={errors.preferredDate ? "inq-date-error" : undefined}
                  {...register("preferredDate")}
                />
              </FormField>
            </div>

            <FormField
              id="inq-notes"
              label="Notes (optional)"
              error={errors.notes?.message}
            >
              <Textarea
                id="inq-notes"
                placeholder="Questions about meals, parking, or shift timings..."
                disabled={isBusy}
                hasError={Boolean(errors.notes)}
                aria-describedby={errors.notes ? "inq-notes-error" : undefined}
                {...register("notes")}
              />
            </FormField>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isBusy}
                onClick={() => handleDialogOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={isBusy}
                isLoading={isBusy}
              >
                {!isBusy &&
                  (phase === "error" ? (
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Send className="h-4 w-4" aria-hidden="true" />
                  ))}
                {submitButtonLabel}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
