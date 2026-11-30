import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, TABLES_SYNC, lireMeta, effacerDonneesLocales } from '../lib/db'
import { valider, TAILLE_MAX_IMPORT, LIGNES_MAX_PAR_TABLE } from '../lib/validation'
import { installerProgrammeDefaut } from '../lib/programmeDefaut'
import { supabase, cloudConfigure } from '../lib/supabase'
import { synchroniser } from '../lib/sync'
import { etatPush, activerPush, desactiverPush, estInstallee, annulerNotifRepos } from '../lib/push'
import { Page, Retour, Carte, BoutonPrincipal, BoutonSecondaire } from '../components/ui'

export default function Reglages() {
  return (
    <Page onglets={false}>
      <div className="pt-2"><Retour vers="/" libelle="Accueil" /></div>
      <h1 className="font-titre text-3xl font-bold mt-2 mb-5">Réglages</h1>
      {!estInstallee() && <Installation />}
      <Compte />
      <Notifications />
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

async function compterEnAttente() {
  let n = 0
  for (const t of Object.keys(TABLES_SYNC)) n += await db.table(t).where('dirty').equals(1).count()
  return n
}

function Compte() {
  const [user, setUser] = useState(null)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [etape, setEtape] = useState('email')
  const [msg, setMsg] = useState(null)
  const [occupe, setOccupe] = useState(false)
  const derniere = useLiveQuery(() => lireMeta('derniereSynchro'), [])
  const enAttente = useLiveQuery(compterEnAttente, [])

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

  const envoyerCode = () => action(async () => {
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } })
    if (error) throw error
    setEtape('code')
    setMsg({ texte: 'Email envoyé. Tape le code à 6 chiffres reçu.' })
  })

  const verifier = () => action(async () => {
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
    if (error) throw new Error('Code incorrect ou expiré.')
    setMsg({ texte: 'Connecté. Synchronisation en cours…' })
    await synchroniser()
    setMsg({ texte: 'Connecté et synchronisé.' })
  })

  const synchroMaintenant = () => action(async () => {
    const r = await synchroniser()
    setMsg(r.ok ? { texte: 'Synchronisé.' } : { erreur: true, texte: r.raison === 'hors-ligne' ? 'Pas de réseau.' : 'Non connecté.' })
  })

  // Déconnexion : dernière synchro, puis on efface les données de ce téléphone
  // (elles restent dans le cloud) pour que personne d'autre ne les voie ici.
  const deconnecter = () => action(async () => {
    if (!window.confirm('Se déconnecter ? Tes données seront effacées de ce téléphone (elles restent dans le cloud).')) return
    const r = await synchroniser().catch(() => ({ ok: false }))
    const restant = await compterEnAttente()
    if ((!r.ok || restant > 0) && !window.confirm(`${restant} modification(s) n'ont pas pu être envoyées au cloud et seront perdues. Continuer ?`)) return
    await annulerNotifRepos().catch(() => {})
    await desactiverPush().catch(() => {})
    await supabase.auth.signOut()
    await effacerDonneesLocales()
    await installerProgrammeDefaut()
    setMsg({ texte: 'Déconnecté. Les données de ce téléphone ont été effacées.' })
  })

  if (user) {
    return (
      <Section titre="Compte et synchro">
        <p className="text-sm text-clair">Connecté : <span className="text-texte">{user.email}</span></p>
        <p className="text-sm text-doux">
          {derniere ? `Dernière synchro : ${new Date(derniere).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}` : 'Pas encore synchronisé'}
          {enAttente ? ` · ${enAttente} modification${enAttente > 1 ? 's' : ''} en attente` : ''}
        </p>
        <Message m={msg} />
        <div className="flex gap-2.5">
          <BoutonSecondaire disabled={occupe} onClick={synchroMaintenant} className="flex-1">Synchroniser</BoutonSecondaire>
          <BoutonSecondaire disabled={occupe} onClick={deconnecter}>Déconnexion</BoutonSecondaire>
        </div>
      </Section>
    )
  }

  return (
    <Section titre="Compte et synchro">
      <p className="text-sm text-clair leading-relaxed">Connecte-toi pour sauvegarder tes séances dans le cloud et les retrouver sur un autre téléphone. Pas de mot de passe : tu reçois un code par email.</p>
      {etape === 'email' ? (
        <>
          <input type="email" inputMode="email" autoComplete="email" maxLength={254} placeholder="ton@email.fr" value={email} onChange={(e) => setEmail(e.target.value)}
            className="h-12 rounded-xl bg-carte2 px-4 text-base outline-none placeholder:text-doux" />
          <Message m={msg} />
          <BoutonPrincipal className="h-12 text-base" disabled={occupe || !email.includes('@')} onClick={envoyerCode}>Recevoir mon code</BoutonPrincipal>
        </>
      ) : (
        <>
          <input inputMode="numeric" autoComplete="one-time-code" maxLength={10} placeholder="Code reçu par email" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 10))}
            className="h-12 rounded-xl bg-carte2 px-4 text-center text-2xl tracking-[0.4em] outline-none placeholder:text-base placeholder:tracking-normal placeholder:text-doux" />
          <Message m={msg} />
          <BoutonPrincipal className="h-12 text-base" disabled={occupe || code.length < 6} onClick={verifier}>Me connecter</BoutonPrincipal>
          <button type="button" className="text-sm text-doux" onClick={() => { setEtape('email'); setCode(''); setMsg(null) }}>Changer d'email</button>
        </>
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

function Sauvegarde() {
  const [msg, setMsg] = useState(null)
  const fichier = useRef(null)

  const exporter = async () => {
    const tables = {}
    for (const t of Object.keys(TABLES_SYNC)) tables[t] = await db.table(t).toArray()
    const nom = `muscu-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`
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
      if (!data || data.app !== 'muscu' || typeof data.tables !== 'object') throw new Error("Ce fichier n'est pas une sauvegarde Muscu.")
      // Chaque ligne est vérifiée (types, tailles, bornes) ; les lignes invalides sont ignorées.
      const propres = {}
      let ok = 0, rejetees = 0
      for (const t of Object.keys(TABLES_SYNC)) {
        const lignes = Array.isArray(data.tables[t]) ? data.tables[t].slice(0, LIGNES_MAX_PAR_TABLE) : []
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
