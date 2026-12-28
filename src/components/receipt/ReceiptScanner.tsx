"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Camera, Check, ChevronDown, ImagePlus, Loader2, Receipt, ScanLine, ShoppingCart, Smartphone, Sparkles, X } from "lucide-react";
import { addFromReceipt, type ReviewedItem } from "@/app/(app)/pantry/scan/actions";
import type { ReceiptResponse } from "@/app/api/receipt/route";
import { useInDemo } from "@/lib/demo/browser";
import { sampleReceiptText } from "@/lib/demo/seed";
import { addDaysISO, daysUntil, LOCATIONS, todayISO, type Location } from "@/lib/pantry";
import type { ParsedReceipt, ReceiptLine, ScanSource } from "@/lib/receipt";

const MAX_PHOTOS = 3;

type Photo = { id: string; url: string; dataUrl: string };
type Row = ReceiptLine & { key: string; selected: boolean; expires_on: string };
type Stage =
  | { name: "pick" }
  | { name: "reading"; note: string; progress?: number }
  | { name: "review"; receipt: ParsedReceipt; source: ScanSource; fallbackReason?: string }
  | { name: "done"; added: number; ticked: number };

/**
 * Shrink a photo in the browser so uploads stay small and fast. Capped by total pixels (~2.4 MP), not the
 * long side, so tall narrow receipts keep enough width to stay legible. 3 photos fit well under Vercel's 4.5 MB limit.
 */
async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, Math.sqrt(2_400_000 / (bitmap.width * bitmap.height)), 3000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  // Busy photos compress worse; step quality down until it fits the server's per-photo cap.
  let out = "";
  for (const q of [0.75, 0.6, 0.45, 0.3]) {
    out = canvas.toDataURL("image/jpeg", q);
    if (out.length < 1_400_000) break;
  }
  return out;
}

/** Purchase date (if recent) + shelf life → expiry date. */
function expiryFor(line: ReceiptLine, receiptDate: string | null): string {
  const today = todayISO();
  const recent = receiptDate && daysUntil(receiptDate, today) <= 0 && daysUntil(receiptDate, today) >= -14;
  const base = recent ? new Date(`${receiptDate}T12:00:00`) : new Date();
  return addDaysISO(line.shelfDays, base);
}

async function readOnDevice(photos: Photo[], onProgress: (p: number) => void): Promise<string> {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, {
    logger: (m: { status: string; progress: number }) => {
      if (m.status === "recognizing text") onProgress(m.progress);
    },
  });
  try {
    const texts: string[] = [];
    for (const p of photos) texts.push((await worker.recognize(p.dataUrl)).data.text);
    return texts.join("\n");
  } finally {
    await worker.terminate();
  }
}

