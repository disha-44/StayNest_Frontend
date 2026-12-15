import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CardSkeleton } from "@/components/feedback/skeleton";
import { OwnerModulePlaceholder } from "@/components/owner/owner-module-placeholder";
import {
  getOwnerModuleDefinition,
  OWNER_MODULE_LIST,
} from "@/lib/config/owner-modules";

export function generateStaticParams() {
  return OWNER_MODULE_LIST.filter(
    (mod) =>
      mod.section !== "rooms" &&
      mod.section !== "bookings" &&
      mod.section !== "residents" &&
      mod.section !== "staff" &&
      mod.section !== "inventory" &&
      mod.section !== "finance" &&
      mod.section !== "services" &&
      mod.section !== "reports" &&
      mod.section !== "settings" &&
      mod.section !== "website",
  ).map((mod) => ({
    section: mod.section,
  }));
}

export default async function OwnerModuleSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const definition = getOwnerModuleDefinition(section);

  if (!definition) {
    notFound();
  }

  return (
    <Suspense
      fallback={
        <div className="grid gap-4 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      }
    >
      <OwnerModulePlaceholder definition={definition} />
    </Suspense>
  );
}
