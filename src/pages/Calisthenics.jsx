import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, vivants } from '../lib/db'
import { demarrerSeancePlan, lireSeanceActive, terminerSeance } from '../lib/seanceActive'
import {
  BRANCHES, PALIERS, PALIER_PAR_ID, SKILLS, CALI_EX, MOBILITE_EX, SEANCES_MOBILITE,
  SEMAINES_REQUISES, SEANCES_PAR_SEMAINE, etatRoute, paliersDe, seanceDuJour, texteObjectif, planTest,
} from '../lib/calisthenics'
import { techniqueDe, lienVideo } from '../lib/techniques'
import { Page, Carte, Feuille, Segments, BoutonPrincipal, BoutonSecondaire, IcoPlay, IcoCheck, IcoVideo, IcoDroite } from '../components/ui'

const EXOS_ROUTE = [...new Set(PALIERS.map((p) => p.ex))]
const NOM_EX = { ...CALI_EX, ...MOBILITE_EX }

const IcoCadenas = ({ taille = 20, className = '' }) => (
  <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
)

export default function Calisthenics() {
  const nav = useNavigate()
  const [vue, setVue] = useState('route')
  const [detail, setDetail] = useState(null)

  const donnees = useLiveQuery(async () => ({
    seances: vivants(await db.seances.toArray()),
    series: vivants(await db.series.where('exerciceId').anyOf(EXOS_ROUTE).toArray()),
    exercices: new Map((await db.exercices.toArray()).map((e) => [e.id, e])),
  }), [])

  const etat = useMemo(() => (donnees ? etatRoute(donnees) : null), [donnees])
  const rotation = donnees ? donnees.seances.filter((s) => s.nomProgramme?.startsWith('Calisthenics')).length : 0
  const plan = useMemo(() => (etat ? seanceDuJour(etat, rotation) : []), [etat, rotation])

  const lancer = async (nom, lignes, options) => {
    if (lireSeanceActive() && !window.confirm('Une séance est déjà en cours. La remplacer ? (elle sera enregistrée)')) return
    if (lireSeanceActive()) await terminerSeance()
    await demarrerSeancePlan(nom, lignes, options)
    nav('/seance')
  }

  return (
    <Page titre="Calisthenics">
      <Segments className="mb-5" valeur={vue} onChange={setVue} options={[
        { id: 'route', label: 'Route' },
        { id: 'mobilite', label: 'Mobilité' },
      ]} />

      {vue === 'route' && etat && (etat.debloque
        ? <Route etat={etat} plan={plan} onDetail={setDetail} onLancer={lancer} />
        : <Verrou etat={etat} />)}

      {vue === 'mobilite' && <Mobilite onLancer={lancer} />}

      <DetailPalier palier={detail} etat={etat} exercices={donnees?.exercices} onFermer={() => setDetail(null)}
        onTest={(pl) => { setDetail(null); lancer(`Calisthenics · Test ${pl.nom}`, planTest(pl)) }} />
    </Page>
  )
}

