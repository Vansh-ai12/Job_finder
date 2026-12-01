import Link from "next/link";
import { getAllJobs } from "@/lib/jobs";
import { COMPANIES } from "@/lib/companies";
import { Hero } from "../components/Hero";
import { JobList } from "../components/JobList";
import { InternshipAlerts } from "../components/InternshipAlerts";

export const revalidate = 3600;

export default async function InternshipsPage() {
  const jobs = (await getAllJobs()).filter((job) => job.level === "Intern");

  return (
    <div>
      <Hero
        title="Tech Internships"
        subtitle="Intern and co-op opportunities from official company career boards and public applicant tracking systems."
        totalJobs={jobs.length}
        totalCompanies={COMPANIES.length}
        lastUpdatedText="1h ISR"
        badgeText="Company Internship Listings"
      />
      <InternshipAlerts initialJobs={jobs} />
      {jobs.length ? (
        <JobList initialJobs={jobs} />
      ) : (
        <section className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-10 text-center">
          <h2 className="text-lg font-bold mb-2">No internships found right now</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Company boards can change their public listings at any time. Check back later or browse the <Link className="text-indigo-600 dark:text-indigo-400 underline" href="/">full jobs feed</Link>.
          </p>
        </section>
      )}
    </div>
  );
}
