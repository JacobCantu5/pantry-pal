"use server";

import { createClient } from "@/lib/supabase/server";
import { ensureWebPush, sendPush } from "@/lib/push";

type SubJSON = { endpoint?: string; keys?: { p256dh?: string; auth?: string } };

export async function saveSubscription(sub: SubJSON, userAgent: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };
  if (!sub.endpoint?.startsWith("https://") || !sub.keys?.p256dh || !sub.keys?.auth) {
    return { ok: false, error: "Invalid subscription" };
  }
  // Same device re-subscribing (or a device switching accounts): replace the old row.
  await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
  const { error } = await supabase.from("push_subscriptions").insert({
    endpoint: sub.endpoint,
    p256dh: sub.keys.p256dh,
    auth: sub.keys.auth,
    user_agent: userAgent.slice(0, 300),
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function removeSubscription(endpoint: string) {
  const supabase = await createClient();
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  return { ok: true };
}

/** Permanently delete the signed-in account and everything in it (see migration 0010). */
export async function deleteAccount(confirmText: string) {
  if (confirmText.trim().toLowerCase() !== "delete") return { ok: false, error: 'Type "delete" to confirm.' };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return { ok: false, error: "Couldn't delete your account. Please try again." };
  await supabase.auth.signOut();
  return { ok: true };
}

export async function sendTestPush() {
  if (!ensureWebPush()) return { ok: false, error: "Push keys are not configured on the server." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in" };
  const { data: subs } = await supabase.from("push_subscriptions").select("endpoint,p256dh,auth");
  if (!subs?.length) return { ok: false, error: "This account has no devices with notifications on." };

  let sent = 0;
  for (const s of subs) {
    const result = await sendPush(s, {
      title: "Pantry Pal",
      body: "Notifications are working! We'll nudge you before food expires.",
      url: "/pantry",
      tag: "test",
    });
    if (result === "ok") sent++;
    if (result === "gone") await supabase.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
  }
  return sent ? { ok: true, sent } : { ok: false, error: "Couldn't deliver to any device. Try turning notifications off and on." };
}
