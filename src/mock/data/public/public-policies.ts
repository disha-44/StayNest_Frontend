import type { PublicPolicyPageDto, PublicPolicySlug } from "@/types/entities";

const COMMON_LAST_UPDATED_PLACEHOLDER =
  "Draft revision — pending legal approval (effective date to be added before live launch)";

export const MOCK_PUBLIC_POLICIES: Record<PublicPolicySlug, PublicPolicyPageDto> = {
  terms: {
    slug: "terms",
    eyebrow: "DRAFT PLATFORM TERMS · PENDING LEGAL REVIEW",
    breadcrumbLabel: "Terms & Conditions",
    title: "Terms & Conditions (Draft)",
    subtitle:
      "Illustrative outline describing the intended relationship between visitors, prospective residents, property operators, and the StayNest platform.",
    draftStatusBadge: "Illustrative Draft · Pending Legal Review",
    lastUpdatedLabel: COMMON_LAST_UPDATED_PLACEHOLDER,
    demoNotice:
      "Draft / Demo Disclosure: This page is an illustrative placeholder prepared for platform preview and is not a legally approved or binding contract. StayNest currently operates as a frontend demo using synthetic listings and does not process payments or confirm live accommodations.",
    sections: [
      {
        id: "introduction-acceptance",
        heading: "1. Introduction and Draft Status",
        summary: "Scope of these illustrative Terms & Conditions.",
        paragraphs: [
          "These draft Terms & Conditions outline how visitors, prospective residents, and property operators are expected to interact with the StayNest website and portals in a future production deployment.",
          "While browsing this preview release, all property catalogs, sample rules, reviews, and inquiry receipts are illustrative demo workflows only. Final binding terms must undergo formal legal review before commercial operation.",
        ],
      },
      {
        id: "platform-description",
        heading: "2. StayNest Platform vs. Property Agreements",
        summary: "Clear separation between platform software and accommodation providers.",
        paragraphs: [
          "StayNest is designed as an accommodation discovery and multi-property PG, hostel, and co-living management software platform. StayNest helps prospective residents browse room categories and helps property operators organize inquiries and daily operations.",
          "Independent PG owners, hostel operators, and co-living property managers remain responsible for operating their properties, verifying residency eligibility, setting house rules, and executing resident accommodation agreements.",
        ],
        bullets: [
          "Platform usage terms govern access to the StayNest website and digital tools.",
          "Property stay agreements govern residency rights, monthly rent, deposits, notice periods, and house conduct between the property operator and the resident.",
        ],
      },
      {
        id: "guest-responsibilities",
        heading: "3. Guest and Prospective Resident Responsibilities",
        paragraphs: [
          "Visitors submitting general inquiries, availability checks, or walkthrough requests are expected to provide accurate contact information and select their preferred move-in timeframe honestly.",
          "Before entering into any live stay arrangement, prospective residents should review the specific property's house rules, pricing inclusions, deposit terms, and written agreement directly with the property team.",
        ],
      },
      {
        id: "owner-responsibilities",
        heading: "4. Property Owner & Operator Responsibilities",
        paragraphs: [
          "Property owners expressing interest via List Your Property agree to share truthful property details, accommodation classifications (Ladies PG, Gents PG, or Co-living), and facility descriptions during onboarding review.",
          "Operators are responsible for keeping room category configurations, pricing expectations, meal availability, and property-level policies accurate and current once onboarded.",
        ],
      },
      {
        id: "information-accuracy",
        heading: "5. Accuracy of Property Information",
        paragraphs: [
          "Room category listings, photographs, starting rents, and sample amenities are structured to provide clear upfront expectations. However, catalog pages and photographs illustrate room types and common spaces rather than specific physical beds.",
          "Neither StayNest nor property listings guarantee real-time room condition or bed occupancy from public catalog views alone.",
        ],
      },
      {
        id: "inquiries-and-visits",
        heading: "6. Inquiry and Visit Requests",
        paragraphs: [
          "Submitting Send Inquiry, Inquire About Availability, or Request a Visit expresses interest and provides the property desk with your contact details and preferred dates.",
          "Submitting an inquiry or visit request does not reserve a bed, lock pricing, or guarantee an appointment slot until confirmed directly by the property management team.",
        ],
      },
      {
        id: "booking-and-availability",
        heading: "7. Booking and Availability Clarification",
        paragraphs: [
          "Public search filters and room category pages allow browsing by locality, budget, cooling, accommodation type, and preferred move-in date. Appearing in search results does not constitute an offer or guarantee of bed availability.",
          "Live bed allocation, date-window verification, and formal resident onboarding occur only through verified booking and operator confirmation workflows.",
        ],
      },
      {
        id: "payments-and-deposits",
        heading: "8. Payments and Security Deposits",
        paragraphs: [
          "Rent intervals, security deposits, utility charges, and optional meal fees displayed on StayNest depend on the room category and the specific property agreement executed by the operator and resident.",
          "No online payments, card authorizations, UPI transfers, or refundable deposit holds are processed on this demo website.",
        ],
      },
      {
        id: "cancellation-reference",
        heading: "9. Cancellation and Refund Policy Reference",
        paragraphs: [
          "Any future advance, deposit, walkthrough cancellation, or booking modification is subject to the applicable property's disclosed written policy and our draft Cancellation & Refund Policy.",
          "Visitors should review property-specific terms prior to confirming a stay or making any payment in a live deployment.",
        ],
      },
      {
        id: "prohibited-activities",
        heading: "10. Prohibited Activities and Misuse",
        paragraphs: [
          "Users must not misuse public inquiry forms, contact forms, or owner lead forms.",
        ],
        bullets: [
          "Do not submit false identities, misleading contact details, or automated spam inquiries.",
          "Do not attempt to scrape private records, bypass access checks, or disrupt site operation.",
          "Do not impersonate property operators, StayNest personnel, or current residents.",
        ],
      },
      {
        id: "limitation-responsibility",
        heading: "11. Limitation of Responsibility",
        paragraphs: [
          "Because this platform preview uses illustrative content and demo repositories, StayNest makes no warranty regarding property availability, third-party suitability, uninterrupted service, or commercial outcomes.",
          "Nothing on this draft page creates a binding lease, brokerage guarantee, or warranty of fitness for a particular stay.",
        ],
      },
      {
        id: "changes-to-terms",
        heading: "12. Changes to These Terms",
        paragraphs: [
          "Before any live launch, and periodically thereafter, these Terms & Conditions will be revised following formal legal review. Updated drafts will indicate an official effective date once approved.",
        ],
      },
      {
        id: "contact-information",
        heading: "13. Contact Information",
        paragraphs: [
          "For questions regarding these draft terms or the demo experience, please reach out via the StayNest Contact page using the demo desk inquiry form.",
        ],
      },
    ],
    crossLinks: [
      {
        label: "Privacy Policy (Draft)",
        href: "/privacy",
        description: "See how future production data handling differs from current browser-only demo behavior.",
      },
      {
        label: "Cancellation & Refund Policy (Draft)",
        href: "/cancellation-policy",
        description: "Understand inquiry cancellations, visit rescheduling, and property-specific booking terms.",
      },
      {
        label: "Sample House Rules",
        href: "/rules",
        description: "Review illustrative property-level conduct and visitor policy templates.",
      },
    ],
    contactPrompt: {
      heading: "Questions about these draft platform terms?",
      description:
        "Use the Contact page to send feedback on platform workflows or review individual property profiles.",
      primaryCtaLabel: "Contact Demo Desk",
      primaryCtaHref: "/contact",
      secondaryCtaLabel: "Explore Sample Properties",
      secondaryCtaHref: "/properties",
    },
  },

  privacy: {
    slug: "privacy",
    eyebrow: "DRAFT PRIVACY NOTICE · DEMO VS. FUTURE SCOPE",
    breadcrumbLabel: "Privacy Policy",
    title: "Privacy Policy (Draft)",
    subtitle:
      "Transparent draft explaining the categories of information a live StayNest deployment may collect, contrasted clearly with current browser demo behavior.",
    draftStatusBadge: "Illustrative Draft · Pending Legal Review",
    lastUpdatedLabel: COMMON_LAST_UPDATED_PLACEHOLDER,
    demoNotice:
      "Important Demo Notice: This frontend demo does not connect to a backend database, transmit real emails or SMS messages, or store verified resident profiles. Any form submission currently creates synthetic local session feedback only.",
    sections: [
      {
        id: "demo-vs-production",
        heading: "1. Current Demo Behavior vs. Future Live Platform",
        summary: "Clear distinction between present mock frontend state and future backend storage.",
        paragraphs: [
          "In the current Phase 02 frontend preview, StayNest operates solely on synthetic mock data. Inquiry submissions, contact messages, and owner listing leads generate local reference IDs inside browser memory without sending data to external servers.",
          "The sections below describe the categories of personal and property information a real, backend-connected StayNest deployment would expect to process once formally launched and legally approved.",
        ],
        note: "This draft does not claim active compliance certifications or live production data-protection audits.",
      },
      {
        id: "owner-contact-info",
        heading: "2. Property Owner Contact Information",
        paragraphs: [
          "When PG, hostel, or co-living operators submit a listing enquiry, a live system may collect their name, mobile number, optional email address, and onboarding notes so the onboarding team can follow up.",
          "Sensitive KYC documents, identity numbers, or bank payout credentials are not requested through the public List Your Property enquiry form.",
        ],
      },
      {
        id: "resident-prospective-info",
        heading: "3. Resident and Prospective Resident Information",
        paragraphs: [
          "Prospective residents submitting accommodation inquiries provide basic contact details (such as full name and Indian mobile number) along with stay preferences.",
          "Inside a real resident portal deployment, verified residents would access stay records, billing summaries, and support requests maintained by their property operator. Private resident records are never published to public property pages.",
        ],
      },
      {
        id: "property-info",
        heading: "4. Property & Catalog Information",
        paragraphs: [
          "Public property pages display general locality descriptions, room categories, monthly rents, amenities, and explicitly public-approved photographs.",
          "Internal physical room numbers, bed allocation maps, resident photos, and occupant rosters remain excluded from public views.",
        ],
      },
      {
        id: "inquiry-visit-info",
        heading: "5. Inquiry and Visit Request Details",
        paragraphs: [
          "StayNest captures selected property context, room category interest, preferred move-in or visit dates, and optional notes submitted through Send Inquiry, Inquire About Availability, or Request a Visit.",
        ],
      },
      {
        id: "account-and-auth",
        heading: "6. Account and Authentication Information",
        paragraphs: [
          "The current Sign In page uses a Phase 01 role-workspace demo entry selector and does not verify passwords against a live identity provider.",
          "In a future production deployment, authenticated sessions would handle account identifiers, role permissions (Owner, Resident, or Staff), and session tokens securely according to final approved architecture.",
        ],
      },
      {
        id: "device-and-usage",
        heading: "7. Device and Usage Information",
        paragraphs: [
          "In a standard web deployment, hosting infrastructure may log basic technical request details (such as page routes, error diagnostics, browser viewport characteristics, and request identifiers) to diagnose failures and protect reliability.",
          "This draft does not authorize undisclosed advertising trackers or third-party behavioral ad profiling.",
        ],
      },
      {
        id: "why-used",
        heading: "8. Why Information May Be Used",
        bullets: [
          "To route property, room-availability, and walkthrough inquiries to the appropriate property desk.",
          "To review property listing enquiries submitted by accommodation operators.",
          "To maintain catalog accuracy, troubleshoot errors, and support resident/property workflows in future portals.",
        ],
        paragraphs: [
          "Any future processing purposes beyond enquiry fulfillment or stay administration must be transparently disclosed prior to collection.",
        ],
      },
      {
        id: "sharing-property-personnel",
        heading: "9. Sharing with Property Management Personnel",
        paragraphs: [
          "In a live system, inquiry and visit details submitted for a specific residence are intended to be shared with the relevant property owner, manager, or authorized desk staff responsible for responding to your request.",
          "Resident stay information is not intended to be shared publicly with unrelated third parties.",
        ],
      },
      {
        id: "data-retention",
        heading: "10. Data Retention Considerations",
        paragraphs: [
          "Formal retention schedules—governing how long inquiries, owner leads, and operational records are stored or purged—must be established alongside legal review before production launch.",
          "In the current demo build, mock submission state persists only for your local browser session and clears upon page reload.",
        ],
      },
      {
        id: "data-security",
        heading: "11. General Security Practices",
        paragraphs: [
          "StayNest is structured with separation between public catalog views and role-restricted portal boundaries, as well as strict validation on public redirect URLs and input forms.",
          "At a general level, a live deployment should combine access controls, transport security, and least-privilege handling. StayNest makes no claim of external security certification at this draft stage.",
        ],
      },
      {
        id: "rights-contact-updates",
        heading: "12. User Rights, Contact Process, and Policy Updates",
        paragraphs: [
          "In a production deployment, individuals would be able to request access, correction, or deletion of inquiry and account records via the StayNest Contact desk or their property administrator.",
          "Draft updates will appear here before a final effective date is published.",
        ],
      },
    ],
    crossLinks: [
      {
        label: "Terms & Conditions (Draft)",
        href: "/terms",
        description: "Review platform roles, inquiry behavior, and operator vs. platform responsibilities.",
      },
      {
        label: "Cancellation & Refund Policy (Draft)",
        href: "/cancellation-policy",
        description: "Read how inquiries, visits, and property-specific cancellations are handled.",
      },
      {
        label: "Frequently Asked Questions",
        href: "/faq",
        description: "Common questions on public property privacy, gallery imagery, and inquiries.",
      },
    ],
    contactPrompt: {
      heading: "Questions about privacy or demo data handling?",
      description:
        "Reach out through our Contact page if you have questions about how information flows in this preview.",
      primaryCtaLabel: "Contact Demo Desk",
      primaryCtaHref: "/contact",
      secondaryCtaLabel: "List Your Property",
      secondaryCtaHref: "/list-your-property",
    },
  },

  "cancellation-policy": {
    slug: "cancellation-policy",
    eyebrow: "DRAFT POLICY OUTLINE · NO FIXED GUARANTEES",
    breadcrumbLabel: "Cancellation & Refund Policy",
    title: "Cancellation & Refund Policy (Draft)",
    subtitle:
      "Illustrative overview of how inquiry cancellations, visit rescheduling, and future property-level booking or refund terms are separated across StayNest.",
    draftStatusBadge: "Illustrative Draft · Pending Legal Approval",
    lastUpdatedLabel: COMMON_LAST_UPDATED_PLACEHOLDER,
    demoNotice:
      "Illustrative Policy Notice: This draft is pending formal legal and commercial approval. No bookings, deposits, advance payments, or automated refunds are processed in the current frontend demo, and no fixed refund percentages or timelines are promised here.",
    sections: [
      {
        id: "inquiry-cancellation",
        heading: "1. Inquiry Cancellation",
        summary: "General inquiries and availability inquiries involve zero payment or bed hold.",
        paragraphs: [
          "Submitting a General Property Inquiry or Availability Inquiry on StayNest is solely a request for information. It does not create a reservation, hold a room, or incur any fee.",
          "If your plans change, you may disregard or withdraw your inquiry at any time simply by letting the property team know when they follow up.",
        ],
      },
      {
        id: "visit-cancellation",
        heading: "2. Visit Cancellation or Rescheduling",
        paragraphs: [
          "Walkthrough requests submitted via Request a Visit are coordinated directly with the property team. No booking commitment is formed by requesting a visit.",
          "If you need to cancel or reschedule a scheduled property visit, please contact the property team in advance using the contact details provided during visit coordination.",
        ],
      },
      {
        id: "booking-cancellation",
        heading: "3. Booking Cancellation Considerations",
        paragraphs: [
          "In a future live booking workflow, cancellation conditions depend on the booking stage, notice provided prior to move-in, and the specific agreement accepted at the time of confirmation.",
          "Because PGs, hostels, and co-living spaces manage rooms differently, actual cancellation terms must be presented clearly to the resident before any real booking is finalized.",
        ],
      },
      {
        id: "deposits-and-advances",
        heading: "4. Security Deposit and Advance Payment Considerations",
        paragraphs: [
          "Security deposits, token advances, and initial monthly rent charges—when applicable in a live property onboarding—are governed by the written terms provided by the individual property operator.",
          "StayNest does not collect security deposits or booking advances on this public preview site.",
        ],
      },
      {
        id: "refund-eligibility",
        heading: "5. Refund Eligibility Considerations",
        paragraphs: [
          "Where refunds apply in a real stay or advance scenario, eligibility depends on the written cancellation clauses disclosed for that specific property prior to payment, including notice windows, move-in status, and any documented deductions (such as verified dues or damages where applicable).",
          "StayNest intentionally avoids publishing universal fixed refund percentages or blanket promises here because enforceable terms belong to each confirmed property agreement.",
        ],
      },
      {
        id: "refund-processing",
        heading: "6. Refund Processing Considerations",
        paragraphs: [
          "When a refund is approved under an applicable property agreement in a future deployment, actual settlement speed depends on operator verification and the payment channel originally used.",
          "Specific processing windows and payout methods should be confirmed directly prior to payment; no fixed calendar-day refund guarantee is stated in this draft.",
        ],
      },
      {
        id: "no-show-considerations",
        heading: "7. No-Show Considerations",
        paragraphs: [
          "For scheduled walkthroughs, arriving late or missing an appointment without prior notice may require coordinating a new visit slot subject to property staff availability.",
          "For confirmed future move-ins, failing to check in or communicate a delay may affect room allocation or advance handling under the individual property's disclosed agreement.",
        ],
      },
      {
        id: "property-specific-terms",
        heading: "8. Property-Specific Cancellation Terms",
        paragraphs: [
          "Every residence on StayNest may maintain tailored house rules, notice periods, and fee schedules. Wherever property-specific cancellation clauses differ from general guidance, the terms displayed and agreed prior to booking apply.",
        ],
        bullets: [
          "Review deposit refund conditions and required move-out notice period before confirming.",
          "Clarify whether short-term or academic-term stays carry distinct notice rules.",
          "Confirm all billing interval details directly during inquiry.",
        ],
      },
      {
        id: "how-to-contact",
        heading: "9. Contacting the Property or StayNest Team",
        paragraphs: [
          "For questions regarding an inquiry, visit slot, or property-level policy, coordinate directly with the property team referenced on your inquiry confirmation, or message the StayNest demo desk through the Contact page.",
        ],
      },
    ],
    crossLinks: [
      {
        label: "Terms & Conditions (Draft)",
        href: "/terms",
        description: "Understand how StayNest separates platform discovery from owner-resident agreements.",
      },
      {
        label: "Privacy Policy (Draft)",
        href: "/privacy",
        description: "See how inquiry contact info and session state are handled.",
      },
      {
        label: "Sample House Rules",
        href: "/rules",
        description: "Inspect configurable property policies for visitors, quiet hours, and notices.",
      },
    ],
    contactPrompt: {
      heading: "Need clarification on property policies?",
      description:
        "Contact the demo desk or browse properties to review room-category pricing and deposit notes.",
      primaryCtaLabel: "Contact Demo Desk",
      primaryCtaHref: "/contact",
      secondaryCtaLabel: "Explore Properties",
      secondaryCtaHref: "/properties",
    },
  },
};
