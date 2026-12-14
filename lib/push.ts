import { createHash } from "node:crypto";
import { sendNotification, setVapidDetails } from "web-push";
import type { PushSubscription } from "web-push";

const SUBSCRIPTIONS_KEY = "techpulse:push:subscriptions";
const SEEN_JOBS_KEY = "techpulse:push:seen-jobs";
const INITIALIZED_KEY = "techpulse:push:initialized";

function requirePushConfig() {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
  const vapidSubject = process.env.VAPID_SUBJECT;

  if (!redisUrl || !redisToken || !vapidPublicKey || !vapidPrivateKey || !vapidSubject) {
    throw new Error("Push notifications are not configured on the server");
  }

  setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
  return { redisUrl: redisUrl.replace(/\/$/, ""), redisToken };
}

async function redisCommand<T>(command: string, ...args: (string | number)[]): Promise<T> {
  const { redisUrl, redisToken } = requirePushConfig();
  const response = await fetch(redisUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${redisToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([command, ...args]),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Redis command failed (${response.status})`);
  const result = (await response.json()) as { result?: T; error?: string };
  if (result.error) throw new Error(result.error);
  return result.result as T;
}

function subscriptionId(endpoint: string): string {
  return createHash("sha256").update(endpoint).digest("hex");
}

export function isAllowedPushEndpoint(endpoint: string): boolean {
  try {
    const url = new URL(endpoint);
    const host = url.hostname.toLowerCase();
    return url.protocol === "https:" && (!url.port || url.port === "443") && (
      host === "fcm.googleapis.com" ||
      host.endsWith(".push.services.mozilla.com") ||
      host.endsWith(".notify.windows.com") ||
      host === "web.push.apple.com"
    );
  } catch {
    return false;
  }
}

export async function savePushSubscription(subscription: PushSubscription): Promise<void> {
  if (!isAllowedPushEndpoint(subscription.endpoint)) throw new Error("Unsupported push endpoint");
  await redisCommand("HSET", SUBSCRIPTIONS_KEY, subscriptionId(subscription.endpoint), JSON.stringify(subscription));
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  if (!isAllowedPushEndpoint(endpoint)) throw new Error("Unsupported push endpoint");
  await redisCommand("HDEL", SUBSCRIPTIONS_KEY, subscriptionId(endpoint));
}

export async function sendNewInternshipPushes(
  jobs: Array<{ id: string; title: string; company: string; location: string; url: string }>
): Promise<{ sent: number; removed: number; initialized: boolean }> {
  const initialized = await redisCommand<string>("SET", INITIALIZED_KEY, "1", "NX");
  if (initialized === "OK") {
    for (const job of jobs) await redisCommand("SADD", SEEN_JOBS_KEY, job.id);
    return { sent: 0, removed: 0, initialized: true };
  }

  const rawSubscriptions = await redisCommand<string[]>("HVALS", SUBSCRIPTIONS_KEY);
  const subscriptions = (rawSubscriptions || []).flatMap((value) => {
    try {
      const subscription = JSON.parse(value) as PushSubscription;
      return isAllowedPushEndpoint(subscription.endpoint) ? [subscription] : [];
    } catch {
      return [];
    }
  });

  let sent = 0;
  let removed = 0;
  for (const job of jobs) {
    const exists = await redisCommand<number>("SISMEMBER", SEEN_JOBS_KEY, job.id);
    if (exists) continue;

    for (const subscription of subscriptions) {
      try {
        await sendNotification(
          subscription,
          JSON.stringify({
            title: `New internship: ${job.title}`,
            body: `${job.company} · ${job.location}`,
            url: job.url,
          }),
          { TTL: 60 * 60 * 24, urgency: "normal" }
        );
        sent += 1;
      } catch (error) {
        const statusCode = (error as { statusCode?: number }).statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await removePushSubscription(subscription.endpoint);
          removed += 1;
        }
      }
    }
    await redisCommand("SADD", SEEN_JOBS_KEY, job.id);
  }

  return { sent, removed, initialized: false };
}
