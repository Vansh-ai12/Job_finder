"use client";

import { useMemo, useState } from "react";
import { Job } from "@/lib/types";
import { JobList } from "./JobList";

export function IndiaInternshipList({ jobs }: { jobs: Job[] }) {
  const [hybridOnly, setHybridOnly] = useState(false);
  const visibleJobs = useMemo(
    () => hybridOnly ? jobs.filter((job) => job.workArrangement === "hybrid") : jobs,
    [hybridOnly, jobs]
  );

  return (
    <>
      <label className="inline-flex items-center gap-2 mb-5 cursor-pointer text-sm font-medium text-zinc-700 dark:text-zinc-300">
        <input
          type="checkbox"
          checked={hybridOnly}
          onChange={(event) => setHybridOnly(event.target.checked)}
          className="h-4 w-4 accent-indigo-600"
        />
        Show hybrid internships only
      </label>
      {visibleJobs.length ? (
        <JobList initialJobs={visibleJobs} />
      ) : (
        <p className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-8 text-center text-sm text-zinc-500 dark:text-zinc-400">
          No qualifying hybrid internships are listed right now.
        </p>
      )}
    </>
  );
}
