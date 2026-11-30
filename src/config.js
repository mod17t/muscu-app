// Configuration publique du cloud.
// L'URL et la clé "publishable" (anon) de Supabase sont faites pour être dans
// le code du site : elles ne donnent aucun droit sans connexion, et chaque
// table est protégée par RLS (chacun ne voit que ses lignes).
// Ne JAMAIS mettre ici la clé "secret" / "service_role".
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://ccmgwtggbjvajzzbvtwn.supabase.co'
export const SUPABASE_CLE_PUBLIQUE = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_FydJKKrVl4-fBi-5KzhbmA_Ah6JMtqf'
