"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, Loader2, Mail, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { removeSubscription, saveSubscription, sendTestPush } from "@/app/(app)/settings/actions";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

type PushState = "loading" | "unsupported" | "needs-install" | "blocked" | "off" | "on";

export function NotificationSettings({
  userId,
  email,
  initialEmail,
  initialPush,
}: {
  userId: string;
  email: string;
  initialEmail: boolean;
  initialPush: boolean;
}) {
  const [emailOn, setEmailOn] = useState(initialEmail);
  const [push, setPush] = useState<PushState>("loading");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
      const standalone = window.matchMedia("(display-mode: standalone)").matches;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        setPush(ios && !standalone ? "needs-install" : "unsupported");
        return;
      }
      if (Notification.permission === "denied") return setPush("blocked");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      setPush(sub && initialPush ? "on" : "off");
    })();
  }, [initialPush]);

  async function setProfile(patch: { reminder_email?: boolean; reminder_push?: boolean }) {
    await createClient().from("profiles").update(patch).eq("id", userId);
  }

  async function toggleEmail() {
    const next = !emailOn;
    setEmailOn(next);
    await setProfile({ reminder_email: next });
  }

  async function turnPushOn() {
    setBusy(true);
    setMsg(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setPush(permission === "denied" ? "blocked" : "off");
        return;
      }
      const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!key) throw new Error("Notifications aren't configured on the server yet.");
      const reg = await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) }));
      const res = await saveSubscription(JSON.parse(JSON.stringify(sub)), navigator.userAgent);
      if (!res.ok) throw new Error(res.error);
      await setProfile({ reminder_push: true });
      setPush("on");
      setMsg("Notifications are on for this device.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Couldn't turn on notifications.");
    } finally {
      setBusy(false);
    }
  }

  async function turnPushOff() {
    setBusy(true);
    setMsg(null);
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await removeSubscription(sub.endpoint);
      await sub.unsubscribe();
    }
    setPush("off");
    setBusy(false);
  }

  async function test() {
    setBusy(true);
    const res = await sendTestPush();
    setMsg(res.ok ? "Test sent — it should pop up in a few seconds." : (res.error ?? "Couldn't send."));
    setBusy(false);
  }

  const row = "flex items-center justify-between gap-4 rounded-2xl bg-cream px-4 py-3";

  return (
    <section aria-labelledby="remind-h" className="flex flex-col gap-4 rounded-blob bg-card p-5 shadow-soft sm:p-6">
      <div>
        <h2 id="remind-h" className="font-display text-3xl font-semibold">
          Expiry reminders
        </h2>
        <p className="text-sm text-ink-soft">Once a day, we&rsquo;ll flag anything that expires within 2 days.</p>
      </div>

      <label className={`${row} cursor-pointer`}>
        <span className="flex items-center gap-3">
          <Mail className="size-5 shrink-0" aria-hidden />
          <span>
            <span className="block font-medium">Email</span>
            <span className="block text-xs break-all text-ink-soft">{email}</span>
          </span>
        </span>
        <input type="checkbox" checked={emailOn} onChange={toggleEmail} className="size-6 accent-tomato" />
      </label>

      <div className={row}>
        <span className="flex items-center gap-3">
          {push === "on" ? <Bell className="size-5 shrink-0" aria-hidden /> : <BellOff className="size-5 shrink-0" aria-hidden />}
          <span>
            <span className="block font-medium">Phone notifications</span>
            <span className="block text-xs text-ink-soft">
              {push === "loading" && "Checking this device…"}
              {push === "on" && "On for this device"}
              {push === "off" && "Off for this device"}
              {push === "blocked" && "Blocked in your browser settings — allow notifications for this site, then try again."}
              {push === "needs-install" && "On iPhone, add Pantry Pal to your Home Screen first (see above), then turn this on from the app."}
              {push === "unsupported" && "This browser doesn't support notifications."}
            </span>
          </span>
        </span>
        {(push === "on" || push === "off") && (
          <button
            type="button"
            onClick={push === "on" ? turnPushOff : turnPushOn}
            disabled={busy}
            aria-pressed={push === "on"}
            className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold shadow-soft transition hover:-translate-y-0.5 ${
              push === "on" ? "bg-card" : "bg-tomato"
            }`}
          >
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {push === "on" ? "Turn off" : "Turn on"}
          </button>
        )}
      </div>

      {push === "on" && (
        <button
          type="button"
          onClick={test}
          disabled={busy}
          className="inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-sky/40 px-4 text-sm font-medium transition hover:-translate-y-0.5"
        >
          <Send className="size-4" aria-hidden />
          Send a test notification
        </button>
      )}

      {msg && (
        <p role="status" className="rounded-2xl bg-sunflower/40 px-4 py-3 text-sm">
          {msg}
        </p>
      )}
    </section>
  );
}
