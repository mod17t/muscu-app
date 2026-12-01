import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, TABLES_SYNC, lireMeta, effacerDonneesLocales, dateDuJour } from '../lib/db'
import { valider, TAILLE_MAX_IMPORT, LIGNES_MAX_PAR_TABLE } from '../lib/validation'
import { installerProgrammeDefaut } from '../lib/programmeDefaut'
import { supabase, cloudConfigure } from '../lib/supabase'
import { synchroniser, suspendreSynchro, reprendreSynchro, compterNonEnvoyees } from '../lib/sync'
import { problemeMotDePasse, messageErreurAuth, ROUTE_RECUPERATION } from '../lib/auth'
import { etatPush, activerPush, desactiverPush, estInstallee, annulerNotifRepos } from '../lib/push'
import { Page, Retour, Carte, BoutonPrincipal, BoutonSecondaire } from '../components/ui'
import { sonsActifs, activerSons, jouer } from '../lib/sons'
import { guidageActif, activerGuidage } from '../lib/mouvements'

export default function Reglages() {
  return (
    <Page onglets={false}>
      <div className="pt-2"><Retour vers="/" libelle="Accueil" /></div>
      <h1 className="font-titre text-3xl font-bold mt-2 mb-5">Réglages</h1>
      {!estInstallee() && <Installation />}
      <Compte />
      <Notifications />
      <Sons />
      <Guidage />
      <Sauvegarde />
    </Page>
  )
}

const Section = ({ titre, children }) => (
  <section className="mb-6">
    <h2 className="text-[13px] uppercase tracking-wide text-doux mb-2.5">{titre}</h2>
    <Carte className="flex flex-col gap-3">{children}</Carte>
  </section>
)

const Message = ({ m }) => m ? <p className={`text-sm ${m.erreur ? 'text-[#FF8A80]' : 'text-[#8FE3B0]'}`}>{m.texte}</p> : null

function Installation() {
  return (
    <Section titre="Installer sur l'iPhone">
      <p className="text-sm text-clair leading-relaxed">
        Dans Safari, appuie sur le bouton Partager, puis sur « Sur l'écran d'accueil ». Ouvre ensuite l'appli depuis son icône :
        c'est obligatoire pour les notifications et pour garder tes données.
      </p>
    </Section>
  )
}

