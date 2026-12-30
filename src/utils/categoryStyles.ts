const categoryClassMap: Record<string, string> = {
  "Freelance Platforms": "category-badge--freelance-platforms",
  "Job Boards": "category-badge--job-boards",
  "AI-Powered": "category-badge--ai-powered",
  "Cold Outreach": "category-badge--cold-outreach",
  Networking: "category-badge--networking",
  Portfolio: "category-badge--portfolio",
  "Aggregators & Search": "category-badge--aggregators",
  "Company Research": "category-badge--research",
  "Startup Jobs": "category-badge--startup",
  "Remote Platforms": "category-badge--remote",
  "Remote Jobs": "category-badge--remote",
  "India Portals": "category-badge--india",
  "Paid Services": "category-badge--paid",
};

export function getCategoryBadgeClass(category: string): string {
  return categoryClassMap[category] || "category-badge--default";
}
