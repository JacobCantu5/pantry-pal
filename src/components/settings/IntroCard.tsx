"use client";

import { useSyncExternalStore } from "react";
import { CheckCircle2, CircleAlert, Play } from "lucide-react";
import { introEnvironment, playIntro } from "@/components/pwa/FridgeIntro";
import { useInDemo } from "@/lib/demo/browser";

const noop = () => () => {};
const snapshot = () => {
  const e = introEnvironment();
  return `${e.installed ? 1 : 0}${e.reducedMotion ? 1 : 0}`;
};

/** Shows whether the startup intro can play here, and lets you play it on demand. */
export function IntroCard() {
  // "--" while rendering on the server; real values after hydration.
  const env = useSyncExternalStore(noop, snapshot, () => "--");
  const ready = env !== "--";
  const installed = env[0] === "1";
  const reduced = env[1] === "1";
  const demo = useInDemo();

  return (
    <section className="rounded-blob bg-card p-6 shadow-soft" aria-labelledby="intro-heading">
      <h2 id="intro-heading" className="font-display text-2xl font-semibold">
        App intro
      </h2>
      <p className="mt-1 text-sm text-ink-soft">
        The fridge fly-through plays each time you open {demo ? "the demo link or " : ""}the installed app.
      </p>

      {ready && (!demo || reduced) && (
        <ul className="mt-4 flex flex-col gap-2 text-sm">
          <li className={demo ? "hidden" : "flex items-start gap-2"}>
            {installed ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ink" aria-hidden />
            ) : (
              <CircleAlert className="mt-0.5 size-4 shrink-0 text-ink" aria-hidden />
            )}
            <span>
              {installed ? (
                <strong>Running as the installed app.</strong>
              ) : (
                <>
                  <strong>Running in a browser tab</strong>, so the intro won&rsquo;t play here. On iPhone: delete the Home Screen
                  icon, open this site in Safari, tap <strong>Share → Add to Home Screen</strong>, make sure{" "}
                  <strong>Open as Web App</strong> is on, then tap <strong>Add</strong>. Open it from the new icon and sign in
                  once with your email code.
                </>
              )}
            </span>
          </li>
          {reduced && (
            <li className="flex items-start gap-2">
              <CircleAlert className="mt-0.5 size-4 shrink-0 text-ink" aria-hidden />
              <span>
                <strong>Reduce Motion is on</strong> for this device, so animations stay off. On iPhone it&rsquo;s in Settings →
                Accessibility → Motion.
              </span>
            </li>
          )}
        </ul>
      )}

      <button
        type="button"
        onClick={playIntro}
        className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-lilac px-5 text-sm font-semibold text-ink shadow-soft transition hover:-translate-y-0.5"
      >
        <Play className="size-4" aria-hidden />
        Play intro
      </button>
    </section>
  );
}
