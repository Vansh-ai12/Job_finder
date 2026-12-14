import { NextResponse } from "next/server";
import type { PushSubscription } from "web-push";
import { savePushSubscription } from "@/lib/push";

export async function POST(request: Request) {
  try {
    const subscription = (await request.json()) as PushSubscription;
    if (
      !subscription?.endpoint ||
      !subscription.keys?.auth ||
      !subscription.keys?.p256dh ||
      JSON.stringify(subscription).length > 10_000
    ) {
      return NextResponse.json({ success: false, error: "Invalid push subscription" }, { status: 400 });
    }
    await savePushSubscription(subscription);
    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to save subscription";
    const status = message.includes("not configured") ? 503 : 400;
    return NextResponse.json({ success: false, error: message }, { status });
  }
}
