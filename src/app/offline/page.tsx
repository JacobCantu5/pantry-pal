import Link from "next/link";
import { WifiOff } from "lucide-react";

export const metadata = { title: "Offline · Pantry Pal" };

/** Shown by the service worker when you're offline and the page wasn't saved yet. */
export default function OfflinePage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm rounded-blob bg-card p-8 text-center shadow-soft-lg">
        <span className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-sunflower">
          <WifiOff className="size-7 text-ink" aria-hidden />
        </span>
        <h1 className="font-display text-4xl font-semibold">You&rsquo;re offline</h1>
        <p className="mt-2 text-ink-soft">
          Pages you&rsquo;ve opened before (like your kitchen and shopping list) still work. Reconnect to see
          anything new.
        </p>
        <Link
          href="/pantry"
          className="mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-tomato px-6 font-semibold text-ink shadow-soft"
        >
          Go to my kitchen
        </Link>
      </div>
    </main>
  );
}
