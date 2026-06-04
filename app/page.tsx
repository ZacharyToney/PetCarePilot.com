import Link from "next/link";
import Image from "next/image";
import { LogoMark } from "@/components/logo-mark";

const TEAL = "#1F6F5C";
const INK = "#15302B";
const AMBER = "#D9853B";

const FAQS: { q: string; a: string }[] = [
  {
    q: "Is this a replacement for my vet?",
    a: "No. PetCarePilot gives guidance and education — it helps you decide whether to watch at home, see a vet soon, or treat it as an emergency, and it flags red flags instantly. It never diagnoses or prescribes. Always see a vet for real concerns.",
  },
  {
    q: "What pets does it work for?",
    a: "Dogs, cats, birds, rabbits, reptiles, and more — it adapts to your specific pet's species, breed, age, and history.",
  },
  {
    q: "How does the “memory” work?",
    a: "Each pet gets a private memory of their profile and past visits, so every answer is tailored to your pet and gets sharper over time — not generic advice.",
  },
  {
    q: "Is my data private?",
    a: "Yes. Your pet's records are private to your account, and we never sell your data. You can delete your account and data anytime.",
  },
  {
    q: "How much does it cost?",
    a: "Your first check is free. After that it's a 7-day free trial (card required), then $9.99/mo or $79/yr. Cancel anytime.",
  },
];

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2">
      <LogoMark className="h-8 w-8" />
      <span className="font-display text-lg font-semibold" style={{ color: INK }}>
        PetCarePilot
      </span>
    </Link>
  );
}

