# Pantry Pal

**Waste less. Cook more.** Pantry Pal is a mobile-first pantry and food-expiry tracker. It reminds you before food goes bad, reads your grocery receipts, suggests real recipes from what you already have, and builds a weekly grocery list that fits your budget.

**Try it now, no sign-in:** https://pantry-pal-kitchen.vercel.app/demo opens a kitchen that is already stocked.

**Home page:** https://pantry-pal-kitchen.vercel.app (installable on iPhone and Android: open it in Safari or Chrome, then choose *Add to Home Screen*)

![Pantry Pal: waste less, cook more](docs/preview.png)

## Features

- **Kitchen inventory.** Fridge, freezer and pantry tabs, sorted by what expires first, with color-coded freshness chips. One-tap quick-add for common groceries; swipe to mark items used or tossed.
- **Receipt scanning.** Snap a grocery receipt and AI turns store shorthand ("BNLS SKNLS CHKN BRST") into real items. Each one gets a storage spot and an expiry date, non-food lines are skipped, and you review everything before it's added. It runs on Google Gemini's free tier, cascades across models when one is busy, and falls back to on-device OCR (Tesseract) when needed. A spending summary tracks weekly and monthly totals.
- **Recipes from what you have.** Real recipes from thousands of food sites, ranked by how many of *your* ingredients they use, favoring familiar dishes. Sorted into Basic, Medium and Difficult tiers by time and kitchen tools, with US and international tabs. You can save, star, write your own, download, or print them.
- **Use it up.** Search recipes by the ingredients that are about to expire.
- **Weekly grocery plan.** Pick a diet goal (high protein, low carb, vegetarian and more), a budget and household size. You get a list of versatile staples grouped by aisle, plus ideas for what they make, and it skips what you already own.
- **Shopping list.** Syncs live across devices. Checking off an item can move it into your kitchen.
- **Reminders.** A daily email and phone notification before food expires.
- **Installable app.** Works offline for pages you've visited, plus a hand-drawn fridge fly-through intro in the installed app and the demo.
- **No-login demo.** Each visitor gets their own sample kitchen, stored only in their browser. It never touches the database or the paid AI and recipe services, so it is safe to share publicly.
- **Accounts.** Passwordless sign-in with a 6-digit email code or link (works inside the installed iPhone app). Your data is private to you, and you can delete your account at any time.

![Startup animation frames](docs/intro-frames.png)

## Tech stack

| Layer | Tools |
|---|---|
| Front end | Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS v4, Lucide icons |
| Back end | Supabase: Postgres with row-level security on every table, Auth, Realtime, Edge Functions (Deno), pg_cron |
| AI and data | Google Gemini (receipt reading), Tesseract.js (on-device fallback), Spoonacular and TheMealDB (recipes) |
| Messaging | Resend (email), Web Push with VAPID (notifications) |
| Hosting | Vercel |

## Project structure

```
src/
  app/              routes: landing, login, (app)/pantry | recipes | plan | shopping | settings, api/
  components/       UI by feature: pantry, receipt, recipes, plan, shopping, pwa, settings
  lib/demo/         no-login demo: sample kitchen, browser storage, saved recipes
  lib/              logic: recipes, grocery-plan, receipt parsing, Gemini, Spoonacular, Supabase clients
  proxy.ts          session refresh and protected routes
public/sw.js        service worker: offline pages and push notifications
supabase/
  migrations/       database schema, RLS policies, scheduled reminders
  functions/        daily-reminders Edge Function
```

## Running it locally

1. Install Node.js 20 or newer, then run `npm install`.
2. Copy `.env.example` to `.env.local` and fill in your own keys. Every service has a free tier: Supabase, Spoonacular, Google AI Studio, and VAPID keys from `npx web-push generate-vapid-keys`.
3. Apply the SQL files in `supabase/migrations/` in order. You can paste them into the Supabase SQL editor.
4. Run `npm run dev` and open http://localhost:3000.

Without a Spoonacular key, recipes fall back to TheMealDB. Without a Gemini key, receipts are read on-device.

## Design

The palette is retro "Saturday morning": cream, ink, tomato, sunflower, mint, sky and lilac. Headings use Cormorant Garamond and body text uses Montserrat. Shadows are soft, and text on colored surfaces is always ink so it meets WCAG AA contrast. Layouts are built mobile-first, with tap targets of at least 44px, and reduced-motion settings are respected.
