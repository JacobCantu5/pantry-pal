import { cookies } from "next/headers";
import type { DemoStorage } from "./client";
import { chunkName, DEMO_CHUNKS, DEMO_MAX_AGE, readParts } from "./state";

type CookieStore = Pick<Awaited<ReturnType<typeof cookies>>, "get" | "set" | "delete">;

export function serverDemoStorage(store: CookieStore): DemoStorage {
  return {
    read: () => readParts((n) => store.get(n)?.value),
    write(parts) {
      for (let i = 0; i < DEMO_CHUNKS; i++) {
        if (!parts[i]) store.delete(chunkName(i));
        else
          store.set(chunkName(i), parts[i], {
            path: "/",
            maxAge: DEMO_MAX_AGE,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            httpOnly: false, // the browser side of the demo edits it too; it only holds sample data
          });
      }
    },
  };
}

/** Is this visitor using the no-login demo? */
export async function isDemo(): Promise<boolean> {
  return (await cookies()).has(chunkName(0));
}
