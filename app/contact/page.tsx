import Link from 'next/link'
import { ContactForm } from '@/components/contact-form'
import { LogoMark } from '@/components/logo-mark'

export const metadata = { title: 'Contact · PetCarePilot' }

export default function ContactPage() {
  return (
    <main className="min-h-dvh w-full px-6 py-16" style={{ background: '#FAF6EE', color: '#15302B' }}>
      <div className="mx-auto max-w-6xl">
      <Link href="/" className="inline-flex items-center gap-2 text-sm hover:opacity-70">
        <LogoMark className="h-5 w-5" /> PetCarePilot
      </Link>

      <div className="mt-6 grid gap-8 md:grid-cols-2 md:items-start">
        <div>
          <h1 className="font-display text-4xl">Contact us</h1>
          <p className="mt-3 text-base leading-relaxed" style={{ color: '#5C5448' }}>
            Questions, feedback, or a data/deletion request? Send us a note and we’ll get back to you
            by email.
          </p>
          <p className="mt-6 text-xs leading-relaxed" style={{ color: '#A89F90' }}>
            PetCarePilot provides general guidance and education, not veterinary diagnosis. In an
            emergency, contact an emergency veterinarian immediately.
          </p>
        </div>

        <ContactForm />
      </div>
      </div>
    </main>
  )
}
