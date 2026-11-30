import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_CLE_PUBLIQUE } from '../config'

// Sans configuration, l'appli marche quand même en 100 % local.
export const supabase = SUPABASE_URL && SUPABASE_CLE_PUBLIQUE
  ? createClient(SUPABASE_URL, SUPABASE_CLE_PUBLIQUE, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        // Connexion par code uniquement : on ne lit jamais de jeton dans l'URL.
        detectSessionInUrl: false,
      },
    })
  : null

export const cloudConfigure = () => Boolean(supabase)

export async function utilisateurConnecte() {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session?.user ?? null
}