export function ReceiptScanner() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [stage, setStage] = useState<Stage>({ name: "pick" });
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const demo = useInDemo();
  const cameraRef = useRef<HTMLInputElement>(null);
  const libraryRef = useRef<HTMLInputElement>(null);

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const room = MAX_PHOTOS - photos.length;
    const picked = [...files].filter((f) => f.type.startsWith("image/")).slice(0, room);
    try {
      const next = await Promise.all(
        picked.map(async (f) => ({ id: crypto.randomUUID(), url: URL.createObjectURL(f), dataUrl: await shrink(f) })),
      );
      setPhotos((p) => [...p, ...next]);
    } catch {
      setError("Couldn't open that photo. Try a JPG or PNG.");
    }
  }

  function removePhoto(id: string) {
    setPhotos((p) => {
      const gone = p.find((x) => x.id === id);
      if (gone) URL.revokeObjectURL(gone.url);
      return p.filter((x) => x.id !== id);
    });
  }

  function toReview(receipt: ParsedReceipt, source: ScanSource, fallbackReason?: string) {
    setRows(
      receipt.items.map((it, i) => ({ ...it, key: `${i}-${it.name}`, selected: it.food, expires_on: expiryFor(it, receipt.date) })),
    );
    setStage({ name: "review", receipt, source, fallbackReason });
  }

  async function read() {
    if (!photos.length) return;
    setError(null);
    setStage({ name: "reading", note: "Reading your receipt…" });
    try {
      const res = await fetch("/api/receipt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ images: photos.map((p) => p.dataUrl) }),
      });
      const data = (await res.json()) as ReceiptResponse;
      if (data.ok) return toReview(data.receipt, data.source);
      if (!data.fallback) throw new Error(data.error);

      // Backup: read the text right here on the phone, then parse it.
      setStage({ name: "reading", note: "Using the backup reader on your device…", progress: 0 });
      const text = await readOnDevice(photos, (p) => setStage({ name: "reading", note: "Using the backup reader on your device…", progress: p }));
      const res2 = await fetch("/api/receipt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data2 = (await res2.json()) as ReceiptResponse;
      if (!data2.ok) throw new Error("error" in data2 ? data2.error : "Couldn't read the receipt.");
      toReview(data2.receipt, "device", data.reason);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Couldn't read the receipt. Check your connection and try again.");
      setStage({ name: "pick" });
    }
  }

  /** Demo only: a sample receipt, read by the same backup parser as a real photo's text. */
  async function readSample() {
    setError(null);
    setStage({ name: "reading", note: "Reading the sample receipt…" });
    try {
      const res = await fetch("/api/receipt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: sampleReceiptText() }),
      });
      const data = (await res.json()) as ReceiptResponse;
      if (!data.ok) throw new Error();
      toReview(data.receipt, "device");
    } catch {
      setError("Couldn't load the sample. Check your connection and try again.");
      setStage({ name: "pick" });
    }
  }

  const update = (key: string, patch: Partial<Row>) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  async function save() {
    if (stage.name !== "review") return;
    const chosen = rows.filter((r) => r.selected && r.name.trim());
    setSaving(true);
    setError(null);
    const items: ReviewedItem[] = chosen.map((r) => ({
      name: r.name.trim(),
      quantity: r.quantity,
      unit: r.unit,
      category: r.category,
      location: r.location,
      expires_on: r.expires_on || null,
    }));
    const res = await addFromReceipt(items, {
      store: stage.receipt.store,
      date: stage.receipt.date,
      total: stage.receipt.total,
      source: stage.source,
      lines: rows.map((r) => ({ name: r.name, price: r.price, quantity: r.quantity, food: r.food })),
    });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    setPhotos([]);
    setStage({ name: "done", added: res.added, ticked: res.ticked });
  }

  // ------------------------------------------------------------------ views

  if (stage.name === "done") {
    return (
      <section className="rounded-blob bg-card p-8 text-center shadow-soft-lg" aria-live="polite">
        <span className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-mint">
          <Check className="size-7 text-ink" aria-hidden />
        </span>
        <h2 className="font-display text-3xl font-semibold">
          Added {stage.added} {stage.added === 1 ? "item" : "items"}
        </h2>
        {stage.ticked > 0 && (
          <p className="mt-2 inline-flex items-center gap-1.5 text-ink-soft">
            <ShoppingCart className="size-4" aria-hidden />
            Ticked {stage.ticked} off your shopping list
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/pantry" className="inline-flex min-h-12 items-center rounded-full bg-tomato px-6 font-semibold text-ink shadow-soft">
            Go to my kitchen
          </Link>
          <button
            type="button"
            onClick={() => setStage({ name: "pick" })}
            className="min-h-12 rounded-full px-6 font-medium hover:bg-ink/5"
          >
            Scan another
          </button>
        </div>
      </section>
    );
  }

  if (stage.name === "reading") {
    return (
      <section className="rounded-blob bg-card p-8 text-center shadow-soft" aria-live="polite" aria-busy="true">
        <Loader2 className="mx-auto size-10 animate-spin text-ink" aria-hidden />
        <p className="mt-4 font-medium">{stage.note}</p>
        {stage.progress !== undefined && (
          <div className="mx-auto mt-4 h-2 w-full max-w-xs overflow-hidden rounded-full bg-ink/10">
            <div className="h-full bg-mint transition-[width]" style={{ width: `${Math.round(stage.progress * 100)}%` }} />
          </div>
        )}
        <p className="mt-2 text-sm text-ink-soft">This usually takes 5–15 seconds.</p>
      </section>
    );
  }

  if (stage.name === "review") {
    const food = rows.filter((r) => r.food);
    const other = rows.filter((r) => !r.food);
    const count = rows.filter((r) => r.selected).length;
    const { receipt, source, fallbackReason } = stage;
    return (
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-card px-4 py-3 text-sm shadow-soft">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Receipt className="size-4" aria-hidden />
            {receipt.store ?? "Receipt"}
          </span>
          {receipt.date && <span className="text-ink-soft">{receipt.date}</span>}
          {receipt.total !== null && <span className="text-ink-soft">Total ${receipt.total.toFixed(2)}</span>}
          <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-ink/5 px-2.5 py-1 text-xs">
            {source === "gemini" ? <Sparkles className="size-3.5" aria-hidden /> : <Smartphone className="size-3.5" aria-hidden />}
            {source === "gemini" ? "AI reader" : "Backup reader"}
          </span>
        </div>

        {source === "device" && demo && !fallbackReason && (
          <p className="rounded-2xl bg-sunflower/40 px-4 py-3 text-sm">
            This is a sample receipt. The app cleaned up the store shorthand, guessed where each item goes and when it
            expires, and set aside anything that isn&rsquo;t food.
          </p>
        )}
        {source === "device" && !(demo && !fallbackReason) && (
          <p className="rounded-2xl bg-sunflower/40 px-4 py-3 text-sm">
            {fallbackReason ? `${fallbackReason}, so ` : ""}we used the backup reader on your device. It can misread
            store abbreviations, so check the names below.
          </p>
        )}

        {rows.length === 0 ? (
          <div className="rounded-blob bg-card p-8 text-center shadow-soft">
            <p className="font-display text-2xl font-semibold">No items found</p>
            <p className="mt-1 text-ink-soft">Try a sharper, flatter photo in good light, with the whole receipt in frame.</p>
            <button type="button" onClick={() => setStage({ name: "pick" })} className="mt-4 min-h-11 rounded-full bg-ink px-5 font-semibold text-cream">
              Try again
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold">Check what you bought</h2>
              <button
                type="button"
                onClick={() => setRows((r) => r.map((x) => ({ ...x, selected: x.food ? !food.every((f) => f.selected) : x.selected })))}
                className="min-h-11 rounded-full px-3 text-sm font-medium hover:bg-ink/5"
              >
                {food.every((f) => f.selected) ? "Untick all" : "Tick all"}
              </button>
            </div>
            <ul className="flex flex-col gap-2.5">
              {food.map((r) => (
                <LineEditor key={r.key} row={r} onChange={(p) => update(r.key, p)} />
              ))}
            </ul>

            {other.length > 0 && (
              <details className="rounded-2xl bg-card shadow-soft">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 text-sm font-medium">
                  Not food, skipped ({other.length})
                  <ChevronDown className="size-4" aria-hidden />
                </summary>
                <ul className="flex flex-col gap-2.5 px-3 pb-3">
                  {other.map((r) => (
                    <LineEditor key={r.key} row={r} onChange={(p) => update(r.key, p)} />
                  ))}
                </ul>
              </details>
            )}

            {error && (
              <p role="alert" className="rounded-2xl bg-tomato/20 px-4 py-3 text-sm font-medium">
                {error}
              </p>
            )}

            <div className="sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-10 flex gap-2">
              <button
                type="button"
                onClick={save}
                disabled={count === 0 || saving}
                className="inline-flex min-h-14 flex-1 items-center justify-center gap-2 rounded-full bg-tomato px-6 font-semibold text-ink shadow-soft-lg disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Check className="size-5" aria-hidden />}
                {saving ? "Adding…" : `Add ${count} ${count === 1 ? "item" : "items"} to my kitchen`}
              </button>
              <button
                type="button"
                onClick={() => setStage({ name: "pick" })}
                className="min-h-14 rounded-full bg-card px-5 font-medium shadow-soft hover:bg-ink/5"
              >
                Back
              </button>
            </div>
          </>
        )}
      </section>
    );
  }

  // pick
  return (
    <section className="flex flex-col gap-4">
      <div className="rounded-blob bg-card p-6 shadow-soft">
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-lilac">
            <ScanLine className="size-6 text-ink" aria-hidden />
          </span>
          <div>
            <h2 className="font-display text-2xl font-semibold">Snap your receipt</h2>
            <p className="mt-1 text-sm text-ink-soft">
              Lay it flat in good light. For a long receipt, take up to {MAX_PHOTOS} photos from top to bottom. We read it, skip
              the non-food, guess where each item goes and when it expires. You check the list before anything is added.
            </p>
          </div>
        </div>

        {photos.length > 0 && (
          <ul className="mt-5 grid grid-cols-3 gap-3">
            {photos.map((p, i) => (
              <li key={p.id} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                <img src={p.url} alt={`Receipt photo ${i + 1}`} className="aspect-[3/4] w-full rounded-2xl object-cover shadow-soft" />
                <button
                  type="button"
                  onClick={() => removePhoto(p.id)}
                  aria-label={`Remove photo ${i + 1}`}
                  className="absolute -top-2 -right-2 grid size-9 place-items-center rounded-full bg-ink text-cream shadow-soft"
                >
                  <X className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}

        <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
        <input ref={libraryRef} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />

        {photos.length < MAX_PHOTOS && (
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-mint px-5 font-semibold text-ink shadow-soft transition hover:-translate-y-0.5"
            >
              <Camera className="size-5" aria-hidden />
              {photos.length ? "Take another photo" : "Take photo"}
            </button>
            <button
              type="button"
              onClick={() => libraryRef.current?.click()}
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-cream px-5 font-medium text-ink shadow-soft transition hover:-translate-y-0.5"
            >
              <ImagePlus className="size-5" aria-hidden />
              Choose from photos
            </button>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-2xl bg-tomato/20 px-4 py-3 text-sm font-medium">
          {error}
        </p>
      )}

      {demo && photos.length === 0 && (
        <button
          type="button"
          onClick={readSample}
          className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-sunflower px-6 font-semibold text-ink shadow-soft transition hover:-translate-y-0.5"
        >
          <Receipt className="size-5" aria-hidden />
          Try a sample receipt
        </button>
      )}

      {photos.length > 0 && (
        <button
          type="button"
          onClick={read}
          className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-tomato px-6 font-semibold text-ink shadow-soft-lg transition hover:-translate-y-0.5"
        >
          <Sparkles className="size-5" aria-hidden />
          Read {photos.length > 1 ? `${photos.length} photos` : "receipt"}
        </button>
      )}
    </section>
  );
}

function LineEditor({ row, onChange }: { row: Row; onChange: (p: Partial<Row>) => void }) {
  const id = `line-${row.key}`;
  return (
    <li className={`rounded-2xl bg-card p-3 shadow-soft transition ${row.selected ? "" : "opacity-60"}`}>
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          checked={row.selected}
          onChange={(e) => onChange({ selected: e.target.checked })}
          aria-label={`Add ${row.name}`}
          className="size-6 shrink-0 cursor-pointer accent-[#5ED6A9]"
        />
        <label htmlFor={`${id}-name`} className="sr-only">
          Item name
        </label>
        <input
          id={`${id}-name`}
          value={row.name}
          onChange={(e) => onChange({ name: e.target.value })}
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-transparent bg-transparent px-2 font-semibold hover:border-ink/10 focus:border-ink/20"
        />
        {row.price !== null && <span className="shrink-0 text-sm text-ink-soft">${row.price.toFixed(2)}</span>}
      </div>
      {row.selected && (
        <div className="mt-2 grid grid-cols-[3.25rem_1fr_1.25fr] gap-2 sm:grid-cols-[4.5rem_1fr_1fr] sm:pl-9 text-sm">
          <label className="flex flex-col gap-0.5">
            <span className="text-xs text-ink-soft">Qty</span>
            <input
              type="number"
              min={1}
              inputMode="decimal"
              value={row.quantity}
              onChange={(e) => onChange({ quantity: Math.max(1, Number(e.target.value) || 1) })}
              className="min-h-11 w-full rounded-xl border border-ink/10 bg-cream px-2"
            />
          </label>
          <label className="flex flex-col gap-0.5">
            <span className="text-xs text-ink-soft">Where</span>
            <select
              value={row.location}
              onChange={(e) => onChange({ location: e.target.value as Location })}
              className="min-h-11 w-full cursor-pointer rounded-xl border border-ink/10 bg-cream px-2"
            >
              {LOCATIONS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-0.5">
            <span className="text-xs text-ink-soft">Expires</span>
            <input
              type="date"
              value={row.expires_on}
              onChange={(e) => onChange({ expires_on: e.target.value })}
              className="min-h-11 w-full min-w-0 rounded-xl border border-ink/10 bg-cream px-2"
            />
          </label>
        </div>
      )}
      {row.raw && row.raw.toLowerCase() !== row.name.toLowerCase() && (
        <p className="mt-1 truncate pl-11 text-xs text-ink-soft">On receipt: {row.raw}</p>
      )}
    </li>
  );
}
