import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { ensureProfile } from "@/lib/profile";

/**
 * Email link handler (magic link + signup confirmation).
 * Uses token_hash verification, which works even if the link is opened in a
 * different browser or app than the one that requested it.
 * Email templates link here: {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=...
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const nextParam = searchParams.get("next") ?? "/pantry";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/pantry";

  if (token_hash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash });
    if (!error) {
      await ensureProfile(supabase);
      return NextResponse.redirect(`${origin}${next}`);
    }
    console.error("[auth/confirm] verifyOtp failed:", error.message);
    return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(error.message)}`);
  }

  return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent("That sign-in link is incomplete.")}`);
}
