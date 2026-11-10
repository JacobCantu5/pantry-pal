import type { Metadata } from "next";
import { LegalPage } from "@/components/landing/LegalPage";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms",
  description: `The simple rules for using ${SITE_NAME}.`,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms" updated="November 2026">
      <p>
        By using {SITE_NAME}, you agree to these terms. We&rsquo;ve kept them short.
      </p>

      <h2>Using the app</h2>
      <ul>
        <li>{SITE_NAME} is free for personal use.</li>
        <li>Keep your sign-in email secure. You&rsquo;re responsible for what happens in your account.</li>
        <li>Don&rsquo;t misuse the service, for example by trying to reach other people&rsquo;s data or overload it.</li>
      </ul>

      <h2>Food safety</h2>
      <p>
        Expiry dates and shelf-life suggestions are estimates to help you plan. They aren&rsquo;t food-safety advice.
        Always check the package and trust your senses. If in doubt, throw it out.
      </p>

      <h2>Recipes, prices and nutrition</h2>
      <p>
        Recipes come from other websites through Spoonacular and TheMealDB. We don&rsquo;t write or test them, and
        those sites own their content. Cooking times, difficulty levels, prices and nutrition figures are estimates.
        Check ingredients carefully if you have allergies.
      </p>

      <h2>Your content</h2>
      <p>
        Recipes and notes you write stay yours. You can download or delete them, or your whole account, at any time.
      </p>

      <h2>No guarantees</h2>
      <p>
        We work to keep {SITE_NAME} running and accurate, but it&rsquo;s provided &ldquo;as is&rdquo;. We may change
        or stop features, and we&rsquo;re not liable for spoiled food, missed reminders or other indirect losses.
      </p>

      <h2>Changes and contact</h2>
      <p>
        If these terms change, we&rsquo;ll update the date above. Questions? Email{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </LegalPage>
  );
}
