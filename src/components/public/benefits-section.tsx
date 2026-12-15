import { Building2, ClipboardCheck, Search, Sparkles, Wallet } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { PublicBenefitDto, PublicHomepageContentDto } from "@/types/entities";

const BENEFIT_ICONS: Record<
  PublicBenefitDto["iconKey"],
  React.ComponentType<{ className?: string }>
> = {
  search: Search,
  wallet: Wallet,
  sparkles: Sparkles,
  clipboard: ClipboardCheck,
  building: Building2,
};

export interface BenefitsSectionProps {
  content: PublicHomepageContentDto["benefits"];
}

export function BenefitsSection({ content }: BenefitsSectionProps) {
  return (
    <section aria-labelledby="benefits-heading" className="space-y-6">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">
          {content.eyebrow}
        </p>
        <h2
          id="benefits-heading"
          className="mt-1.5 text-2xl font-extrabold text-foreground sm:text-3xl"
        >
          {content.heading}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
          {content.subheading}
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {content.items.map((item) => {
          const Icon = BENEFIT_ICONS[item.iconKey];
          return (
            <Card key={item.id} className="flex flex-col gap-3.5 p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-[14px] bg-secondary text-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold text-foreground">{item.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
