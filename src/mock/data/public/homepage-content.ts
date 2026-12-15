import type { PublicHomepageContentDto } from "@/types/entities";

export const MOCK_HOMEPAGE_CONTENT: PublicHomepageContentDto = {
  hero: {
    eyebrow: "CURATED PG, HOSTEL & CO-LIVING STAYS",
    headline: "Find a place that feels like home.",
    subheadline:
      "Discover comfortable PGs, hostels and co-living spaces designed around the way you live.",
    primaryCtaLabel: "Explore Properties",
    primaryCtaHref: "/properties",
    secondaryCtaLabel: "How StayNest Works",
    secondaryCtaHref: "#how-it-works",
    heroImage: {
      src: "/images/properties/hero-suite.png",
      alt: "Sunlit furnished StayNest single bedroom with wooden study desk and natural light",
      width: 1200,
      height: 900,
    },
  },
  benefits: {
    eyebrow: "WHY CHOOSE STAYNEST",
    heading: "Designed for clarity, comfort, and everyday ease.",
    subheading:
      "Every StayNest property runs on one unified operations platform so residents and operators stay aligned from discovery through move-out.",
    items: [
      {
        id: "ben_discover",
        title: "Discover suitable accommodation",
        description:
          "Filter properties by locality, monthly budget, sharing preference, AC options, and included amenities.",
        iconKey: "search",
      },
      {
        id: "ben_pricing",
        title: "Transparent monthly pricing",
        description:
          "See starting monthly bed rent, sharing configurations, and cooling types upfront before making an inquiry.",
        iconKey: "wallet",
      },
      {
        id: "ben_facilities",
        title: "Comfortable everyday facilities",
        description:
          "Furnished rooms paired with high-speed Wi-Fi, scheduled housekeeping, and published daily meal menus.",
        iconKey: "sparkles",
      },
      {
        id: "ben_inquiries",
        title: "Simplified booking inquiries",
        description:
          "Request room tours or reserve beds with structured move-in dates and clear onboarding checklists.",
        iconKey: "clipboard",
      },
      {
        id: "ben_management",
        title: "Better accommodation management",
        description:
          "Residents get a dedicated portal for rent receipts and service requests while staff handle tasks smoothly.",
        iconKey: "building",
      },
    ],
  },
  howItWorks: {
    eyebrow: "SIMPLE 3-STEP JOURNEY",
    heading: "How StayNest works",
    subheading:
      "Move from searching localities to submitting your stay inquiry in three straightforward steps.",
    steps: [
      {
        stepNumber: 1,
        title: "Explore properties",
        description:
          "Compare PGs, hostels, and co-living residences across neighborhoods by budget, cooling, and amenities.",
        iconKey: "compass",
      },
      {
        stepNumber: 2,
        title: "Find a suitable room",
        description:
          "Review sharing options, room configurations, house policies, and monthly rent breakdowns in detail.",
        iconKey: "bed",
      },
      {
        stepNumber: 3,
        title: "Submit your booking inquiry",
        description:
          "Choose your preferred move-in date and send an inquiry or visit request directly to the property team.",
        iconKey: "send",
      },
    ],
  },
  cta: {
    eyebrow: "READY TO MOVE IN?",
    headline: "Your next home is closer than you think.",
    description:
      "Browse furnished rooms across StayNest properties or sign in to access your resident, staff, or owner workspace.",
    primaryCtaLabel: "Explore StayNest",
    primaryCtaHref: "/properties",
    secondaryCtaLabel: "Contact Demo Team",
    secondaryCtaHref: "/contact",
  },
  demoContact: {
    label: "Demo Contact Details (Illustrative Only)",
    email: "hello@staynest-demo.example",
    phone: "+91 00000 00000 (Demo)",
    address: "Demo Property Desk · Sample Locality, Kolkata",
  },
};
