import { Suspense } from "react";
import Link from "next/link";
import { DeleteAccount } from "@/components/settings/DeleteAccount";
import { IntroCard } from "@/components/settings/IntroCard";
import { redirect } from "next/navigation";
import { isDemo } from "@/lib/demo/server";
import { createClient } from "@/lib/supabase/server";
import { InstallCard } from "@/components/pwa/InstallCard";
import { NotificationSettings } from "@/components/pwa/NotificationSettings";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Settings</h1>
      <InstallCard />
      <IntroCard />
      <Suspense fallback={<div className="h-48 animate-pulse rounded-blob bg-ink/5" aria-busy="true" />}>
        <Reminders />
      </Suspense>
      <p className="text-center text-sm text-ink-soft">
        <Link href="/privacy" className="underline hover:text-ink">
          Privacy
        </Link>
        {" · "}
        <Link href="/terms" className="underline hover:text-ink">
          Terms
        </Link>
      </p>
    </>
  );
}

async function Reminders() {
  if (await isDemo()) {
    return (
      <section className="rounded-blob bg-card p-6 shadow-soft">
        <h2 className="font-display text-2xl font-semibold">Reminders</h2>
        <p className="mt-1 text-sm text-ink-soft">
          With an account, you get a daily email and phone notification before food expires. They&rsquo;re off in the
          demo because it has no email address or account.
        </p>
      </section>
    );
  }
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
    <>
      <NotificationSettings
        userId={user.id}
        email={user.email ?? ""}
        initialEmail={profile?.reminder_email ?? true}
        initialPush={profile?.reminder_push ?? true}
      />
      <DeleteAccount />
    </>
  );
}
