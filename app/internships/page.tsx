import Link from "next/link";
import { getAllInternships } from "@/lib/jobs";
import { COMPANIES } from "@/lib/companies";
import { Hero } from "../components/Hero";
import { IndiaInternshipList } from "../components/IndiaInternshipList";
import { InternshipAlerts } from "../components/InternshipAlerts";

export const revalidate = 900;

export default async function InternshipsPage() {
  const jobs = (await getAllInternships()).filter(
    (job) =>
      job.indiaEligible !== true ||
      (job.stipendMonthlyINR !== undefined && job.stipendMonthlyINR >= 20_000)
  );

  return (
    <div>
      <Hero
        title="Internships Worldwide"
        subtitle="Browse every internship category from company career boards worldwide. India-based roles appear when their disclosed monthly stipend is at least ₹20,000; hybrid roles are included and labelled."
        totalJobs={jobs.length}
        totalCompanies={COMPANIES.length}
        lastUpdatedText="1h ISR"
        badgeText="Worldwide · All Categories"
      />
      <InternshipAlerts initialJobs={jobs} />
      {jobs.length ? (
        <IndiaInternshipList jobs={jobs} />
      ) : (
        <section className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-10 text-center">
          <h2 className="text-lg font-bold mb-2">No internships found right now</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Company boards update their listings at different times. India-based roles require explicit monthly stipend information of at least ₹20,000. You can also browse the <Link className="text-indigo-600 dark:text-indigo-400 underline" href="/">full jobs feed</Link>.
          </p>
        </section>
      )}
    </div>
  );
}
