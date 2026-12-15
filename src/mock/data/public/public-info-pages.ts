import { MOCK_HOMEPAGE_CONTENT } from "@/mock/data/public/homepage-content";
import type {
  PublicAboutContentDto,
  PublicContactPageDto,
  PublicFaqPageDto,
  PublicHouseRulesPageDto,
  PublicListPropertyPageDto,
  PublicMealMenuPageDto,
} from "@/types/entities";

export const MOCK_ABOUT_CONTENT: PublicAboutContentDto = {
  eyebrow: "ABOUT STAYNEST · DEMO PLATFORM",
  title: "Thoughtful accommodation discovery and daily stay operations.",
  subtitle:
    "StayNest connects prospective residents with PGs, hostels, and co-living spaces while giving property teams structured room, billing, and resident workflows.",
  demoNotice:
    "Illustrative Demo Content: Properties, metrics, and workflows presented across this preview site use synthetic demonstration data rather than commercial claims or historical operating figures.",
  whatIsStayNest: {
    eyebrow: "PLATFORM APPROACH",
    heading: "What StayNest is built for",
    paragraphs: [
      "Choosing a PG or shared residence often involves guesswork around room formats, cooling options, meal inclusion, and deposit terms. StayNest organizes accommodation discovery around configured room categories so residents compare real stay formats clearly before making an inquiry.",
      "Behind the public catalog, StayNest separates property details, room category templates, physical rooms, individual beds, and resident allocations. Public visitors explore catalog specifications without exposing private room numbers, occupant rosters, or internal allocations.",
    ],
    pillars: [
      {
        id: "pil_clarity",
        title: "Structured catalog clarity",
        description:
          "Compare Ladies PG, Gents PG, and Co-living properties separately from room sharing configurations and per-bed or exclusive-room pricing.",
        iconKey: "compass",
      },
      {
        id: "pil_operations",
        title: "Unified resident & operator portals",
        description:
          "Once onboarded, residents, staff members, and owners collaborate through dedicated workspaces for notices, meals, maintenance, and billing.",
        iconKey: "layers",
      },
      {
        id: "pil_privacy",
        title: "Confirmation-first availability & privacy",
        description:
          "Public listings never fabricate live bed counts or display private resident photos; property teams confirm real openings directly on inquiry.",
        iconKey: "shield",
      },
    ],
  },
  benefits: MOCK_HOMEPAGE_CONTENT.benefits,
  howItWorks: MOCK_HOMEPAGE_CONTENT.howItWorks,
  cta: {
    eyebrow: "READY TO EXPLORE?",
    headline: "Browse sample stays tailored to your preferences.",
    description:
      "Filter by Kolkata locality, accommodation type, monthly budget, sharing option, and cooling preference.",
    primaryCtaLabel: "Explore Properties",
    primaryCtaHref: "/properties",
    secondaryCtaLabel: "Contact Demo Desk",
    secondaryCtaHref: "/contact",
  },
};

export const MOCK_CONTACT_PAGE: PublicContactPageDto = {
  eyebrow: "CONTACT & INQUIRIES · DEMO DESK",
  title: "Get in touch with the StayNest team",
  subtitle:
    "Have a question about searching PGs, listing a property on StayNest, or exploring a portal demo? Send a message below.",
  demoNotice:
    "Demo Workflow Notice: Contact details below are illustrative placeholder details. Submitting this form records a mock reference ID in your browser session and does not dispatch a real email or SMS.",
  demoContact: MOCK_HOMEPAGE_CONTENT.demoContact,
  subjectSuggestions: [
    "General Accommodation Question",
    "Property Listing Inquiry",
    "Room Category & Meal Plan Question",
    "Portal Walkthrough / Demo Feedback",
  ],
  responseNote:
    "In a live deployment, messages route to the central property support queue with your submitted reference number for follow-up.",
};

