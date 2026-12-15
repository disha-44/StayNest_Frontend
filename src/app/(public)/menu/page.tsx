import type { Metadata } from "next";
import { MealMenuView } from "@/components/public/meal-menu-view";
import { buildPublicMetadata } from "@/lib/config/seo";

export const metadata: Metadata = buildPublicMetadata({
  title: "Sample Meal Menu",
  description:
    "Preview an illustrative weekly PG and co-living meal schedule across breakfast, lunch, evening snacks, and dinner.",
  canonicalPath: "/menu",
});

export default function MealMenuPage() {
  return <MealMenuView />;
}
