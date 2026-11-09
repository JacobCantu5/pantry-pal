"use client";

import { useEffect, useState } from "react";
import { Check, Download, PlusSquare, Share } from "lucide-react";

type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** "Install the app" card: one-tap install on Android/desktop Chrome, instructions on iPhone. */
export function InstallCard() {
  const [mode, setMode] = useState<"loading" | "installed" | "ios" | "prompt" | "manual">("loading");
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading device capabilities after mount
    setMode(standalone ? "installed" : ios ? "ios" : "manual");

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
      setMode("prompt");
    };
    const onInstalled = () => setMode("installed");
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    if (outcome === "accepted") setMode("installed");
    setDeferred(null);
  }

  if (mode === "loading") return <div className="h-32 animate-pulse rounded-blob bg-ink/5" aria-busy="true" />;

  return (
    <section aria-labelledby="install-h" className="rounded-blob bg-mint/40 p-5 sm:p-6">
      <h2 id="install-h" className="font-display text-3xl font-semibold">
        {mode === "installed" ? "App installed" : "Put Pantry Pal on your home screen"}
      </h2>

      {mode === "installed" && (
        <p className="mt-2 inline-flex items-center gap-2">
          <Check className="size-5" aria-hidden />
          You&rsquo;re using the installed app. Your kitchen and list work offline too.
        </p>
      )}

      {mode === "prompt" && (
        <>
          <p className="mt-2">Opens full-screen like a regular app, works offline, and can send you reminders.</p>
          <button
            type="button"
            onClick={install}
            className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-full bg-tomato px-6 font-semibold text-ink shadow-soft transition hover:-translate-y-0.5 hover:shadow-soft-lg"
          >
            <Download className="size-4" aria-hidden />
            Install app
          </button>
        </>
      )}

      {mode === "ios" && (
        <ol className="mt-3 flex flex-col gap-2">
          <li className="flex items-center gap-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-card text-sm font-semibold">1</span>
            Open this page in <strong>Safari</strong>.
          </li>
          <li className="flex items-center gap-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-card text-sm font-semibold">2</span>
            Tap <Share className="inline size-4" aria-label="Share" /> <strong>Share</strong> at the bottom.
          </li>
          <li className="flex items-center gap-2">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-card text-sm font-semibold">3</span>
            Choose <PlusSquare className="inline size-4" aria-hidden /> <strong>Add to Home Screen</strong>.
          </li>
        </ol>
      )}

      {mode === "manual" && (
        <p className="mt-2">
          In Chrome or Edge, use the <strong>install</strong> icon in the address bar, or the browser menu&rsquo;s{" "}
          <strong>&ldquo;Install app&rdquo;</strong> / <strong>&ldquo;Add to Home screen&rdquo;</strong>. (Installing
          needs the live https:// site — on this computer, localhost works in Chrome.)
        </p>
      )}
    </section>
  );
}