export const MOCK_FAQ_PAGE: PublicFaqPageDto = {
  eyebrow: "HELP CENTER · ARCHITECTURE GUIDE",
  title: "Frequently Asked Questions",
  subtitle:
    "Clear answers on discovering rooms, understanding pricing modes, submitting inquiries, and how StayNest handles availability.",
  demoNotice:
    "Informational Preview: Answers reflect the StayNest public platform architecture and sample catalog behavior. Individual properties confirm final terms directly on inquiry.",
  categories: [
    {
      id: "finding-pg",
      label: "Finding a PG",
      description: "Searching localities and filtering accommodation types.",
      items: [
        {
          id: "faq_find_1",
          question: "How do I filter between Ladies PG, Gents PG, and Co-living options?",
          answer:
            "On the Explore PGs page, use the Accommodation Type filter to select Ladies PG, Gents PG, or Co-living. This attribute is stored separately from room-sharing options so you can combine it with locality, budget, sharing, and AC preferences.",
        },
        {
          id: "faq_find_2",
          question: "Do selected filters stay intact when I change the sort order?",
          answer:
            "Yes. Active filters and sorting are synchronized in URL query parameters, so switching between Recommended, Rent: Low to High, or Rent: High to Low keeps every chosen filter and preserves state on page refresh.",
        },
      ],
    },
    {
      id: "room-types",
      label: "Room types and sharing",
      description: "How StayNest models properties, room categories, and beds.",
      items: [
        {
          id: "faq_room_1",
          question: "What is the difference between a room category and an actual bed?",
          answer:
            "A room category describes the offering format (such as Executive Twin Sharing AC or Private Studio Suite) along with its furniture, bathroom type, and monthly pricing. Specific physical room numbers and bed IDs are internal allocation records and are never exposed publicly.",
        },
        {
          id: "faq_room_2",
          question: "Are the photos shown on room category pages of my exact bed?",
          answer:
            "Gallery imagery follows a strict public approval hierarchy: explicitly public-approved room showcases appear first, followed by representative category illustrations or property common-area fallbacks. Resident photos and private room interiors are never published automatically.",
        },
      ],
    },
    {
      id: "rent-deposit",
      label: "Rent and security deposit",
      description: "Per-bed vs. exclusive-room pricing and extra charges.",
      items: [
        {
          id: "faq_rent_1",
          question: "What do '/ month (per bed)' and '/ month (exclusive room)' mean?",
          answer:
            "Per-bed pricing covers one bed allocation inside a shared room configuration, whereas exclusive-room pricing leases the entire room to a single resident without co-occupants.",
        },
        {
          id: "faq_rent_2",
          question: "Are electricity or optional add-ons included in starting rent?",
          answer:
            "Each property detail and room category pricing card lists included services alongside configurable additional charges—such as metered AC electricity or optional guest meals—when configured for that residence.",
        },
      ],
    },
    {
      id: "amenities-meals",
      label: "Amenities and meals",
      description: "Property facilities and dining plan availability.",
      items: [
        {
          id: "faq_meal_1",
          question: "Does every StayNest property include daily meals?",
          answer:
            "No. Meal inclusion depends on each property's configuration. Properties such as Sunrise Residency, Lakeside Co-Living, and Scholar Haven include meal plans, while others focus on independent living without mandatory catering. Check the property's amenities list or the Sample Meal Menu page for property-level notes.",
        },
        {
          id: "faq_meal_2",
          question: "Can facilities vary across room categories within one property?",
          answer:
            "Yes. While Wi-Fi or managed entry may apply building-wide, features such as attached bathrooms, balcony access, or split AC are configured per room category.",
        },
      ],
    },
    {
      id: "booking-inquiry",
      label: "Booking and inquiry",
      description: "Sending inquiries and next steps.",
      items: [
        {
          id: "faq_book_1",
          question: "Does submitting the Send Inquiry form confirm a booking or take payment?",
          answer:
            "No. Public website inquiries record your interest and issue a reference number for follow-up by the property team. No payment is collected online during discovery, and no temporary bed hold or confirmed booking is created until verified.",
        },
        {
          id: "faq_book_2",
          question: "Is entering a preferred move-in date mandatory when sending an inquiry?",
          answer:
            "No. Move-in and visit dates are optional—if provided, they are validated to ensure they are not in the past and carried into your inquiry reference for the property desk.",
        },
      ],
    },
    {
      id: "visits-availability",
      label: "Visits and availability",
      description: "Why live bed counts are not shown on public catalog cards.",
      items: [
        {
          id: "faq_avail_1",
          question: "Why don't property cards say '3 beds available right now'?",
          answer:
            "In this demo platform phase, real-time inventory sync is handled separately from public browsing. Rather than fabricating live bed counts, StayNest marks availability as requiring confirmation so the property team can check actual upcoming vacancies for your target dates.",
        },
        {
          id: "faq_avail_2",
          question: "When I submit Request a Visit, is my tour time immediately confirmed?",
          answer:
            "Submitting Request a Visit records your walkthrough request and reference ID. The property team calls back to coordinate and confirm an exact appointment slot.",
        },
      ],
    },
    {
      id: "resident-support",
      label: "Resident support",
      description: "Day-to-day portal access after onboarding.",
      items: [
        {
          id: "faq_res_1",
          question: "How do residents submit maintenance requests or view notices after moving in?",
          answer:
            "Active residents access the Resident Portal (previewed at /portal via /login) for rent summaries, service requests, notices, and digital gate/support workflows.",
        },
      ],
    },
  ],
};

