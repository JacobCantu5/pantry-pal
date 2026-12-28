import { Suspense } from "react";
import Link from "next/link";
import { Leaf, Settings } from "lucide-react";
import { BottomNav } from "@/components/app/BottomNav";
import { DemoBanner } from "@/components/app/DemoBanner";
import { SignOutButton } from "@/components/app/SignOutButton";
import { OfflineBanner } from "@/components/pwa/OfflineBanner";

// Private pages: keep them out of search results.
export const metadata = { robots: { index: false, follow: false } };

/** Shared shell for signed-in pages: slim header + thumb-reachable bottom tabs. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <OfflineBanner />
      <Suspense fallback={null}>
        <DemoBanner />
      </Suspense>
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-6 print:hidden">
        <Link href="/pantry" className="flex items-center gap-2" aria-label="Pantry Pal — my kitchen">
          <span className="grid size-10 place-items-center rounded-2xl bg-mint shadow-soft">
            <Leaf className="size-5 text-ink" aria-hidden />
          </span>
          <span className="font-display text-2xl font-semibold">Pantry Pal</span>
        </Link>
        <div className="flex items-center gap-1">
          <Link
            href="/settings"
            aria-label="Settings"
            className="grid size-11 place-items-center rounded-full hover:bg-ink/5"
          >
            <Settings className="size-5" aria-hidden />
          </Link>
          <SignOutButton />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 pt-6 pb-36 sm:px-6 print:pb-0">
        {children}
      </main>
      <BottomNav />
    </>
  );
}
