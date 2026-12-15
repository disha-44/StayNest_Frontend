"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BedDouble,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  Globe,
  ImagePlus,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
} from "lucide-react";
import { useOwnerContext } from "@/app/(owner)/admin/owner-context";
import { ErrorState } from "@/components/feedback/error-state";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { useToast } from "@/components/feedback/toast";
import {
  WebsiteActionConfirmDialog,
  WebsiteGalleryDialog,
  WebsiteRoomCategoryDialog,
  type WebsiteConfirmActionKind,
} from "@/components/owner/website-dialogs";
import {
  WebsiteAmenitiesEditor,
  WebsiteHomepageEditor,
  WebsitePropertyEditor,
  WebsitePublicationPreview,
  WebsiteSeoEditor,
} from "@/components/owner/website-section-editors";
import { StatusBadge } from "@/components/shared/status-badge";
import { DataTable, type DataTableColumn } from "@/components/tables/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDateLabel, formatWholeMoney } from "@/lib/utils/format";
import {
  cmsService,
  type CmsAuditEntryDto,
  type CmsGalleryAssetDto,
  type CmsRoomCategoryPresentationDto,
  type CmsSectionKey,
  type OwnerCmsWorkspaceDto,
} from "@/modules/cms";

const CMS_TABS: Array<{ key: CmsSectionKey; label: string }> = [
  { key: "overview", label: "Overview" },
  { key: "homepage", label: "Homepage" },
  { key: "property", label: "Property Info" },
  { key: "room-categories", label: "Room Categories" },
  { key: "gallery", label: "Photo Gallery" },
  { key: "amenities", label: "Amenities" },
  { key: "seo", label: "SEO & Metadata" },
  { key: "preview", label: "Preview & Publish" },
];

export function WebsiteWorkspace() {
  const { selectedPropertyId } = useOwnerContext();
  return <WebsiteWorkspaceContent key={selectedPropertyId} />;
}

