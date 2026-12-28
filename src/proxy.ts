import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { chunkName } from "@/lib/demo/state";

/** Routes that require a signed-in user. Add new app sections here. */
const PROTECTED = ["/pantry", "/shopping", "/recipes", "/plan", "/settings"];

/** Only same-site relative paths; anything else goes to the Kitchen. */
function safeNext(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/pantry";
}

/**
 * Refreshes the Supabase auth session on each request and
 * redirects signed-out users away from app routes.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  // Demo visitors have no account. Their pages read sample data from their own cookies, never the database.
  if (isProtected && request.cookies.has(chunkName(0))) return NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return NextResponse.next({ request });

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const redirectWithCookies = (to: string) => {
    const res = NextResponse.redirect(new URL(to, request.url));
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  };

  if (!user && isProtected) {
    // Remember where they were headed so sign-in brings them right back.
    const next = pathname + request.nextUrl.search;
    return redirectWithCookies(next === "/pantry" ? "/login" : `/login?next=${encodeURIComponent(next)}`);
  }
  if (user && pathname === "/login") {
    return redirectWithCookies(safeNext(request.nextUrl.searchParams.get("next")));
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|robots.txt|sitemap.xml|opengraph-image|icons/|offline|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