// ---------- Route verrouillée ----------
function Verrou({ etat }) {
  const faites = Math.min(etat.nbSemaines, SEMAINES_REQUISES)
  const recentes = etat.semaines.slice(-6).reverse()
  return (
    <>
      <Carte className="mb-4">
        <div className="flex items-center gap-3 mb-3">
          <span className="w-11 h-11 rounded-xl bg-carte2 flex items-center justify-center text-accent"><IcoCadenas taille={22} /></span>
          <div>
            <p className="font-titre text-lg font-bold leading-tight">Route verrouillée</p>
            <p className="text-[13px] text-doux">{faites} / {SEMAINES_REQUISES} semaines validées</p>
          </div>
        </div>
        <div className="h-2.5 rounded-full bg-carte2 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={SEMAINES_REQUISES} aria-valuenow={faites} aria-label="Semaines validées">
          <div className="h-full bg-accent rounded-full" style={{ width: `${(faites / SEMAINES_REQUISES) * 100}%` }} />
        </div>
        <p className="text-[14px] text-clair mt-3 leading-snug">
          Une semaine compte quand tu y termines au moins {SEANCES_PAR_SEMAINE} séances. Pas besoin que les semaines se suivent.
        </p>
        <p className="text-[14px] text-clair mt-2 leading-snug">
          À l’ouverture, la route démarre à ton niveau : tes séances déjà faites valident les premiers paliers.
        </p>
      </Carte>

      {recentes.length > 0 && (
        <Carte className="mb-4">
          <p className="text-[13px] text-doux mb-2">Tes dernières semaines</p>
          <ul className="space-y-1.5">
            {recentes.map((s) => (
              <li key={s.lundi} className="flex items-center justify-between text-[14px]">
                <span>Semaine du {new Date(`${s.lundi}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span>
                <span className={s.valide ? 'text-accent font-semibold' : 'text-doux'}>{s.n} séance{s.n > 1 ? 's' : ''}{s.valide ? ' ✓' : ''}</span>
              </li>
            ))}
          </ul>
        </Carte>
      )}

      <h2 className="font-titre text-lg font-bold mb-2">Ce qui t’attend</h2>
      <div className="grid grid-cols-2 gap-2.5">
        {SKILLS.map((s) => (
          <div key={s.id} className="bg-carte rounded-2xl p-3 opacity-70">
            <IcoCadenas taille={16} className="text-doux mb-1" />
            <p className="text-[14px] font-semibold leading-tight">{s.nom}</p>
          </div>
        ))}
      </div>
    </>
  )
}

// ---------- Route ouverte ----------
function Route({ etat, plan, onDetail, onLancer }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-2.5 mb-4">
        <Carte className="!p-3.5"><p className="text-[13px] text-doux">Paliers acquis</p><p className="font-titre text-2xl font-bold">{etat.nbAcquis} <span className="text-base text-doux">/ {PALIERS.length}</span></p></Carte>
        <Carte className="!p-3.5"><p className="text-[13px] text-doux">Skills débloqués</p><p className="font-titre text-2xl font-bold">{etat.nbSkills} <span className="text-base text-doux">/ {SKILLS.length}</span></p></Carte>
      </div>

      {plan.length > 0 && (
        <Carte className="mb-6">
          <p className="font-titre text-lg font-bold">Séance du jour</p>
          <p className="text-[13px] text-doux mb-3">Tes paliers en cours. Atteins l’objectif dans une séance pour passer au suivant.</p>
          <ul className="space-y-2 mb-4">
            {plan.map((l) => {
              const pl = PALIER_PAR_ID.get(l.palier)
              return (
                <li key={l.palier} className="flex items-baseline justify-between gap-3 text-[14px]">
                  <span className="font-semibold">{pl.nom}</span>
                  <span className="text-doux shrink-0">{l.seriesCibles} × {l.repsCibles}</span>
                </li>
              )
            })}
          </ul>
          <BoutonPrincipal onClick={() => onLancer('Calisthenics · Séance du jour', plan)}>
            <IcoPlay taille={20} />Lancer la séance
          </BoutonPrincipal>
        </Carte>
      )}

      {BRANCHES.map((b) => {
        const liste = paliersDe(b.id)
        const acquis = liste.filter((p) => etat.acquis.has(p.id)).length
        return (
          <section key={b.id} className="mb-6" aria-label={`Branche ${b.nom}`}>
            <div className="flex items-baseline justify-between mb-1">
              <h2 className="font-titre text-lg font-bold">{b.nom}</h2>
              <span className="text-[13px] text-doux">{acquis} / {liste.length}</span>
            </div>
            <p className="text-[13px] text-doux mb-2.5">{b.but}</p>
            <ol className="relative pl-1">
              {liste.map((pl, i) => (
                <Palier key={pl.id} pl={pl} statut={etat.statut.get(pl.id)} dernier={i === liste.length - 1} onClick={() => onDetail(pl)} />
              ))}
            </ol>
          </section>
        )
      })}
    </>
  )
}

function Palier({ pl, statut, dernier, onClick }) {
  const pastille = statut === 'acquis' ? 'bg-accent text-[#141414]' : statut === 'en-cours' ? 'border-2 border-accent text-accent bg-carte' : 'bg-carte2 text-doux'
  return (
    <li className="relative flex gap-3 pb-2">
      {!dernier && <span aria-hidden="true" className={`absolute left-[17px] top-9 bottom-0 w-0.5 ${statut === 'acquis' ? 'bg-accent/60' : 'bg-carte2'}`} />}
      <span className={`relative z-[1] w-9 h-9 shrink-0 rounded-full flex items-center justify-center ${pastille}`}>
        {statut === 'acquis' ? <IcoCheck taille={18} /> : statut === 'en-cours' ? <span className="w-2.5 h-2.5 rounded-full bg-accent" /> : <IcoCadenas taille={15} />}
      </span>
      <button type="button" onClick={onClick}
        className={`flex-1 min-w-0 text-left rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 ${statut === 'en-cours' ? 'bg-carte ring-1 ring-accent/50' : 'bg-carte'} ${statut === 'verrouille' ? 'opacity-60' : ''}`}>
        <span className="min-w-0">
          <span className="block font-semibold text-[15px] leading-tight">{pl.nom}{pl.skill ? ' ★' : ''}</span>
          <span className="block text-[13px] text-doux">{texteObjectif(pl)}{statut === 'en-cours' ? ' · en cours' : ''}</span>
        </span>
        <IcoDroite taille={18} className="text-doux shrink-0" />
      </button>
    </li>
  )
}

function DetailPalier({ palier, etat, exercices, onFermer, onTest }) {
  if (!palier || !etat) return null
  const statut = etat.statut.get(palier.id)
  const source = etat.source.get(palier.id)
  const tech = techniqueDe(palier.ex)
  const exo = exercices?.get(palier.ex) ?? { id: palier.ex, nom: NOM_EX[palier.ex]?.[0] ?? palier.nom }
  const manquants = palier.prerequis.filter((id) => !etat.acquis.has(id)).map((id) => PALIER_PAR_ID.get(id))
  return (
    <Feuille ouverte onFermer={onFermer} titre={palier.nom}>
      <p className="text-[14px] text-clair mb-1"><span className="font-semibold text-texte">Objectif : </span>{texteObjectif(palier)} dans la même séance</p>
      <p className="text-[13px] text-doux mb-4">Exercice : {exo.nom}</p>

      {statut === 'acquis' && (
        <p className="text-[14px] text-accent font-semibold mb-4">
          Acquis {source === 'test' ? 'au test' : source === 'seance' ? 'pendant une séance' : 'grâce à un palier plus haut'} ✓
        </p>
      )}
      {statut === 'verrouille' && (
        <p className="text-[14px] text-clair mb-4">
          {manquants.length ? `Débloque d’abord : ${manquants.map((m) => m.nom).join(', ')}.` : 'Valide d’abord le palier précédent de cette branche.'}
        </p>
      )}

      {tech && (
        <ol className="space-y-2 mb-3">
          {tech.etapes.map((e, i) => (
            <li key={i} className="flex gap-2.5 text-[14px] leading-snug">
              <span className="w-6 h-6 shrink-0 rounded-full bg-carte2 text-[12px] font-semibold flex items-center justify-center">{i + 1}</span>{e}
            </li>
          ))}
        </ol>
      )}
      {tech?.erreur && <p className="text-[13px] text-doux mb-4"><span className="font-semibold text-clair">Erreur courante : </span>{tech.erreur}</p>}

      <a href={lienVideo(exo)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-accent text-[14px] font-semibold mb-5">
        <IcoVideo taille={20} />Voir une démo vidéo
      </a>

      {statut === 'en-cours' && (
        <BoutonPrincipal onClick={() => onTest(palier)}><IcoPlay taille={20} />Passer le test</BoutonPrincipal>
      )}
      <BoutonSecondaire className="w-full mt-2.5" onClick={onFermer}>Fermer</BoutonSecondaire>
    </Feuille>
  )
}

// ---------- Mobilité ----------
function Mobilite({ onLancer }) {
  const [ouverte, setOuverte] = useState(null)
  return (
    <>
      <p className="text-[14px] text-clair mb-4 leading-snug">
        Sans matériel, à faire chez toi dans ta chambre. Ces séances ne font partie d’aucun planning.
      </p>
      <div className="space-y-3">
        {SEANCES_MOBILITE.map((s) => (
          <Carte key={s.id}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-titre text-lg font-bold leading-tight">{s.nom}</p>
                <p className="text-[13px] text-doux">Environ {s.minutes} min · {s.plan.length} mouvements</p>
              </div>
              <button type="button" onClick={() => setOuverte(ouverte === s.id ? null : s.id)} aria-expanded={ouverte === s.id}
                className="text-[13px] font-semibold text-accent shrink-0 h-8">{ouverte === s.id ? 'Masquer' : 'Détail'}</button>
            </div>
            <p className="text-[14px] text-clair mt-1.5 leading-snug">{s.but}</p>
            {ouverte === s.id && (
              <ul className="mt-3 space-y-1.5">
                {s.plan.map((l) => (
                  <li key={l.exerciceId} className="flex items-baseline justify-between gap-3 text-[14px]">
                    <span>{NOM_EX[l.exerciceId][0]}</span>
                    <span className="text-doux shrink-0">{l.seriesCibles > 1 ? `${l.seriesCibles} × ` : ''}{l.repsCibles}</span>
                  </li>
                ))}
              </ul>
            )}
            <BoutonSecondaire className="w-full mt-3 flex items-center justify-center gap-2" aria-label={`Commencer : ${s.nom}`}
              onClick={() => onLancer(`Mobilité · ${s.nom}`, s.plan, { sansGuidage: true })}>
              <IcoPlay taille={16} />Commencer
            </BoutonSecondaire>
          </Carte>
        ))}
      </div>
    </>
  )
}
