"use client";

import { LogOut } from "lucide-react";
import { clearOfflineCache } from "@/components/pwa/ServiceWorker";

export function SignOutButton() {
  return (
    <form action="/auth/signout" method="post" onSubmit={clearOfflineCache}>
      <button
        type="submit"
        className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-medium hover:bg-ink/5"
      >
        <LogOut className="size-4" aria-hidden />
        <span className="sr-only sm:not-sr-only">Sign out</span>
      </button>
    </form>
  );
}
