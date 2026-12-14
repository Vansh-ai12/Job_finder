"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "techpulse-internship-push-enabled";

function decodeVapidKey(value: string): Uint8Array {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  return Uint8Array.from(raw, (character) => character.charCodeAt(0));
}

export function InternshipAlerts() {
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  useEffect(() => {
    if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      setPermission("unsupported");
      return;
    }
    setPermission(Notification.permission);
    setEnabled(localStorage.getItem(STORAGE_KEY) === "enabled");
  }, []);

  const enable = async () => {
    if (!publicKey) {
      setMessage("Push is not configured on the server yet. Add the VAPID and Upstash settings before enabling alerts.");
      return;
    }

    setBusy(true);
    setMessage("");
    try {
      const result = permission === "granted" ? "granted" : await Notification.requestPermission();
      setPermission(result);
      if (result !== "granted") {
        setMessage("Allow notifications in your browser to receive internship alerts.");
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      const subscription = await registration.pushManager.getSubscription() ||
        await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeVapidKey(publicKey) as BufferSource,
        });
      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Could not save this browser subscription.");
      }

      localStorage.setItem(STORAGE_KEY, "enabled");
      setEnabled(true);
      setMessage("Push alerts are enabled. They can arrive while Chrome is closed.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not enable push notifications.");
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    try {
      const registration = await navigator.serviceWorker.getRegistration("/");
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        await fetch("/api/push/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });
        await subscription.unsubscribe();
      }
      localStorage.removeItem(STORAGE_KEY);
      setEnabled(false);
      setMessage("Push alerts are off for this browser.");
    } catch {
      setMessage("Could not turn off push alerts. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-950/30 px-4 py-3 mb-6">
      <div>
        <p className="text-sm text-zinc-700 dark:text-zinc-300">
          {permission === "unsupported"
            ? "Push notifications are not supported by this browser."
            : enabled
              ? "Internship push alerts are enabled for this browser."
              : "Get new internship alerts, including when Chrome is closed."}
        </p>
        {message && <p role="status" className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{message}</p>}
      </div>
      {permission !== "unsupported" && (enabled ? (
        <button type="button" disabled={busy} onClick={disable} className="rounded-lg border border-indigo-300 dark:border-indigo-800 px-4 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300 disabled:opacity-50">
          {busy ? "Updating…" : "Turn alerts off"}
        </button>
      ) : (
        <button type="button" disabled={busy} onClick={enable} className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50">
          {busy ? "Enabling…" : "Enable push alerts"}
        </button>
      ))}
    </div>
  );
}
