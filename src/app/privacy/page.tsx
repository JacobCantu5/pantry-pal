import type { Metadata } from "next";
import { LegalPage } from "@/components/landing/LegalPage";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: `What ${SITE_NAME} stores, why, and how to delete it.`,
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy" updated="November 2026">
      <p>
        {SITE_NAME} helps you keep track of the food you have. We collect only what the app needs to do that, we
        don&rsquo;t show ads, and we never sell your information.
      </p>

      <h2>What we store</h2>
      <ul>
        <li>
          <strong>Your account:</strong> your email address, and your name if you sign in with Google.
        </li>
        <li>
          <strong>Your kitchen:</strong> the items you add (name, amount, where it&rsquo;s kept, expiry date), your
          shopping list, recipes you save or write, and the store, date, items and prices from receipts you scan (for your
          spending summary).
        </li>
        <li>
          <strong>Your settings:</strong> whether you want email or phone reminders. If you turn on phone
          notifications, we store the delivery address your browser gives us for that device.
        </li>
      </ul>
      <p>We don&rsquo;t use advertising trackers or third-party analytics.</p>

      <h2>Who helps us run it</h2>
      <ul>
        <li>
          <strong>Supabase</strong> hosts the database and handles sign-in.
        </li>
        <li>
          <strong>Vercel</strong> hosts the website.
        </li>
        <li>
          <strong>Resend</strong> delivers sign-in links and reminder emails.
        </li>
        <li>
          <strong>Spoonacular</strong> and <strong>TheMealDB</strong> supply recipes. When we look up recipes, we send
          them ingredient names or diet filters only, never your email or account details.
        </li>
        <li>
          <strong>Google Gemini</strong> reads receipt photos when you scan one. The photo is sent to Google to pull out
          the item names and prices, and we don&rsquo;t keep the photo. Google&rsquo;s free service may use what it receives to
          improve its products, so avoid scanning anything other than grocery receipts. If the AI reader isn&rsquo;t available,
          the receipt is read on your own device instead.
        </li>
        <li>
          <strong>Your browser&rsquo;s push service</strong> (Google, Apple or Mozilla) delivers phone notifications.
        </li>
      </ul>
      <p>
        Recipe links take you to the original cooking sites, which have their own privacy policies.
      </p>

      <h2>On your device</h2>
      <p>
        We use a sign-in cookie to keep you signed in. The app also saves the pages you&rsquo;ve opened so they work
        offline, and remembers your grocery-plan choices. Signing out clears the saved pages.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>Turn email or phone reminders on or off any time in Settings.</li>
        <li>
          Delete your account in <strong>Settings → Delete my account</strong>. This permanently removes your
          kitchen, lists, saved recipes and devices.
        </li>
        <li>
          Questions, or want a copy of your data? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </li>
      </ul>

      <h2>Children</h2>
      <p>{SITE_NAME} isn&rsquo;t meant for children under 13, and we don&rsquo;t knowingly collect their information.</p>

      <h2>Changes</h2>
      <p>If this policy changes in a meaningful way, we&rsquo;ll update the date above and let you know by email.</p>
    </LegalPage>
  );
}
