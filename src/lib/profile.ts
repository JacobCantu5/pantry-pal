import type { SupabaseClient } from "@supabase/supabase-js";

/** Make sure the signed-in user has a profiles row (reminders depend on it). */
export async function ensureProfile(supabase: SupabaseClient) {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  const name = (user.user_metadata?.full_name as string | undefined) ?? user.email?.split("@")[0] ?? null;
  await supabase.from("profiles").upsert({ id: user.id, display_name: name }, { onConflict: "id", ignoreDuplicates: true });
}
