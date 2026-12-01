import { useEffect, useState } from 'react'
import { clientRecuperationMotDePasse } from '../lib/supabase'
import { lireJetonsRecuperation, oublierJetonsRecuperation, problemeMotDePasse, messageErreurAuth } from '../lib/auth'
import { Page, Carte, BoutonPrincipal } from '../components/ui'

// Page ouverte dans Safari depuis le lien "mot de passe oublié" reçu par email.
// Les jetons ont déjà été retirés de l'adresse au démarrage (lib/auth.js) ; on les utilise une seule fois.

const JWT = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/
const JETON = /^[A-Za-z0-9_-]{1,512}$/

// Une seule tentative d'ouverture, même si React affiche la page deux fois.
let ouverture = null
function ouvrirSession() {
  ouverture ??= (async () => {
    const j = lireJetonsRecuperation()
    if (!j || j.erreur || j.type !== 'recovery') { oublierJetonsRecuperation(); return { etat: 'lien-invalide' } }
    if (!JWT.test(j.accessToken ?? '') || j.accessToken.length > 8192 || !JETON.test(j.refreshToken ?? '')) {
      oublierJetonsRecuperation()
      return { etat: 'lien-invalide' }
    }
    const client = clientRecuperationMotDePasse()
    if (!client) return { etat: 'lien-invalide' }
    const { data, error } = await client.auth.setSession({ access_token: j.accessToken, refresh_token: j.refreshToken })
    if (error) {
      // Pas de réseau : on garde les jetons en mémoire pour pouvoir réessayer.
      if (error.name === 'AuthRetryableFetchError') { ouverture = null; return { etat: 'reseau' } }
      oublierJetonsRecuperation()
      return { etat: 'lien-invalide' }
    }
    oublierJetonsRecuperation()
    return { etat: 'formulaire', email: data.session?.user?.email ?? '' }
  })()
  return ouverture
}

export default function NouveauMotDePasse() {
  const [etat, setEtat] = useState('verification')
  const [email, setEmail] = useState('')
  const [mdp, setMdp] = useState('')
  const [mdp2, setMdp2] = useState('')
  const [erreur, setErreur] = useState(null)
  const [occupe, setOccupe] = useState(false)

  const ouvrir = () => {
    setEtat('verification')
    ouvrirSession().then((r) => { setEmail(r.email ?? ''); setEtat(r.etat) }).catch(() => setEtat('lien-invalide'))
  }
  useEffect(() => {
    ouvrir()
    // Nouveau lien ouvert alors que la page était déjà là : on recommence avec ses jetons.
    const nouveauLien = () => { ouverture = null; ouvrir() }
    window.addEventListener('jetons-recuperation', nouveauLien)
    return () => window.removeEventListener('jetons-recuperation', nouveauLien)
  }, [])

  const changer = async (e) => {
    e.preventDefault()
    setErreur(null)
    const pb = problemeMotDePasse(mdp)
    if (pb) return setErreur(pb)
    if (mdp !== mdp2) return setErreur('Les deux mots de passe ne sont pas identiques.')
    const client = clientRecuperationMotDePasse()
    setOccupe(true)
    try {
      const { error } = await client.auth.updateUser({ password: mdp })
      if (error) throw error
      // Déconnexion partout : un mot de passe oublié peut cacher un compte compromis.
      const { error: e2 } = await client.auth.signOut({ scope: 'global' })
      if (e2) await client.auth.signOut({ scope: 'local' }).catch(() => {})
      setMdp(''); setMdp2('')
      setEtat('fini')
    } catch (err) {
      setErreur(messageErreurAuth(err))
    } finally {
      setOccupe(false)
    }
  }

  return (
    <Page onglets={false}>
      <h1 className="font-titre text-3xl font-bold mt-4 mb-5">Nouveau mot de passe</h1>
      <Carte className="flex flex-col gap-3">
        {etat === 'verification' && <p className="text-sm text-clair">Vérification du lien…</p>}

        {etat === 'lien-invalide' && (
          <p className="text-sm text-clair leading-relaxed">
            Ce lien n'est plus valable (il a expiré ou a déjà servi). Dans l'appli Muscu, va dans Réglages et touche
            « Mot de passe oublié ? » pour en recevoir un nouveau.
          </p>
        )}

        {etat === 'reseau' && (
          <>
            <p className="text-sm text-[#FF8A80]">Pas de réseau. Vérifie ta connexion puis réessaie.</p>
            <BoutonPrincipal className="h-12 text-base" onClick={ouvrir}>Réessayer</BoutonPrincipal>
          </>
        )}

        {etat === 'formulaire' && (
          <form method="post" onSubmit={changer} noValidate className="flex flex-col gap-3">
            {email && (
              <input type="email" autoComplete="username" value={email} readOnly aria-label="Compte"
                className="h-11 rounded-xl bg-transparent text-sm text-doux outline-none" />
            )}
            <input type="password" autoComplete="new-password" maxLength={128} placeholder="Nouveau mot de passe" aria-label="Nouveau mot de passe"
              value={mdp} onChange={(e) => setMdp(e.target.value)}
              className="h-12 rounded-xl bg-carte2 px-4 text-base outline-none placeholder:text-doux" />
            <input type="password" autoComplete="new-password" maxLength={128} placeholder="Confirme le mot de passe" aria-label="Confirmation du mot de passe"
              value={mdp2} onChange={(e) => setMdp2(e.target.value)}
              className="h-12 rounded-xl bg-carte2 px-4 text-base outline-none placeholder:text-doux" />
            <p className="text-xs text-doux">10 caractères minimum, avec des lettres et des chiffres.</p>
            {erreur && <p className="text-sm text-[#FF8A80]">{erreur}</p>}
            <BoutonPrincipal type="submit" className="h-12 text-base" disabled={occupe || !mdp || !mdp2}>Changer mon mot de passe</BoutonPrincipal>
          </form>
        )}

        {etat === 'fini' && (
          <p className="text-sm text-[#8FE3B0] leading-relaxed">Mot de passe changé. Retourne dans l'appli Muscu pour te connecter.</p>
        )}
      </Carte>
    </Page>
  )
}
