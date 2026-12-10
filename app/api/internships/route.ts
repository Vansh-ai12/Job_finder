import { NextResponse } from "next/server";
import { getAllInternships } from "@/lib/jobs";

export const revalidate = 900;

export async function GET() {
  try {
    const internships = (await getAllInternships()).filter(
      (job) =>
        job.indiaEligible !== true ||
        (job.stipendMonthlyINR !== undefined && job.stipendMonthlyINR >= 20_000)
    );
    return NextResponse.json(
      { success: true, count: internships.length, updatedAt: new Date().toISOString(), jobs: internships },
      { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" } }
    );
  } catch {
    return NextResponse.json({ success: false, error: "Failed to fetch internship feed" }, { status: 500 });
  }
}
