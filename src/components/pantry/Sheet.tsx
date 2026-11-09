"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/**
 * Bottom sheet on phones, centered dialog on larger screens.
 * Built on native <dialog> for focus trapping and Escape-to-close.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // backdrop click
      }}
      aria-labelledby="sheet-title"
      className="m-0 mt-auto w-full max-w-none rounded-t-blob bg-card p-0 text-ink shadow-soft-lg backdrop:bg-ink/30 backdrop:backdrop-blur-[2px] sm:m-auto sm:max-w-md sm:rounded-blob"
    >
      <div className="max-h-[85dvh] overflow-y-auto p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-ink/15 sm:hidden" aria-hidden />
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id="sheet-title" className="font-display text-3xl font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-11 place-items-center rounded-full hover:bg-ink/5"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        {open && children}
      </div>
    </dialog>
  );
}