function Compte() {
  const [user, setUser] = useState(null)
  const [mode, setMode] = useState('connexion') // 'connexion' | 'inscription'
  const [email, setEmail] = useState('')
  const [mdp, setMdp] = useState('')
  const [mdp2, setMdp2] = useState('')
  const [msg, setMsg] = useState(null)
  const [occupe, setOccupe] = useState(false)
  const derniere = useLiveQuery(() => lireMeta('derniereSynchro'), [])
  const compte = useLiveQuery(compterNonEnvoyees, [])

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!cloudConfigure()) {
    return (
      <Section titre="Compte et synchro">
        <p className="text-sm text-clair">Le cloud n'est pas encore configuré. Tes données sont gardées sur ce téléphone uniquement.</p>
      </Section>
    )
  }

  const action = async (f) => {
    setOccupe(true); setMsg(null)
    try { await f() } catch (e) { setMsg({ erreur: true, texte: e.message }) } finally { setOccupe(false) }
  }

  const changerMode = (m) => { setMode(m); setMdp(''); setMdp2(''); setMsg(null) }

  // Première synchro après connexion. Une erreur ici n'empêche pas d'être connecté.
  const synchroApresConnexion = async (debut) => {
    setMsg({ texte: `${debut} Synchronisation en cours…` })
    const r = await synchroniser().catch(() => ({ ok: false }))
    setMsg({ texte: r.ok ? `${debut} Données synchronisées.` : `${debut} La synchro réessaiera automatiquement.` })
  }

  const seConnecter = (e) => {
    e.preventDefault()
    action(async () => {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: mdp })
      if (error) throw new Error(messageErreurAuth(error))
      setMdp('')
      await synchroApresConnexion('Connecté.')
    })
  }

  const creerCompte = (e) => {
    e.preventDefault()
    action(async () => {
      const pb = problemeMotDePasse(mdp)
      if (pb) throw new Error(pb)
      if (mdp !== mdp2) throw new Error('Les deux mots de passe ne sont pas identiques.')
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(), password: mdp, options: { emailRedirectTo: `${window.location.origin}/` },
      })
      if (error) throw new Error(messageErreurAuth(error))
      setMdp(''); setMdp2('')
      if (data.session) return synchroApresConnexion('Compte créé.')
      // Supabase ne dit pas qu'un email est déjà inscrit (identities vide) : on oriente vers la connexion.
      if (Array.isArray(data.user?.identities) && data.user.identities.length === 0) {
        setMode('connexion')
        throw new Error('Un compte existe déjà avec cet email. Connecte-toi.')
      }
      setMode('connexion')
      setMsg({ texte: 'Compte créé. Ouvre le lien reçu par email pour le confirmer, puis reviens te connecter ici.' })
    })
  }

  const motDePasseOublie = () => action(async () => {
    const adresse = email.trim()
    if (!adresse.includes('@')) throw new Error("Tape d'abord ton email, puis touche « Mot de passe oublié ? ».")
    const { error } = await supabase.auth.resetPasswordForEmail(adresse, { redirectTo: `${window.location.origin}${ROUTE_RECUPERATION}` })
    // Même réponse que le compte existe ou non (sauf réseau / trop d'essais).
    if (error && (error.status === 429 || error.name === 'AuthRetryableFetchError')) throw new Error(messageErreurAuth(error))
    setMsg({ texte: 'Si un compte existe, un lien a été envoyé.' })
  })

  const synchroMaintenant = () => action(async () => {
    const r = await synchroniser({ reessayerRefusees: true })
    if (!r.ok) throw new Error(r.raison === 'hors-ligne' ? 'Pas de réseau.' : r.raison === 'pause' ? 'Réessaie dans un instant.' : 'Non connecté.')
    setMsg(r.refusees
      ? { erreur: true, texte: `Synchronisé, mais ${r.refusees} élément(s) refusé(s) par le cloud (données invalides).` }
      : { texte: 'Synchronisé.' })
  })

  // Déconnexion : dernière synchro, puis on efface les données de ce téléphone
  // (elles restent dans le cloud) pour que personne d'autre ne les voie ici.
  const deconnecter = () => action(async () => {
    if (!window.confirm('Se déconnecter ? Tes données seront effacées de ce téléphone (elles restent dans le cloud).')) return
    await synchroniser().catch(() => ({ ok: false }))
    const { enAttente, refusees } = await compterNonEnvoyees()
    const restant = enAttente + refusees
    if (restant > 0 && !window.confirm(`${restant} modification(s) n'ont pas pu être envoyées au cloud et seront perdues. Continuer ?`)) return
    // Plus de synchro jusqu'à la fin : sinon elle pourrait réécrire des données du compte après l'effacement.
    await suspendreSynchro()
    try {
      await annulerNotifRepos().catch(() => {})
      await desactiverPush().catch(() => {})
      // scope "local" : la session de CE téléphone est retirée même sans réseau
      // (le mode par défaut la garde si la requête échoue).
      await supabase.auth.signOut({ scope: 'local' })
      const { data } = await supabase.auth.getSession()
      if (data.session) throw new Error('Déconnexion impossible. Réessaie.')
      await effacerDonneesLocales()
      await installerProgrammeDefaut()
    } finally {
      reprendreSynchro()
    }
    setMode('connexion'); setEmail(''); setMdp(''); setMdp2('')
    setMsg({ texte: 'Déconnecté. Les données de ce téléphone ont été effacées.' })
  })

  if (user) {
    return (
      <Section titre="Compte et synchro">
        <p className="text-sm text-clair">Connecté : <span className="text-texte">{user.email}</span></p>
        <p className="text-sm text-doux">
          {derniere ? `Dernière synchro : ${new Date(derniere).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}` : 'Pas encore synchronisé'}
          {compte?.enAttente ? ` · ${compte.enAttente} modification${compte.enAttente > 1 ? 's' : ''} en attente` : ''}
          {compte?.refusees ? ` · ${compte.refusees} refusée${compte.refusees > 1 ? 's' : ''} par le cloud` : ''}
        </p>
        <Message m={msg} />
        <div className="flex gap-2.5">
          <BoutonSecondaire disabled={occupe} onClick={synchroMaintenant} className="flex-1">Synchroniser</BoutonSecondaire>
          <BoutonSecondaire disabled={occupe} onClick={deconnecter}>Déconnexion</BoutonSecondaire>
        </div>
      </Section>
    )
  }

  const inscription = mode === 'inscription'
  const champ = 'h-12 rounded-xl bg-carte2 px-4 text-base outline-none placeholder:text-doux'
  return (
    <Section titre="Compte et synchro">
      <p className="text-sm text-clair leading-relaxed">Connecte-toi pour sauvegarder tes séances dans le cloud et les retrouver sur un autre téléphone.</p>
      <div className="grid grid-cols-2 gap-1 p-1 bg-carte2 rounded-xl">
        {[['connexion', 'Se connecter'], ['inscription', 'Créer mon compte']].map(([m, l]) => (
          <button key={m} type="button" onClick={() => changerMode(m)}
            className={`h-10 rounded-lg text-sm font-semibold ${mode === m ? 'bg-carte text-texte' : 'text-doux'}`}>{l}</button>
        ))}
      </div>
      {/* method="post" : même en cas de souci, le mot de passe ne finit jamais dans l'adresse. */}
      <form method="post" onSubmit={inscription ? creerCompte : seConnecter} noValidate className="flex flex-col gap-3">
        <input type="email" name="email" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false}
          maxLength={254} placeholder="ton@email.fr" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={champ} />
        <input type="password" name="password" autoComplete={inscription ? 'new-password' : 'current-password'} maxLength={128}
          placeholder="Mot de passe" aria-label="Mot de passe" value={mdp} onChange={(e) => setMdp(e.target.value)} className={champ} />
        {inscription && (
          <>
            <input type="password" name="confirmation" autoComplete="new-password" maxLength={128}
              placeholder="Confirme le mot de passe" aria-label="Confirmation du mot de passe" value={mdp2} onChange={(e) => setMdp2(e.target.value)} className={champ} />
            <p className="text-xs text-doux">10 caractères minimum, avec des lettres et des chiffres.</p>
          </>
        )}
        <Message m={msg} />
        <BoutonPrincipal type="submit" className="h-12 text-base" disabled={occupe || !email.includes('@') || !mdp || (inscription && !mdp2)}>
          {inscription ? 'Créer mon compte' : 'Se connecter'}
        </BoutonPrincipal>
      </form>
      {!inscription && (
        <button type="button" disabled={occupe} className="text-sm text-doux self-center py-1" onClick={motDePasseOublie}>Mot de passe oublié ?</button>
      )}
    </Section>
  )
}

