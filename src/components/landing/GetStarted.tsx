import { CtaButton } from "./CtaButton";

export function GetStarted() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
      <div className="relative overflow-hidden rounded-blob bg-sunflower px-6 py-14 text-center shadow-soft sm:px-12">
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-20 -left-10 size-60 rounded-full bg-tomato/30 blur-2xl"
        />
        <div className="relative flex flex-col items-center gap-5">
          <h2 className="font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Your fridge, finally organized.
          </h2>
          <p className="max-w-md text-lg text-ink">
            Open a kitchen that&rsquo;s already stocked and try it yourself. No sign-up needed.
          </p>
          <CtaButton className="bg-card" />
        </div>
      </div>
    </section>
  );
}
