import { useState } from "react";

/**
 * Local copy of a server-loaded list that can be edited instantly, but starts over whenever the
 * server sends a newer one. Pages keep their state when you navigate away and back, so without
 * this a list would miss changes made on another page.
 */
export function useServerList<T>(fromServer: T[]) {
  const [items, setItems] = useState(fromServer);
  const [seen, setSeen] = useState(fromServer);
  if (seen !== fromServer) {
    setSeen(fromServer);
    setItems(fromServer);
  }
  return [items, setItems] as const;
}
