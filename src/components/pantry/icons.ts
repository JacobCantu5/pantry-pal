import {
  Apple,
  Banana,
  Beef,
  Carrot,
  Cherry,
  Citrus,
  Croissant,
  Drumstick,
  Egg,
  Fish,
  Grape,
  IceCreamCone,
  Milk,
  Salad,
  ShoppingBasket,
  Soup,
  Wheat,
  type LucideIcon,
} from "lucide-react";

/** Maps `shelf_life_defaults.icon` keys to Lucide SVG icons (no emojis — Serenity rule). */
const ICONS: Record<string, LucideIcon> = {
  milk: Milk,
  egg: Egg,
  drumstick: Drumstick,
  beef: Beef,
  fish: Fish,
  salad: Salad,
  carrot: Carrot,
  cherry: Cherry,
  apple: Apple,
  banana: Banana,
  citrus: Citrus,
  grape: Grape,
  croissant: Croissant,
  soup: Soup,
  "ice-cream": IceCreamCone,
  wheat: Wheat,
};

export function iconFor(key: string | null | undefined): LucideIcon {
  return (key && ICONS[key]) || ShoppingBasket;
}

/** Rotating tile tints so the quick-add grid feels like a sticker sheet. */
export const TINTS = ["bg-sky/35", "bg-sunflower/50", "bg-mint/45", "bg-lilac/40", "bg-tomato/30"];
