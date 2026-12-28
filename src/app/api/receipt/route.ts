import { NextResponse, type NextRequest } from "next/server";
import { isDemo } from "@/lib/demo/server";
import { createClient } from "@/lib/supabase/server";
import { GeminiUnavailable, geminiEnabled, readReceiptWithGemini } from "@/lib/gemini";
import { parseReceiptText, type ParsedReceipt, type ScanSource } from "@/lib/receipt";

export type ReceiptResponse =
  | { ok: true; source: ScanSource; receipt: ParsedReceipt }
  | { ok: false; fallback: true; reason: string } // client should run the on-device reader
  | { ok: false; fallback?: false; error: string };

const MAX_IMAGES = 3;
const MAX_IMAGE_CHARS = 1_450_000; // ~1 MB per photo; the browser shrinks photos well below this

// Light per-user throttle so a stuck button can't burn the free Gemini allowance.
const recent = new Map<string, number[]>();
function throttled(userId: string): boolean {
  const now = Date.now();
  const hits = (recent.get(userId) ?? []).filter((t) => now - t < 60 * 60_000);
  hits.push(now);
  recent.set(userId, hits);
  return hits.length > 30;
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json<ReceiptResponse>({ ok: false, error: "Not signed in" }, { status: 401 });

  let body: { images?: unknown; text?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<ReceiptResponse>({ ok: false, error: "Bad request" }, { status: 400 });
  }

  // On-device reader sends plain text → parse it here.
  if (typeof body.text === "string") {
    const receipt = parseReceiptText(body.text.slice(0, 20_000));
    return NextResponse.json<ReceiptResponse>({ ok: true, source: "device", receipt });
  }

  const images = (Array.isArray(body.images) ? body.images : [])
    .filter((s): s is string => typeof s === "string")
    .slice(0, MAX_IMAGES)
    .map((s) => s.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/))
    .filter((m): m is RegExpMatchArray => !!m && m[2].length <= MAX_IMAGE_CHARS)
    .map((m) => ({ mime: m[1], data: m[2] }));
  if (!images.length) return NextResponse.json<ReceiptResponse>({ ok: false, error: "Add a photo of your receipt." }, { status: 400 });

  if (await isDemo()) return NextResponse.json<ReceiptResponse>({ ok: false, fallback: true, reason: "The demo skips the AI reader" });
  if (!geminiEnabled()) return NextResponse.json<ReceiptResponse>({ ok: false, fallback: true, reason: "AI reader not set up" });
  if (throttled(user.id)) return NextResponse.json<ReceiptResponse>({ ok: false, fallback: true, reason: "Lots of scans this hour" });

  try {
    const receipt = await readReceiptWithGemini(images);
    return NextResponse.json<ReceiptResponse>({ ok: true, source: "gemini", receipt });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[receipt] Gemini failed, telling client to use on-device reader:", msg);
    return NextResponse.json<ReceiptResponse>({
      ok: false,
      fallback: true,
      reason: e instanceof GeminiUnavailable ? "AI reader is busy or out of free scans today" : "AI reader had a problem",
    });
  }
}
