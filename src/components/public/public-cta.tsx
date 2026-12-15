import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PublicHomepageContentDto } from "@/types/entities";

export interface PublicCTAProps {
  content: PublicHomepageContentDto["cta"];
}

export function PublicCTA({ content }: PublicCTAProps) {
  return (
    <section
      aria-labelledby="public-cta-heading"
      className="staynest-hero flex flex-col items-start justify-between gap-6 p-7 sm:p-10 lg:flex-row lg:items-center"
    >
      <div className="max-w-2xl space-y-2.5">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-lime">
          {content.eyebrow}
        </p>
        <h2
          id="public-cta-heading"
          className="text-2xl font-extrabold text-white sm:text-3xl lg:text-4xl"
        >
          {content.headline}
        </h2>
        <p className="text-sm leading-relaxed text-white/80 sm:text-base">
          {content.description}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="lime" size="lg" asChild>
          <Link href={content.primaryCtaHref}>
            {content.primaryCtaLabel}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>

        <Button
          variant="outline"
          size="lg"
          className="border-white/30 bg-white/10 text-white hover:bg-white/20"
          asChild
        >
          <Link href={content.secondaryCtaHref}>{content.secondaryCtaLabel}</Link>
        </Button>
      </div>
    </section>
  );
}
