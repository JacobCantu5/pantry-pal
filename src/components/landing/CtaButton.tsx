import { ArrowRight } from "lucide-react";

export function CtaButton({ className = "" }: { className?: string }) {
  return (
    // A plain link, not next/link: prefetching this would start a demo.
    <a
      href="/demo"
      className={`group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-tomato px-7 py-3 text-base font-semibold text-ink shadow-soft transition duration-200 ease-out hover:-translate-y-0.5 hover:shadow-soft-lg ${className}`}
    >
      Try the demo
      <ArrowRight
        className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
        aria-hidden
      />
    </a>
  );
}
