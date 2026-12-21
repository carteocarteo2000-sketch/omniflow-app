import { createClient } from '@supabase/supabase-js';

/**
 * Client Supabase serveur avec clé Service Role.
 * À utiliser UNIQUEMENT dans des routes API serveur (ex. webhooks WhatsApp),
 * jamais dans du code exécuté côté navigateur.
 */
export function createAdminSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY manquant.');
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
