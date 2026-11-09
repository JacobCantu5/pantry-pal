"use client";

import { WifiOff } from "lucide-react";
import { useOffline } from "next/offline";

export function OfflineBanner() {
  const offline = useOffline();
  if (!offline) return null;
  return (
    <div
      role="status"
      className="sticky top-0 z-40 flex items-center justify-center gap-2 bg-sunflower px-4 py-2 text-center text-sm font-medium text-ink print:hidden"
    >
      <WifiOff className="size-4 shrink-0" aria-hidden />
      You&rsquo;re offline — showing your last saved view. Changes will need a connection.
    </div>
  );
}
