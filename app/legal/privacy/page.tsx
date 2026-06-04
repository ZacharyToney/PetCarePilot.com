import Link from "next/link";
import { LogoMark } from "@/components/logo-mark";

export const metadata = { title: "Privacy · PetCarePilot" };

export default function PrivacyPage() {
  return (
    <main className="min-h-dvh w-full px-6 py-16" style={{ background: "#FAF6EE", color: "#15302B" }}>
      <div className="mx-auto max-w-6xl">
      <Link href="/" className="inline-flex items-center gap-2 text-sm hover:opacity-70">
        <LogoMark className="h-5 w-5" /> PetCarePilot
      </Link>
      <h1 className="font-display mt-5 text-4xl">Privacy Policy</h1>
      <p className="mt-2 text-sm" style={{ color: "#8A8275" }}>Last updated: June 4, 2026</p>

      <div
        className="mt-8 rounded-2xl border p-8 text-base leading-relaxed md:columns-2 md:gap-12 [&>p]:mb-5 [&>p]:break-inside-avoid"
        style={{ background: "#FFFDF8", borderColor: "#E7DECE", color: "#5C5448" }}
      >
        <p>
          <strong>What we collect.</strong> Your email (for sign-in), the pet profiles and health notes
          you create, your questions and any photos you submit, and subscription/billing metadata.
        </p>
        <p>
          <strong>How we use it.</strong> To provide the service — including building your pet&rsquo;s
          private memory so guidance is personalized — to process payments, and to send reminders and
          account emails.
        </p>
        <p>
          <strong>Where it lives.</strong> Data is stored with Supabase and processed by our AI provider
          (via Vercel AI Gateway) solely to generate your responses. Payments are handled by Stripe; we
          never store full card details.
        </p>
        <p>
          <strong>Your data is yours.</strong> Each pet&rsquo;s records are isolated to your account. You
          can request deletion of your account and data at any time.
        </p>
        <p>
          <strong>No selling.</strong> We do not sell your personal data.
        </p>
        <p>
          <strong>Advertising &amp; analytics measurement.</strong> To measure how our ads perform, we share
          <em> hashed</em> (irreversibly scrambled) identifiers, such as a hashed version of your email, plus
          ad-click and campaign information (for example which ad you came from) and limited device/connection
          details (IP address and browser type) with measurement partners like Meta and Google Analytics, via
          their pixels, Conversions API, and Measurement Protocol. We never share your raw email, your
          pets&rsquo; health details, or your questions and photos for advertising.
        </p>
        <p>
          Questions or deletion requests?{" "}
          <Link href="/contact" className="underline hover:opacity-70" style={{ color: "#1F6F5C" }}>
            Contact us
          </Link>
          .
        </p>
      </div>
      </div>
    </main>
  );
}