function WebsiteWorkspaceContent() {
  const { selectedPropertyId } = useOwnerContext();
  const { notify } = useToast();

  const [activeTab, setActiveTab] = React.useState<CmsSectionKey>("overview");
  const [workspace, setWorkspace] = React.useState<OwnerCmsWorkspaceDto | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [requestId, setRequestId] = React.useState<string | undefined>(undefined);
  const [hasUnsavedFormChanges, setHasUnsavedFormChanges] = React.useState(false);

  // Dialog states
  const [editingRoomCategory, setEditingRoomCategory] =
    React.useState<CmsRoomCategoryPresentationDto | null>(null);
  const [galleryDialogOpen, setGalleryDialogOpen] = React.useState(false);
  const [editingGalleryAsset, setEditingGalleryAsset] =
    React.useState<CmsGalleryAssetDto | null>(null);

  // Confirmation dialog states (Publish / Unpublish / Discard / Remove Image)
  const [confirmAction, setConfirmAction] =
    React.useState<WebsiteConfirmActionKind | null>(null);
  const [pendingRemoveAsset, setPendingRemoveAsset] =
    React.useState<CmsGalleryAssetDto | null>(null);
  const [actionSubmitting, setActionSubmitting] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const loadWorkspace = React.useCallback(async () => {
    const res = await cmsService.getOwnerCmsWorkspace(selectedPropertyId);
    if (!res.success) {
      setErrorMessage(res.error.message);
      setRequestId(res.requestId);
      setIsLoading(false);
      return;
    }
    setErrorMessage(null);
    setWorkspace(res.data);
    setRequestId(res.requestId);
    setIsLoading(false);
  }, [selectedPropertyId]);

  React.useEffect(() => {
    let active = true;
    async function init() {
      const res = await cmsService.getOwnerCmsWorkspace(selectedPropertyId);
      if (!active) return;
      if (!res.success) {
        setErrorMessage(res.error.message);
        setRequestId(res.requestId);
        setIsLoading(false);
        return;
      }
      setErrorMessage(null);
      setWorkspace(res.data);
      setRequestId(res.requestId);
      setIsLoading(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, [selectedPropertyId]);

  React.useEffect(() => {
    if (!hasUnsavedFormChanges) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedFormChanges]);

  const handleConfirmAction = async (reason?: string) => {
    if (!workspace || !confirmAction || actionSubmitting) return;
    setActionSubmitting(true);
    setActionError(null);

    if (confirmAction === "PUBLISH") {
      const res = await cmsService.publishContent({
        propertyId: workspace.property.id,
        scope: "ALL",
        reason,
      });
      setActionSubmitting(false);
      if (!res.success) {
        setActionError(res.error.message);
        return;
      }
      setWorkspace(res.data);
      setConfirmAction(null);
      notify({
        variant: "success",
        title: "Published live in demo session",
        description: `${res.data.propertyCms.draft.profile.displayName} is now live on StayNest public discovery pages.`,
      });
      return;
    }

    if (confirmAction === "UNPUBLISH") {
      const res = await cmsService.unpublishProperty({
        propertyId: workspace.property.id,
        reason,
      });
      setActionSubmitting(false);
      if (!res.success) {
        setActionError(res.error.message);
        return;
      }
      setWorkspace(res.data);
      setConfirmAction(null);
      notify({
        variant: "warning",
        title: "Listing unpublished",
        description: `${res.data.property.name} is hidden from public catalog while preserving drafts and ERP records.`,
      });
      return;
    }

    if (confirmAction === "DISCARD_DRAFT") {
      const res = await cmsService.discardDraftChanges({
        propertyId: workspace.property.id,
        scope: "ALL",
      });
      setActionSubmitting(false);
      if (!res.success) {
        setActionError(res.error.message);
        return;
      }
      setWorkspace(res.data);
      setConfirmAction(null);
      notify({
        variant: "default",
        title: "Draft changes discarded",
        description: "Working drafts have been restored to the last published snapshot.",
      });
      return;
    }

    if (confirmAction === "REMOVE_IMAGE" && pendingRemoveAsset) {
      const res = await cmsService.removeGalleryAsset({
        propertyId: workspace.property.id,
        assetId: pendingRemoveAsset.id,
      });
      setActionSubmitting(false);
      if (!res.success) {
        setActionError(res.error.message);
        return;
      }
      setConfirmAction(null);
      setPendingRemoveAsset(null);
      await loadWorkspace();
      notify({
        variant: "success",
        title: "Photo removed from draft",
        description: "Publish changes to reflect updated gallery order publicly.",
      });
    }
  };

  const handleGalleryMove = async (index: number, direction: -1 | 1) => {
    if (!workspace) return;
    const list = [...workspace.propertyCms.draft.gallery].sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );
    const swapIndex = index + direction;
    if (swapIndex < 0 || swapIndex >= list.length) return;
    const current = list[index];
    const target = list[swapIndex];
    if (!current || !target) return;
    list[index] = target;
    list[swapIndex] = current;

    const res = await cmsService.reorderGalleryAssets({
      propertyId: workspace.property.id,
      orderedAssetIds: list.map((img) => img.id),
    });
    if (!res.success) {
      notify({
        variant: "error",
        title: "Could not reorder gallery",
        description: res.error.message,
      });
      return;
    }
    await loadWorkspace();
  };

  const handleSetCover = async (assetId: string) => {
    if (!workspace) return;
    const res = await cmsService.setGalleryCoverAsset({
      propertyId: workspace.property.id,
      assetId,
    });
    if (!res.success) {
      notify({
        variant: "error",
        title: "Cannot set cover photo",
        description: res.error.message,
      });
      return;
    }
    await loadWorkspace();
    notify({
      variant: "success",
      title: "Cover photo updated in draft",
      description: "Only one primary cover image is active per property.",
    });
  };

  const handleToggleGalleryPublish = async (asset: CmsGalleryAssetDto) => {
    if (!workspace) return;
    const res = await cmsService.saveGalleryAsset({
      propertyId: workspace.property.id,
      assetId: asset.id,
      src: asset.src,
      alt: asset.alt,
      caption: asset.caption,
      association: asset.association,
      roomCategoryId: asset.roomCategoryId,
      roomNoLabel: asset.roomNoLabel,
      isPublicApproved: asset.isPublicApproved,
      isCover: asset.isCover && !asset.isPublished,
      isPublished: !asset.isPublished,
    });
    if (!res.success) {
      notify({
        variant: "error",
        title: "Update blocked",
        description: res.error.message,
      });
      return;
    }
    await loadWorkspace();
  };

  if (isLoading && !workspace) {
    return (
      <div className="space-y-4">
        <CardSkeleton />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <CardSkeleton />
      </div>
    );
  }

  if (errorMessage || !workspace) {
    return (
      <ErrorState
        message={errorMessage ?? "Unable to load Website & CMS Management workspace."}
        requestId={requestId}
        onRetry={() => void loadWorkspace()}
      />
    );
  }

  const propCms = workspace.propertyCms;
  const draft = propCms.draft;
  const isPublished = propCms.publicationStatus === "PUBLISHED";
  const hasAnyDraftChanges =
    propCms.hasUnpublishedDraftChanges || workspace.homepage.hasUnpublishedDraftChanges;
  const readinessFailures = workspace.readinessChecks.filter((c) => !c.passed).length;
  const publishedRoomCatsCount = draft.roomCategories.filter(
    (rc) => rc.publicationStatus === "PUBLISHED",
  ).length;
  const publishedPhotosCount = draft.gallery.filter(
    (img) => img.isPublished && img.isPublicApproved,
  ).length;

  const auditColumns: DataTableColumn<CmsAuditEntryDto>[] = [
    {
      key: "timestamp",
      header: "Date",
      renderCell: (row) => (
        <span className="whitespace-nowrap text-xs text-muted-foreground">
          {formatDateLabel(row.timestampIso)}
        </span>
      ),
    },
    {
      key: "scope",
      header: "Area & Action",
      renderCell: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="neutral">{row.scope}</Badge>
          <StatusBadge
            status={
              row.action === "PUBLISH"
                ? "PUBLISHED"
                : row.action === "UNPUBLISH"
                  ? "UNPUBLISHED"
                  : "DRAFT"
            }
          />
        </div>
      ),
    },
    {
      key: "summary",
      header: "Summary",
      renderCell: (row) => <span className="text-sm text-foreground">{row.summary}</span>,
    },
    {
      key: "actor",
      header: "Actor",
      renderCell: (row) => <span className="text-xs text-muted-foreground">{row.actorLabel}</span>,
    },
  ];

  const sortedGallery = [...draft.gallery].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="space-y-6">
      {/* Header & Property Publication Bar */}
      <div className="flex flex-col gap-4 rounded-[20px] border border-border bg-card p-5 staynest-shadow-card lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              Website &amp; CMS Management
            </h1>
            <StatusBadge status={propCms.publicationStatus} />
            {hasAnyDraftChanges && (
              <Badge variant="warning" className="gap-1">
                <Clock className="h-3 w-3" />
                Unpublished Draft Changes
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Managing public discovery content for{" "}
            <span className="font-semibold text-foreground">{workspace.property.name}</span>{" "}
            (<code className="font-mono text-xs">{workspace.property.code}</code> ·{" "}
            <code className="font-mono text-xs">/{propCms.slug}</code>).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isPublished && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/properties/${propCms.slug}`} target="_blank">
                Live Page
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setActiveTab("preview")}
          >
            <Eye className="h-3.5 w-3.5" />
            Publication Preview
          </Button>
          {isPublished && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setActionError(null);
                setConfirmAction("UNPUBLISH");
              }}
            >
              Unpublish
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setActionError(null);
              setConfirmAction("PUBLISH");
            }}
          >
            <Globe className="h-3.5 w-3.5" />
            Publish Changes
          </Button>
        </div>
      </div>

      {hasUnsavedFormChanges && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-950"
        >
          <span className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4 text-amber-700" />
            You have unsaved edits in the current editor form. Save your draft before switching sections or refreshing.
          </span>
        </div>
      )}

      {/* 8-Section Tab Workspace */}
      <Tabs
        value={activeTab}
        onValueChange={(next) => {
          setActiveTab(next as CmsSectionKey);
          setHasUnsavedFormChanges(false);
        }}
        className="space-y-5"
      >
        <div className="overflow-x-auto pb-1">
          <TabsList aria-label="Website management sections" className="inline-flex w-max min-w-full justify-start">
            {CMS_TABS.map((tab) => (
              <TabsTrigger key={tab.key} value={tab.key}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {/* 1. WEBSITE OVERVIEW */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Public Listing Status
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <StatusBadge status={propCms.publicationStatus} />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {propCms.lastPublishedAtIso
                    ? `Published ${formatDateLabel(propCms.lastPublishedAtIso)}`
                    : "Not yet published"}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Room Categories Visible
                </p>
                <p className="mt-2 staynest-money text-2xl font-extrabold text-foreground">
                  {publishedRoomCatsCount} / {draft.roomCategories.length}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Configured public offerings
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Approved Public Photos
                </p>
                <p className="mt-2 staynest-money text-2xl font-extrabold text-foreground">
                  {publishedPhotosCount}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Ordered across property &amp; categories
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Amenities Highlighted
                </p>
                <p className="mt-2 staynest-money text-2xl font-extrabold text-foreground">
                  {draft.profile.amenityCodes.length}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Synced with active Dynamic Masters
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Publication Readiness Checklist</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {workspace.readinessChecks.map((check) => (
                  <div
                    key={check.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-border px-3.5 py-2.5 text-sm"
                  >
                    <span className="flex items-center gap-2.5">
                      {check.passed ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                      )}
                      <span>{check.label}</span>
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setActiveTab(check.sectionTarget)}
                    >
                      Review
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">CMS &amp; Operations Separation</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-muted-foreground">
                <div className="flex items-start gap-2.5 rounded-[12px] border border-border bg-muted/25 p-3">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div>
                    <p className="font-semibold text-foreground">
                      Public Presentation Only (Demo Session)
                    </p>
                    <p className="mt-1">
                      CMS drafts live separately from operational modules. Editing public descriptions, hiding a room category, or unpublishing a listing never modifies bookings, rooms, beds, residents, staff, finance, inventory, or Prompt 23 Settings.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 rounded-[12px] border border-border bg-muted/25 p-3">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div>
                    <p className="font-semibold text-foreground">Immutable Identifiers</p>
                    <p className="mt-1">
                      Property ID (<code className="font-mono">{workspace.property.id}</code>), Property Code (<code className="font-mono">{workspace.property.code}</code>), and URL Slug (<code className="font-mono">/{propCms.slug}</code>) stay locked so public links and resident records never break.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent CMS Publishing Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <DataTable
                data={workspace.auditHistory}
                columns={auditColumns}
                getRowKey={(row) => row.id}
                emptyTitle="No CMS actions recorded yet."
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* 2. HOMEPAGE CONTENT */}
        <TabsContent value="homepage">
          <WebsiteHomepageEditor
            key={`hp-${workspace.homepage.lastSavedAtIso}`}
            workspace={workspace}
            onDirtyChange={setHasUnsavedFormChanges}
            onRefresh={loadWorkspace}
          />
        </TabsContent>

        {/* 3. PROPERTY INFORMATION */}
        <TabsContent value="property">
          <WebsitePropertyEditor
            key={`prop-${propCms.lastSavedAtIso}`}
            workspace={workspace}
            onDirtyChange={setHasUnsavedFormChanges}
            onRefresh={loadWorkspace}
          />
        </TabsContent>

        {/* 4. ROOM CATEGORIES PRESENTATION */}
        <TabsContent value="room-categories" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Public Room Category Presentation</CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  Manage public visibility, descriptions, pricing notes, and display order. Hiding a room category leaves all physical rooms and resident allocations untouched.
                </p>
              </div>
              <Badge variant="lilac" className="gap-1">
                <Layers className="h-3.5 w-3.5" />
                {draft.roomCategories.length} Configured
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              {draft.roomCategories.map((rc) => (
                <div
                  key={rc.id}
                  className="flex flex-col gap-4 rounded-[16px] border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-muted-foreground">#{rc.sortOrder}</span>
                      <h3 className="text-base font-bold text-foreground">{rc.name}</h3>
                      <StatusBadge status={rc.publicationStatus} />
                      {rc.isFeatured && (
                        <Badge variant="lime" className="gap-1">
                          <Sparkles className="h-3 w-3" />
                          Featured
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{rc.shortDescription}</p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span>
                        {rc.sharingLabel} · {rc.coolingLabel} ·{" "}
                        {rc.occupancyMode === "EXCLUSIVE_ROOM" ? "Exclusive room" : "Per bed"}
                      </span>
                      <span>·</span>
                      <span className="staynest-money font-semibold text-foreground">
                        {formatWholeMoney(rc.monthlyRent, rc.currency)} /{" "}
                        {rc.occupancyMode === "EXCLUSIVE_ROOM" ? "room" : "bed"} / month
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <BedDouble className="h-3.5 w-3.5 text-primary" />
                        {rc.linkedPhysicalRoomCount} physical room(s) / {rc.linkedTotalBeds} bed(s)
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingRoomCategory(rc)}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit Presentation
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 5. PHOTO GALLERY MANAGER */}
        <TabsContent value="gallery" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">Approved Photo Gallery Manager</CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  Public fallback order strictly enforces:{" "}
                  <strong className="text-foreground">Approved Physical Room Photo</strong> →{" "}
                  <strong className="text-foreground">Room Category Photo</strong> →{" "}
                  <strong className="text-foreground">Property Cover Image</strong>.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setEditingGalleryAsset(null);
                  setGalleryDialogOpen(true);
                }}
              >
                <ImagePlus className="h-4 w-4" />
                Add Photo
              </Button>
            </CardHeader>

            <CardContent className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {sortedGallery.map((img, idx) => {
                const linkedCategory = img.roomCategoryId
                  ? draft.roomCategories.find((rc) => rc.id === img.roomCategoryId)
                  : undefined;

                return (
                  <div
                    key={img.id}
                    className="flex flex-col overflow-hidden rounded-[16px] border border-border bg-card"
                  >
                    <div className="relative aspect-[4/3] w-full bg-muted">
                      <Image
                        src={img.src}
                        alt={img.alt}
                        fill
                        unoptimized={!img.src.startsWith("/images/")}
                        sizes="400px"
                        className="object-cover"
                      />
                      <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
                        <Badge variant="neutral" className="bg-card/95">
                          #{img.sortOrder} · {img.association.replace("_", " ")}
                        </Badge>
                        {img.isCover && (
                          <Badge variant="lime" className="gap-1 shadow-xs">
                            <Star className="h-3 w-3" />
                            Primary Cover
                          </Badge>
                        )}
                      </div>
                      <div className="absolute right-2.5 top-2.5">
                        <StatusBadge status={img.isPublished ? "PUBLISHED" : "DRAFT"} />
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-foreground">{img.caption}</p>
                        <p className="text-xs text-muted-foreground line-clamp-2">{img.alt}</p>
                        {linkedCategory && (
                          <p className="text-[11px] font-medium text-primary">
                            Linked: {linkedCategory.name}
                            {img.roomNoLabel ? ` (${img.roomNoLabel})` : ""}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-border pt-2.5">
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            aria-label={`Move ${img.caption} up`}
                            disabled={idx === 0}
                            onClick={() => void handleGalleryMove(idx, -1)}
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="outline"
                            aria-label={`Move ${img.caption} down`}
                            disabled={idx === sortedGallery.length - 1}
                            onClick={() => void handleGalleryMove(idx, 1)}
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </Button>
                          {img.association === "PROPERTY" && !img.isCover && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => void handleSetCover(img.id)}
                            >
                              Set Cover
                            </Button>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => void handleToggleGalleryPublish(img)}
                          >
                            {img.isPublished ? "Hide" : "Show"}
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            aria-label={`Edit ${img.caption}`}
                            onClick={() => {
                              setEditingGalleryAsset(img);
                              setGalleryDialogOpen(true);
                            }}
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            aria-label={`Remove ${img.caption}`}
                            onClick={() => {
                              setActionError(null);
                              setPendingRemoveAsset(img);
                              setConfirmAction("REMOVE_IMAGE");
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 6. AMENITIES & FACILITIES */}
        <TabsContent value="amenities">
          <WebsiteAmenitiesEditor
            key={`am-${propCms.lastSavedAtIso}`}
            workspace={workspace}
            onDirtyChange={setHasUnsavedFormChanges}
            onRefresh={loadWorkspace}
          />
        </TabsContent>

        {/* 7. SEO & METADATA */}
        <TabsContent value="seo">
          <WebsiteSeoEditor
            key={`seo-${propCms.lastSavedAtIso}`}
            workspace={workspace}
            onDirtyChange={setHasUnsavedFormChanges}
            onRefresh={loadWorkspace}
          />
        </TabsContent>

        {/* 8. PUBLICATION PREVIEW */}
        <TabsContent value="preview">
          <WebsitePublicationPreview
            workspace={workspace}
            onOpenPublish={() => {
              setActionError(null);
              setConfirmAction("PUBLISH");
            }}
            onOpenUnpublish={() => {
              setActionError(null);
              setConfirmAction("UNPUBLISH");
            }}
            onOpenDiscard={() => {
              setActionError(null);
              setConfirmAction("DISCARD_DRAFT");
            }}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <WebsiteRoomCategoryDialog
        open={Boolean(editingRoomCategory)}
        onOpenChange={(open) => !open && setEditingRoomCategory(null)}
        propertyId={workspace.property.id}
        category={editingRoomCategory}
        availableAmenities={workspace.availableAmenities}
        onSaved={loadWorkspace}
      />

      <WebsiteGalleryDialog
        open={galleryDialogOpen}
        onOpenChange={(open) => {
          setGalleryDialogOpen(open);
          if (!open) setEditingGalleryAsset(null);
        }}
        propertyId={workspace.property.id}
        asset={editingGalleryAsset}
        roomCategories={draft.roomCategories}
        onSaved={loadWorkspace}
      />

      <WebsiteActionConfirmDialog
        action={confirmAction}
        propertyName={workspace.property.name}
        targetLabel={pendingRemoveAsset?.caption}
        readinessIssueCount={readinessFailures}
        hasHomepageDraftChanges={workspace.homepage.hasUnpublishedDraftChanges}
        isSubmitting={actionSubmitting}
        errorMessage={actionError}
        onClose={() => {
          setConfirmAction(null);
          setPendingRemoveAsset(null);
          setActionError(null);
        }}
        onConfirm={handleConfirmAction}
      />
    </div>
  );
}
