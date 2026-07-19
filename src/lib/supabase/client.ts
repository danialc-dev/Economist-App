/**
 * lib/supabase/client.ts
 * Cliente para uso em Client Components ("use client").
 * Usa createBrowserClient do @supabase/ssr para manter cookies em sync.
 */
import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
