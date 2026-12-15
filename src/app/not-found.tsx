import Link from "next/link";
import { ArrowLeft, SearchX } from "lucide-react";
import { EmptyState } from "@/components/feedback/empty-state";
import { PublicFooter } from "@/components/public/public-footer";
import { PublicHeader } from "@/components/public/public-header";
import { Button } from "@/components/ui/button";

export default function GlobalNotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 items-center justify-center px-[var(--page-gutter)] py-12">
        <div className="w-full max-w-xl">
          <EmptyState
            headingAs="h1"
            icon={<SearchX className="h-6 w-6" aria-hidden="true" />}
            title="Page not found"
            description="The StayNest page you are looking for does not exist yet or may have moved."
            action={
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button variant="primary" asChild>
                  <Link href="/properties">
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Back to Properties
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/">Go to Homepage</Link>
                </Button>
              </div>
            }
          />
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
