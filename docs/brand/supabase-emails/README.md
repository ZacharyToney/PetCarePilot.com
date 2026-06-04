# PetCarePilot — Supabase auth email templates

Branded, copy-paste HTML for the Supabase Authentication emails. They match the in-app
transactional style (`lib/email.ts` `emailLayout()`): cream page, off-white card, teal
`#1F6F5C` wordmark + CTA, ink `#15302B` headings, "guidance not diagnosis" footer.

> **Why these matter beyond looks:** the **Confirm sign up** and **Magic link** buttons use the
> cross-browser `token_hash` flow (`/auth/confirm?token_hash=...&type=email`). The old default
> (`{{ .ConfirmationURL }}`) breaks when the email is opened in a different browser/device than the
> one that requested it (common with ad traffic). Pasting these both rebrands **and** fixes that.

## How to apply (per template)

Supabase Dashboard → **Authentication → Emails → Templates** → pick the template below →
paste the file's HTML into **Message body (HTML)** → set the **Subject** → **Save**.
(Production project `npyaslywqlyubyiwjyja`. Site URL must be `https://petcarepilot.com` so
`{{ .SiteURL }}` resolves correctly — it already is.)

| File | Supabase template | Suggested subject |
|---|---|---|
| `confirm-signup.html` | **Confirm sign up** | `Confirm your email — your first check's on us 🐾` |
| `magic-link.html` | **Magic link or OTP** | `Your PetCarePilot sign-in link` |
| `change-email.html` | **Change email address** | `Confirm your new email for PetCarePilot` |
| `reauthentication.html` | **Reauthentication** | `Your PetCarePilot verification code` |

**Both** Confirm sign up *and* Magic link must be pasted: a brand-new email address gets the
**Confirm sign up** template, while a returning user gets **Magic link** — updating only one leaves
the other on the broken default.

## Left as Supabase defaults (unused by this app)
- **Invite user** — we don't invite users.
- **Reset password** — the app is passwordless (magic link / OTP), so there are no passwords to reset.

If you ever enable those flows, copy `magic-link.html` as a starting point and swap the link
`type` (`invite` / `recovery`) + the copy.

## Notes
- The logo loads from `https://petcarepilot.com/brand/logo-mark.png` (shipped in `public/brand/`).
- Template variables (`{{ .SiteURL }}`, `{{ .TokenHash }}`, `{{ .Token }}`, `{{ .Email }}`,
  `{{ .NewEmail }}`) are Supabase Go-template tokens — leave them exactly as written.
- `{{ .Token }}` (6-digit OTP) is offered as a fallback in the magic-link email for anyone who'd
  rather type a code than click a link.
- No redirect-URL allow-list change is needed: these are direct same-site links to
  `petcarepilot.com`, not Supabase `redirect_to` redirects.