function Notifications() {
  const [etat, setEtat] = useState('...')
  const [msg, setMsg] = useState(null)
  const rafraichir = () => etatPush().then(setEtat).catch(() => setEtat('indisponible'))
  useEffect(() => { rafraichir() }, [])

  const basculer = async () => {
    setMsg(null)
    try {
      if (etat === 'actif') await desactiverPush()
      else await activerPush()
      await rafraichir()
      setMsg({ texte: etat === 'actif' ? 'Notifications désactivées.' : 'Notifications activées.' })
    } catch (e) { setMsg({ erreur: true, texte: e.message }) }
  }

  const textes = {
    actif: 'Activées : tu reçois une notification à la fin de chaque repos, même écran verrouillé.',
    inactif: 'Désactivées : seul le bip sonne, quand l\'appli est ouverte.',
    refuse: 'Bloquées. Autorise-les dans Réglages iPhone > Notifications > Muscu.',
    indisponible: 'Pas disponibles ici. Il faut iOS 16.4 ou plus, l\'appli ouverte depuis l\'écran d\'accueil et le cloud configuré.',
    '...': '…',
  }
  return (
    <Section titre="Notifications de repos">
      <p className="text-sm text-clair leading-relaxed">{textes[etat]}</p>
      <Message m={msg} />
      {(etat === 'actif' || etat === 'inactif') && (
        <BoutonSecondaire onClick={basculer}>{etat === 'actif' ? 'Désactiver' : 'Activer les notifications'}</BoutonSecondaire>
      )}
    </Section>
  )
}

