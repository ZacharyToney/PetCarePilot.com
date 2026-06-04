import Link from "next/link";

export const metadata = { title: "Privacy · PetCarePilot" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-6 py-16" style={{ background: "#FAF6EE", color: "#15302B" }}>
      <Link href="/" className="text-sm hover:opacity-70">← PetCarePilot</Link>
      <h1 className="font-display mt-4 text-4xl">Privacy Policy</h1>
      <p className="mt-2 text-sm" style={{ color: "#8A8275" }}>Last updated: June 3, 2026</p>

      <div className="mt-8 space-y-5 text-sm leading-relaxed" style={{ color: "#5C5448" }}>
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
          Questions or deletion requests?{" "}
          <Link href="/contact" className="underline hover:opacity-70" style={{ color: "#1F6F5C" }}>
            Contact us
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
