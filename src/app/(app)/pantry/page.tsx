import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PantryView } from "@/components/pantry/PantryView";
import type { Item, ShelfDefault } from "@/lib/pantry";

export const metadata = { title: "My kitchen · Pantry Pal" };

export default function PantryPage() {
  return (
    <Suspense fallback={<PantrySkeleton />}>
      <Pantry />
    </Suspense>
  );
}

async function Pantry() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: items, error: itemsError }, { data: defaults }] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
    supabase
      .from("items")
      .select("id,name,category,quantity,unit,location,expires_on,status,added_at")
      .eq("status", "active"),
    supabase.from("shelf_life_defaults").select("id,name,icon,category,location,days").order("sort_order"),
  ]);

  const name = profile?.display_name ?? user.email?.split("@")[0] ?? "there";

  return (
    <>
      <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Hi, {name}</h1>
      {itemsError ? (
        <p className="rounded-2xl bg-sunflower/50 px-4 py-3 text-sm">
          The pantry tables aren&rsquo;t set up yet. Run <code>supabase/migrations/0002_items.sql</code> in the
          Supabase SQL editor, then refresh.
        </p>
      ) : (
        <PantryView initialItems={(items ?? []) as Item[]} defaults={(defaults ?? []) as ShelfDefault[]} />
      )}
    </>
  );
}

function PantrySkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading your kitchen">
      <div className="h-12 w-48 animate-pulse rounded-2xl bg-ink/5" />
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-20 animate-pulse rounded-2xl bg-ink/5" />
        ))}
      </div>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="aspect-square animate-pulse rounded-2xl bg-ink/5" />
        ))}
      </div>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-2xl bg-ink/5" />
      ))}
    </div>
  );
}
