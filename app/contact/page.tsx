import Link from 'next/link'
import { ContactForm } from '@/components/contact-form'

export const metadata = { title: 'Contact · PetCarePilot' }

export default function ContactPage() {
  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-6 py-16" style={{ background: '#FAF6EE', color: '#15302B' }}>
      <Link href="/" className="text-sm hover:opacity-70">
        ← PetCarePilot
      </Link>
      <h1 className="font-display mt-4 text-4xl">Contact us</h1>
      <p className="mt-2 text-sm" style={{ color: '#5C5448' }}>
        Questions, feedback, or a data/deletion request? Send us a note and we’ll get back to you by email.
      </p>

      <div className="mt-8">
        <ContactForm />
      </div>

      <p className="mt-6 text-xs" style={{ color: '#A89F90' }}>
        PetCarePilot provides general guidance and education, not veterinary diagnosis. In an emergency, contact an
        emergency veterinarian immediately.
      </p>
    </main>
  )
}
