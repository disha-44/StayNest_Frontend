"use client";

import * as React from "react";
import Image from "next/image";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, AlertTriangle, CheckCircle2, Globe, Loader2, ShieldCheck } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useToast } from "@/components/feedback/toast";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
  APPROVED_PUBLIC_IMAGE_ASSETS,
  cmsGalleryAssetSchema,
  cmsRoomCategoryFormSchema,
  cmsService,
  type CmsGalleryAssetDto,
  type CmsGalleryAssetFormValues,
  type CmsRoomCategoryFormValues,
  type CmsRoomCategoryPresentationDto,
  type PublicAmenityDto,
} from "@/modules/cms";

export interface WebsiteRoomCategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyId: string;
  category: CmsRoomCategoryPresentationDto | null;
  availableAmenities: PublicAmenityDto[];
  onSaved: () => Promise<void>;
}

export function WebsiteRoomCategoryDialog({
  open,
  onOpenChange,
  propertyId,
  category,
  availableAmenities,
  onSaved,
}: WebsiteRoomCategoryDialogProps) {
  if (!open || !category) return null;
  return (
    <WebsiteRoomCategoryDialogBody
      key={`${propertyId}-${category.id}`}
      open={open}
      onOpenChange={onOpenChange}
      propertyId={propertyId}
      category={category}
      availableAmenities={availableAmenities}
      onSaved={onSaved}
    />
  );
}

