import Link from "next/link";
import { Leaf } from "lucide-react";

export function Header() {
  return (
    <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
      <Link href="/" className="flex items-center gap-2" aria-label="Pantry Pal home">
        <span className="grid size-10 place-items-center rounded-2xl bg-mint shadow-soft">
          <Leaf className="size-5 text-ink" aria-hidden />
        </span>
        <span className="font-display text-2xl font-semibold tracking-tight">
          Pantry Pal
        </span>
      </Link>
      <Link
        href="/login"
        className="rounded-full px-4 py-2.5 text-sm font-medium text-ink transition-colors duration-200 hover:bg-ink/5"
      >
        Sign in
      </Link>
    </header>
  );
}