export default function LandingPage() {
  return (
    <div
      className="relative min-h-dvh overflow-hidden"
      style={{ background: "#FAF6EE", color: INK }}
    >
      {/* atmospheric blobs */}
      <div
        className="pointer-events-none absolute -left-40 -top-40 h-[34rem] w-[34rem] rounded-full opacity-50 blur-3xl"
        style={{ background: "radial-gradient(circle, #BFE3D3 0%, transparent 70%)" }}
      />
      <div
        className="pointer-events-none absolute -right-40 top-40 h-[30rem] w-[30rem] rounded-full opacity-40 blur-3xl"
        style={{ background: "radial-gradient(circle, #F3D9BC 0%, transparent 70%)" }}
      />

      {/* nav */}
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Logo />
        <nav className="flex items-center gap-6 text-sm">
          <Link href="/login" className="hidden hover:opacity-70 sm:block">
            Sign in
          </Link>
          <Link
            href="/login"
            className="rounded-full px-4 py-2 font-medium text-white transition-transform hover:-translate-y-0.5"
            style={{ background: INK }}
          >
            Try it free
          </Link>
        </nav>
      </header>

      {/* hero */}
      <section className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-6 pb-24 pt-10 lg:grid-cols-[1.05fr_0.95fr] lg:pt-16">
        <div>
          <span
            className="pcp-rise inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium uppercase tracking-wider"
            style={{ background: "#EBE2D2", color: TEAL }}
          >
            <span style={{ color: AMBER }}>●</span> AI pet-health companion
          </span>

          <h1
            className="pcp-rise font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl"
            style={{ animationDelay: "0.05s" }}
          >
            An AI that actually
            <br />
            knows{" "}
            <span className="italic" style={{ color: TEAL }}>
              your
            </span>{" "}
            pet.
          </h1>

          <p
            className="pcp-rise mt-6 max-w-md text-lg leading-relaxed"
            style={{ color: "#5C5448", animationDelay: "0.12s" }}
          >
            Worried something&rsquo;s off? Ask PetCarePilot. It answers in the context of{" "}
            <em>your</em> pet&rsquo;s history, tells you whether to watch, call the vet, or rush
            in — and remembers everything for next time.
          </p>

          <div
            className="pcp-rise mt-8 flex flex-wrap items-center gap-4"
            style={{ animationDelay: "0.18s" }}
          >
            <Link
              href="/login"
              className="rounded-full px-6 py-3 text-base font-semibold text-white shadow-lg transition-transform hover:-translate-y-0.5"
              style={{ background: TEAL, boxShadow: "0 12px 30px -10px rgba(31,111,92,0.6)" }}
            >
              Check your pet now — free
            </Link>
            <Link href="#how" className="text-sm font-medium underline-offset-4 hover:underline">
              See how it works →
            </Link>
          </div>

          <p
            className="pcp-rise mt-5 text-sm"
            style={{ color: "#8A8275", animationDelay: "0.24s" }}
          >
            First check free · No credit card · Cancel anytime
          </p>
        </div>

        {/* faux triage card */}
        <div className="pcp-rise pcp-float" style={{ animationDelay: "0.2s" }}>
          <TriageCard />
        </div>
      </section>

      {/* trust strip */}
      <section
        className="relative z-10 border-y"
        style={{ borderColor: "#E7DECE", background: "#FFFDF8" }}
      >
        <div className="mx-auto max-w-6xl px-6 py-5 text-center text-sm" style={{ color: "#5C5448" }}>
          Guidance you can trust — <strong style={{ color: INK }}>never a diagnosis</strong>.
          PetCarePilot flags real emergencies instantly and always points you to a vet when it
          matters.
        </div>
      </section>

      {/* lifestyle band */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pt-16">
        <div
          className="relative overflow-hidden rounded-[2rem] border"
          style={{ borderColor: "#E7DECE" }}
        >
          <Image
            src="/brand/hero.webp"
            alt="A person relaxing on the couch with their dog and cat, checking PetCarePilot on their phone"
            width={1600}
            height={894}
            className="hidden w-full sm:block"
          />
          <Image
            src="/brand/hero-mobile.webp"
            alt="A person relaxing on the couch with their dog and cat, checking PetCarePilot on their phone"
            width={800}
            height={1433}
            className="block max-h-[26rem] w-full object-cover object-center sm:hidden"
          />
          <div className="absolute inset-y-0 left-0 hidden w-1/2 flex-col justify-center p-10 sm:flex lg:p-14">
            <h2 className="font-display text-3xl leading-tight lg:text-4xl" style={{ color: INK }}>
              Calm answers,
              <br />
              day or night.
            </h2>
            <p className="mt-3 max-w-xs text-sm leading-relaxed" style={{ color: "#5C5448" }}>
              Right at home, get clear guidance the moment something seems off — no 2am
              panic, no waiting room.
            </p>
          </div>
        </div>
      </section>

      {/* value props */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 py-20">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              img: "/brand/features/feature-memory.webp",
              title: "Remembers your pet",
              body: "A private memory for each pet — breed, history, past symptoms, meds. Every question makes its answers more personal.",
            },
            {
              img: "/brand/features/feature-speed.webp",
              title: "Answers in seconds, 24/7",
              body: "No waiting rooms at 2am. Describe what you see (add a photo) and get clear, calm guidance right away.",
            },
            {
              img: "/brand/features/feature-safety.webp",
              title: "Catches the scary stuff",
              body: "Built-in red-flag detection for bloat, toxins, breathing trouble and more — so true emergencies never get missed.",
            },
          ].map((c, i) => (
            <div
              key={c.title}
              className="pcp-rise overflow-hidden rounded-3xl border"
              style={{
                borderColor: "#E7DECE",
                background: "#FFFDF8",
                animationDelay: `${0.05 * i}s`,
              }}
            >
              <Image
                src={c.img}
                alt=""
                width={800}
                height={800}
                className="aspect-[5/3] w-full object-cover"
              />
              <div className="p-7">
                <h3 className="font-display text-xl" style={{ color: INK }}>
                  {c.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: "#5C5448" }}>
                  {c.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* how it works */}
      <section id="how" className="relative z-10 mx-auto max-w-6xl px-6 pb-20">
        <h2 className="font-display text-3xl tracking-tight sm:text-4xl" style={{ color: INK }}>
          From &ldquo;is this normal?&rdquo; to peace of mind
        </h2>
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {[
            { n: "01", t: "Add your pet", d: "A quick profile — name, breed, age, anything they’re dealing with.", img: "/brand/steps/step-1.webp" },
            { n: "02", t: "Ask anything", d: "Describe the worry or snap a photo. Get severity, home care, and vet questions.", img: "/brand/steps/step-2.webp" },
            { n: "03", t: "It grows with you", d: "Every visit is saved, so the next answer is sharper than the last.", img: "/brand/steps/step-3.webp" },
          ].map((s, i) => (
            <div key={s.n} className="pcp-rise" style={{ animationDelay: `${0.05 * i}s` }}>
              <Image
                src={s.img}
                alt=""
                width={800}
                height={800}
                className="mb-4 aspect-[5/3] w-full rounded-2xl border object-cover"
                style={{ borderColor: "#E7DECE" }}
              />
              <div className="font-display text-5xl" style={{ color: AMBER }}>
                {s.n}
              </div>
              <h3 className="mt-2 text-lg font-semibold" style={{ color: INK }}>
                {s.t}
              </h3>
              <p className="mt-1 text-sm leading-relaxed" style={{ color: "#5C5448" }}>
                {s.d}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="relative z-10 mx-auto max-w-3xl px-6 pb-20">
        <h2 className="font-display text-3xl tracking-tight sm:text-4xl" style={{ color: INK }}>
          Questions, answered
        </h2>
        <div className="mt-8 space-y-3">
          {FAQS.map((f) => (
            <details
              key={f.q}
              className="rounded-2xl border p-4"
              style={{ borderColor: "#E7DECE", background: "#FFFDF8" }}
            >
              <summary className="cursor-pointer list-none font-medium" style={{ color: INK }}>
                {f.q}
              </summary>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: "#5C5448" }}>
                {f.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* pricing CTA */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        <div
          className="overflow-hidden rounded-[2rem] px-8 py-14 text-center"
          style={{ background: INK, color: "#FAF6EE" }}
        >
          <h2 className="font-display text-3xl sm:text-4xl">Your first check is on us.</h2>
          <p className="mx-auto mt-3 max-w-md text-sm" style={{ color: "#C9D4CD" }}>
            Then keep every pet covered for <strong>$9.99/mo</strong> — unlimited triage, full
            history, photo analysis, and reminders.
          </p>
          <Link
            href="/login"
            className="mt-8 inline-block rounded-full px-7 py-3 font-semibold transition-transform hover:-translate-y-0.5"
            style={{ background: AMBER, color: "#1b1208" }}
          >
            Check your pet now
          </Link>
        </div>
      </section>

      {/* footer */}
      <footer className="relative z-10 border-t" style={{ borderColor: "#E7DECE" }}>
        <div
          className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-8 text-sm sm:flex-row sm:items-center sm:justify-between"
          style={{ color: "#8A8275" }}
        >
          <Logo />
          <div className="flex gap-6">
            <Link href="/legal/terms" className="hover:opacity-70">
              Terms
            </Link>
            <Link href="/legal/privacy" className="hover:opacity-70">
              Privacy
            </Link>
            <Link href="/contact" className="hover:opacity-70">
              Contact
            </Link>
            <Link href="/login" className="hover:opacity-70">
              Sign in
            </Link>
          </div>
          <p>© 2026 PetCarePilot</p>
        </div>
        <p className="mx-auto max-w-6xl px-6 pb-8 text-xs" style={{ color: "#A89F90" }}>
          PetCarePilot provides general guidance and education, not veterinary diagnosis or
          treatment, and does not prescribe medication. In an emergency, contact an emergency
          veterinarian immediately.
        </p>
      </footer>
    </div>
  );
}

function TriageCard() {
  return (
    <div
      className="rounded-[1.75rem] border p-5"
      style={{
        borderColor: "#E7DECE",
        background: "#FFFDF8",
        boxShadow: "0 30px 60px -25px rgba(21,48,43,0.35)",
      }}
    >
      <div
        className="mb-4 flex items-center gap-2 border-b pb-3"
        style={{ borderColor: "#EFE7D8" }}
      >
        <span
          className="flex h-7 w-7 items-center justify-center rounded-full text-xs"
          style={{ background: "#F1E7D6" }}
        >
          🐾
        </span>
        <span className="text-sm font-medium" style={{ color: INK }}>
          Bella · Labrador, 4 yrs
        </span>
      </div>

      <div
        className="mb-3 ml-auto w-fit max-w-[80%] rounded-2xl rounded-tr-sm px-4 py-2 text-sm"
        style={{ background: "#EFE7D8", color: INK }}
      >
        She&rsquo;s limping on her back leg since this morning 😟
      </div>

      <div className="rounded-2xl border p-4" style={{ borderColor: "#E7DECE" }}>
        <span
          className="inline-block rounded-full px-3 py-1 text-xs font-semibold"
          style={{ background: "#DCEAF6", color: "#1f5b86" }}
        >
          Monitor at home
        </span>
        <p className="mt-3 text-sm font-semibold" style={{ color: INK }}>
          Likely a minor muscle strain
        </p>
        <p className="mt-1 text-sm leading-relaxed" style={{ color: "#5C5448" }}>
          Bella has no prior joint issues and is eating normally — a mild limp after activity often
          settles in a day or two.
        </p>
        <div className="mt-3 border-t pt-3" style={{ borderColor: "#EFE7D8" }}>
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: AMBER }}>
            Watch for
          </p>
          <ul className="mt-1 space-y-1 text-sm" style={{ color: "#5C5448" }}>
            <li>• Limp getting worse or not bearing weight</li>
            <li>• Swelling, or refusing food</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
