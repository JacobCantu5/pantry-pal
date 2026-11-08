import { Clock } from "lucide-react";
import { CtaButton } from "./CtaButton";

const items = [
  { name: "Whole milk", where: "Fridge", label: "Use today", chip: "bg-tomato" },
  { name: "Baby spinach", where: "Fridge", label: "3 days", chip: "bg-sunflower" },
  { name: "Sharp cheddar", where: "Fridge", label: "2 weeks", chip: "bg-mint" },
  { name: "Sourdough", where: "Pantry", label: "4 days", chip: "bg-sunflower" },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      {/* Soft organic background shapes */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-lilac/30 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-64 -left-32 size-80 rounded-full bg-sky/25 blur-3xl"
      />

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 pt-8 pb-20 sm:px-6 lg:grid-cols-2 lg:pt-16 lg:pb-28">
        <div className="flex flex-col items-start gap-6">
          <span className="rounded-full bg-sunflower/60 px-4 py-1.5 text-sm font-medium text-ink">
            Free to start · Works on any phone
          </span>
          <h1 className="font-display text-5xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl lg:text-7xl">
            Know what&rsquo;s in your kitchen before it goes bad.
          </h1>
          <p className="max-w-md text-lg leading-relaxed text-ink-soft">
            Add groceries in a tap, get a nudge before anything expires, and
            find something to cook with what you already have.
          </p>
          <CtaButton />
        </div>

        {/* Mock pantry card: shows the freshness-chip UI language */}
        <div className="relative mx-auto w-full max-w-sm lg:mr-0">
          <div className="rounded-blob bg-card p-5 shadow-soft-lg">
            <div className="mb-4 flex items-center justify-between">
              <p className="font-display text-2xl font-semibold">My kitchen</p>
              <span className="flex items-center gap-1.5 rounded-full bg-tomato/20 px-3 py-1 text-xs font-medium text-ink">
                <Clock className="size-3.5" aria-hidden />1 to use today
              </span>
            </div>
            <ul className="flex flex-col gap-3">
              {items.map((item) => (
                <li
                  key={item.name}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-cream px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{item.name}</p>
                    <p className="text-xs text-ink-soft">{item.where}</p>
                  </div>
                  <span
                    className={`${item.chip} shrink-0 rounded-full px-3 py-1 text-xs font-semibold text-ink`}
                  >
                    {item.label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
