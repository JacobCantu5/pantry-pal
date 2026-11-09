import Link from "next/link";
import { Leaf, LogOut } from "lucide-react";
import { BottomNav } from "@/components/app/BottomNav";

/** Shared shell for signed-in pages: slim header + thumb-reachable bottom tabs. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 pt-5 sm:px-6 print:hidden">
        <Link href="/pantry" className="flex items-center gap-2" aria-label="Pantry Pal — my kitchen">
          <span className="grid size-10 place-items-center rounded-2xl bg-mint shadow-soft">
            <Leaf className="size-5 text-ink" aria-hidden />
          </span>
          <span className="font-display text-2xl font-semibold">Pantry Pal</span>
        </Link>
        <form action="/auth/signout" method="post">
          <button
            type="submit"
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium hover:bg-ink/5"
          >
            <LogOut className="size-4" aria-hidden />
            <span className="sr-only sm:not-sr-only">Sign out</span>
          </button>
        </form>
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 pt-6 pb-36 sm:px-6 print:pb-0">
        {children}
      </main>
      <BottomNav />
    </>
  );
}
