import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ShoppingView } from "@/components/shopping/ShoppingView";
import { SHOPPING_COLUMNS, type ShoppingItem } from "@/lib/shopping";
import type { ShelfDefault } from "@/lib/pantry";

export const metadata = { title: "Shopping list · Pantry Pal" };

export default function ShoppingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading your list">
          <div className="h-12 w-56 animate-pulse rounded-2xl bg-ink/5" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-2xl bg-ink/5" />
          ))}
        </div>
      }
    >
      <Shopping />
    </Suspense>
  );
}

async function Shopping() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: items, error }, { data: defaults }] = await Promise.all([
    supabase.from("shopping_items").select(SHOPPING_COLUMNS),
    supabase.from("shelf_life_defaults").select("id,name,icon,category,location,days"),
  ]);

  return (
    <>
      <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Shopping list</h1>
      {error ? (
        <p className="rounded-2xl bg-sunflower/50 px-4 py-3 text-sm">
          The shopping list table isn&rsquo;t set up yet. Run <code>supabase/migrations/0004_shopping.sql</code>{" "}
          in the Supabase SQL editor, then refresh.
        </p>
      ) : (
        <ShoppingView
          userId={user.id}
          initialItems={(items ?? []) as ShoppingItem[]}
          defaults={(defaults ?? []) as ShelfDefault[]}
        />
      )}
    </>
  );
}
