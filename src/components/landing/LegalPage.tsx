import type { ReactNode } from "react";
import { Footer } from "./Footer";
import { Header } from "./Header";

/** Shared layout for Privacy / Terms: readable line length, soft card, landing header + footer. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6">
        <article className="rounded-blob bg-card p-6 shadow-soft sm:p-10">
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
          <p className="mt-2 text-sm text-ink-soft">Last updated {updated}</p>
          <div className="mt-8 space-y-6 leading-relaxed [&_a]:font-medium [&_a]:underline [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-2">
            {children}
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
