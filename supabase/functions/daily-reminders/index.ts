// M4: Daily expiry reminder emails.
// Runs on Supabase Edge Functions (Deno). Triggered once a day by pg_cron (see 0003_reminders_cron.sql).
//
// Required function secrets (Dashboard -> Edge Functions -> Secrets):
//   RESEND_API_KEY   - from resend.com -> API Keys
//   CRON_SECRET      - random string; must match the x-cron-secret header sent by the cron job
//   REMINDER_FROM    - e.g. "Pantry Pal <onboarding@resend.dev>" (dev) or "Pantry Pal <hello@yourdomain.com>"
//   APP_URL          - e.g. http://localhost:3000 (dev) or your live site URL
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided automatically.
//
// Add ?dry=1 to see who would be emailed without sending anything.

import { createClient } from "npm:@supabase/supabase-js@2";

type Row = { user_id: string; name: string; expires_on: string; location: string };

const DAY = 86_400_000;
const isoUTC = (d: Date) => d.toISOString().slice(0, 10);
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function label(expires_on: string, today: string) {
  const n = Math.round((Date.parse(expires_on) - Date.parse(today)) / DAY);
  if (n < 0) return { text: n === -1 ? "Expired yesterday" : `Expired ${-n} days ago`, color: "#FF6B57" };
  if (n === 0) return { text: "Use today", color: "#FF6B57" };
  if (n === 1) return { text: "Tomorrow", color: "#FFC93C" };
  return { text: `In ${n} days`, color: "#FFC93C" };
}

function renderEmail(name: string, items: Row[], today: string, appUrl: string) {
  const rows = items
    .map((i) => {
      const l = label(i.expires_on, today);
      return `<tr>
        <td style="padding:12px 16px;border-bottom:1px solid #f0e6d2;font-size:15px;color:#2B2240">${esc(i.name)}
          <div style="font-size:12px;color:#5A5070;text-transform:capitalize">${esc(i.location)}</div></td>
        <td style="padding:12px 16px;border-bottom:1px solid #f0e6d2;text-align:right">
          <span style="display:inline-block;background:${l.color};color:#2B2240;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:600">${l.text}</span></td>
      </tr>`;
    })
    .join("");

  return `<!doctype html><html><body style="margin:0;background:#FFF6E5;font-family:Montserrat,Arial,sans-serif;color:#2B2240">
  <div style="max-width:520px;margin:0 auto;padding:32px 16px">
    <h1 style="font-family:'Cormorant Garamond',Georgia,serif;font-size:32px;margin:0 0 8px">Hi ${esc(name)},</h1>
    <p style="font-size:16px;line-height:1.5;margin:0 0 20px">A few things in your kitchen need using soon:</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#FFFDF8;border-radius:20px;overflow:hidden;box-shadow:0 8px 30px -12px rgba(180,110,60,.25)">${rows}</table>
    <p style="margin:28px 0;text-align:center">
      <a href="${appUrl}/pantry" style="display:inline-block;background:#FF6B57;color:#2B2240;text-decoration:none;font-weight:600;border-radius:999px;padding:14px 28px">Open my kitchen</a>
    </p>
    <p style="font-size:12px;color:#5A5070;text-align:center">You're getting this because expiry reminders are on in Pantry Pal.</p>
  </div></body></html>`;
}

Deno.serve(async (req) => {
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret || req.headers.get("x-cron-secret") !== secret) {
    return new Response("Forbidden", { status: 403 });
  }

  const dry = new URL(req.url).searchParams.get("dry") === "1";
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  const now = new Date();
  const today = isoUTC(now);
  const horizon = isoUTC(new Date(now.getTime() + 2 * DAY)); // today, tomorrow, day after

  const { data: items, error } = await supabase
    .from("items")
    .select("user_id,name,expires_on,location")
    .eq("status", "active")
    .not("expires_on", "is", null)
    .lte("expires_on", horizon)
    .gte("expires_on", isoUTC(new Date(now.getTime() - 3 * DAY))) // don't nag forever about old items
    .order("expires_on");
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const byUser = new Map<string, Row[]>();
  for (const i of (items ?? []) as Row[]) {
    byUser.set(i.user_id, [...(byUser.get(i.user_id) ?? []), i]);
  }
  if (byUser.size === 0) return Response.json({ sent: 0, users: 0 });

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id,display_name,reminder_email")
    .in("id", [...byUser.keys()]);
  const optedIn = new Map((profiles ?? []).filter((p) => p.reminder_email).map((p) => [p.id, p.display_name]));

  const appUrl = Deno.env.get("APP_URL") ?? "http://localhost:3000";
  const from = Deno.env.get("REMINDER_FROM") ?? "Pantry Pal <onboarding@resend.dev>";
  const results: { user: string; ok: boolean; count: number; error?: string }[] = [];

  for (const [userId, rows] of byUser) {
    if (!optedIn.has(userId)) continue;
    const { data: u } = await supabase.auth.admin.getUserById(userId);
    const email = u?.user?.email;
    if (!email) continue;

    if (dry) {
      results.push({ user: email, ok: true, count: rows.length });
      continue;
    }

    const name = optedIn.get(userId) || email.split("@")[0];
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: email,
        subject: rows.length === 1 ? `Use your ${rows[0].name} soon` : `${rows.length} items to use soon`,
        html: renderEmail(name, rows, today, appUrl),
      }),
    });
    results.push({ user: email, ok: res.ok, count: rows.length, error: res.ok ? undefined : await res.text() });
  }

  return Response.json({ dry, today, sent: results.filter((r) => r.ok && !dry).length, results });
});
