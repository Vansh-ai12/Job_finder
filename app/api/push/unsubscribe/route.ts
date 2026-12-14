import { NextResponse } from "next/server";
import { removePushSubscription } from "@/lib/push";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { endpoint?: string };
    if (!body.endpoint) return NextResponse.json({ success: false }, { status: 400 });
    await removePushSubscription(body.endpoint);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }
}
