// NOTE: This is an unofficial, best-effort Microsoft Careers adapter.
// Microsoft Careers search endpoint is unofficial and may change or block automated requests.
// Handled safely with an 8-second timeout and falls back gracefully to official search portals.

import { Job } from "../types";
import {
  classifyCategory,
  classifyLevel,
  cleanLocation,
  detectRemote,
  isEngineeringRole,
} from "../normalize";
import { getWorkArrangement, isIndiaOpportunity } from "../internships";

interface MicrosoftJobItem {
  jobId?: string | number;
  title?: string;
  properties?: {
    primaryWorkLocation?: string;
    workSiteFlexibility?: string;
    postingDate?: string;
  };
}

interface MicrosoftSearchResponse {
  operationResult?: {
    result?: {
      jobs?: MicrosoftJobItem[];
    };
  };
}

/**
 * Fetches software engineering openings from Microsoft careers search endpoint.
 * Returns an empty list if the public endpoint is unreachable.
 */
export async function fetchMicrosoftJobs(query = "software engineer", includeAllRoles = false): Promise<Job[]> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const url =
      `https://jobs.careers.microsoft.com/api/v1/jobs/search?q=${encodeURIComponent(query)}&p=1&l=en_us`;

    const res = await fetch(url, {
      signal: controller.signal,
      next: { revalidate: 3600 },
      headers: {
        Accept: "application/json",
        "User-Agent": "TechPulse-Aggregator/1.0",
      },
    });

    if (res.ok) {
      const data: MicrosoftSearchResponse = await res.json();
      const list = data.operationResult?.result?.jobs;
      if (Array.isArray(list) && list.length > 0) {
        const jobs: Job[] = [];
        for (const item of list) {
          if (!item.title || (!includeAllRoles && !isEngineeringRole(item.title))) continue;
          const loc = cleanLocation(item.properties?.primaryWorkLocation);
          const isRemote =
            item.properties?.workSiteFlexibility?.toLowerCase().includes("remote") ||
            detectRemote(item.title, loc);

          const job: Job = {
            id: `msft-${item.jobId || Math.random().toString(36).substring(7)}`,
            company: "Microsoft",
            title: item.title.trim(),
            location: loc,
            remote: isRemote,
            url: `https://jobs.careers.microsoft.com/global/en/job/${item.jobId}`,
            postedAt: item.properties?.postingDate,
            category: classifyCategory(item.title),
            level: classifyLevel(item.title),
            workArrangement: getWorkArrangement(
              `${item.title} ${loc} ${item.properties?.workSiteFlexibility || ""}`,
              isRemote
            ),
            indiaEligible: isIndiaOpportunity(loc, item.title),
          };
          if (!includeAllRoles || job.level === "Intern") jobs.push(job);
        }
        if (jobs.length > 0) return jobs;
      }
    }
  } catch {
    // Silently continue to fallback
  } finally {
    clearTimeout(timeoutId);
  }

  return [];
}
