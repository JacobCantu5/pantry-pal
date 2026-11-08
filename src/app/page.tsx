// Temporary M0 page: confirms tokens and fonts work. Replaced by the landing page in M1.
const swatches = [
  { name: "tomato", className: "bg-tomato" },
  { name: "sunflower", className: "bg-sunflower" },
  { name: "mint", className: "bg-mint" },
  { name: "sky", className: "bg-sky" },
  { name: "lilac", className: "bg-lilac" },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-16">
      <h1 className="font-display text-5xl font-semibold">Pantry Pal</h1>
      <p className="text-ink-soft">
        Setup check: fonts, palette and soft shadows.
      </p>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {swatches.map((s) => (
          <li
            key={s.name}
            className={`${s.className} rounded-blob shadow-soft p-4 text-sm font-medium text-ink`}
          >
            {s.name}
          </li>
        ))}
      </ul>
    </main>
  );
}
