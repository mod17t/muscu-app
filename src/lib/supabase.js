import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_CLE_PUBLIQUE } from '../config'

// Sans configuration, l'appli marche quand même en 100 % local.
export const supabase = SUPABASE_URL && SUPABASE_CLE_PUBLIQUE
  ? createClient(SUPABASE_URL, SUPABASE_CLE_PUBLIQUE, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        // Connexion par email + mot de passe : on ne lit jamais de jeton dans l'URL automatiquement.
        // Les jetons d'un lien d'email sont retirés de l'adresse au démarrage (lib/auth.js).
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

// Client à part pour le lien "mot de passe oublié" : la session reste en mémoire seulement
// (jamais enregistrée dans ce navigateur), et ne touche ni la session ni la synchro de l'appli.
let clientRecuperation = null
export function clientRecuperationMotDePasse() {
  if (!SUPABASE_URL || !SUPABASE_CLE_PUBLIQUE) return null
  clientRecuperation ??= createClient(SUPABASE_URL, SUPABASE_CLE_PUBLIQUE, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'muscu-recuperation' },
  })
  return clientRecuperation
}
