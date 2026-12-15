import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PublicHomepageContentDto } from "@/types/entities";

export interface HeroSectionProps {
  content: PublicHomepageContentDto["hero"];
}

export function HeroSection({ content }: HeroSectionProps) {
  return (
    <section
      aria-labelledby="public-hero-heading"
      className="staynest-hero overflow-hidden p-6 sm:p-10 lg:p-12"
    >
      <div className="grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">
        <div className="space-y-5">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-lime">
            {content.eyebrow}
          </p>
          <h1
            id="public-hero-heading"
            className="text-3xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-[48px]"
          >
            {content.headline}
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
            {content.subheadline}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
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
              <a href={content.secondaryCtaHref}>
                <Compass className="h-4 w-4" aria-hidden="true" />
                {content.secondaryCtaLabel}
              </a>
            </Button>
          </div>
        </div>

        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px] border border-white/15 bg-white/5 staynest-shadow-raised">
          <Image
            src={content.heroImage.src}
            alt={content.heroImage.alt}
            width={content.heroImage.width}
            height={content.heroImage.height}
            unoptimized={!content.heroImage.src.startsWith("/images/")}
            priority
            sizes="(max-width: 1024px) 100vw, 45vw"
            className="h-full w-full object-cover"
          />
        </div>
      </div>
    </section>
  );
}
