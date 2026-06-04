import { Resend } from 'resend'

const FROM = 'PetCarePilot <no-reply@updates.petcarepilot.com>'

export async function sendEmail({
  to,
  subject,
  html,
  replyTo,
}: {
  to: string | string[]
  subject: string
  html: string
  replyTo?: string
}) {
  if (!process.env.RESEND_API_KEY) return
  try {
    const resend = new Resend(process.env.RESEND_API_KEY)
    await resend.emails.send({ from: FROM, to, subject, html, ...(replyTo ? { replyTo } : {}) })
  } catch (e) {
    console.error('[email] send failed:', e)
  }
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export const contactNotificationEmail = ({
  name,
  email,
  message,
}: {
  name: string
  email: string
  message: string
}) =>
  emailLayout(
    `<h2 style="margin:0 0 8px">New contact message</h2>
     <p style="margin:0 0 4px"><strong>From:</strong> ${escapeHtml(name)} &lt;${escapeHtml(email)}&gt;</p>
     <hr style="border:none;border-top:1px solid #eee;margin:12px 0"/>
     <p style="white-space:pre-wrap">${escapeHtml(message)}</p>
     <p style="font-size:12px;color:#999;margin-top:12px">Reply directly to this email to respond to ${escapeHtml(name)}.</p>`,
  )

export function emailLayout(body: string) {
  return `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:480px;margin:0 auto;color:#15302B;line-height:1.5">
  <div style="font-size:20px;font-weight:700;color:#1F6F5C;margin-bottom:16px">PetCarePilot</div>
  ${body}
  <hr style="border:none;border-top:1px solid #eee;margin:24px 0"/>
  <p style="font-size:12px;color:#999">PetCarePilot provides guidance and education, not veterinary diagnosis. In an emergency, contact an emergency veterinarian.</p>
</div>`
}

export const welcomeEmail = () =>
  emailLayout(
    `<h2 style="margin:0 0 8px">Welcome to PetCarePilot 🐾</h2>
     <p>Your first check is free. Add your pet and ask anything — "is my dog limping a concern?", "what's this rash?" — and we'll give you clear, personalized guidance that remembers your pet over time.</p>
     <p><a href="https://petcarepilot.com/dashboard" style="display:inline-block;background:#1F6F5C;color:#fff;padding:10px 18px;border-radius:999px;text-decoration:none;margin-top:8px">Check on your pet</a></p>`,
  )

export const trialStartedEmail = () =>
  emailLayout(
    `<h2 style="margin:0 0 8px">Your free trial has started</h2>
     <p>You've got <strong>7 days of unlimited</strong> PetCarePilot — triage, full history, photo analysis, and reminders. We'll only charge $9.99/mo after the trial, and you can cancel anytime from your account.</p>`,
  )

export const trialEndingEmail = () =>
  emailLayout(
    `<h2 style="margin:0 0 8px">Your trial ends soon</h2>
     <p>Your PetCarePilot free trial wraps up in a couple of days, then it becomes $9.99/mo so your pet's care companion keeps going. Nothing to do to continue — and you can cancel anytime from <a href="https://petcarepilot.com/account">your account</a>.</p>`,
  )
