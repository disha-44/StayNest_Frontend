"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { RoomIllustration } from "@/components/shared/room-illustration";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils/cn";
import type { PublicPropertyImageDto } from "@/types/entities";

export interface PropertyGalleryProps {
  propertyName: string;
  images: PublicPropertyImageDto[];
  disclosureText?: string;
  getImageBadge?: (index: number) => string | null;
}

export function PropertyGallery({
  propertyName,
  images,
  disclosureText,
  getImageBadge,
}: PropertyGalleryProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const [zoomOpen, setZoomOpen] = React.useState(false);

  const hasImages = images.length > 0;
  const safeIndex = hasImages ? Math.min(activeIndex, images.length - 1) : 0;
  const currentImage = hasImages ? images[safeIndex] : null;

  const goPrev = React.useCallback(() => {
    if (images.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
  }, [images.length]);

  const goNext = React.useCallback(() => {
    if (images.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % images.length);
  }, [images.length]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      e.stopPropagation();
      goPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      e.stopPropagation();
      goNext();
    }
  };

  if (!currentImage) {
    return (
      <div className="overflow-hidden rounded-[20px] border border-border bg-card staynest-shadow-card">
        <div className="aspect-[16/10] w-full">
          <RoomIllustration label={`${propertyName} illustrative placeholder`} />
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label={`${propertyName} photo gallery`}
      onKeyDown={handleKeyDown}
      className="space-y-3"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[20px] border border-border bg-muted staynest-shadow-card">
        <Image
          src={currentImage.src}
          alt={currentImage.alt}
          width={currentImage.width}
          height={currentImage.height}
          unoptimized={!currentImage.src.startsWith("/images/")}
          priority
          sizes="(max-width: 1024px) 100vw, 65vw"
          className="h-full w-full object-cover"
        />

        {getImageBadge?.(safeIndex) && (
          <span className="absolute left-3 top-3 rounded-full bg-brand-dark/80 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
            {getImageBadge(safeIndex)}
          </span>
        )}

        {images.length > 1 && (
          <div className="absolute inset-x-3 top-1/2 flex -translate-y-1/2 items-center justify-between pointer-events-none">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Previous image"
              onClick={goPrev}
              className="pointer-events-auto bg-card/90 backdrop-blur-xs"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Next image"
              onClick={goNext}
              className="pointer-events-auto bg-card/90 backdrop-blur-xs"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </Button>
          </div>
        )}

        <div className="absolute bottom-3 right-3 flex items-center gap-2">
          <span className="rounded-full bg-brand-dark/85 px-3 py-1.5 text-xs font-semibold text-white staynest-money">
            {safeIndex + 1} / {images.length}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Enlarge property image"
            onClick={() => setZoomOpen(true)}
            className="bg-card/95 backdrop-blur-xs"
          >
            <Expand className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Zoom</span>
          </Button>
        </div>
      </div>

      {images.length > 1 && (
        <div
          className="flex gap-2.5 overflow-x-auto pb-1"
          role="list"
          aria-label="Property gallery thumbnails"
        >
          {images.map((img, idx) => {
            const isSelected = idx === safeIndex;
            return (
              <button
                key={`${img.src}-${idx}`}
                type="button"
                aria-label={`View image ${idx + 1}: ${img.alt}`}
                aria-current={isSelected ? "true" : undefined}
                onClick={() => setActiveIndex(idx)}
                className={cn(
                  "relative h-16 w-24 shrink-0 overflow-hidden rounded-[12px] border-2 transition-all staynest-focus cursor-pointer",
                  isSelected
                    ? "border-primary ring-2 ring-primary/20"
                    : "border-border opacity-80 hover:opacity-100",
                )}
              >
                <Image
                  src={img.src}
                  alt=""
                  width={img.width}
                  height={img.height}
                  unoptimized={!img.src.startsWith("/images/")}
                  sizes="96px"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        {disclosureText ??
          "Images illustrate room style and common areas; live bed availability is confirmed during inquiry."}
      </p>

      <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
        <DialogContent className="max-w-[820px]" onKeyDown={handleKeyDown}>
          <DialogHeader>
            <DialogTitle>{propertyName}</DialogTitle>
            <DialogDescription>{currentImage.alt}</DialogDescription>
          </DialogHeader>
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[14px] border border-border bg-muted">
            <Image
              src={currentImage.src}
              alt={currentImage.alt}
              width={currentImage.width}
              height={currentImage.height}
              unoptimized={!currentImage.src.startsWith("/images/")}
              sizes="(max-width: 768px) 100vw, 820px"
              className="h-full w-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="flex items-center justify-between pt-1">
              <Button variant="outline" size="sm" onClick={goPrev}>
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </Button>
              <span className="staynest-money text-xs font-semibold text-muted-foreground">
                Image {safeIndex + 1} of {images.length}
              </span>
              <Button variant="outline" size="sm" onClick={goNext}>
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
