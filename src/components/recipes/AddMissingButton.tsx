"use client";

import { useState } from "react";
import { Check, ListPlus, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

/** Adds a recipe's missing ingredients to the shopping list. */
export function AddMissingButton({ names, label = "Add missing to list" }: { names: string[]; label?: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  if (names.length === 0) return null;

  async function add() {
    setState("busy");
    const { error } = await createClient()
      .from("shopping_items")
      .insert([...new Set(names)].map((name) => ({ name })));
    setState(error ? "error" : "done");
  }

  return (
    <button
      type="button"
      onClick={add}
      disabled={state === "busy" || state === "done"}
      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-card px-4 text-sm font-medium text-ink shadow-soft transition hover:-translate-y-0.5 disabled:translate-y-0"
    >
      {state === "busy" ? (
        <Loader2 className="size-4 animate-spin" aria-hidden />
      ) : state === "done" ? (
        <Check className="size-4" aria-hidden />
      ) : (
        <ListPlus className="size-4" aria-hidden />
      )}
      {state === "done" ? "Added to list" : state === "error" ? "Couldn't add, try again" : label}
    </button>
  );
}
