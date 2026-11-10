import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ReceiptScanner } from "@/components/receipt/ReceiptScanner";
import { deleteReceipt } from "./actions";

export const metadata = { title: "Scan receipt" };

export default function ScanPage() {
  return (
    <>
      <div className="flex flex-col gap-1">
        <Link href="/pantry" className="inline-flex w-fit min-h-11 items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden />
          My kitchen
        </Link>
        <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Scan a receipt</h1>
      </div>
      <ReceiptScanner />
      <Suspense fallback={<div className="h-40 animate-pulse rounded-blob bg-ink/5" aria-busy="true" />}>
        <Spending />
      </Suspense>
    </>
  );
}

const money = (n: number) => `$${n.toFixed(2)}`;

async function Spending() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;

  const { data: receipts } = await supabase
    .from("receipts")
    .select("id,store,purchased_on,total,item_count")
    .gte("purchased_on", iso(lastStart))
    .order("purchased_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(60);

  const list = receipts ?? [];
  if (!list.length) return null;
  const sum = (from: string, to?: string) =>
    list.filter((r) => r.purchased_on >= from && (!to || r.purchased_on < to)).reduce((s, r) => s + Number(r.total ?? 0), 0);
  const thisMonth = sum(iso(monthStart));
  const lastMonth = sum(iso(lastStart), iso(monthStart));
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000).toISOString().slice(0, 10);
  const thisWeek = sum(weekAgo);
  const monthName = (d: Date) => d.toLocaleString("en-US", { month: "long" });

  return (
    <section aria-labelledby="spend-title" className="flex flex-col gap-4">
      <h2 id="spend-title" className="font-display text-3xl font-semibold">
        Grocery spending
      </h2>
      <ul className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { label: "Last 7 days", value: thisWeek, chip: "bg-sky" },
          { label: monthName(monthStart), value: thisMonth, chip: "bg-sunflower" },
          { label: monthName(lastStart), value: lastMonth, chip: "bg-lilac" },
        ].map((s) => (
          <li key={s.label} className={`${s.chip} flex flex-col gap-0.5 rounded-2xl px-3 py-3 text-ink shadow-soft sm:px-4`}>
            <span className="font-display text-2xl leading-none font-semibold sm:text-3xl">{money(s.value)}</span>
            <span className="text-xs font-medium sm:text-sm">{s.label}</span>
          </li>
        ))}
      </ul>
      <ul className="flex flex-col gap-2">
        {list.slice(0, 8).map((r) => (
          <li key={r.id} className="flex items-center gap-3 rounded-2xl bg-card px-4 py-2 shadow-soft">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{r.store ?? "Receipt"}</p>
              <p className="text-xs text-ink-soft">
                {new Date(`${r.purchased_on}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })} ·{" "}
                {r.item_count} lines
              </p>
            </div>
            <span className="font-semibold">{r.total !== null ? money(Number(r.total)) : "-"}</span>
            <form action={deleteReceipt.bind(null, r.id)}>
              <button
                type="submit"
                aria-label={`Remove ${r.store ?? "receipt"} from spending`}
                className="grid size-11 place-items-center rounded-full text-ink-soft hover:bg-ink/5 hover:text-ink"
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </form>
          </li>
        ))}
      </ul>
      <p className="text-xs text-ink-soft">Totals come from your scanned receipts. Removing one here doesn&rsquo;t change your kitchen.</p>
    </section>
  );
}
