import { Suspense } from "react";
import Link from "next/link";
import { Leaf } from "lucide-react";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in · Pantry Pal" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-16">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-lilac/30 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -left-24 size-80 rounded-full bg-mint/30 blur-3xl"
      />
      <div className="relative w-full max-w-sm rounded-blob bg-card p-6 shadow-soft-lg sm:p-8">
        <Link href="/" className="mb-6 flex items-center gap-2" aria-label="Pantry Pal home">
          <span className="grid size-10 place-items-center rounded-2xl bg-mint">
            <Leaf className="size-5 text-ink" aria-hidden />
          </span>
          <span className="font-display text-2xl font-semibold">Pantry Pal</span>
        </Link>
        <h1 className="font-display text-4xl font-semibold tracking-tight">Welcome in</h1>
        <p className="mt-2 mb-6 text-ink-soft">Sign in or create an account. No password needed.</p>
        <Suspense fallback={null}>
          <AuthError searchParams={searchParams} />
        </Suspense>
        <LoginForm />
      </div>
    </main>
  );
}

async function AuthError({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { error } = await searchParams;
  if (!error || typeof error !== "string") return null;
  return (
    <p role="alert" className="mb-4 rounded-2xl bg-tomato/20 px-4 py-3 text-sm text-ink">
      Sign-in didn&rsquo;t work: {error === "auth" ? "the link was invalid or expired." : error} Request a new link
      below.
    </p>
  );
}
