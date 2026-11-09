import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getKitchenItems } from "@/lib/kitchen-items";
import { getSavedExternalIds } from "@/lib/saved-server";
import { UseItUp } from "@/components/recipes/UseItUp";

export const metadata = { title: "Use it up · Pantry Pal" };

export default function UseItUpPage() {
  return (
    <>
      <p className="-mt-2 text-ink-soft">
        Pick the ingredients you need to use first. Items expiring this week are already selected.
      </p>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-blob bg-ink/5" aria-busy="true" />}>
        <Loader />
      </Suspense>
    </>
  );
}

async function Loader() {
  const { userId, items } = await getKitchenItems();
  if (!userId) redirect("/login");
  const savedIds = await getSavedExternalIds();
  // Soonest expiry first; undated items last.
  const sorted = [...items].sort((a, b) =>
    (a.expires_on ?? "9999-12-31").localeCompare(b.expires_on ?? "9999-12-31"),
  );
  // Unique names, keep earliest expiry.
  const seen = new Set<string>();
  const kitchen = sorted.filter((i) => {
    const k = i.name.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return <UseItUp kitchen={kitchen} savedIds={savedIds} />;
}
