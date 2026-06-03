import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/database.types'

// Service-role client — BYPASSES RLS. Use ONLY in server-only contexts with no user
// session (Stripe webhook, cron). Never import this into a client component.
export const supabaseAdmin = () =>
  createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  )
