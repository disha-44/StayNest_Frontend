import { Star } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface StarRatingProps {
  rating: number;
  maxStars?: number;
  size?: "sm" | "md";
  label?: string;
  className?: string;
}

export function StarRating({
  rating,
  maxStars = 5,
  size = "sm",
  label,
  className,
}: StarRatingProps) {
  const safeRating = Math.max(0, Math.min(maxStars, rating));
  const roundedFill = Math.round(safeRating);
  const iconSize = size === "md" ? "h-5 w-5" : "h-4 w-4";
  const accessibleLabel =
    label ?? `${safeRating % 1 === 0 ? safeRating : safeRating.toFixed(1)} out of ${maxStars} stars`;

  return (
    <span
      role="img"
      aria-label={accessibleLabel}
      className={cn("inline-flex items-center gap-0.5", className)}
    >
      {Array.from({ length: maxStars }).map((_, idx) => {
        const isFilled = idx < roundedFill;
        return (
          <Star
            key={idx}
            aria-hidden="true"
            className={cn(
              iconSize,
              isFilled
                ? "fill-amber-400 text-amber-500"
                : "fill-transparent text-border",
            )}
          />
        );
      })}
    </span>
  );
}
