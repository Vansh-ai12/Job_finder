const INDIA_LOCATIONS = [
  "india", "bengaluru", "bangalore", "mumbai", "delhi", "new delhi",
  "gurugram", "gurgaon", "noida", "hyderabad", "pune", "chennai",
  "kolkata", "ahmedabad", "jaipur", "kochi", "thiruvananthapuram",
  "lucknow", "chandigarh", "indore", "bhubaneswar", "coimbatore",
];

export function isIndiaOpportunity(location: string, details = ""): boolean {
  const value = `${location} ${details}`.toLowerCase();
  return INDIA_LOCATIONS.some((place) => value.includes(place));
}

export function getWorkArrangement(
  details: string,
  remote = false
): "remote" | "hybrid" | "onsite" | "unknown" {
  const value = details.toLowerCase();
  if (/\bhybrid\b|\boffice flex\b/.test(value)) return "hybrid";
  if (remote || /\bremote\b|\bwork from home\b|\bwfh\b/.test(value)) return "remote";
  if (/\bon[- ]site\b|\bin[- ]office\b/.test(value)) return "onsite";
  return "unknown";
}

/** Returns a monthly INR stipend only when the listing explicitly says it is monthly. */
export function getMonthlyStipendINR(details: string): number | undefined {
  const amounts: number[] = [];
  const currencyAmounts = /(?:₹|\bINR\b|\bRs\.?\s*)(\d+(?:,\d{3})*(?:\.\d+)?\s*[kK]?)/gi;
  for (const match of details.matchAll(currencyAmounts)) {
    const start = Math.max(0, match.index! - 80);
    const end = Math.min(details.length, match.index! + match[0].length + 80);
    const context = details.slice(start, end);
    if (!/(?:stipend|salary|compensation|pay)/i.test(context)) continue;
    if (!/(?:per\s+month|monthly|\/\s*month|\/\s*mo\b)/i.test(context)) continue;

    const raw = match[1].replace(/,/g, "").replace(/\s/g, "");
    const thousands = /k$/i.test(raw);
    const value = Number.parseFloat(raw.replace(/k$/i, ""));
    if (Number.isFinite(value) && value > 0) amounts.push(value * (thousands ? 1000 : 1));
  }

  // For a disclosed range, use its lower end to enforce the user's minimum.
  return amounts.length ? Math.min(...amounts) : undefined;
}
