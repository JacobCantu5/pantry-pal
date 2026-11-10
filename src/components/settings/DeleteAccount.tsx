"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteAccount } from "@/app/(app)/settings/actions";
import { clearOfflineCache } from "@/components/pwa/ServiceWorker";

/** Two-step delete: open the panel, type "delete", confirm. */
export function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const ready = text.trim().toLowerCase() === "delete";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await deleteAccount(text);
      if (!res.ok) return setError(res.error ?? "Something went wrong.");
      clearOfflineCache();
      // Full reload on purpose: drops every bit of in-memory state from the deleted account.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    });
  }

  return (
    <section className="rounded-blob bg-card p-6 shadow-soft" aria-labelledby="delete-heading">
      <h2 id="delete-heading" className="font-display text-2xl font-semibold">
        Your account
      </h2>
      <p className="mt-1 text-sm text-ink-soft">
        Deleting your account permanently removes your kitchen, shopping list, saved recipes and devices. This can&rsquo;t be undone.
      </p>

      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/15 px-5 text-sm font-semibold hover:bg-tomato/15"
        >
          <Trash2 className="size-4" aria-hidden />
          Delete my account
        </button>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-3">
          <label htmlFor="confirm-delete" className="block text-sm font-medium">
            Type <strong>delete</strong> to confirm
          </label>
          <input
            id="confirm-delete"
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            className="min-h-11 w-full max-w-xs rounded-2xl border border-ink/15 bg-cream px-4"
          />
          {error && (
            <p role="alert" className="text-sm font-medium">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={!ready || pending}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-tomato px-5 text-sm font-semibold text-ink shadow-soft disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 className="size-4" aria-hidden />
              {pending ? "Deleting…" : "Permanently delete"}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setText("");
                setError(null);
              }}
              className="min-h-11 rounded-full px-5 text-sm font-medium hover:bg-ink/5"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
