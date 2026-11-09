import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "My kitchen · Pantry Pal" };

// Placeholder signed-in home. The real pantry UI arrives in M3.
export default function PantryPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-10">
      <Suspense fallback={<p className="text-ink-soft">Loading…</p>}>
        <Greeting />
      </Suspense>
    </main>
  );
}

async function Greeting() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();

  const name = profile?.display_name ?? user.email;

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-4xl font-semibold tracking-tight">
          Hi, {name}
        </h1>
        <form action="/auth/signout" method="post">
          <button
            type="submit"
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium hover:bg-ink/5"
          >
            <LogOut className="size-4" aria-hidden />
            Sign out
          </button>
        </form>
      </div>
      <div className="rounded-blob bg-card p-6 shadow-soft">
        <p className="font-semibold">You&rsquo;re signed in.</p>
        <p className="mt-1 text-ink-soft">
          Your pantry lives here soon — adding items arrives in the next milestone.
        </p>
        {!profile && (
          <p className="mt-4 rounded-2xl bg-sunflower/50 px-4 py-3 text-sm">
            No profile row found. Run <code>supabase/migrations/0001_profiles.sql</code> in
            the Supabase SQL editor.
          </p>
        )}
      </div>
    </>
  );
}
