"use client";

import { useEffect, useState } from "react";
import { Job } from "@/lib/types";

const STORAGE_KEY = "techpulse-internship-alerts";

export function InternshipAlerts({ initialJobs }: { initialJobs: Job[] }) {
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (!("Notification" in window)) {
      setPermission("unsupported");
      return;
    }
    setPermission(Notification.permission);
    setEnabled(localStorage.getItem(STORAGE_KEY) === "enabled");
  }, []);

  useEffect(() => {
    if (!enabled || permission !== "granted") return;

    const knownIds = new Set(initialJobs.map((job) => job.id));
    const poll = async () => {
      try {
        const response = await fetch("/api/internships", { cache: "no-store" });
        if (!response.ok) return;
        const data: { jobs?: Job[] } = await response.json();
        const newInternships = (data.jobs || []).filter(
          (job) =>
            job.level === "Intern" &&
            (job.indiaEligible !== true ||
              (job.stipendMonthlyINR !== undefined && job.stipendMonthlyINR >= 20_000)) &&
            !knownIds.has(job.id)
        );
        newInternships.forEach((job) => {
          new Notification(`New internship: ${job.title}`, {
            body: `${job.company} · ${job.location}`,
            icon: "/favicon.ico",
            tag: job.id,
          });
          knownIds.add(job.id);
        });
      } catch {
        // Notification polling is best-effort; the internship list remains available.
      }
    };

    const timer = window.setInterval(poll, 15 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [enabled, initialJobs, permission]);

  const enable = async () => {
    if (!("Notification" in window)) return;
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === "granted") {
      localStorage.setItem(STORAGE_KEY, "enabled");
      setEnabled(true);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/30 px-4 py-3 mb-6">
      <p className="text-sm text-zinc-700 dark:text-zinc-300">
        {permission === "unsupported"
          ? "Browser notifications are not supported here."
          : permission === "denied"
            ? "Notifications are blocked in your browser settings."
            : enabled
              ? "Internship alerts are on while this page is open."
              : "Get browser alerts for newly listed internships while this page is open."}
      </p>
      {permission !== "unsupported" && permission !== "denied" && !enabled && (
        <button
          type="button"
          onClick={enable}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
        >
          Enable internship alerts
        </button>
      )}
      {enabled && (
        <button
          type="button"
          onClick={() => {
            localStorage.removeItem(STORAGE_KEY);
            setEnabled(false);
          }}
          className="rounded-lg border border-indigo-300 dark:border-indigo-800 px-4 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300"
        >
          Turn alerts off
        </button>
      )}
    </div>
  );
}