export const MOCK_HOUSE_RULES_PAGE: PublicHouseRulesPageDto = {
  eyebrow: "SAMPLE HOUSE RULES · PROPERTY CONFIGURABLE",
  title: "Illustrative Residence Guidelines & House Rules",
  subtitle:
    "Each property on StayNest configures its own operating policies. Review how common house rule categories are structured across sample demo properties.",
  demoNotice:
    "Demo Policy Notice: Rules shown below are sample reference templates, NOT universal StayNest mandates or legal guarantees. Always check a specific property's detail page and signed stay agreement for applicable terms.",
  sections: [
    {
      id: "rule_conduct",
      title: "General conduct",
      summary: "Everyday shared respect across common lounges, corridors, and rooms.",
      configurableNote: "Configured per property onboarding policy",
      iconKey: "shield",
      items: [
        "Treat fellow residents, housekeeping staff, and property coordinators courteously.",
        "Maintain peaceful shared spaces and avoid obstructing hallways, staircases, or exits.",
        "Keep valid resident identification details updated during onboarding verification.",
      ],
    },
    {
      id: "rule_visitors",
      title: "Visitors",
      summary: "Front-desk sign-in windows and designated visitor zones.",
      configurableNote: "Varies by Ladies PG, Gents PG, or Co-living setup",
      iconKey: "users",
      items: [
        "Daytime visitors typically register at the reception desk with valid photo ID during configured hours.",
        "Properties may limit visitor access to common lounges rather than shared sleeping rooms.",
        "Overnight guest stays are only permitted when explicitly allowed under the specific property's policy.",
      ],
    },
    {
      id: "rule_quiet",
      title: "Quiet hours",
      summary: "Rest and study hours balancing work schedules and academic routines.",
      configurableNote: "Configured individually by study hostels and co-living spaces",
      iconKey: "moon",
      items: [
        "Quiet study and rest hours commonly apply during late evening through early morning.",
        "Use headphones for video calls, music, or meetings inside shared bedrooms.",
        "Co-living coworking lounges may designate separate quiet work and social areas.",
      ],
    },
    {
      id: "rule_cleanliness",
      title: "Cleanliness",
      summary: "Coordination between scheduled housekeeping and personal upkeep.",
      configurableNote: "Housekeeping frequency is set per property",
      iconKey: "sparkles",
      items: [
        "Keep personal study desks and footwear tidy so housekeeping staff can sanitize rooms on schedule.",
        "Use covered bins for dry and wet waste separation inside rooms and dining zones.",
        "Report spills, plumbing leaks, or pest concerns promptly through the resident portal.",
      ],
    },
    {
      id: "rule_facilities",
      title: "Shared facilities",
      summary: "Fair use of laundry, Wi-Fi, two-wheeler parking, and common lounges.",
      configurableNote: "Applies only to facilities configured at the residence",
      iconKey: "wifi",
      items: [
        "High-wattage personal heating appliances may be restricted where electrical circuits do not support them.",
        "Parking bays, where available, are assigned per property vehicle guidelines.",
        "Shared pantry appliances (such as microwaves or refrigerators) should be cleaned after personal use.",
      ],
    },
    {
      id: "rule_meals",
      title: "Meals and dining",
      summary: "Dining timings and opt-out etiquette where meal plans are offered.",
      configurableNote: "Applicable only to properties with meal service",
      iconKey: "utensils",
      items: [
        "Take meals within published dining hall timings where catering is active.",
        "Use resident opt-out windows in advance when away to help reduce daily food waste.",
        "Outside food delivery handling follows the property gate-desk protocol.",
      ],
    },
    {
      id: "rule_safety",
      title: "Safety and security",
      summary: "Managed entry access, late-return intimation, and campus smoke-free rules.",
      configurableNote: "Gate timings & keycard access vary by property",
      iconKey: "lock",
      items: [
        "Do not share residence gate passcodes, keycards, or entry credentials with non-residents.",
        "Follow property-specific gate hours and late-return intimation procedures.",
        "Indoor smoking, alcohol, or open flames inside bedrooms are strictly prohibited in sample residences.",
      ],
    },
    {
      id: "rule_payments",
      title: "Payments and property policies",
      summary: "Monthly rent schedules, metered utilities, and notice terms.",
      configurableNote: "Notice periods & deposits depend on individual stay agreements",
      iconKey: "wallet",
      items: [
        "Rent cycles, security deposits, and utility charges (such as metered AC consumption) are defined per property agreement.",
        "Advance checkout notices are typically submitted in writing through the resident workflow.",
        "Terms shown on demo pages are illustrative and subject to property verification at onboarding.",
      ],
    },
  ],
  propertyVariationExamples: [
    {
      propertySlug: "sunrise-residency-salt-lake",
      propertyName: "Sunrise Residency",
      accommodationTypeLabel: "Ladies PG",
      highlight:
        "Standard resident gate hours until 10:30 PM with prior intimation for late returns; strictly non-smoking campus.",
    },
    {
      propertySlug: "lakeside-coliving-new-town",
      propertyName: "Lakeside Co-Living",
      accommodationTypeLabel: "Co-living",
      highlight:
        "24/7 digital keycard access for active residents; registered daytime guests in common areas until 9:00 PM.",
    },
    {
      propertySlug: "scholar-haven-ballygunge",
      propertyName: "Scholar Haven",
      accommodationTypeLabel: "Ladies PG",
      highlight:
        "Quiet study hours from 10:00 PM tailored to student routines; family visitors logged at gate desk.",
    },
  ],
};

