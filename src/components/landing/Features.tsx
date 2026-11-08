import { BellRing, CookingPot, ShoppingBasket, type LucideIcon } from "lucide-react";

const steps: { icon: LucideIcon; title: string; body: string; tint: string }[] = [
  {
    icon: ShoppingBasket,
    title: "Add your food",
    body: "Tap common groceries from a quick-add grid, or type anything else. Expiry dates fill in for you.",
    tint: "bg-sky",
  },
  {
    icon: BellRing,
    title: "Get a heads-up",
    body: "See what to use today and this week at a glance, plus a friendly reminder before things spoil.",
    tint: "bg-sunflower",
  },
  {
    icon: CookingPot,
    title: "Cook what you have",
    body: "Get recipe ideas built around the ingredients that need using first.",
    tint: "bg-lilac",
  },
];

export function Features() {
  return (
    <section id="how-it-works" className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6">
      <div className="mb-12 max-w-xl">
        <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
          Three steps. No spreadsheets.
        </h2>
        <p className="mt-3 text-lg text-ink-soft">
          Built to take seconds a day, not minutes.
        </p>
      </div>
      <ol className="grid gap-6 md:grid-cols-3">
        {steps.map((step, i) => (
          <li
            key={step.title}
            className="flex flex-col gap-4 rounded-blob bg-card p-6 shadow-soft transition duration-200 hover:-translate-y-1 hover:shadow-soft-lg"
          >
            <div className="flex items-center justify-between">
              <span className={`${step.tint} grid size-12 place-items-center rounded-2xl`}>
                <step.icon className="size-6 text-ink" aria-hidden />
              </span>
              <span className="font-display text-4xl font-semibold text-ink/20">
                0{i + 1}
              </span>
            </div>
            <h3 className="text-xl font-semibold">{step.title}</h3>
            <p className="leading-relaxed text-ink-soft">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
