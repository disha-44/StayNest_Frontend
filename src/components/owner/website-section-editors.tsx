"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Eye,
  Globe,
  Info,
  Loader2,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useToast } from "@/components/feedback/toast";
import { FormField } from "@/components/forms/form-field";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatDateLabel, formatWholeMoney } from "@/lib/utils/format";
import {
  APPROVED_PUBLIC_IMAGE_ASSETS,
  cmsHomepageFormSchema,
  cmsPropertyProfileSchema,
  cmsSeoFormSchema,
  cmsService,
  type CmsHomepageFormValues,
  type CmsPropertyProfileFormValues,
  type CmsPublicRuleHighlightDto,
  type CmsSeoFormValues,
  type OwnerCmsWorkspaceDto,
} from "@/modules/cms";

interface EditorDirtyProps {
  onDirtyChange: (dirty: boolean) => void;
  onRefresh: () => Promise<void>;
}

/* ============================================================================
 * 1. HOMEPAGE CONTENT EDITOR
 * ========================================================================== */
export function WebsiteHomepageEditor({
  workspace,
  onDirtyChange,
  onRefresh,
}: { workspace: OwnerCmsWorkspaceDto } & EditorDirtyProps) {
  const { notify } = useToast();
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const hp = workspace.homepage.draft;
  const seoDraft = workspace.homepage.seoDraft;

  const form = useForm<CmsHomepageFormValues>({
    resolver: zodResolver(cmsHomepageFormSchema),
    defaultValues: {
      eyebrow: hp.hero.eyebrow,
      headline: hp.hero.headline,
      subheadline: hp.hero.subheadline,
      primaryCtaLabel: hp.hero.primaryCtaLabel,
      primaryCtaHref: hp.hero.primaryCtaHref,
      secondaryCtaLabel: hp.hero.secondaryCtaLabel,
      secondaryCtaHref: hp.hero.secondaryCtaHref,
      heroImageSrc: hp.hero.heroImage.src,
      heroImageAlt: hp.hero.heroImage.alt,
      benefitsHeading: hp.benefits.heading,
      benefitsSubheading: hp.benefits.subheading,
      ctaHeadline: hp.cta.headline,
      ctaDescription: hp.cta.description,
      demoContactLabel: hp.demoContact.label,
      demoContactPhone: hp.demoContact.phone,
      demoContactEmail: hp.demoContact.email,
      demoContactAddress: hp.demoContact.address,
      seoMetaTitle: seoDraft.metaTitle,
      seoMetaDescription: seoDraft.metaDescription,
    },
  });

  const watched = useWatch({ control: form.control });

  React.useEffect(() => {
    onDirtyChange(form.formState.isDirty);
    return () => onDirtyChange(false);
  }, [form.formState.isDirty, onDirtyChange]);

  const handleSaveDraft = form.handleSubmit(async (values) => {
    if (isSaving) return;
    setIsSaving(true);
    setSubmitError(null);

    const nextHomepage = structuredClone(hp);
    nextHomepage.hero = {
      ...nextHomepage.hero,
      eyebrow: values.eyebrow.trim(),
      headline: values.headline.trim(),
      subheadline: values.subheadline.trim(),
      primaryCtaLabel: values.primaryCtaLabel.trim(),
      primaryCtaHref: values.primaryCtaHref.trim(),
      secondaryCtaLabel: values.secondaryCtaLabel.trim(),
      secondaryCtaHref: values.secondaryCtaHref.trim(),
      heroImage: {
        ...nextHomepage.hero.heroImage,
        src: values.heroImageSrc.trim(),
        alt: values.heroImageAlt.trim(),
      },
    };
    nextHomepage.benefits.heading = values.benefitsHeading.trim();
    nextHomepage.benefits.subheading = values.benefitsSubheading.trim();
    nextHomepage.cta.headline = values.ctaHeadline.trim();
    nextHomepage.cta.description = values.ctaDescription.trim();
    nextHomepage.demoContact = {
      label: values.demoContactLabel.trim(),
      phone: values.demoContactPhone.trim(),
      email: values.demoContactEmail.trim(),
      address: values.demoContactAddress.trim(),
    };

    const res = await cmsService.saveHomepageDraft({
      propertyId: workspace.property.id,
      homepage: nextHomepage,
      seoMetaTitle: values.seoMetaTitle.trim(),
      seoMetaDescription: values.seoMetaDescription.trim(),
      seoOgImageSrc: values.heroImageSrc.trim(),
    });

    setIsSaving(false);

    if (!res.success) {
      setSubmitError(res.error.message);
      if (res.error.fieldErrors) {
        Object.entries(res.error.fieldErrors).forEach(([k, msgs]) => {
          if (msgs[0]) {
            form.setError(k as keyof CmsHomepageFormValues, { message: msgs[0] });
          }
        });
      }
      return;
    }

    form.reset(values);
    onDirtyChange(false);
    notify({
      variant: "success",
      title: "Homepage draft saved",
      description:
        "Homepage updates are stored in your Draft snapshot. Public homepage remains unchanged until you click Publish Changes.",
    });
    await onRefresh();
  });

  const previewSrc = watched.heroImageSrc?.trim() || hp.hero.heroImage.src;
  const previewValid =
    previewSrc.startsWith("/images/") || /^https:\/\/.+\..+/.test(previewSrc);

  return (
    <div className="grid gap-6 xl:grid-cols-[1.2fr_0.95fr] items-start">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">Homepage Hero & Introduction Editor</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Controls global StayNest homepage copy at <code className="font-mono">/</code>.
              Draft edits do not go live until published.
            </p>
          </div>
          <StatusBadge
            status={workspace.homepage.hasUnpublishedDraftChanges ? "DRAFT" : "PUBLISHED"}
          />
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSaveDraft} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="cms-hp-eyebrow"
                label="Hero Eyebrow"
                required
                error={form.formState.errors.eyebrow?.message}
              >
                <Input id="cms-hp-eyebrow" {...form.register("eyebrow")} />
              </FormField>

              <FormField
                id="cms-hp-headline"
                label="Hero Main Heading"
                required
                error={form.formState.errors.headline?.message}
              >
                <Input id="cms-hp-headline" {...form.register("headline")} />
              </FormField>
            </div>

            <FormField
              id="cms-hp-subheadline"
              label="Hero Subtitle / Value Proposition"
              required
              error={form.formState.errors.subheadline?.message}
            >
              <Textarea id="cms-hp-subheadline" rows={2} {...form.register("subheadline")} />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="cms-hp-cta1-label"
                label="Primary CTA Label"
                required
                error={form.formState.errors.primaryCtaLabel?.message}
              >
                <Input id="cms-hp-cta1-label" {...form.register("primaryCtaLabel")} />
              </FormField>
              <FormField
                id="cms-hp-cta1-href"
                label="Primary CTA Target"
                required
                error={form.formState.errors.primaryCtaHref?.message}
              >
                <Input id="cms-hp-cta1-href" {...form.register("primaryCtaHref")} />
              </FormField>
              <FormField
                id="cms-hp-cta2-label"
                label="Secondary CTA Label"
                required
                error={form.formState.errors.secondaryCtaLabel?.message}
              >
                <Input id="cms-hp-cta2-label" {...form.register("secondaryCtaLabel")} />
              </FormField>
              <FormField
                id="cms-hp-cta2-href"
                label="Secondary CTA Target"
                required
                error={form.formState.errors.secondaryCtaHref?.message}
              >
                <Input id="cms-hp-cta2-href" {...form.register("secondaryCtaHref")} />
              </FormField>
            </div>

            <div className="space-y-2 rounded-[14px] border border-border bg-muted/20 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Approved Hero Visual
              </p>
              <div className="flex flex-wrap gap-2">
                {APPROVED_PUBLIC_IMAGE_ASSETS.map((preset) => (
                  <Button
                    key={preset.src}
                    type="button"
                    size="sm"
                    variant={previewSrc === preset.src ? "primary" : "outline"}
                    onClick={() => {
                      form.setValue("heroImageSrc", preset.src, {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                      form.setValue("heroImageAlt", preset.alt, {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                    }}
                  >
                    {preset.src.split("/").pop()}
                  </Button>
                ))}
              </div>
              <div className="grid gap-3 pt-1 sm:grid-cols-2">
                <FormField
                  id="cms-hp-hero-src"
                  label="Hero Image URL"
                  required
                  error={form.formState.errors.heroImageSrc?.message}
                >
                  <Input id="cms-hp-hero-src" {...form.register("heroImageSrc")} />
                </FormField>
                <FormField
                  id="cms-hp-hero-alt"
                  label="Hero Image Alt Text"
                  required
                  error={form.formState.errors.heroImageAlt?.message}
                >
                  <Input id="cms-hp-hero-alt" {...form.register("heroImageAlt")} />
                </FormField>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="cms-hp-ben-heading"
                label="Benefits Section Heading"
                required
                error={form.formState.errors.benefitsHeading?.message}
              >
                <Input id="cms-hp-ben-heading" {...form.register("benefitsHeading")} />
              </FormField>
              <FormField
                id="cms-hp-cta-head"
                label="Closing CTA Headline"
                required
                error={form.formState.errors.ctaHeadline?.message}
              >
                <Input id="cms-hp-cta-head" {...form.register("ctaHeadline")} />
              </FormField>
            </div>

            <FormField
              id="cms-hp-ben-sub"
              label="Benefits Introduction"
              required
              error={form.formState.errors.benefitsSubheading?.message}
            >
              <Textarea id="cms-hp-ben-sub" rows={2} {...form.register("benefitsSubheading")} />
            </FormField>

            <FormField
              id="cms-hp-cta-desc"
              label="Closing CTA Description"
              required
              error={form.formState.errors.ctaDescription?.message}
            >
              <Textarea id="cms-hp-cta-desc" rows={2} {...form.register("ctaDescription")} />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="cms-hp-contact-phone"
                label="Public Desk Phone Summary"
                required
                error={form.formState.errors.demoContactPhone?.message}
              >
                <Input id="cms-hp-contact-phone" {...form.register("demoContactPhone")} />
              </FormField>
              <FormField
                id="cms-hp-contact-email"
                label="Public Desk Email Summary"
                required
                error={form.formState.errors.demoContactEmail?.message}
              >
                <Input id="cms-hp-contact-email" {...form.register("demoContactEmail")} />
              </FormField>
            </div>

            <FormField
              id="cms-hp-contact-addr"
              label="Location & Contact Summary"
              required
              error={form.formState.errors.demoContactAddress?.message}
            >
              <Input id="cms-hp-contact-addr" {...form.register("demoContactAddress")} />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="cms-hp-seo-title"
                label="Homepage SEO Title"
                required
                error={form.formState.errors.seoMetaTitle?.message}
              >
                <Input id="cms-hp-seo-title" {...form.register("seoMetaTitle")} />
              </FormField>
              <FormField
                id="cms-hp-seo-desc"
                label="Homepage SEO Description"
                required
                error={form.formState.errors.seoMetaDescription?.message}
              >
                <Input id="cms-hp-seo-desc" {...form.register("seoMetaDescription")} />
              </FormField>
            </div>

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-[12px] border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => form.reset()}
                disabled={!form.formState.isDirty || isSaving}
              >
                Reset Form
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Homepage Draft
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Live Visual Draft Preview */}
      <Card className="sticky top-20 overflow-hidden">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-sm">Live Hero Draft Preview</CardTitle>
            <Badge variant="lilac">Draft Render</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="staynest-hero overflow-hidden rounded-[18px] p-5">
            <div className="space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-lime">
                {watched.eyebrow || hp.hero.eyebrow}
              </p>
              <h3 className="text-2xl font-extrabold leading-tight text-white">
                {watched.headline || hp.hero.headline}
              </h3>
              <p className="text-xs leading-relaxed text-white/85">
                {watched.subheadline || hp.hero.subheadline}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-lime px-3.5 py-1.5 text-xs font-bold text-brand-dark">
                  {watched.primaryCtaLabel || hp.hero.primaryCtaLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
                <span className="inline-flex items-center rounded-full border border-white/30 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white">
                  {watched.secondaryCtaLabel || hp.hero.secondaryCtaLabel}
                </span>
              </div>
              <div className="relative mt-3 aspect-[4/3] w-full overflow-hidden rounded-[14px] border border-white/15 bg-white/5">
                {previewValid ? (
                  <Image
                    src={previewSrc}
                    alt={watched.heroImageAlt || hp.hero.heroImage.alt}
                    fill
                    unoptimized={!previewSrc.startsWith("/images/")}
                    sizes="360px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-white/70">
                    Invalid image URL
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-[12px] border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
            <p className="font-semibold text-foreground">Contact & Location Block</p>
            <p className="mt-1">{watched.demoContactLabel}</p>
            <p>
              {watched.demoContactPhone} · {watched.demoContactEmail}
            </p>
            <p className="mt-0.5">{watched.demoContactAddress}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/* ============================================================================
 * 2. PROPERTY PUBLIC INFORMATION EDITOR
 * ========================================================================== */
export function WebsitePropertyEditor({
  workspace,
  onDirtyChange,
  onRefresh,
}: { workspace: OwnerCmsWorkspaceDto } & EditorDirtyProps) {
  const { notify } = useToast();
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const p = workspace.propertyCms.draft.profile;

  const form = useForm<CmsPropertyProfileFormValues>({
    resolver: zodResolver(cmsPropertyProfileSchema),
    defaultValues: {
      displayName: p.displayName,
      propertyTypeLabel: p.propertyTypeLabel,
      accommodationType: p.accommodationType,
      locality: p.locality,
      city: p.city,
      publicAddressNote: p.publicAddressNote,
      contactPhone: p.contactPhone,
      contactEmail: p.contactEmail,
      shortDescription: p.shortDescription,
      fullDescription: p.fullDescription,
      furnishingSummary: p.furnishingSummary,
      mealServiceDescription: p.mealServiceDescription,
      startingRentNote: p.startingRentNote,
      includedServicesText: p.includedServices.join("\n"),
      additionalChargesText: p.additionalCharges.join("\n"),
      visitorPolicy: p.houseRules.visitorPolicy ?? "",
      entryTiming: p.houseRules.entryTiming ?? "",
      foodPolicy: p.houseRules.foodPolicy ?? "",
      smokingPolicy: p.houseRules.smokingPolicy ?? "",
      cancellationPolicy: p.houseRules.cancellationPolicy ?? "",
      isFeatured: p.isFeatured,
    },
  });

  React.useEffect(() => {
    onDirtyChange(form.formState.isDirty);
    return () => onDirtyChange(false);
  }, [form.formState.isDirty, onDirtyChange]);

  const handleSave = form.handleSubmit(async (values) => {
    if (isSaving) return;
    setIsSaving(true);
    setSubmitError(null);

    const res = await cmsService.savePropertyProfileDraft({
      propertyId: workspace.property.id,
      displayName: values.displayName,
      propertyTypeLabel: values.propertyTypeLabel,
      accommodationType: values.accommodationType,
      locality: values.locality,
      city: values.city,
      publicAddressNote: values.publicAddressNote,
      contactPhone: values.contactPhone,
      contactEmail: values.contactEmail,
      shortDescription: values.shortDescription,
      fullDescription: values.fullDescription,
      furnishingSummary: values.furnishingSummary,
      mealServiceDescription: values.mealServiceDescription,
      startingRentNote: values.startingRentNote,
      includedServices: values.includedServicesText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      additionalCharges: values.additionalChargesText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      houseRules: {
        visitorPolicy: values.visitorPolicy,
        entryTiming: values.entryTiming,
        foodPolicy: values.foodPolicy,
        smokingPolicy: values.smokingPolicy,
        cancellationPolicy: values.cancellationPolicy,
      },
      isFeatured: values.isFeatured,
    });

    setIsSaving(false);

    if (!res.success) {
      setSubmitError(res.error.message);
      if (res.error.fieldErrors) {
        Object.entries(res.error.fieldErrors).forEach(([k, msgs]) => {
          if (msgs[0]) {
            form.setError(k as keyof CmsPropertyProfileFormValues, { message: msgs[0] });
          }
        });
      }
      return;
    }

    form.reset(values);
    onDirtyChange(false);
    notify({
      variant: "success",
      title: "Property public profile draft saved",
      description: `${values.displayName} saved in Draft. Operational Settings in /admin/settings remain unaffected.`,
    });
    await onRefresh();
  });

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle className="text-base">Public Property Profile & Rules</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            Manage public-facing copy, locality summary, meal description, pricing breakdown, and house policies.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral" className="gap-1 font-mono text-[11px]">
            <Lock className="h-3 w-3" />
            ID: {p.propertyId}
          </Badge>
          <Badge variant="neutral" className="gap-1 font-mono text-[11px]">
            <Lock className="h-3 w-3" />
            Code: {p.propertyCode}
          </Badge>
          <Badge variant="lilac" className="gap-1 font-mono text-[11px]">
            <Lock className="h-3 w-3" />
            /{p.slug}
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        <div className="mb-5 flex items-start gap-2.5 rounded-[14px] border border-primary/20 bg-primary/5 p-3.5 text-xs text-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div>
            <span className="font-semibold">Operational Settings Boundary:</span>{" "}
            Core operational billing day, notice periods, and master meal toggles live under{" "}
            <Link href="/admin/settings" className="font-semibold text-primary underline">
              Settings & Configuration
            </Link>{" "}
            (currently Meal Service is{" "}
            <span className="font-semibold">
              {workspace.operationalMealServiceEnabled ? "Enabled" : "Disabled"}
            </span>
            ). Public CMS changes here never overwrite operational policies.
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              id="cms-prop-name"
              label="Public Display Name"
              required
              error={form.formState.errors.displayName?.message}
            >
              <Input id="cms-prop-name" {...form.register("displayName")} />
            </FormField>

            <FormField
              id="cms-prop-type-label"
              label="Property Type Label"
              required
              error={form.formState.errors.propertyTypeLabel?.message}
            >
              <Input id="cms-prop-type-label" {...form.register("propertyTypeLabel")} />
            </FormField>

            <FormField
              id="cms-prop-accom"
              label="Accommodation Type"
              required
              error={form.formState.errors.accommodationType?.message}
            >
              <Controller
                name="accommodationType"
                control={form.control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="cms-prop-accom">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LADIES">Ladies PG</SelectItem>
                      <SelectItem value="GENTS">Gents PG</SelectItem>
                      <SelectItem value="CO_LIVING">Co-living</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField
              id="cms-prop-locality"
              label="Locality"
              required
              error={form.formState.errors.locality?.message}
            >
              <Input id="cms-prop-locality" {...form.register("locality")} />
            </FormField>
            <FormField
              id="cms-prop-city"
              label="City"
              required
              error={form.formState.errors.city?.message}
            >
              <Input id="cms-prop-city" {...form.register("city")} />
            </FormField>
            <FormField
              id="cms-prop-phone"
              label="Public Desk Phone"
              required
              error={form.formState.errors.contactPhone?.message}
            >
              <Input id="cms-prop-phone" {...form.register("contactPhone")} />
            </FormField>
            <FormField
              id="cms-prop-email"
              label="Public Contact Email"
              error={form.formState.errors.contactEmail?.message}
            >
              <Input id="cms-prop-email" {...form.register("contactEmail")} />
            </FormField>
          </div>

          <FormField
            id="cms-prop-address"
            label="Public Address Summary (Never expose private room/floor details)"
            required
            error={form.formState.errors.publicAddressNote?.message}
          >
            <Input id="cms-prop-address" {...form.register("publicAddressNote")} />
          </FormField>

          <FormField
            id="cms-prop-short"
            label="Listing Card Short Description"
            required
            error={form.formState.errors.shortDescription?.message}
          >
            <Textarea id="cms-prop-short" rows={2} {...form.register("shortDescription")} />
          </FormField>

          <FormField
            id="cms-prop-full"
            label="Property Detail Full Overview"
            required
            error={form.formState.errors.fullDescription?.message}
          >
            <Textarea id="cms-prop-full" rows={4} {...form.register("fullDescription")} />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="cms-prop-furnishing"
              label="Furnishing Summary"
              required
              error={form.formState.errors.furnishingSummary?.message}
            >
              <Textarea id="cms-prop-furnishing" rows={2} {...form.register("furnishingSummary")} />
            </FormField>
            <FormField
              id="cms-prop-meals"
              label="Public Meal Service Description"
              required
              error={form.formState.errors.mealServiceDescription?.message}
            >
              <Textarea id="cms-prop-meals" rows={2} {...form.register("mealServiceDescription")} />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="cms-prop-included"
              label="Included Services (One per line)"
              required
              error={form.formState.errors.includedServicesText?.message}
            >
              <Textarea id="cms-prop-included" rows={3} {...form.register("includedServicesText")} />
            </FormField>
            <FormField
              id="cms-prop-charges"
              label="Additional Charges Notes (One per line)"
              error={form.formState.errors.additionalChargesText?.message}
            >
              <Textarea id="cms-prop-charges" rows={3} {...form.register("additionalChargesText")} />
            </FormField>
          </div>

          <div className="space-y-3 rounded-[14px] border border-border bg-muted/20 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Public House Rules & Policies Summary
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormField
                id="cms-rule-visitor"
                label="Visitor Policy"
                error={form.formState.errors.visitorPolicy?.message}
              >
                <Input id="cms-rule-visitor" {...form.register("visitorPolicy")} />
              </FormField>
              <FormField
                id="cms-rule-entry"
                label="Entry & Gate Timing"
                error={form.formState.errors.entryTiming?.message}
              >
                <Input id="cms-rule-entry" {...form.register("entryTiming")} />
              </FormField>
              <FormField
                id="cms-rule-food"
                label="Food & Dining Policy"
                error={form.formState.errors.foodPolicy?.message}
              >
                <Input id="cms-rule-food" {...form.register("foodPolicy")} />
              </FormField>
              <FormField
                id="cms-rule-smoking"
                label="Smoking Policy"
                error={form.formState.errors.smokingPolicy?.message}
              >
                <Input id="cms-rule-smoking" {...form.register("smokingPolicy")} />
              </FormField>
            </div>
            <FormField
              id="cms-rule-cancel"
              label="Cancellation & Notice Summary"
              error={form.formState.errors.cancellationPolicy?.message}
            >
              <Input id="cms-rule-cancel" {...form.register("cancellationPolicy")} />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 items-center">
            <FormField
              id="cms-prop-rent-note"
              label="Public Rent Transparency Note"
              required
              error={form.formState.errors.startingRentNote?.message}
            >
              <Input id="cms-prop-rent-note" {...form.register("startingRentNote")} />
            </FormField>

            <label className="mt-5 flex cursor-pointer items-center gap-2.5 rounded-[12px] border border-border px-3.5 py-2.5 text-sm">
              <Controller
                name="isFeatured"
                control={form.control}
                render={({ field }) => (
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(v) => field.onChange(Boolean(v))}
                  />
                )}
              />
              <span>Feature this property on Homepage Featured Accommodations</span>
            </label>
          </div>

          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[12px] border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => form.reset()}
              disabled={!form.formState.isDirty || isSaving}
            >
              Reset Form
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Property Draft
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

/* ============================================================================
 * 3. AMENITIES, FACILITIES & FEATURED SECTIONS EDITOR
 * ========================================================================== */
export function WebsiteAmenitiesEditor({
  workspace,
  onDirtyChange,
  onRefresh,
}: { workspace: OwnerCmsWorkspaceDto } & EditorDirtyProps) {
  const { notify } = useToast();
  const profile = workspace.propertyCms.draft.profile;
  const roomCategories = workspace.propertyCms.draft.roomCategories;

  const [selectedCodes, setSelectedCodes] = React.useState<string[]>(profile.amenityCodes);
  const [highlights, setHighlights] = React.useState<Record<string, string>>(
    profile.amenityHighlights,
  );
  const [featuredCats, setFeaturedCats] = React.useState<string[]>(
    profile.featuredRoomCategoryIds,
  );
  const [ruleHighlights, setRuleHighlights] = React.useState<CmsPublicRuleHighlightDto[]>(
    profile.customRuleHighlights,
  );
  const [newRuleTitle, setNewRuleTitle] = React.useState("");
  const [newRuleSummary, setNewRuleSummary] = React.useState("");
  const [isDirty, setIsDirty] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  React.useEffect(() => {
    onDirtyChange(isDirty);
    return () => onDirtyChange(false);
  }, [isDirty, onDirtyChange]);

  const toggleAmenity = (code: string) => {
    setIsDirty(true);
    setSelectedCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  const toggleFeaturedCat = (id: string) => {
    setIsDirty(true);
    setFeaturedCats((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    );
  };

  const handleAddRuleHighlight = () => {
    if (!newRuleTitle.trim() || !newRuleSummary.trim()) return;
    setIsDirty(true);
    setRuleHighlights((prev) => [
      ...prev,
      {
        id: `rule_${Date.now()}`,
        title: newRuleTitle.trim(),
        summary: newRuleSummary.trim(),
        isPublished: true,
      },
    ]);
    setNewRuleTitle("");
    setNewRuleSummary("");
  };

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setSubmitError(null);

    const res = await cmsService.saveAmenitiesDraft({
      propertyId: workspace.property.id,
      amenityCodes: selectedCodes,
      amenityHighlights: highlights,
      featuredRoomCategoryIds: featuredCats,
      customRuleHighlights: ruleHighlights,
    });

    setIsSaving(false);

    if (!res.success) {
      setSubmitError(res.error.message);
      return;
    }

    setIsDirty(false);
    onDirtyChange(false);
    notify({
      variant: "success",
      title: "Amenities & facilities draft saved",
      description: `${selectedCodes.length} amenities and ${ruleHighlights.length} public rule highlights updated in draft.`,
    });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Amenities & Facility Highlights</CardTitle>
          <p className="text-xs text-muted-foreground">
            Select active amenities managed in Dynamic Masters and customize how each facility is described on public pages.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            {workspace.availableAmenities.map((am) => {
              const enabled = selectedCodes.includes(am.code);
              return (
                <div
                  key={am.code}
                  className={`rounded-[14px] border p-3.5 transition ${
                    enabled ? "border-primary/40 bg-primary/5" : "border-border bg-card"
                  }`}
                >
                  <label className="flex cursor-pointer items-start gap-2.5">
                    <Checkbox
                      checked={enabled}
                      onCheckedChange={() => toggleAmenity(am.code)}
                      className="mt-0.5"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-foreground">{am.label}</span>
                        <Badge variant="neutral" className="text-[10px]">
                          {am.category}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">{am.description}</p>
                    </div>
                  </label>
                  {enabled && (
                    <div className="mt-3 pl-7">
                      <Input
                        aria-label={`${am.label} public highlight`}
                        placeholder="Optional property-specific highlight note..."
                        value={highlights[am.code] ?? ""}
                        onChange={(e) => {
                          setIsDirty(true);
                          const val = e.target.value;
                          setHighlights((prev) => ({ ...prev, [am.code]: val }));
                        }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Featured Room Categories</CardTitle>
            <p className="text-xs text-muted-foreground">
              Choose which room categories appear first in featured public sections.
            </p>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {roomCategories.map((rc) => (
              <label
                key={rc.id}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-[12px] border border-border px-3.5 py-2.5 text-sm hover:bg-muted/30"
              >
                <span className="flex items-center gap-2.5">
                  <Checkbox
                    checked={featuredCats.includes(rc.id)}
                    onCheckedChange={() => toggleFeaturedCat(rc.id)}
                  />
                  <span className="font-medium text-foreground">{rc.name}</span>
                </span>
                <span className="staynest-money text-xs text-muted-foreground">
                  {formatWholeMoney(rc.monthlyRent, rc.currency)}/mo
                </span>
              </label>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Public House-Rule Highlights</CardTitle>
            <p className="text-xs text-muted-foreground">
              Add concise facility guidelines showcased alongside house rules.
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            {ruleHighlights.map((rule) => (
              <div
                key={rule.id}
                className="flex items-start justify-between gap-2 rounded-[12px] border border-border bg-muted/20 p-3"
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">{rule.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{rule.summary}</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  aria-label={`Remove ${rule.title}`}
                  onClick={() => {
                    setIsDirty(true);
                    setRuleHighlights((prev) => prev.filter((item) => item.id !== rule.id));
                  }}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}

            <div className="space-y-2 rounded-[12px] border border-dashed border-border p-3">
              <Input
                placeholder="Rule highlight title (e.g. Dining Hall Hours)"
                value={newRuleTitle}
                onChange={(e) => setNewRuleTitle(e.target.value)}
              />
              <Input
                placeholder="Short resident-facing guideline..."
                value={newRuleSummary}
                onChange={(e) => setNewRuleSummary(e.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddRuleHighlight}
                disabled={!newRuleTitle.trim() || !newRuleSummary.trim()}
              >
                <Plus className="h-4 w-4" />
                Add Rule Highlight
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[12px] border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      <div className="flex justify-end">
        <Button type="button" onClick={() => void handleSave()} disabled={isSaving}>
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Amenities & Highlights Draft
        </Button>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. SEO & METADATA EDITOR
 * ========================================================================== */
export function WebsiteSeoEditor({
  workspace,
  onDirtyChange,
  onRefresh,
}: { workspace: OwnerCmsWorkspaceDto } & EditorDirtyProps) {
  const { notify } = useToast();
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const seo = workspace.propertyCms.draft.seo;

  const form = useForm<CmsSeoFormValues>({
    resolver: zodResolver(cmsSeoFormSchema),
    defaultValues: {
      metaTitle: seo.metaTitle,
      metaDescription: seo.metaDescription,
      ogTitle: seo.ogTitle,
      ogDescription: seo.ogDescription,
      ogImageSrc: seo.ogImageSrc,
      noIndex: seo.noIndex,
    },
  });

  const watched = useWatch({ control: form.control });

  React.useEffect(() => {
    onDirtyChange(form.formState.isDirty);
    return () => onDirtyChange(false);
  }, [form.formState.isDirty, onDirtyChange]);

  const handleSave = form.handleSubmit(async (values) => {
    if (isSaving) return;
    setIsSaving(true);
    setSubmitError(null);

    const res = await cmsService.saveSeoDraft({
      propertyId: workspace.property.id,
      metaTitle: values.metaTitle,
      metaDescription: values.metaDescription,
      ogTitle: values.ogTitle,
      ogDescription: values.ogDescription,
      ogImageSrc: values.ogImageSrc,
      noIndex: values.noIndex,
    });

    setIsSaving(false);

    if (!res.success) {
      setSubmitError(res.error.message);
      if (res.error.fieldErrors) {
        Object.entries(res.error.fieldErrors).forEach(([k, msgs]) => {
          if (msgs[0]) {
            form.setError(k as keyof CmsSeoFormValues, { message: msgs[0] });
          }
        });
      }
      return;
    }

    form.reset(values);
    onDirtyChange(false);
    notify({
      variant: "success",
      title: "SEO & Metadata draft saved",
      description: `Search metadata for ${workspace.propertyCms.slug} saved in draft.`,
    });
    await onRefresh();
  });

  const titleLen = watched.metaTitle?.trim().length ?? 0;
  const descLen = watched.metaDescription?.trim().length ?? 0;
  const approvedPropertyPhotos = workspace.propertyCms.draft.gallery.filter(
    (g) => g.isPublicApproved && g.isPublished,
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[1.2fr_0.9fr] items-start">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Property SEO & Open Graph Settings</CardTitle>
          <p className="text-xs text-muted-foreground">
            Customize search titles, social sharing cards, and indexing controls for{" "}
            <code className="font-mono text-foreground">{seo.canonicalPath}</code>.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-border bg-muted/30 px-3.5 py-2.5 text-xs">
              <span className="flex items-center gap-1.5 font-medium text-foreground">
                <Lock className="h-3.5 w-3.5 text-primary" />
                Canonical URL: <code className="font-mono">{seo.canonicalPath}</code>
              </span>
              <span className="text-muted-foreground">
                Private routes (/login, /admin, /portal, /staff) always stay noindex
              </span>
            </div>

            <FormField
              id="cms-seo-title"
              label={`Search Meta Title (${titleLen} chars · recommended <= 70)`}
              required
              error={form.formState.errors.metaTitle?.message}
            >
              <Input id="cms-seo-title" {...form.register("metaTitle")} />
            </FormField>

            <FormField
              id="cms-seo-desc"
              label={`Search Meta Description (${descLen} chars · recommended <= 160)`}
              required
              error={form.formState.errors.metaDescription?.message}
            >
              <Textarea id="cms-seo-desc" rows={3} {...form.register("metaDescription")} />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="cms-seo-og-title"
                label="Open Graph Title"
                required
                error={form.formState.errors.ogTitle?.message}
              >
                <Input id="cms-seo-og-title" {...form.register("ogTitle")} />
              </FormField>

              <FormField
                id="cms-seo-og-img"
                label="Open Graph Image"
                required
                error={form.formState.errors.ogImageSrc?.message}
              >
                <Controller
                  name="ogImageSrc"
                  control={form.control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="cms-seo-og-img">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {approvedPropertyPhotos.map((img) => (
                          <SelectItem key={img.id} value={img.src}>
                            {img.caption} ({img.src.split("/").pop()})
                          </SelectItem>
                        ))}
                        {APPROVED_PUBLIC_IMAGE_ASSETS.filter(
                          (preset) => !approvedPropertyPhotos.some((p) => p.src === preset.src),
                        ).map((preset) => (
                          <SelectItem key={preset.src} value={preset.src}>
                            Library · {preset.src.split("/").pop()}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
            </div>

            <FormField
              id="cms-seo-og-desc"
              label="Open Graph Share Description"
              required
              error={form.formState.errors.ogDescription?.message}
            >
              <Textarea id="cms-seo-og-desc" rows={2} {...form.register("ogDescription")} />
            </FormField>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-[12px] border border-border bg-muted/20 px-3.5 py-2.5 text-sm">
              <Controller
                name="noIndex"
                control={form.control}
                render={({ field }) => (
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(v) => field.onChange(Boolean(v))}
                  />
                )}
              />
              <span>
                Instruct search crawlers not to index this listing (<code>noindex</code>)
              </span>
            </label>

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-[12px] border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => form.reset()}
                disabled={!form.formState.isDirty || isSaving}
              >
                Reset Form
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save SEO Draft
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Search & Social Snippet Preview */}
      <Card className="sticky top-20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Search className="h-4 w-4 text-primary" />
            <span>Search Snippet Preview</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-[14px] border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">
              staynest.example{seo.canonicalPath}
            </p>
            <p className="mt-1 text-base font-semibold text-primary leading-snug">
              {watched.metaTitle || seo.metaTitle}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {watched.metaDescription || seo.metaDescription}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge variant={watched.noIndex ? "warning" : "success"}>
                {watched.noIndex ? "noindex, follow" : "index, follow"}
              </Badge>
              <Badge variant="neutral">Canonical Locked</Badge>
            </div>
          </div>

          <div className="overflow-hidden rounded-[14px] border border-border bg-muted/20">
            <div className="relative aspect-[16/9] w-full bg-muted">
              <Image
                src={watched.ogImageSrc || seo.ogImageSrc}
                alt="Open Graph social share preview"
                fill
                unoptimized={!(watched.ogImageSrc || seo.ogImageSrc).startsWith("/images/")}
                sizes="340px"
                className="object-cover"
              />
            </div>
            <div className="p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Social Card Preview
              </p>
              <p className="mt-0.5 text-sm font-bold text-foreground">
                {watched.ogTitle || seo.ogTitle}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
                {watched.ogDescription || seo.ogDescription}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/* ============================================================================
 * 5. PUBLICATION PREVIEW & DRAFT COMPARISON
 * ========================================================================== */
export function WebsitePublicationPreview({
  workspace,
  onOpenPublish,
  onOpenUnpublish,
  onOpenDiscard,
  onNavigateTab,
}: {
  workspace: OwnerCmsWorkspaceDto;
  onOpenPublish: () => void;
  onOpenUnpublish: () => void;
  onOpenDiscard: () => void;
  onNavigateTab: (tab: "homepage" | "property" | "room-categories" | "gallery" | "seo") => void;
}) {
  const draft = workspace.propertyCms.draft;
  const published = workspace.propertyCms.published;
  const isLive = workspace.propertyCms.publicationStatus === "PUBLISHED";
  const hasDraftDelta =
    workspace.propertyCms.hasUnpublishedDraftChanges ||
    workspace.homepage.hasUnpublishedDraftChanges;

  const coverImg =
    draft.gallery.find((g) => g.association === "PROPERTY" && g.isCover && g.isPublished) ??
    draft.gallery.find((g) => g.association === "PROPERTY" && g.isPublished) ??
    workspace.approvedLibraryAssets[0];

  const publishedCategories = draft.roomCategories.filter(
    (rc) => rc.publicationStatus === "PUBLISHED",
  );
  const hiddenCategories = draft.roomCategories.filter(
    (rc) => rc.publicationStatus !== "PUBLISHED",
  );

  return (
    <div className="space-y-6">
      <Card
        className={
          hasDraftDelta
            ? "border-amber-300 bg-amber-50/70"
            : "border-emerald-200 bg-emerald-50/50"
        }
      >
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            {hasDraftDelta ? (
              <Eye className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            )}
            <div>
              <p className="text-sm font-bold text-foreground">
                {hasDraftDelta
                  ? "Draft Preview Mode — Pending Changes Are NOT Live Yet"
                  : isLive
                    ? "Draft & Live Public Content Are In Sync"
                    : "Listing Currently Unpublished — Draft Preserved"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Last saved {formatDateLabel(workspace.propertyCms.lastSavedAtIso)}
                {workspace.propertyCms.lastPublishedAtIso
                  ? ` · Last published ${formatDateLabel(workspace.propertyCms.lastPublishedAtIso)}`
                  : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isLive && (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/properties/${workspace.propertyCms.slug}`} target="_blank">
                  View Live Public Page
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </Button>
            )}
            {hasDraftDelta && (
              <Button variant="outline" size="sm" onClick={onOpenDiscard}>
                <RotateCcw className="h-3.5 w-3.5" />
                Discard Draft
              </Button>
            )}
            {isLive && (
              <Button variant="outline" size="sm" onClick={onOpenUnpublish}>
                Unpublish Listing
              </Button>
            )}
            <Button variant="primary" size="sm" onClick={onOpenPublish}>
              <Globe className="h-3.5 w-3.5" />
              Publish Changes
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Draft Property Listing Card Preview */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base">Draft Property Card Preview</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => onNavigateTab("property")}>
              Edit Info
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="overflow-hidden rounded-[18px] border border-border bg-card">
              <div className="relative aspect-[4/3] w-full bg-muted">
                {coverImg && (
                  <Image
                    src={coverImg.src}
                    alt={coverImg.alt}
                    fill
                    unoptimized={!coverImg.src.startsWith("/images/")}
                    sizes="480px"
                    className="object-cover"
                  />
                )}
                <div className="absolute left-3 top-3 flex gap-1.5">
                  <Badge variant="lilac" className="bg-card/95 text-primary">
                    {draft.profile.propertyTypeLabel}
                  </Badge>
                  <Badge variant="lime">{draft.profile.accommodationTypeLabel}</Badge>
                </div>
              </div>
              <div className="space-y-2 p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  {draft.profile.locality}, {draft.profile.city}
                </p>
                <h3 className="text-lg font-bold text-foreground">{draft.profile.displayName}</h3>
                <p className="text-sm text-muted-foreground">{draft.profile.shortDescription}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {draft.profile.amenityCodes.slice(0, 4).map((code) => (
                    <Badge key={code} variant="neutral">
                      {workspace.availableAmenities.find((a) => a.code === code)?.label ?? code}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            {published && published.profile.displayName !== draft.profile.displayName && (
              <div className="rounded-[12px] border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                Live currently shows <span className="font-semibold">{published.profile.displayName}</span>; draft shows{" "}
                <span className="font-semibold">{draft.profile.displayName}</span>.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Room Categories & Gallery Publication Summary */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-base">Room Category Visibility Summary</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => onNavigateTab("room-categories")}>
                Manage Categories
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {publishedCategories.map((rc) => (
                <div
                  key={rc.id}
                  className="flex items-center justify-between gap-2 rounded-[12px] border border-border px-3.5 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-semibold text-foreground">{rc.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {rc.sharingLabel} · {rc.coolingLabel} ·{" "}
                      {formatWholeMoney(rc.monthlyRent, rc.currency)}/mo
                    </p>
                  </div>
                  <StatusBadge status={rc.publicationStatus} />
                </div>
              ))}
              {hiddenCategories.map((rc) => (
                <div
                  key={rc.id}
                  className="flex items-center justify-between gap-2 rounded-[12px] border border-dashed border-border bg-muted/25 px-3.5 py-2.5 text-sm opacity-80"
                >
                  <div>
                    <p className="font-semibold text-foreground">{rc.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Hidden from public listing · Physical rooms ({rc.linkedPhysicalRoomCount}) preserved
                    </p>
                  </div>
                  <StatusBadge status={rc.publicationStatus} />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-base">Draft vs Live Hero Comparison</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => onNavigateTab("homepage")}>
                Edit Homepage
              </Button>
            </CardHeader>
            <CardContent className="space-y-2.5 text-xs">
              <div className="rounded-[12px] border border-border bg-muted/20 p-3">
                <p className="font-semibold text-foreground flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  Draft Homepage Heading
                </p>
                <p className="mt-1 text-sm font-bold text-foreground">
                  {workspace.homepage.draft.hero.headline}
                </p>
              </div>
              <div className="rounded-[12px] border border-border bg-card p-3">
                <p className="font-semibold text-muted-foreground">Currently Live Homepage Heading</p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  {workspace.homepage.published.hero.headline}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