export const MOCK_MEAL_MENU_PAGE: PublicMealMenuPageDto = {
  eyebrow: "SAMPLE WEEKLY MEAL MENU · ILLUSTRATIVE PREVIEW",
  title: "Weekly Residence Meal Menu",
  subtitle:
    "Explore a representative Monday–Sunday dining schedule showing breakfast, lunch, evening snacks, and dinner formats for meal-enabled properties.",
  demoNotice:
    "Sample Content Notice: Menus vary by residence, seasonal availability, and kitchen plan. Not every StayNest property provides included meals—verify dining inclusion on each property's detail page.",
  mealServiceNote:
    "Meal plans are optional or property-specific. Below is an example weekly cycle configured for demo residences offering daily dining.",
  propertiesWithMeals: [
    {
      propertySlug: "sunrise-residency-salt-lake",
      propertyName: "Sunrise Residency",
      locality: "Salt Lake Sector V",
      mealPolicyNote: "Daily breakfast, lunch, evening snacks, and dinner included; optional guest meals billed separately.",
    },
    {
      propertySlug: "lakeside-coliving-new-town",
      propertyName: "Lakeside Co-Living",
      locality: "New Town Action Area I",
      mealPolicyNote: "Flexible in-house dining subscription plus shared pantry microwave and refrigerator.",
    },
    {
      propertySlug: "scholar-haven-ballygunge",
      propertyName: "Scholar Haven",
      locality: "Ballygunge Place",
      mealPolicyNote: "Pure vegetarian and mixed meal options published weekly in the resident dining hall.",
    },
    {
      propertySlug: "maple-house-gariahat",
      propertyName: "Maple House PG",
      locality: "Gariahat",
      mealPolicyNote: "Home-style daily meals included with resident dining timings.",
    },
  ],
  propertiesWithoutIncludedMeals: [
    {
      propertySlug: "atelier-stay-park-circus",
      propertyName: "Atelier Stay",
      locality: "Park Circus",
      note: "Room-only co-living setup; daily meals are not included by default.",
    },
    {
      propertySlug: "sector-five-commons-salt-lake",
      propertyName: "Sector Five Commons",
      locality: "Salt Lake Sector V",
      note: "Independent suites without bundled in-house catering.",
    },
    {
      propertySlug: "courtyard-living-ballygunge",
      propertyName: "Courtyard Living",
      locality: "Ballygunge Place",
      note: "Self-managed stay without mandatory meal plan.",
    },
  ],
  weeklySchedule: [
    {
      dayCode: "MON",
      dayLabel: "Monday",
      meals: [
        {
          slot: "BREAKFAST",
          slotLabel: "Breakfast",
          timingLabel: "7:30 AM – 9:30 AM",
          itemsSummary: "Aloo Paratha, Curd, Pickle, Seasonal Fruit, Tea / Coffee",
          dietType: "VEG",
          dietLabel: "Veg",
        },
        {
          slot: "LUNCH",
          slotLabel: "Lunch",
          timingLabel: "12:30 PM – 2:30 PM",
          itemsSummary: "Steamed Rice, Phulka, Moong Dal Tadka, Aloo Gobhi, Salad",
          dietType: "VEG",
          dietLabel: "Veg",
        },
        {
          slot: "EVENING_SNACKS",
          slotLabel: "Evening Snacks",
          timingLabel: "5:00 PM – 6:15 PM",
          itemsSummary: "Poha with Peanuts, Masala Tea",
          dietType: "VEG",
          dietLabel: "Veg",
        },
        {
          slot: "DINNER",
          slotLabel: "Dinner",
          timingLabel: "8:00 PM – 10:00 PM",
          itemsSummary: "Chapati, Jeera Rice, Paneer Butter Masala / Egg Curry option",
          dietType: "VEG_AND_NON_VEG",
          dietLabel: "Veg & Non-Veg Options",
        },
      ],
    },
    {
      dayCode: "TUE",
      dayLabel: "Tuesday",
      meals: [
        {
          slot: "BREAKFAST",
          slotLabel: "Breakfast",
          timingLabel: "7:30 AM – 9:30 AM",
          itemsSummary: "Idli, Sambar, Coconut Chutney, Milk / Tea",
          dietType: "VEG",
          dietLabel: "Veg",
        },
        {
          slot: "LUNCH",
          slotLabel: "Lunch",
          timingLabel: "12:30 PM – 2:30 PM",
          itemsSummary: "Rice, Roti, Rajma Masala, Seasonal Bhaji, Curd",
          dietType: "VEG",
          dietLabel: "Veg",
        },
        {
          slot: "EVENING_SNACKS",
          slotLabel: "Evening Snacks",
          timingLabel: "5:00 PM – 6:15 PM",
          itemsSummary: "Vegetable Sandwich, Tea / Coffee",
          dietType: "VEG",
          dietLabel: "Veg",
        },
        {
          slot: "DINNER",
          slotLabel: "Dinner",
          timingLabel: "8:00 PM – 10:00 PM",
          itemsSummary: "Phulka, Dal Fry, Mixed Veg Curry, Boondi Raita",
          dietType: "VEG",
          dietLabel: "Veg",
        },
      ],
    },
    {
      dayCode: "WED",
      dayLabel: "Wednesday",
      meals: [
        {
          slot: "BREAKFAST",
          slotLabel: "Breakfast",
          timingLabel: "7:30 AM – 9:30 AM",
          itemsSummary: "Vegetable Upma / Boiled Egg & Toast option, Tea / Coffee",
          dietType: "VEG_AND_NON_VEG",
          dietLabel: "Veg & Non-Veg Options",
        },
        {
          slot: "LUNCH",
          slotLabel: "Lunch",
          timingLabel: "12:30 PM – 2:30 PM",
          itemsSummary: "Steamed Rice, Chapati, Arhar Dal, Bhindi Masala, Green Salad",
          dietType: "VEG",
          dietLabel: "Veg",
        },
        {
          slot: "EVENING_SNACKS",
          slotLabel: "Evening Snacks",
          timingLabel: "5:00 PM – 6:15 PM",
          itemsSummary: "Samosa / Sprouts Chaat, Tea",
          dietType: "VEG",
          dietLabel: "Veg",
        },
        {
          slot: "DINNER",
          slotLabel: "Dinner",
          timingLabel: "8:00 PM – 10:00 PM",
          itemsSummary: "Roti, Rice, Matar Paneer (Veg) / Home-style Chicken Curry (Non-Veg)",
          dietType: "VEG_AND_NON_VEG",
          dietLabel: "Veg & Non-Veg Options",
        },
      ],
    },
    {
      dayCode: "THU",
      dayLabel: "Thursday",
      meals: [
        {
          slot: "BREAKFAST",
          slotLabel: "Breakfast",
          timingLabel: "7:30 AM – 9:30 AM",
          itemsSummary: "Luchi & Cholar Dal, Seasonal Fruit, Tea",
          dietType: "VEG",
          dietLabel: "Veg",
        },
        {
          slot: "LUNCH",
          slotLabel: "Lunch",
          timingLabel: "12:30 PM – 2:30 PM",
          itemsSummary: "Rice, Phulka, Masoor Dal, Begun Bhaja, Paneer Bhurji",
          dietType: "VEG",
          dietLabel: "Veg",
        },
        {
          slot: "EVENING_SNACKS",
          slotLabel: "Evening Snacks",
          timingLabel: "5:00 PM – 6:15 PM",
          itemsSummary: "Bread Pakora / Marie Biscuits & Tea",
          dietType: "VEG",
          dietLabel: "Veg",
        },
        {
          slot: "DINNER",
          slotLabel: "Dinner",
          timingLabel: "8:00 PM – 10:00 PM",
          itemsSummary: "Chapati, Veg Pulao, Chana Masala, Cucumber Raita",
          dietType: "VEG",
          dietLabel: "Veg",
        },
      ],
    },
    {
      dayCode: "FRI",
      dayLabel: "Friday",
      meals: [
        {
          slot: "BREAKFAST",
          slotLabel: "Breakfast",
          timingLabel: "7:30 AM – 9:30 AM",
          itemsSummary: "Paneer Sandwich / Omelette & Toast option, Tea / Coffee",
          dietType: "VEG_AND_NON_VEG",
          dietLabel: "Veg & Non-Veg Options",
        },
        {
          slot: "LUNCH",
          slotLabel: "Lunch",
          timingLabel: "12:30 PM – 2:30 PM",
          itemsSummary: "Steamed Rice, Chapati, Dal, Fish Kalia (Non-Veg) / Soya Curry (Veg)",
          dietType: "VEG_AND_NON_VEG",
          dietLabel: "Veg & Non-Veg Options",
        },
        {
          slot: "EVENING_SNACKS",
          slotLabel: "Evening Snacks",
          timingLabel: "5:00 PM – 6:15 PM",
          itemsSummary: "Jhalmuri / Corn Chaat, Tea",
          dietType: "VEG",
          dietLabel: "Veg",
        },
        {
          slot: "DINNER",
          slotLabel: "Dinner",
          timingLabel: "8:00 PM – 10:00 PM",
          itemsSummary: "Roti, Jeera Rice, Dal Makhani, Aloo Jeera",
          dietType: "VEG",
          dietLabel: "Veg",
        },
      ],
    },
    {
      dayCode: "SAT",
      dayLabel: "Saturday",
      meals: [
        {
          slot: "BREAKFAST",
          slotLabel: "Breakfast",
          timingLabel: "8:00 AM – 10:00 AM",
          itemsSummary: "Puri & Sabzi, Suji Halwa, Tea / Coffee",
          dietType: "VEG",
          dietLabel: "Veg",
        },
        {
          slot: "LUNCH",
          slotLabel: "Lunch",
          timingLabel: "12:30 PM – 2:30 PM",
          itemsSummary: "Khichuri, Labra / Veg Fry, Papad",
          dietType: "VEG",
          dietLabel: "Veg",
        },
        {
          slot: "EVENING_SNACKS",
          slotLabel: "Evening Snacks",
          timingLabel: "5:00 PM – 6:15 PM",
          itemsSummary: "Veg Chowmein, Ginger Tea",
          dietType: "VEG",
          dietLabel: "Veg",
        },
        {
          slot: "DINNER",
          slotLabel: "Dinner",
          timingLabel: "8:00 PM – 10:00 PM",
          itemsSummary: "Chapati, Dal Tadka, Kadai Paneer",
          dietType: "VEG",
          dietLabel: "Veg",
        },
      ],
    },
    {
      dayCode: "SUN",
      dayLabel: "Sunday",
      meals: [
        {
          slot: "BREAKFAST",
          slotLabel: "Breakfast",
          timingLabel: "8:00 AM – 10:00 AM",
          itemsSummary: "Masala Dosa, Sambar, Chutney, Tea / Coffee",
          dietType: "VEG",
          dietLabel: "Veg",
        },
        {
          slot: "LUNCH",
          slotLabel: "Lunch",
          timingLabel: "1:00 PM – 3:00 PM",
          itemsSummary: "Veg Biryani / Chicken Biryani option, Raita, Salad",
          dietType: "VEG_AND_NON_VEG",
          dietLabel: "Veg & Non-Veg Options",
        },
        {
          slot: "EVENING_SNACKS",
          slotLabel: "Evening Snacks",
          timingLabel: "5:00 PM – 6:15 PM",
          itemsSummary: "Biscuits, Seasonal Fruit, Masala Tea",
          dietType: "VEG",
          dietLabel: "Veg",
        },
        {
          slot: "DINNER",
          slotLabel: "Dinner",
          timingLabel: "8:00 PM – 10:00 PM",
          itemsSummary: "Phulka, Palak Paneer / Vegetable Stew, Vermicelli Kheer",
          dietType: "VEG",
          dietLabel: "Veg",
        },
      ],
    },
  ],
};

