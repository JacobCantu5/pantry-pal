import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { seedState } from "@/lib/demo/seed";
import { serverDemoStorage } from "@/lib/demo/server";
import { encodeState } from "@/lib/demo/state";

/** Today where the visitor is, so "use it today" is right for them. */
function visitorToday(timeZone: string | null): string {
  const format = (tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, dateStyle: "short" }).format(new Date());
  try {
    return format(timeZone ?? "UTC");
  } catch {
    return format("UTC");
  }
}

/** GET /demo: start a fresh sample kitchen and open the app. No account needed. */
export async function GET(request: NextRequest) {
  const today = visitorToday(request.headers.get("x-vercel-ip-timezone"));
  serverDemoStorage(await cookies()).write(encodeState(seedState(today))!);
  const response = NextResponse.redirect(new URL("/pantry", request.url));
  response.headers.set("Cache-Control", "no-store");
  return response;
}
