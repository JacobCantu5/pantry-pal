import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { isDemo, serverDemoStorage } from "@/lib/demo/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  if (await isDemo()) {
    // Leaving the demo doesn't touch a real session in the same browser.
    serverDemoStorage(await cookies()).write([]);
  } else {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(new URL("/", request.url), { status: 303 });
}
