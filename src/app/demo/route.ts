import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { seedState } from "@/lib/demo/seed";
import { serverDemoStorage } from "@/lib/demo/server";
import { DEMO_INTRO_COOKIE, encodeState } from "@/lib/demo/state";

/** Today where the visitor is, so "use it today" is right for them. */
function visitorToday(timeZone: string | null): string {
  const format = (tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, dateStyle: "short" }).format(new Date());
  try {
    return format(timeZone ?? "UTC");
  } catch {
    return format("UTC");
  }
}

/**
 * GET /demo: start a fresh sample kitchen and open the app with the fridge intro. No account needed.
 * GET /demo?restart: same, without the intro ("Start over" inside the demo).
 */
export async function GET(request: NextRequest) {
  const today = visitorToday(request.headers.get("x-vercel-ip-timezone"));
  serverDemoStorage(await cookies()).write(encodeState(seedState(today))!);
  const response = NextResponse.redirect(new URL("/pantry", request.url));
  response.headers.set("Cache-Control", "no-store");
  if (!request.nextUrl.searchParams.has("restart")) {
    // Short-lived and readable by the intro script, which clears it before first paint.
    response.cookies.set(DEMO_INTRO_COOKIE, "1", { path: "/", maxAge: 60, sameSite: "lax" });
  }
  return response;
}
