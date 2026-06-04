import Link from "next/link";
import { LogoMark } from "@/components/logo-mark";

export const metadata = { title: "Terms · PetCarePilot" };

export default function TermsPage() {
  return (
    <main className="min-h-dvh w-full px-6 py-16" style={{ background: "#FAF6EE", color: "#15302B" }}>
      <div className="mx-auto max-w-6xl">
      <Link href="/" className="inline-flex items-center gap-2 text-sm hover:opacity-70">
        <LogoMark className="h-5 w-5" /> PetCarePilot
      </Link>
      <h1 className="font-display mt-5 text-4xl">Terms of Service</h1>
      <p className="mt-2 text-sm" style={{ color: "#8A8275" }}>Last updated: June 3, 2026</p>

      <div
        className="mt-8 rounded-2xl border p-8 text-base leading-relaxed md:columns-2 md:gap-12 [&>p]:mb-5 [&>p]:break-inside-avoid"
        style={{ background: "#FFFDF8", borderColor: "#E7DECE", color: "#5C5448" }}
      >
        <p>
          <strong>Not veterinary care.</strong> PetCarePilot provides general guidance and educational
          information only. It is <strong>not</strong> a substitute for professional veterinary diagnosis,
          advice, or treatment, and it does not prescribe medication. Always consult a licensed
          veterinarian for your pet&rsquo;s health, and contact an emergency veterinarian immediately in
          an emergency.
        </p>
        <p>
          <strong>No reliance.</strong> You use PetCarePilot at your own discretion and risk. We make no
          warranty that any guidance is accurate, complete, or suitable for your pet&rsquo;s situation.
        </p>
        <p>
          <strong>Limitation of liability.</strong> To the maximum extent permitted by law, PetCarePilot
          and its operators are not liable for any harm, loss, or damages arising from your use of the
          service or reliance on its output.
        </p>
        <p>
          <strong>Accounts &amp; subscriptions.</strong> You are responsible for your account and for any
          subscription fees. Subscriptions renew until canceled; you can manage or cancel anytime from
          the billing page.
        </p>
        <p>
          <strong>Changes.</strong> We may update these terms; continued use means you accept the
          updated terms.
        </p>
        <p>
          Questions?{" "}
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
