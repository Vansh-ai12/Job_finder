import Link from "next/link";
import { getAllJobs } from "@/lib/jobs";
import { COMPANIES } from "@/lib/companies";
import { Hero } from "../components/Hero";
import { IndiaInternshipList } from "../components/IndiaInternshipList";
import { InternshipAlerts } from "../components/InternshipAlerts";

export const revalidate = 3600;

export default async function InternshipsPage() {
  const jobs = (await getAllJobs()).filter(
    (job) =>
      job.level === "Intern" &&
      job.indiaEligible === true &&
      job.stipendMonthlyINR !== undefined &&
      job.stipendMonthlyINR >= 20_000
  );

  return (
    <div>
      <Hero
        title="India Tech Internships"
        subtitle="Verified company-board internships open to applicants in India, with a disclosed monthly stipend of at least ₹20,000. Hybrid roles are included and clearly labelled."
        totalJobs={jobs.length}
        totalCompanies={COMPANIES.length}
        lastUpdatedText="1h ISR"
        badgeText="India · ₹20,000+/month"
      />
      <InternshipAlerts initialJobs={jobs} />
      {jobs.length ? (
        <IndiaInternshipList jobs={jobs} />
      ) : (
        <section className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-10 text-center">
          <h2 className="text-lg font-bold mb-2">No qualifying India internships found right now</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Listings appear here only when the company posting explicitly confirms India eligibility and a monthly stipend of at least ₹20,000. Hybrid roles are included when their work mode is disclosed. You can also browse the <Link className="text-indigo-600 dark:text-indigo-400 underline" href="/">full jobs feed</Link>.
          </p>
        </section>
      )}
    </div>
  );
}
