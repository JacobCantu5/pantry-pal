import { FlaskConical } from "lucide-react";
import { isDemo } from "@/lib/demo/server";

/** Shown on every app page in the no-login demo. */
export async function DemoBanner() {
  if (!(await isDemo())) return null;
  return (
    <aside aria-label="Demo" className="bg-sunflower px-4 py-1 text-sm text-ink print:hidden">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 sm:px-2">
        <p className="flex items-center gap-2">
          <FlaskConical className="size-4 shrink-0" aria-hidden />
          <span>
            <strong className="font-semibold">Demo kitchen.</strong> Try anything. Changes stay in your browser.
          </span>
        </p>
        {/* A plain link, not next/link: prefetching this would reset the demo. */}
        <a href="/demo?restart" className="inline-flex min-h-11 shrink-0 items-center font-semibold underline underline-offset-4">
          Start over
        </a>
      </div>
    </aside>
  );
}
