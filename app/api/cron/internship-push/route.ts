import { NextResponse } from "next/server";
import { getAllInternships } from "@/lib/jobs";
import { sendNewInternshipPushes } from "@/lib/push";

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const internships = (await getAllInternships()).filter(
      (job) => job.indiaEligible !== true ||
        (job.stipendMonthlyINR !== undefined && job.stipendMonthlyINR >= 20_000)
    );
    const result = await sendNewInternshipPushes(internships);
    return NextResponse.json({ success: true, checked: internships.length, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Push delivery failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
