import Link from "next/link";
import { BrandMark } from "@/components/shared/brand-mark";
import type { PublicHomepageContentDto } from "@/types/entities";

export interface PublicFooterProps {
  demoContact?: PublicHomepageContentDto["demoContact"];
}

const DEFAULT_DEMO_CONTACT: PublicHomepageContentDto["demoContact"] = {
  label: "Demo Contact Details (Illustrative Only)",
  email: "hello@staynest-demo.example",
  phone: "+91 00000 00000 (Demo)",
  address: "Demo Property Desk · Sample Locality, Kolkata",
};

export function PublicFooter({ demoContact = DEFAULT_DEMO_CONTACT }: PublicFooterProps) {
  return (
    <footer className="border-t border-border bg-brand-dark text-white">
      <div className="mx-auto max-w-[1440px] px-[var(--page-gutter)] py-12">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <BrandMark href="/" inverted />
            <p className="max-w-xs text-sm leading-relaxed text-white/75">
              Thoughtfully managed PGs, hostels, and co-living spaces built for comfortable
              everyday living.
            </p>
            <p className="inline-flex rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-brand-lime">
              Illustrative Demo Dataset
            </p>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-white/60">
              Quick Navigation
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/"
                  className="inline-flex min-h-[36px] items-center text-white/85 hover:text-brand-lime staynest-focus rounded-md"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/properties"
                  className="inline-flex min-h-[36px] items-center text-white/85 hover:text-brand-lime staynest-focus rounded-md"
                >
                  Explore PGs
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="inline-flex min-h-[36px] items-center text-white/85 hover:text-brand-lime staynest-focus rounded-md"
                >
                  About StayNest
                </Link>
              </li>
              <li>
                <Link
                  href="/faq"
                  className="inline-flex min-h-[36px] items-center text-white/85 hover:text-brand-lime staynest-focus rounded-md"
                >
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link
                  href="/rules"
                  className="inline-flex min-h-[36px] items-center text-white/85 hover:text-brand-lime staynest-focus rounded-md"
                >
                  House Rules
                </Link>
              </li>
              <li>
                <Link
                  href="/menu"
                  className="inline-flex min-h-[36px] items-center text-white/85 hover:text-brand-lime staynest-focus rounded-md"
                >
                  Sample Meal Menu
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="inline-flex min-h-[36px] items-center text-white/85 hover:text-brand-lime staynest-focus rounded-md"
                >
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-white/60">
              Accommodations &amp; Portals
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/properties?cooling=AC"
                  className="inline-flex min-h-[36px] items-center text-white/85 hover:text-brand-lime staynest-focus rounded-md"
                >
                  AC Rooms &amp; Suites
                </Link>
              </li>
              <li>
                <Link
                  href="/properties?sharing=SINGLE"
                  className="inline-flex min-h-[36px] items-center text-white/85 hover:text-brand-lime staynest-focus rounded-md"
                >
                  Single Sharing Rooms
                </Link>
              </li>
              <li>
                <Link
                  href="/properties?sharing=DOUBLE"
                  className="inline-flex min-h-[36px] items-center text-white/85 hover:text-brand-lime staynest-focus rounded-md"
                >
                  Double Sharing Rooms
                </Link>
              </li>
              <li>
                <Link
                  href="/list-your-property"
                  className="inline-flex min-h-[36px] items-center text-white/85 hover:text-brand-lime staynest-focus rounded-md"
                >
                  List Your Property
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="inline-flex min-h-[36px] items-center text-white/85 hover:text-brand-lime staynest-focus rounded-md"
                >
                  Resident / Owner Login
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-white/60">
              {demoContact.label}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-white/80">
              <li>{demoContact.address}</li>
              <li>{demoContact.email}</li>
              <li>{demoContact.phone}</li>
              <li className="pt-1">
                <Link
                  href="/faq"
                  className="inline-flex min-h-[36px] items-center font-semibold text-brand-lime hover:underline staynest-focus rounded-md"
                >
                  Frequently Asked Questions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-white/15 pt-6 text-xs text-white/65 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; 2026 StayNest Demo Platform. Sample content for demonstration.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link
              href="/terms"
              className="inline-flex min-h-[36px] items-center hover:text-white staynest-focus rounded-sm"
            >
              Terms &amp; Conditions
            </Link>
            <Link
              href="/privacy"
              className="inline-flex min-h-[36px] items-center hover:text-white staynest-focus rounded-sm"
            >
              Privacy Policy
            </Link>
            <Link
              href="/cancellation-policy"
              className="inline-flex min-h-[36px] items-center hover:text-white staynest-focus rounded-sm"
            >
              Cancellation &amp; Refund Policy
            </Link>
            <Link
              href="/faq"
              className="inline-flex min-h-[36px] items-center hover:text-white staynest-focus rounded-sm"
            >
              FAQ
            </Link>
            <Link
              href="/rules"
              className="inline-flex min-h-[36px] items-center hover:text-white staynest-focus rounded-sm"
            >
              House Rules
            </Link>
            <Link
              href="/menu"
              className="inline-flex min-h-[36px] items-center hover:text-white staynest-focus rounded-sm"
            >
              Meal Menu
            </Link>
            <Link
              href="/list-your-property"
              className="inline-flex min-h-[36px] items-center hover:text-white staynest-focus rounded-sm"
            >
              List Your Property
            </Link>
            <Link
              href="/contact"
              className="inline-flex min-h-[36px] items-center hover:text-white staynest-focus rounded-sm"
            >
              Contact
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
