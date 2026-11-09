"use client";

import { useRef, useState } from "react";
import { freshness, type Item } from "@/lib/pantry";

const REVEAL = 168; // px width of the swipe actions

/**
 * Pantry list row. Swipe left (touch or mouse) to reveal "Used" / "Tossed".
 * Tapping the row opens the edit sheet, which has the same actions for
 * keyboard and screen-reader users.
 */
export function ItemRow({
  item,
  onOpen,
  onFinish,
}: {
  item: Item;
  onOpen: () => void;
  onFinish: (status: "used" | "tossed") => void;
}) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number; base: number } | null>(null);
  const moved = useRef(false);
  const f = freshness(item.expires_on);
  const open = offset <= -REVEAL / 2;

  function onPointerDown(e: React.PointerEvent) {
    start.current = { x: e.clientX, y: e.clientY, base: offset };
    moved.current = false;
  }
  function onPointerMove(e: React.PointerEvent) {
    const s = start.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!moved.current && Math.abs(dx) < 8) return;
    if (!moved.current && Math.abs(dy) > Math.abs(dx)) {
      start.current = null; // vertical scroll — let the page handle it
      return;
    }
    moved.current = true;
    setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setOffset(Math.max(-REVEAL, Math.min(0, s.base + dx)));
  }
  function onPointerUp() {
    if (start.current && moved.current) setOffset(offset < -REVEAL / 2 ? -REVEAL : 0);
    start.current = null;
    setDragging(false);
  }

  return (
    <li className="relative overflow-hidden rounded-2xl">
      <div className="absolute inset-y-0 right-0 flex" style={{ width: REVEAL }} aria-hidden={!open}>
        <button
          type="button"
          tabIndex={open ? 0 : -1}
          onClick={() => onFinish("used")}
          className="flex-1 bg-mint text-sm font-semibold text-ink"
        >
          Used
        </button>
        <button
          type="button"
          tabIndex={open ? 0 : -1}
          onClick={() => onFinish("tossed")}
          className="flex-1 bg-sunflower text-sm font-semibold text-ink"
        >
          Tossed
        </button>
      </div>

      <button
        type="button"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClick={() => {
          if (moved.current) return;
          if (offset !== 0) setOffset(0);
          else onOpen();
        }}
        style={{ transform: `translateX(${offset}px)`, touchAction: "pan-y" }}
        className={`relative flex w-full items-center justify-between gap-3 bg-card px-4 py-3.5 text-left shadow-soft ${
          dragging ? "" : "transition-transform duration-200 ease-out"
        }`}
      >
        <span className="min-w-0">
          <span className="block truncate font-medium">{item.name}</span>
          <span className="block text-xs text-ink-soft">
            {item.quantity !== 1 || item.unit ? `${item.quantity}${item.unit ? ` ${item.unit}` : ""} · ` : ""}
            <span className="capitalize">{item.location}</span>
          </span>
        </span>
        <span className={`${f.chip} shrink-0 rounded-full px-3 py-1 text-xs font-semibold text-ink`}>
          {f.label}
        </span>
      </button>
    </li>
  );
}
