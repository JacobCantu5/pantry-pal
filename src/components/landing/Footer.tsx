import Link from "next/link";
import { Mail } from "lucide-react";

// TODO(M13): replace with your real contact address.
const CONTACT_EMAIL = "hello@example.com";

export function Footer() {
  return (
    <footer id="contact" className="mt-12 border-t border-ink/10">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-display text-2xl font-semibold">Pantry Pal</p>
          <p className="text-sm text-ink-soft">Waste less. Cook more.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium">
          <Link href="#how-it-works" className="py-2 hover:underline">
            How it works
          </Link>
          <Link href="/privacy" className="py-2 hover:underline">
            Privacy
          </Link>
          <Link href="/terms" className="py-2 hover:underline">
            Terms
          </Link>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="inline-flex items-center gap-1.5 py-2 hover:underline"
          >
            <Mail className="size-4" aria-hidden />
            Contact
          </a>
        </nav>
      </div>
      <p className="pb-8 text-center text-xs text-ink-soft">
        © Pantry Pal
      </p>
    </footer>
  );
}