export const MOCK_LIST_PROPERTY_PAGE: PublicListPropertyPageDto = {
  eyebrow: "PARTNER WITH STAYNEST · DEMO OWNER ENQUIRY",
  demoNotice:
    "Demo Enquiry Workflow: Submitting this form records an illustrative owner lead reference in browser state only. It does not publish a property, create an owner account, or dispatch real notifications.",
  hero: {
    heading: "List Your Property on StayNest",
    description:
      "Present your PG, hostel, or co-living residence through structured room categories, clear amenity details, and organized resident inquiry workflows.",
    primaryCtaLabel: "Submit Property Details",
    primaryCtaHref: "#owner-lead-form",
    secondaryCtaLabel: "Explore StayNest",
    secondaryCtaHref: "/properties",
  },
  benefits: {
    eyebrow: "PLATFORM CAPABILITIES",
    heading: "How StayNest supports PG and hostel operators",
    subheading:
      "Built to keep property presentation consistent while preparing a clean foundation for daily operations.",
    items: [
      {
        id: "own_ben_discovery",
        title: "Online property discovery",
        description:
          "Help prospective residents find your residence by locality, accommodation type, cooling option, and monthly rent.",
        iconKey: "search",
      },
      {
        id: "own_ben_structure",
        title: "Structured room & pricing clarity",
        description:
          "Present sharing formats, per-bed or exclusive-room pricing, deposits, and policies in a clear, standardized layout.",
        iconKey: "layers",
      },
      {
        id: "own_ben_inquiries",
        title: "Organized inquiry capture",
        description:
          "Receive structured move-in and visit requests linked directly to the property and room category a resident explored.",
        iconKey: "inbox",
      },
      {
        id: "own_ben_amenities",
        title: "Clear facilities & rules presentation",
        description:
          "Highlight verified amenities, meal schedules, and property-specific house rules upfront before a walkthrough.",
        iconKey: "sparkles",
      },
      {
        id: "own_ben_ops",
        title: "Foundation for digital operations",
        description:
          "Designed to align with StayNest portals for rooms, residents, billing, and day-to-day property coordination once onboarded.",
        iconKey: "building",
      },
    ],
  },
  howItWorks: {
    eyebrow: "ILLUSTRATIVE ONBOARDING PROCESS",
    heading: "What happens after you enquire",
    subheading:
      "Illustrative onboarding workflow only — submitting details does not trigger automated property approval or instant publishing.",
    steps: [
      {
        stepNumber: 1,
        title: "Submit property details",
        description:
          "Share your contact information, property location, accommodation category, and approximate room capacity.",
      },
      {
        stepNumber: 2,
        title: "Team reviews the enquiry",
        description:
          "The StayNest team reviews property fit, location coverage, and configuration readiness manually.",
      },
      {
        stepNumber: 3,
        title: "Follow-up conversation",
        description:
          "An onboarding coordinator contacts you to clarify room categories, pricing structure, and house rules.",
      },
      {
        stepNumber: 4,
        title: "Guided onboarding after verification",
        description:
          "Property onboarding can begin only after mutual agreement and property verification are completed.",
      },
    ],
  },
  propertyTypeOptions: [
    { value: "PG", label: "Paying Guest (PG)" },
    { value: "HOSTEL", label: "Student Hostel" },
    { value: "CO_LIVING", label: "Co-living Space" },
    { value: "OTHER", label: "Other Managed Residence" },
  ],
  accommodationTypeOptions: [
    { value: "LADIES", label: "Ladies" },
    { value: "GENTS", label: "Gents" },
    { value: "CO_LIVING", label: "Co-living" },
    { value: "OTHER", label: "Other" },
  ],
  privacyNote:
    "No sensitive KYC documents, bank account numbers, or passwords are collected here.",
};
