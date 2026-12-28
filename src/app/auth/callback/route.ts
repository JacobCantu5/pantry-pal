import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { serverDemoStorage } from "@/lib/demo/server";
import { createAuthClient } from "@/lib/supabase/server";
import { ensureProfile } from "@/lib/profile";

/** Handles the redirect back from Google sign-in (OAuth PKCE code exchange). */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/pantry";
  // Only allow same-site relative redirects.
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/pantry";

  if (code) {
    const supabase = await createAuthClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      serverDemoStorage(await cookies()).write([]); // a real sign-in ends the demo
      await ensureProfile(supabase);
      return NextResponse.redirect(`${origin}${next}`);
    }
    console.error("[auth/callback] exchangeCodeForSession failed:", error.message);
    return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(error.message)}`);
  }

  const desc = searchParams.get("error_description") ?? "Sign-in was cancelled or failed.";
  return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(desc)}`);
}