function WebsiteRoomCategoryDialogBody({
  open,
  onOpenChange,
  propertyId,
  category,
  availableAmenities,
  onSaved,
}: Omit<WebsiteRoomCategoryDialogProps, "category"> & {
  category: CmsRoomCategoryPresentationDto;
}) {
  const { notify } = useToast();
  const [selectedAmenities, setSelectedAmenities] = React.useState<string[]>(
    category.includedAmenityCodes,
  );
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<CmsRoomCategoryFormValues>({
    resolver: zodResolver(cmsRoomCategoryFormSchema) as never,
    defaultValues: {
      name: category.name,
      shortDescription: category.shortDescription,
      fullDescription: category.fullDescription,
      furnishingDetails: category.furnishingDetails,
      bathroomType: category.bathroomType,
      monthlyRent: category.monthlyRent,
      securityDeposit: category.securityDeposit,
      publicationStatus: category.publicationStatus,
      isFeatured: category.isFeatured,
      sortOrder: category.sortOrder,
    },
  });

  const toggleAmenity = (code: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  };

  const handleSubmit = form.handleSubmit(async (values) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);

    const res = await cmsService.saveRoomCategoryDraft({
      propertyId,
      roomCategoryId: category.id,
      name: values.name,
      shortDescription: values.shortDescription,
      fullDescription: values.fullDescription,
      furnishingDetails: values.furnishingDetails,
      bathroomType: values.bathroomType,
      includedAmenityCodes: selectedAmenities,
      monthlyRent: values.monthlyRent,
      securityDeposit: values.securityDeposit,
      publicationStatus: values.publicationStatus,
      isFeatured: values.isFeatured,
      sortOrder: values.sortOrder,
    });

    setIsSubmitting(false);

    if (!res.success) {
      setSubmitError(res.error.message);
      return;
    }

    notify({
      variant: "success",
      title: "Room category draft updated",
      description: `${res.data.name} saved as draft (${res.data.publicationStatus}). Publish changes to update live pages.`,
    });
    await onSaved();
    onOpenChange(false);
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Public Room Category Presentation</DialogTitle>
          <DialogDescription>
            Configure public copy, amenities, visibility, and sort order for{" "}
            <span className="font-semibold text-foreground">{category.name}</span>.
            Physical rooms ({category.linkedPhysicalRoomCount}) and bed allocations are not modified here.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 rounded-[12px] border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            <span>
              Category ID: <code className="font-mono text-foreground">{category.id}</code>
            </span>
            <span>·</span>
            <span>
              Immutable Slug: <code className="font-mono text-foreground">/{category.slug}</code>
            </span>
            <span>·</span>
            <span>
              {category.sharingLabel} · {category.coolingLabel} ·{" "}
              {category.occupancyMode === "EXCLUSIVE_ROOM" ? "Exclusive room" : "Per bed"}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="cms-rc-name"
              label="Public Category Title"
              required
              error={form.formState.errors.name?.message}
            >
              <Input id="cms-rc-name" {...form.register("name")} />
            </FormField>

            <FormField
              id="cms-rc-status"
              label="Public Visibility Status"
              required
              error={form.formState.errors.publicationStatus?.message}
            >
              <Controller
                name="publicationStatus"
                control={form.control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="cms-rc-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PUBLISHED">Published (Visible when property is live)</SelectItem>
                      <SelectItem value="DRAFT">Draft (Hidden until published)</SelectItem>
                      <SelectItem value="UNPUBLISHED">Unpublished (Hidden from public)</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
          </div>

          <FormField
            id="cms-rc-short"
            label="Card Summary"
            required
            error={form.formState.errors.shortDescription?.message}
          >
            <Textarea id="cms-rc-short" rows={2} {...form.register("shortDescription")} />
          </FormField>

          <FormField
            id="cms-rc-full"
            label="Full Public Description"
            required
            error={form.formState.errors.fullDescription?.message}
          >
            <Textarea id="cms-rc-full" rows={3} {...form.register("fullDescription")} />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="cms-rc-furnishing"
              label="Furnishing Details"
              required
              error={form.formState.errors.furnishingDetails?.message}
            >
              <Input id="cms-rc-furnishing" {...form.register("furnishingDetails")} />
            </FormField>
            <FormField
              id="cms-rc-bathroom"
              label="Bathroom Configuration Label"
              required
              error={form.formState.errors.bathroomType?.message}
            >
              <Input id="cms-rc-bathroom" {...form.register("bathroomType")} />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              id="cms-rc-rent"
              label="Starting Rent (INR)"
              required
              error={form.formState.errors.monthlyRent?.message}
            >
              <Input id="cms-rc-rent" type="number" min={1000} {...form.register("monthlyRent")} />
            </FormField>
            <FormField
              id="cms-rc-deposit"
              label="Security Deposit (INR)"
              required
              error={form.formState.errors.securityDeposit?.message}
            >
              <Input id="cms-rc-deposit" type="number" min={0} {...form.register("securityDeposit")} />
            </FormField>
            <FormField
              id="cms-rc-order"
              label="Display Order"
              required
              error={form.formState.errors.sortOrder?.message}
            >
              <Input id="cms-rc-order" type="number" min={1} max={99} {...form.register("sortOrder")} />
            </FormField>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Included Category Amenities
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {availableAmenities.map((am) => {
                const checked = selectedAmenities.includes(am.code);
                return (
                  <label
                    key={am.code}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[10px] border border-border px-3 py-2 text-sm hover:bg-muted/40"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleAmenity(am.code)}
                    />
                    <span>{am.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-[10px] border border-border bg-muted/20 px-3 py-2.5 text-sm">
            <Controller
              name="isFeatured"
              control={form.control}
              render={({ field }) => (
                <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(Boolean(v))} />
              )}
            />
            <span>Spotlight as a Featured Room Category in property summaries</span>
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

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Category Draft
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export interface WebsiteGalleryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyId: string;
  asset: CmsGalleryAssetDto | null;
  roomCategories: CmsRoomCategoryPresentationDto[];
  onSaved: () => Promise<void>;
}

export function WebsiteGalleryDialog({
  open,
  onOpenChange,
  propertyId,
  asset,
  roomCategories,
  onSaved,
}: WebsiteGalleryDialogProps) {
  if (!open) return null;
  return (
    <WebsiteGalleryDialogBody
      key={`${propertyId}-${asset?.id ?? "new"}`}
      open={open}
      onOpenChange={onOpenChange}
      propertyId={propertyId}
      asset={asset}
      roomCategories={roomCategories}
      onSaved={onSaved}
    />
  );
}

function WebsiteGalleryDialogBody({
  open,
  onOpenChange,
  propertyId,
  asset,
  roomCategories,
  onSaved,
}: WebsiteGalleryDialogProps) {
  const { notify } = useToast();
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const form = useForm<CmsGalleryAssetFormValues>({
    resolver: zodResolver(cmsGalleryAssetSchema),
    defaultValues: {
      src: asset?.src ?? APPROVED_PUBLIC_IMAGE_ASSETS[0].src,
      alt: asset?.alt ?? APPROVED_PUBLIC_IMAGE_ASSETS[0].alt,
      caption: asset?.caption ?? "",
      association: asset?.association ?? "PROPERTY",
      roomCategoryId: asset?.roomCategoryId ?? (roomCategories[0]?.id ?? ""),
      roomNoLabel: asset?.roomNoLabel ?? "",
      isPublicApproved: asset?.isPublicApproved ?? true,
      isCover: asset?.isCover ?? false,
      isPublished: asset?.isPublished ?? true,
    },
  });

  const watchedSrc = useWatch({ control: form.control, name: "src" });
  const watchedAssociation = useWatch({ control: form.control, name: "association" });

  const handleSubmit = form.handleSubmit(async (values) => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);

    const res = await cmsService.saveGalleryAsset({
      propertyId,
      assetId: asset?.id,
      src: values.src,
      alt: values.alt,
      caption: values.caption,
      association: values.association,
      roomCategoryId:
        values.association === "PROPERTY" ? undefined : values.roomCategoryId,
      roomNoLabel: values.association === "ROOM" ? values.roomNoLabel : undefined,
      isPublicApproved: values.isPublicApproved,
      isCover: values.isCover,
      isPublished: values.isPublished,
    });

    setIsSubmitting(false);

    if (!res.success) {
      setSubmitError(res.error.message);
      if (res.error.fieldErrors) {
        Object.entries(res.error.fieldErrors).forEach(([fieldKey, msgs]) => {
          if (msgs[0]) {
            form.setError(fieldKey as keyof CmsGalleryAssetFormValues, {
              message: msgs[0],
            });
          }
        });
      }
      return;
    }

    notify({
      variant: "success",
      title: asset ? "Gallery image updated" : "Gallery image added",
      description: "Saved in gallery draft. Publish website changes to update public galleries.",
    });
    await onSaved();
    onOpenChange(false);
  });

  const previewUrlValid =
    watchedSrc.startsWith("/images/") || /^https:\/\/.+\..+/.test(watchedSrc.trim());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{asset ? "Edit Gallery Image" : "Add Approved Gallery Image"}</DialogTitle>
          <DialogDescription>
            Choose a curated StayNest property photo or provide a validated HTTPS media URL.
            Private paths, unsafe scripts, and unapproved physical room photos are blocked from public display.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Quick Select Approved Library Assets
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {APPROVED_PUBLIC_IMAGE_ASSETS.map((preset) => {
                const isSelected = watchedSrc.trim() === preset.src;
                return (
                  <button
                    key={preset.src}
                    type="button"
                    onClick={() => {
                      form.setValue("src", preset.src, { shouldValidate: true });
                      if (!form.getValues("alt")) {
                        form.setValue("alt", preset.alt, { shouldValidate: true });
                      }
                    }}
                    className={`group overflow-hidden rounded-[12px] border text-left transition ${
                      isSelected
                        ? "border-primary ring-2 ring-primary/25"
                        : "border-border hover:border-primary/40"
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full bg-muted">
                      <Image
                        src={preset.src}
                        alt={preset.alt}
                        fill
                        sizes="160px"
                        className="object-cover"
                      />
                    </div>
                    <p className="truncate px-2 py-1 text-[11px] font-medium text-foreground">
                      {preset.src.split("/").pop()}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
            <FormField
              id="cms-img-src"
              label="Image URL or /images/... Asset Path"
              required
              error={form.formState.errors.src?.message}
            >
              <Input
                id="cms-img-src"
                placeholder="/images/properties/sunrise-residency.png"
                {...form.register("src")}
              />
            </FormField>
            <div className="relative aspect-[4/3] overflow-hidden rounded-[12px] border border-border bg-muted">
              {previewUrlValid ? (
                <Image
                  src={watchedSrc.trim()}
                  alt="Preview"
                  fill
                  unoptimized={!watchedSrc.trim().startsWith("/images/")}
                  sizes="140px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center p-2 text-center text-[11px] text-muted-foreground">
                  Enter valid URL
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="cms-img-caption"
              label="Gallery Caption"
              required
              error={form.formState.errors.caption?.message}
            >
              <Input
                id="cms-img-caption"
                placeholder="Executive Twin AC — Desk & Wardrobe View"
                {...form.register("caption")}
              />
            </FormField>

            <FormField
              id="cms-img-association"
              label="Display Tier Association"
              required
              error={form.formState.errors.association?.message}
            >
              <Controller
                name="association"
                control={form.control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="cms-img-association">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PROPERTY">Property Gallery / Cover Fallback</SelectItem>
                      <SelectItem value="ROOM_CATEGORY">Room Category Representation</SelectItem>
                      <SelectItem value="ROOM">Approved Physical Room Showcase</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
          </div>

          {(watchedAssociation === "ROOM_CATEGORY" || watchedAssociation === "ROOM") && (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="cms-img-rc"
                label="Linked Room Category"
                required
                error={form.formState.errors.roomCategoryId?.message}
              >
                <Controller
                  name="roomCategoryId"
                  control={form.control}
                  render={({ field }) => (
                    <Select value={field.value || ""} onValueChange={field.onChange}>
                      <SelectTrigger id="cms-img-rc">
                        <SelectValue placeholder="Choose room category" />
                      </SelectTrigger>
                      <SelectContent>
                        {roomCategories.map((rc) => (
                          <SelectItem key={rc.id} value={rc.id}>
                            {rc.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>

              {watchedAssociation === "ROOM" && (
                <FormField
                  id="cms-img-room-label"
                  label="Non-Private Layout Label (Optional)"
                  error={form.formState.errors.roomNoLabel?.message}
                >
                  <Input
                    id="cms-img-room-label"
                    placeholder="e.g. Sample Wing Showcase"
                    {...form.register("roomNoLabel")}
                  />
                </FormField>
              )}
            </div>
          )}

          <FormField
            id="cms-img-alt"
            label="Accessible Alt Text"
            required
            error={form.formState.errors.alt?.message}
          >
            <Input
              id="cms-img-alt"
              placeholder="Describe room layout, natural light, and furnishings"
              {...form.register("alt")}
            />
          </FormField>

          <div className="space-y-2 rounded-[14px] border border-border bg-muted/25 p-3.5 text-sm">
            <label className="flex cursor-pointer items-center gap-2.5">
              <Controller
                name="isPublicApproved"
                control={form.control}
                render={({ field }) => (
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(v) => field.onChange(Boolean(v))}
                  />
                )}
              />
              <span>Explicitly public-approved (no private resident belongings visible)</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2.5">
              <Controller
                name="isPublished"
                control={form.control}
                render={({ field }) => (
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={(v) => field.onChange(Boolean(v))}
                  />
                )}
              />
              <span>Include in public website galleries when published</span>
            </label>

            {watchedAssociation === "PROPERTY" && (
              <label className="flex cursor-pointer items-center gap-2.5">
                <Controller
                  name="isCover"
                  control={form.control}
                  render={({ field }) => (
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(v) => field.onChange(Boolean(v))}
                    />
                  )}
                />
                <span>Set as primary Property Cover Photo</span>
              </label>
            )}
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

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {asset ? "Save Image Changes" : "Add to Gallery Draft"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export type WebsiteConfirmActionKind =
  | "PUBLISH"
  | "UNPUBLISH"
  | "DISCARD_DRAFT"
  | "REMOVE_IMAGE";

export interface WebsiteActionConfirmDialogProps {
  action: WebsiteConfirmActionKind | null;
  propertyName: string;
  targetLabel?: string;
  readinessIssueCount?: number;
  hasHomepageDraftChanges?: boolean;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirm: (reason?: string) => Promise<void>;
}

export function WebsiteActionConfirmDialog({
  action,
  propertyName,
  targetLabel,
  readinessIssueCount = 0,
  hasHomepageDraftChanges = false,
  isSubmitting,
  errorMessage,
  onClose,
  onConfirm,
}: WebsiteActionConfirmDialogProps) {
  const [reason, setReason] = React.useState("");

  if (!action) return null;

  const config: Record<
    WebsiteConfirmActionKind,
    {
      title: string;
      description: string;
      confirmLabel: string;
      variant: "primary" | "destructive" | "outline";
      showReason: boolean;
    }
  > = {
    PUBLISH: {
      title: `Publish Website Updates for ${propertyName}`,
      description: hasHomepageDraftChanges
        ? "Publishing promotes both your pending Homepage draft and Property Listing draft to live public pages in this browser session. Operational settings, rooms, and resident data remain untouched."
        : "Publishing updates the live public discovery pages, property details, room categories, gallery, and SEO metadata for this property.",
      confirmLabel: "Confirm & Publish Live",
      variant: "primary",
      showReason: true,
    },
    UNPUBLISH: {
      title: `Unpublish ${propertyName} from Public Website?`,
      description:
        "This hides the property from public listings and marks its public detail link as unavailable. All saved drafts, physical rooms, beds, bookings, residents, and Prompt 23 settings remain completely intact.",
      confirmLabel: "Unpublish Listing",
      variant: "destructive",
      showReason: true,
    },
    DISCARD_DRAFT: {
      title: "Discard Unpublished Draft Changes?",
      description:
        "Your working drafts will revert cleanly to the last published snapshot. Live public content will not change.",
      confirmLabel: "Discard Drafts",
      variant: "destructive",
      showReason: false,
    },
    REMOVE_IMAGE: {
      title: "Remove Photo from Gallery Draft?",
      description: `Remove "${targetLabel ?? "this photo"}" from the property gallery draft. Publish updates when ready for the change to take effect publicly.`,
      confirmLabel: "Remove Photo",
      variant: "destructive",
      showReason: false,
    },
  };

  const current = config[action];

  return (
    <Dialog open={Boolean(action)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {action === "PUBLISH" ? (
              <Globe className="h-5 w-5 text-primary" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-warning" />
            )}
            <span>{current.title}</span>
          </DialogTitle>
          <DialogDescription>{current.description}</DialogDescription>
        </DialogHeader>

        {action === "PUBLISH" && readinessIssueCount > 0 && (
          <div className="rounded-[12px] border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
            <span className="font-semibold">
              {readinessIssueCount} readiness check(s) need attention.
            </span>{" "}
            Publishing validates required content fields and may prompt you to fix missing items.
          </div>
        )}

        {action === "PUBLISH" && readinessIssueCount === 0 && (
          <div className="flex items-center gap-2 rounded-[12px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            <span>All 6 publication readiness checks passed.</span>
          </div>
        )}

        {action === "UNPUBLISH" && (
          <div className="flex items-start gap-2 rounded-[12px] border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>
              Operational data safety guaranteed: bookings, rooms, beds, and residents are never removed when unpublishing.
            </span>
          </div>
        )}

        {current.showReason && (
          <FormField id="cms-confirm-reason" label="Publication Note (Optional)">
            <Input
              id="cms-confirm-reason"
              placeholder="e.g. Seasonal room photography & tariff wording refresh"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </FormField>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[12px] border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="button"
            variant={current.variant}
            disabled={isSubmitting}
            onClick={() => void onConfirm(reason)}
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {current.confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
