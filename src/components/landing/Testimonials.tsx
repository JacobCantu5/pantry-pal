import { Quote } from "lucide-react";

// PLACEHOLDER copy: replace with real quotes from testers before launch (M13).
const quotes = [
  {
    text: "I stopped finding forgotten bags of spinach at the back of the fridge.",
    who: "Beta tester",
    tint: "bg-mint/40",
  },
  {
    text: "The quick-add grid means I actually keep it up to date.",
    who: "Beta tester",
    tint: "bg-sky/30",
  },
  {
    text: "Opening the app to see what to cook tonight is now my routine.",
    who: "Beta tester",
    tint: "bg-lilac/35",
  },
];

export function Testimonials() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6">
      <h2 className="mb-12 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
        Less waste, fewer &ldquo;what&rsquo;s for dinner?&rdquo; moments.
      </h2>
      <ul className="grid gap-6 md:grid-cols-3">
        {quotes.map((q) => (
          <li key={q.text} className={`${q.tint} flex flex-col gap-4 rounded-blob p-6`}>
            <Quote className="size-6 text-ink/60" aria-hidden />
            <p className="font-display text-2xl leading-snug">{q.text}</p>
            <p className="mt-auto text-sm font-medium text-ink-soft">{q.who}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
