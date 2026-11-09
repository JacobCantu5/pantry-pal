import { bucketOf } from "./pantry";
import type { UserItem } from "./recipes";
import { createClient } from "./supabase/server";

/** The signed-in user's active pantry items, flagged if they expire within a week. */
export async function getKitchenItems(): Promise<{ userId: string | null; items: UserItem[] }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { userId: null, items: [] };
  const { data } = await supabase.from("items").select("name,expires_on").eq("status", "active");
  return {
    userId: user.id,
    items: (data ?? []).map((i) => ({
      name: i.name as string,
      expires_on: i.expires_on as string | null,
      urgent: bucketOf(i.expires_on as string | null) !== "good",
    })),
  };
}
