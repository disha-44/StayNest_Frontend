import { BedDouble, Compass, Send } from "lucide-react";
import { Card } from "@/components/ui/card";
import type {
  PublicHomepageContentDto,
  PublicHowItWorksStepDto,
} from "@/types/entities";

const STEP_ICONS: Record<
  PublicHowItWorksStepDto["iconKey"],
  React.ComponentType<{ className?: string }>
> = {
  compass: Compass,
  bed: BedDouble,
  send: Send,
};

export interface HowItWorksProps {
  content: PublicHomepageContentDto["howItWorks"];
}

export function HowItWorks({ content }: HowItWorksProps) {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="scroll-mt-24 space-y-6 rounded-[28px] border border-border bg-card p-6 sm:p-8 lg:p-10 staynest-shadow-card"
    >
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary">
          {content.eyebrow}
        </p>
        <h2
          id="how-it-works-heading"
          className="mt-1.5 text-2xl font-extrabold text-foreground sm:text-3xl"
        >
          {content.heading}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">
          {content.subheading}
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {content.steps.map((step) => {
          const Icon = STEP_ICONS[step.iconKey];
          return (
            <Card
              key={step.stepNumber}
              className="relative flex flex-col gap-3.5 bg-background/60 p-6 shadow-none"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-dark text-sm font-extrabold text-brand-lime staynest-money">
                  0{step.stepNumber}
                </span>
                <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-secondary text-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
              </div>
              <h3 className="text-lg font-bold text-foreground">{step.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {step.description}
              </p>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
