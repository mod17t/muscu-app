// Outils de connexion (email + mot de passe) : règle du mot de passe, messages d'erreur
// en français simple, et jetons reçus dans l'adresse après un clic sur un lien d'email.

export const ROUTE_RECUPERATION = '/nouveau-mot-de-passe'

// Même règle que Supabase (10 caractères, lettres et chiffres). 72 octets max : au-delà,
// Supabase refuse le mot de passe (limite de bcrypt).
export function problemeMotDePasse(mdp) {
  if (typeof mdp !== 'string' || Array.from(mdp).length < 10) return 'Mot de passe trop court : 10 caractères minimum.'
  if (!/[A-Za-z]/.test(mdp) || !/[0-9]/.test(mdp)) return 'Le mot de passe doit contenir au moins une lettre et un chiffre.'
  if (new TextEncoder().encode(mdp).length > 72) return 'Mot de passe trop long (72 caractères maximum).'
  return null
}

// Erreur Supabase -> message clair. Jamais le texte brut du serveur.
export function messageErreurAuth(e) {
  const code = String(e?.code ?? '')
  const texte = String(e?.message ?? '')
  if (e?.name === 'AuthRetryableFetchError' || /failed to fetch|load failed|network/i.test(texte)) {
    return 'Pas de réseau. Réessaie quand tu es connecté.'
  }
  if (code === 'invalid_credentials' || /invalid login credentials/i.test(texte)) return 'Email ou mot de passe incorrect.'
  if (code === 'email_not_confirmed' || /email not confirmed/i.test(texte)) return "Confirme d'abord ton email avec le lien reçu."
  if (/database error saving new user/i.test(texte) || code === 'signup_disabled') return 'Inscriptions fermées : un compte existe déjà.'
  if (code === 'user_already_exists' || code === 'email_exists') return 'Un compte existe déjà avec cet email. Connecte-toi.'
  if (code === 'weak_password') return 'Mot de passe trop faible : 10 caractères minimum, avec des lettres et des chiffres.'
  if (code === 'same_password') return "Choisis un mot de passe différent de l'ancien."
  if (code === 'email_address_invalid' || code === 'validation_failed') return 'Adresse email invalide.'
  if (e?.status === 429 || /rate_limit/.test(code)) return "Trop d'essais. Attends quelques minutes puis réessaie."
  if (/session|jwt|token/i.test(code + texte)) return 'Lien ou session expirés. Recommence depuis le début.'
  return 'Une erreur est survenue. Réessaie plus tard.'
}

// --- Jetons dans l'adresse ---
// Après un clic sur un lien d'email, Supabase renvoie vers l'appli avec #access_token=…&refresh_token=…
// On les retire tout de suite de l'adresse (historique, partage, captures d'écran).
// Seule la page "nouveau mot de passe" s'en sert ; ailleurs (ex. confirmation d'inscription) on les jette.
const CLES_SENSIBLES = [
  'access_token', 'refresh_token', 'provider_token', 'provider_refresh_token', 'token_hash', 'token',
  'expires_at', 'expires_in', 'token_type', 'type', 'code', 'error', 'error_code', 'error_description',
]
const CLES_DECLENCHEUSES = ['access_token', 'refresh_token', 'token_hash', 'code', 'error', 'error_description']

let jetonsRecuperation = null

export function nettoyerAdresse(loc = window.location, hist = window.history) {
  const hash = new URLSearchParams(loc.hash.replace(/^#/, ''))
  const query = new URLSearchParams(loc.search)
  if (!CLES_DECLENCHEUSES.some((k) => hash.has(k) || query.has(k))) return
  if (loc.pathname === ROUTE_RECUPERATION) {
    const lire = (k) => hash.get(k) ?? query.get(k)
    jetonsRecuperation = {
      accessToken: lire('access_token'),
      refreshToken: lire('refresh_token'),
      type: lire('type'),
      erreur: Boolean(lire('error') || lire('error_code') || lire('error_description')),
    }
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('jetons-recuperation'))
  }
  for (const k of CLES_SENSIBLES) query.delete(k)
  const q = query.toString()
  hist.replaceState(hist.state, '', loc.pathname + (q ? `?${q}` : ''))
}

export const lireJetonsRecuperation = () => jetonsRecuperation
export const oublierJetonsRecuperation = () => { jetonsRecuperation = null }
