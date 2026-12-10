// Shared by the public pricing page, onboarding, and the assistant Edge Function.
// Amounts are ZAR cents. Keep billing changes in this one maintained source.
export const planDetails = {
  essentials: {
    name: "Essentials", monthly: 164900, annual: 1780920, saving: 197880,
    users: "Up to 3", maxUsers: 3, ai: "Not included", website: "Optional quoted add-on",
    social: "Optional quoted add-on", support: "Standard support",
  },
  growth: {
    name: "Growth", monthly: 150000, annual: 1620000, saving: 180000,
    users: "Up to 5", maxUsers: 5, ai: "Allowance to be confirmed before checkout",
    website: "Optional quoted add-on", social: "Optional quoted add-on", support: "Priority support",
  },
  managed: {
    name: "Managed", monthly: 350000, annual: 3780000, saving: 420000,
    users: "Up to 10", maxUsers: 10, ai: "Larger allowance to be confirmed before checkout",
    website: "Standard website service included, with setup fee",
    social: "8 original posts/month, adapted for Facebook + Instagram",
    support: "Monthly online review",
  },
} as const;

// Public managed-marketing catalogue. Amounts are ZAR cents and are deliberately
// separate from the legacy CRM plans above, which remain used by onboarding and billing.
export const marketingPlans = {
  starter: {
    name: "Starter", monthly: 164900, videos: 3, presenterStyles: "1 reusable", graphics: 4,
    campaigns: 1, adMin: 120000, adRecommended: 300000, adMax: 300000,
    websiteSetup: 249900, websiteRequired: false, minimumMonths: 3,
    description: "A focused marketing engine for smaller dealerships.",
    features: ["3 AI-generated UGC car videos monthly", "1 reusable AI presenter style", "4 social graphics or carousels", "Facebook and Instagram management", "1 managed Meta campaign", "Basic CRM, lead tracking and follow-ups", "Monthly performance report"],
    cta: "Get Started",
  },
  growth: {
    name: "Growth", monthly: 399900, videos: 6, presenterStyles: "Up to 2", graphics: 8,
    campaigns: 2, adMin: 300000, adRecommended: 500000, adMax: 750000,
    websiteSetup: 349900, websiteRequired: false, minimumMonths: 3,
    description: "The full weekly rhythm for a dealership ready to grow.",
    features: ["6 AI-generated UGC car videos monthly", "Up to 2 AI presenter styles", "8 social graphics or carousels", "Complete Facebook and Instagram management", "Up to 2 managed Meta campaigns", "CRM, WhatsApp, SMS and email workflows", "Appointment tracking and qualification", "Weekly monitoring and monthly reporting"],
    cta: "Grow My Dealership",
  },
  premium: {
    name: "Premium", monthly: 749900, videos: 12, presenterStyles: "Up to 3", graphics: 12,
    campaigns: 3, adMin: 750000, adRecommended: 1000000, adMax: 2000000,
    websiteSetup: 499900, websiteRequired: true, minimumMonths: 3,
    description: "A deeper partnership for established dealership teams.",
    features: ["12 AI-generated UGC car videos monthly", "Up to 3 AI presenter styles", "12 social graphics or carousels", "Full Facebook and Instagram management", "Up to 3 managed Meta campaigns", "Advanced CRM automation and attribution", "Campaign analytics and reporting", "Priority content handling and integrated website"],
    cta: "Book a Consultation",
  },
} as const;
export type MarketingPlanCode = keyof typeof marketingPlans;

export const performancePartnership = {
  monthly: 119900,
  commissionPerSale: 100000,
  videos: 2,
  campaigns: 1,
  minimumMonths: 3,
} as const;

export type PlanCode = keyof typeof planDetails;
export type SetupMethod = "self_service" | "online" | "in_person";

export function getSetupFee(plan: PlanCode, method: SetupMethod): number {
  if (method === "self_service") return plan === "managed" ? 450000 : 0;
  return plan === "essentials" ? 149900 : plan === "growth" ? 299900 : 599900;
}

export function recommendPlan(teamSize: number | null, managedService: boolean) {
  if (teamSize === null || !Number.isInteger(teamSize) || teamSize < 1) return null;
  const eligible = (Object.entries(planDetails) as [PlanCode, (typeof planDetails)[PlanCode]][])
    .filter(([code, plan]) => plan.maxUsers >= teamSize && (!managedService || code === "managed"))
    .sort((left, right) => left[1].monthly - right[1].monthly);
  return eligible[0]?.[0] ?? null;
}
