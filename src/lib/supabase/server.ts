import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { createDemoClient } from "@/lib/demo/client";
import { isDemo, serverDemoStorage } from "@/lib/demo/server";

/** Data client for Server Components, Server Actions and Route Handlers: Supabase, or the demo kitchen. */
export async function createClient() {
  if (!(await isDemo())) return createAuthClient();
  await connection(); // sample dates depend on "now", so never prerender or prefetch them
  return createDemoClient(serverDemoStorage(await cookies()));
}

/** Always the real Supabase client, even in the demo. Use it for signing in. */
export async function createAuthClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Called from a Server Component, where cookies are read-only.
            // Safe to ignore: proxy.ts refreshes the session.
          }
        },
      },
    },
  );
}
