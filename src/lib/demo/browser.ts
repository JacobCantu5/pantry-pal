import { useSyncExternalStore } from "react";
import type { DemoStorage } from "./client";
import { chunkName, DEMO_CHUNKS, DEMO_MAX_AGE, readParts } from "./state";

function getCookie(name: string): string | undefined {
  return document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${name}=`))
    ?.slice(name.length + 1);
}

function setCookie(name: string, value: string, maxAge: number) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

export const inDemo = () => typeof document !== "undefined" && !!getCookie(chunkName(0));

export const browserDemoStorage: DemoStorage = {
  read: () => readParts(getCookie),
  write(parts) {
    for (let i = 0; i < DEMO_CHUNKS; i++) setCookie(chunkName(i), parts[i] ?? "", parts[i] ? DEMO_MAX_AGE : 0);
  },
};

/** Leave the demo (used when someone signs in for real). */
export const leaveDemo = () => browserDemoStorage.write([]);

const never = () => () => {};
/** True in the demo, without a hydration mismatch. */
export const useInDemo = () => useSyncExternalStore(never, inDemo, () => false);
