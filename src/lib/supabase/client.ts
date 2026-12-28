import { createBrowserClient } from "@supabase/ssr";
import { browserDemoStorage, inDemo } from "@/lib/demo/browser";
import { createDemoClient } from "@/lib/demo/client";

/** Always the real Supabase client, even in the demo. Use it for signing in. */
export function createAuthClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}

/** Data client for Client Components (runs in the browser): Supabase, or the demo kitchen. */
export function createClient() {
  return inDemo() ? createDemoClient(browserDemoStorage) : createAuthClient();
}
