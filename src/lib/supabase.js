import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const cle = import.meta.env.VITE_SUPABASE_ANON_KEY

// Sans configuration, l'appli marche quand même en 100 % local.
export const supabase = url && cle
  ? createClient(url, cle, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null

export const cloudConfigure = () => Boolean(supabase)

export async function utilisateurConnecte() {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session?.user ?? null
}
