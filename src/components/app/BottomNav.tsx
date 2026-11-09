"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, CookingPot, ListChecks, Refrigerator, type LucideIcon } from "lucide-react";

const tabs: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/pantry", label: "Kitchen", icon: Refrigerator },
  { href: "/recipes", label: "Recipes", icon: CookingPot },
  { href: "/plan", label: "Meal plan", icon: CalendarDays },
  { href: "/shopping", label: "Shopping", icon: ListChecks },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="App"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-card/90 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto flex max-w-3xl">
        {tabs.map((t) => {
          const active = pathname === t.href || pathname.startsWith(`${t.href}/`);
          return (
            <li key={t.href} className="flex-1">
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className="flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium"
              >
                <span
                  className={`grid h-8 w-14 place-items-center rounded-full transition-colors duration-200 ${
                    active ? "bg-sunflower" : ""
                  }`}
                >
                  <t.icon className="size-5" aria-hidden />
                </span>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
