export type ShoppingItem = {
  id: string;
  user_id: string;
  name: string;
  quantity: number;
  unit: string | null;
  checked: boolean;
  created_at: string;
  checked_at: string | null;
};

export const SHOPPING_COLUMNS = "id,user_id,name,quantity,unit,checked,created_at,checked_at";

/** Unchecked first (oldest first), then checked (most recently checked first). */
export function sortShopping(a: ShoppingItem, b: ShoppingItem): number {
  if (a.checked !== b.checked) return a.checked ? 1 : -1;
  if (a.checked) return (b.checked_at ?? "").localeCompare(a.checked_at ?? "");
  return a.created_at.localeCompare(b.created_at);
}
