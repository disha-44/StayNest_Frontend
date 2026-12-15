import { Badge } from "@/components/ui/badge";
import { getStatusPresentation, type StatusTone } from "@/lib/constants/status";
import { cn } from "@/lib/utils/cn";

const DOT_TONE_CLASSES: Record<StatusTone, string> = {
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
  neutral: "bg-muted-foreground",
  lilac: "bg-primary",
};

export interface StatusBadgeProps {
  status: string;
  showDot?: boolean;
  className?: string;
}

export function StatusBadge({
  status,
  showDot = true,
  className,
}: StatusBadgeProps) {
  const presentation = getStatusPresentation(status);
  return (
    <Badge variant={presentation.tone} className={className}>
      {showDot && (
        <span
          aria-hidden="true"
          className={cn("h-1.5 w-1.5 rounded-full", DOT_TONE_CLASSES[presentation.tone])}
        />
      )}
      <span>{presentation.label}</span>
    </Badge>
  );
}