function Sons() {
  const [actifs, setActifs] = useState(sonsActifs)
  const basculer = () => {
    activerSons(!actifs)
    setActifs(!actifs)
    if (!actifs) jouer('serie')
  }
  return (
    <Section titre="Sons">
      <button type="button" role="switch" aria-checked={actifs} onClick={basculer} className="flex items-center justify-between gap-4 text-left">
        <span className="text-sm text-clair leading-relaxed">
          Petits sons quand tu valides une série, bats un record, finis ton repos ou ta séance. Ils se mélangent à ta musique et se coupent en mode silencieux.
        </span>
        <span className={`relative w-[52px] h-8 shrink-0 rounded-full transition-colors duration-200 ${actifs ? 'bg-ok' : 'bg-carte2'}`}>
          <span className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white shadow transition-transform duration-200 ${actifs ? 'translate-x-5' : ''}`} />
        </span>
      </button>
    </Section>
  )
}

function Guidage() {
  const [actif, setActif] = useState(guidageActif)
  const basculer = () => { activerGuidage(!actif); setActif(!actif); jouer('clic') }
  return (
    <Section titre="Échauffement et étirements">
      <button type="button" role="switch" aria-checked={actif} onClick={basculer} className="flex items-center justify-between gap-4 text-left">
        <span className="text-sm text-clair leading-relaxed">
          Proposer un échauffement guidé au début de la séance et des étirements à la fin, avec un dessin de chaque mouvement. Tu peux toujours les passer.
        </span>
        <span className={`relative w-[52px] h-8 shrink-0 rounded-full transition-colors duration-200 ${actif ? 'bg-ok' : 'bg-carte2'}`}>
          <span className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white shadow transition-transform duration-200 ${actif ? 'translate-x-5' : ''}`} />
        </span>
      </button>
    </Section>
  )
}

function Sauvegarde() {
  const [msg, setMsg] = useState(null)
  const fichier = useRef(null)

  const exporter = async () => {
    const tables = {}
    for (const t of Object.keys(TABLES_SYNC)) tables[t] = await db.table(t).toArray()
    const nom = `muscu-sauvegarde-${dateDuJour()}.json`
    const blob = new Blob([JSON.stringify({ app: 'muscu', version: 1, exporteLe: new Date().toISOString(), tables }, null, 1)], { type: 'application/json' })
    const f = new File([blob], nom, { type: 'application/json' })
    try {
      if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: nom }); return }
    } catch (e) { if (e.name === 'AbortError') return }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob); a.download = nom; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  }

  const importer = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try {
      if (f.size > TAILLE_MAX_IMPORT) throw new Error('Fichier trop gros (5 Mo maximum).')
      let data
      try { data = JSON.parse(await f.text()) } catch { throw new Error('Fichier illisible.') }
      if (!data || data.app !== 'muscu' || !data.tables || typeof data.tables !== 'object' || Array.isArray(data.tables)) {
        throw new Error("Ce fichier n'est pas une sauvegarde Muscu.")
      }
      // Chaque ligne est vérifiée (types, tailles, bornes) ; les lignes invalides sont ignorées.
      const propres = {}
      let ok = 0, rejetees = 0
      for (const t of Object.keys(TABLES_SYNC)) {
        const lignes = Object.hasOwn(data.tables, t) && Array.isArray(data.tables[t]) ? data.tables[t].slice(0, LIGNES_MAX_PAR_TABLE) : []
        propres[t] = []
        for (const l of lignes) {
          const v = valider(t, l)
          if (v) { propres[t].push({ ...v, dirty: 1 }); ok++ } else rejetees++
        }
      }
      if (!ok) throw new Error('Aucune donnée valide dans ce fichier.')
      if (!window.confirm(`Importer ${ok} élément(s)${rejetees ? ` (${rejetees} ignoré(s) car invalides)` : ''} ? Les éléments du fichier remplacent ceux qui ont le même identifiant.`)) return
      await db.transaction('rw', Object.keys(TABLES_SYNC).map((t) => db.table(t)), async () => {
        for (const t of Object.keys(TABLES_SYNC)) if (propres[t].length) await db.table(t).bulkPut(propres[t])
      })
      synchroniser().catch(() => {})
      setMsg({ texte: `Sauvegarde importée (${ok} éléments).` })
    } catch (err) { setMsg({ erreur: true, texte: err.message }) }
  }

  return (
    <Section titre="Sauvegarde en fichier">
      <p className="text-sm text-clair leading-relaxed">Exporte toutes tes données dans un fichier (par exemple dans iCloud Drive). Utile en plus du cloud.</p>
      <Message m={msg} />
      <div className="flex gap-2.5">
        <BoutonSecondaire className="flex-1" onClick={exporter}>Exporter</BoutonSecondaire>
        <BoutonSecondaire className="flex-1" onClick={() => fichier.current?.click()}>Importer</BoutonSecondaire>
      </div>
      <input ref={fichier} type="file" accept="application/json,.json" className="hidden" onChange={importer} />
    </Section>
  )
}
