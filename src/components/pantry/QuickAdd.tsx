"use client";

import { Check } from "lucide-react";
import type { ShelfDefault } from "@/lib/pantry";
import { iconFor, TINTS } from "./icons";

export function QuickAdd({
  defaults,
  onPick,
  justAdded,
}: {
  defaults: ShelfDefault[];
  onPick: (d: ShelfDefault) => void;
  justAdded: number | null;
}) {
  if (defaults.length === 0) return null;
  return (
    <section aria-labelledby="quick-add-title">
      <h2 id="quick-add-title" className="mb-3 text-sm font-semibold tracking-wide text-ink-soft uppercase">
        Quick add
      </h2>
      <ul className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {defaults.map((d, i) => {
          const Icon = justAdded === d.id ? Check : iconFor(d.icon);
          return (
            <li key={d.id}>
              <button
                type="button"
                onClick={() => onPick(d)}
                aria-label={`Add ${d.name}`}
                className={`${TINTS[i % TINTS.length]} flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-2xl p-1 text-ink transition duration-200 hover:-translate-y-0.5 hover:shadow-soft active:scale-95`}
              >
                <Icon className="size-6" aria-hidden />
                <span className="w-full truncate text-center text-[11px] leading-tight font-medium">
                  {d.name}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
