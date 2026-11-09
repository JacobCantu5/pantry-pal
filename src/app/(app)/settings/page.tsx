import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { InstallCard } from "@/components/pwa/InstallCard";
import { NotificationSettings } from "@/components/pwa/NotificationSettings";

export const metadata = { title: "Settings · Pantry Pal" };

export default function SettingsPage() {
  return (
    <>
      <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Settings</h1>
      <InstallCard />
      <Suspense fallback={<div className="h-48 animate-pulse rounded-blob bg-ink/5" aria-busy="true" />}>
        <Reminders />
      </Suspense>
    </>
  );
}

async function Reminders() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase
    .from("profiles")
    .select("reminder_email,reminder_push")
    .eq("id", user.id)
    .maybeSingle();
  return (
    <NotificationSettings
      userId={user.id}
      email={user.email ?? ""}
      initialEmail={profile?.reminder_email ?? true}
      initialPush={profile?.reminder_push ?? true}
    />
  );
}
