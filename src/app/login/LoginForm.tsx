"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { KeyRound, Loader2, Mail, MailCheck } from "lucide-react";
import { leaveDemo } from "@/lib/demo/browser";
import { createAuthClient } from "@/lib/supabase/client";

/** Google sign-in needs its provider set up in Supabase first; until then the button would only fail. */
const GOOGLE_READY = process.env.NEXT_PUBLIC_GOOGLE_SIGN_IN === "true";

type Status = "idle" | "sending" | "sent" | "verifying" | "error";

const CODE_LENGTH = 6;
const PENDING_KEY = "pp-pending-signin";
const RESEND_SECONDS = 60;

/** Where to go after sign-in: the page they were on (same-site paths only). */
function nextPath(): string {
  const n = new URLSearchParams(window.location.search).get("next");
  return n && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\")
    ? n
    : "/pantry";
}

// The pending email survives the phone app being closed while you check your inbox.
function savePending(email: string) {
  try {
    localStorage.setItem(
      PENDING_KEY,
      JSON.stringify({ email, at: Date.now(), next: nextPath() }),
    );
  } catch {
    /* storage unavailable: fine */
  }
}
function loadPending(): { email: string; next: string } | null {
  try {
    const p = JSON.parse(localStorage.getItem(PENDING_KEY) ?? "null");
    return p && Date.now() - p.at < 60 * 60_000 ? p : null;
  } catch {
    return null;
  }
}
function clearPending() {
  try {
    localStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

// Tiny store so the form can read the saved email without a hydration mismatch.
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const pendingEmailSnapshot = () => loadPending()?.email ?? "";

export function LoginForm() {
  const [typedEmail, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [rawStatus, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  // Came back to the app after checking email? Pick up where we left off.
  const pendingEmail = useSyncExternalStore(
    subscribe,
    pendingEmailSnapshot,
    () => "",
  );
  const resumed = rawStatus === "idle" && !!pendingEmail;
  const status: Status = resumed ? "sent" : rawStatus;
  const email = resumed ? pendingEmail : typedEmail || pendingEmail;

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  useEffect(() => {
    if (status === "sent") codeRef.current?.focus();
  }, [status]);

  async function sendEmail(e?: React.FormEvent) {
    e?.preventDefault();
    setStatus("sending");
    setError(null);
    const next = nextPath();
    const { error } = await createAuthClient().auth.signInWithOtp({
      email,
      // The email's button returns to this exact site and page.
      options: {
        emailRedirectTo: `${window.location.origin}/auth/confirm?next=${encodeURIComponent(next)}`,
      },
    });
    if (error) {
      setError(error.message);
      setStatus("error");
      return;
    }
    savePending(email);
    setCode("");
    setCooldown(RESEND_SECONDS);
    setStatus("sent");
  }

  async function verifyCode(token: string) {
    setStatus("verifying");
    setError(null);
    const { error } = await createAuthClient().auth.verifyOtp({
      email,
      token,
      type: "email",
    });
    if (error) {
      setError(
        /expired|invalid/i.test(error.message)
          ? "That code didn't work. Check it, or send a new one."
          : error.message,
      );
      setStatus("sent");
      return;
    }
    const next = loadPending()?.next ?? nextPath();
    clearPending();
    leaveDemo();
    // Full navigation so every page sees the new session.
    window.location.replace(next);
  }

  function onCodeChange(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, CODE_LENGTH);
    setCode(digits);
    if (digits.length === CODE_LENGTH) verifyCode(digits);
  }

  async function signInWithGoogle() {
    setError(null);
    const { error } = await createAuthClient().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath())}`,
      },
    });
    if (error) setError(error.message);
  }

  if (status === "sent" || status === "verifying") {
    return (
      <div className="flex flex-col gap-4">
        <div
          role="status"
          className="bg-mint/40 flex flex-col items-start gap-2 rounded-2xl p-5"
        >
          <MailCheck className="text-ink size-6" aria-hidden />
          <p className="font-semibold">Check your inbox</p>
          <p className="text-ink text-sm">
            We sent a {CODE_LENGTH}-digit code to{" "}
            <span className="font-semibold break-all">{email}</span>. Type it
            below, or tap the button in the email.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (code.length === CODE_LENGTH) verifyCode(code);
          }}
          className="flex flex-col gap-3"
        >
          <label htmlFor="code" className="text-sm font-medium">
            Sign-in code
          </label>
          <input
            ref={codeRef}
            id="code"
            value={code}
            onChange={(e) => onCodeChange(e.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={CODE_LENGTH}
            placeholder={"•".repeat(CODE_LENGTH)}
            aria-describedby={error ? "code-error" : undefined}
            className="border-ink/15 bg-cream font-display focus:border-sky min-h-14 rounded-2xl border px-4 text-center text-3xl font-semibold tracking-[0.5em] transition outline-none"
          />
          <button
            type="submit"
            disabled={code.length !== CODE_LENGTH || status === "verifying"}
            className="bg-tomato text-ink shadow-soft hover:shadow-soft-lg inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 font-semibold transition duration-200 hover:-translate-y-0.5 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {status === "verifying" ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <KeyRound className="size-4" aria-hidden />
            )}
            {status === "verifying" ? "Signing in…" : "Sign in"}
          </button>
        </form>

        {error && (
          <p
            id="code-error"
            role="alert"
            className="bg-tomato/20 text-ink rounded-2xl px-4 py-3 text-sm"
          >
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <button
            type="button"
            onClick={() => sendEmail()}
            disabled={cooldown > 0}
            className="min-h-11 font-medium underline underline-offset-4 disabled:cursor-not-allowed disabled:no-underline disabled:opacity-60"
          >
            {cooldown > 0
              ? `Send a new code in ${cooldown}s`
              : "Send a new code"}
          </button>
          <button
            type="button"
            onClick={() => {
              clearPending();
              setCode("");
              setError(null);
              setStatus("idle");
            }}
            className="min-h-11 font-medium underline underline-offset-4"
          >
            Use a different email
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={sendEmail} className="flex flex-col gap-3">
        <label htmlFor="email" className="text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="border-ink/15 bg-cream focus:border-sky min-h-12 rounded-2xl border px-4 text-base transition outline-none"
        />
        <button
          type="submit"
          disabled={status === "sending"}
          className="bg-tomato text-ink shadow-soft hover:shadow-soft-lg inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 font-semibold transition duration-200 hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-70"
        >
          {status === "sending" ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Mail className="size-4" aria-hidden />
          )}
          Email me a sign-in code
        </button>
      </form>

      <div className="text-ink-soft flex items-center gap-3 text-xs">
        <span className="bg-ink/10 h-px flex-1" />
        or
        <span className="bg-ink/10 h-px flex-1" />
      </div>

      {/* A plain link, not next/link: prefetching this would start a demo. */}
      <a
        href="/demo"
        className="bg-sunflower text-ink hover:shadow-soft inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 font-semibold transition duration-200 hover:-translate-y-0.5"
      >
        Try the demo, no sign-in
      </a>

      {GOOGLE_READY && (
        <button
          type="button"
          onClick={signInWithGoogle}
          className="border-ink/15 bg-card text-ink hover:shadow-soft inline-flex min-h-12 items-center justify-center gap-3 rounded-full border px-6 font-medium transition duration-200 hover:-translate-y-0.5"
        >
          <GoogleMark />
          Continue with Google
        </button>
      )}

      {error && (
        <p
          role="alert"
          className="bg-tomato/20 text-ink rounded-2xl px-4 py-3 text-sm"
        >
          {error}
        </p>
      )}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.8 3.6-4.9 6.7-4.9Z"
      />
    </svg>
  );
}
