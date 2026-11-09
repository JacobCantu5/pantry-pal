"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Star, Timer, type LucideIcon } from "lucide-react";

const tabs: { href: string; label: string; icon: LucideIcon; match: (p: string) => boolean }[] = [
  { href: "/recipes", label: "Discover", icon: Compass, match: (p) => p === "/recipes" },
  { href: "/recipes/use-it-up", label: "Use it up", icon: Timer, match: (p) => p.startsWith("/recipes/use-it-up") },
  { href: "/recipes/saved", label: "Saved", icon: Star, match: (p) => p.startsWith("/recipes/saved") },
];

function Tabs({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Recipes sections" className="print:hidden">
      <ul className="grid grid-cols-3 gap-1 rounded-full bg-card p-1 shadow-soft">
        {tabs.map((t) => {
          const active = !!pathname && t.match(pathname);
          return (
            <li key={t.href}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center justify-center gap-1.5 rounded-full px-2 text-sm font-medium transition-colors duration-200 ${
                  active ? "bg-sunflower text-ink" : "text-ink hover:bg-ink/5"
                }`}
              >
                <t.icon className="size-4 shrink-0" aria-hidden />
                <span className="truncate">{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function ActiveTabs() {
  return <Tabs pathname={usePathname()} />;
}

export function RecipesNav() {
  return (
    <Suspense fallback={<Tabs pathname={null} />}>
      <ActiveTabs />
    </Suspense>
  );
}
