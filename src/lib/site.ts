// Public site settings. Set these in Vercel → Project → Settings → Environment Variables.

/** The live address, e.g. https://pantrypal.app (used for share previews, sitemap and emails). */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "");

export const SITE_NAME = "Pantry Pal";
export const SITE_TAGLINE = "Waste less. Cook more.";
export const SITE_DESCRIPTION =
  "Track what's in your fridge and pantry, get reminded before food expires, and cook with what you have.";

/** Where people reach you: an email address if one is set, otherwise GitHub. */
const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
export const CONTACT = CONTACT_EMAIL
  ? { label: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` }
  : { label: "JacobCantu5 on GitHub", href: "https://github.com/JacobCantu5" };
