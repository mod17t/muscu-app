import { useEffect, useMemo, useState } from 'react'
import { recettesPour, filtrerRecettes, alimentsDesRecettes, MOMENTS, TRIS, estPetitBudget, PRIX_PETIT_BUDGET } from '../../lib/recettes'
import { alimentParId, formatQte, formatPrix, normaliserTexte } from '../../lib/aliments'
import { ajouterRecette, basculerFavori } from '../../lib/courses'
import { synchroBientot } from '../../lib/sync'
import { jouer } from '../../lib/sons'
import { Puce, Recherche, Feuille, BoutonSecondaire, IcoDroite, IcoEtoile, IcoHorloge, IcoPanier, IcoMenu, IcoPlus } from '../../components/ui'
import { supprimer } from '../../lib/db'
import { noterRecette } from '../../lib/notation'
import { PROFILS_NUTRITION } from '../../lib/nutrition'
import EditeurRecette from './EditeurRecette'
import { PanneauNote, styleNote } from './PanneauNote'
import { richeEn, ROLES } from '../../lib/micros'

// Une recette « riche en vitamines » couvre au moins 30 % du repère du jour pour 3 nutriments.
const RICHE_MIN = 3

function RicheEn({ rec, profilId }) {
  const liste = richeEn(rec.micros ?? [], profilId)
  if (!liste.length) return null
  return (
    <div>
      <span className="block text-[13px] text-doux mb-1.5">Riche en (une portion, au moins 30 % du repère du jour)</span>
      {Object.entries(ROLES).map(([role, titre]) => {
        const l = liste.filter((n) => n.role === role)
        return l.length ? <p key={role} className="text-[13px] leading-snug"><span className="text-doux">{titre} : </span>{l.map((n) => n.nom).join(', ')}</p> : null
      })}
    </div>
  )
}

const MOMENT_NOM = Object.fromEntries(MOMENTS.map((m) => [m.id, m.nom]))

export default function VueRecettes({ profil, favoris, notifier, recetteOuverte, alimentFiltre, aller, perso = [], moi = null }) {
  const base = useMemo(() => recettesPour(profil.id), [profil, perso]) // eslint-disable-line react-hooks/exhaustive-deps
  const [editeur, setEditeur] = useState(null) // { recette } : création (null) ou modification
  const [aSupprimer, setASupprimer] = useState(null)
  const [nosRecettes, setNosRecettes] = useState(false)
  const [vitamines, setVitamines] = useState(false)
  const peutModifier = (rec) => rec.perso && (!rec.auteurId || rec.auteurId === moi)
  const [texte, setTexte] = useState('')
  const [moment, setMoment] = useState(null)
  const [aliments, setAliments] = useState(() => (alimentFiltre && alimentParId(alimentFiltre) ? [alimentFiltre] : []))
  const [seulementFavoris, setSeulementFavoris] = useState(false)
  const [petitBudget, setPetitBudget] = useState(false)
  const [tri, setTri] = useState('')
  const [ouvert, setOuvert] = useState(recetteOuverte)

  // Recette demandée depuis la journée type : on l'amène à l'écran.
  useEffect(() => {
    if (recetteOuverte) document.getElementById(`recette-${recetteOuverte}`)?.scrollIntoView({ block: 'start' })
  }, [recetteOuverte])

  const base2 = vitamines ? base.filter((x) => richeEn(x.micros ?? [], profil.id).length >= RICHE_MIN) : base
  const liste = filtrerRecettes(nosRecettes ? base2.filter((x) => x.perso) : base2, { moment, aliments, favoris: seulementFavoris ? favoris : null, petitBudget, texte, tri }, normaliserTexte)
  const puces = useMemo(() => alimentsDesRecettes(base).slice(0, 24).map((x) => x.al), [base])
  const pucesTriees = [...aliments.map(alimentParId), ...puces.filter((al) => !aliments.includes(al.id))]
  const nbFiltres = (moment ? 1 : 0) + aliments.length + (seulementFavoris ? 1 : 0) + (petitBudget ? 1 : 0) + (texte ? 1 : 0) + (nosRecettes ? 1 : 0) + (vitamines ? 1 : 0)
  const nbPerso = base.filter((x) => x.perso).length
  const nbFavoris = base.filter((x) => favoris.has(x.id)).length

  const effacer = () => { setTexte(''); setMoment(null); setAliments([]); setSeulementFavoris(false); setPetitBudget(false); setNosRecettes(false); setVitamines(false) }
  const basculerAliment = (id) => setAliments((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]))

  const versCourses = async (rec) => {
    const { ajoutes, placard } = await ajouterRecette(rec)
    jouer('ajout')
    synchroBientot()
    notifier(`${ajoutes} ingrédient${ajoutes > 1 ? 's' : ''} ajouté${ajoutes > 1 ? 's' : ''} à ta liste${placard.length ? `. Vérifie tes placards : ${placard.join(', ').toLowerCase()}.` : '.'}`)
  }
  const favori = async (id) => {
    if (!favoris.has(id)) jouer('favori')
    await basculerFavori(id)
    synchroBientot()
  }

  return (
    <>
      {aller && (
        <button type="button" onClick={() => aller('menu')}
          className="w-full mb-3 flex items-center gap-3 rounded-2xl bg-carte px-4 py-3 text-left border border-accent/30">
          <IcoMenu taille={22} className="text-accent shrink-0" />
          <span className="flex-1 min-w-0">
            <span className="block font-semibold">Mon menu de la semaine</span>
            <span className="block text-[13px] text-doux">L’appli le compose pour {profil.nom}, puis la liste de courses se fait seule.</span>
          </span>
        </button>
      )}
      <button type="button" onClick={() => setEditeur({ recette: null })}
        className="w-full mb-3 h-12 rounded-2xl bg-carte flex items-center justify-center gap-2 font-semibold">
        <IcoPlus taille={18} className="text-accent" />Créer une recette
      </button>
      <Recherche valeur={texte} onChange={setTexte} placeholder="Chercher une recette ou un ingrédient" />

      <div className="flex gap-2 overflow-x-auto -mx-5 px-5 pt-3 no-scrollbar">
        <Puce actif={!moment} onClick={() => setMoment(null)}>Toutes</Puce>
        {MOMENTS.map((m) => <Puce key={m.id} actif={moment === m.id} onClick={() => setMoment(moment === m.id ? null : m.id)}>{m.nom}</Puce>)}
        <Puce actif={seulementFavoris} onClick={() => setSeulementFavoris(!seulementFavoris)}>★ Favoris{nbFavoris ? ` (${nbFavoris})` : ''}</Puce>
        <Puce actif={petitBudget} onClick={() => setPetitBudget(!petitBudget)}>Petit budget</Puce>
        <Puce actif={vitamines} onClick={() => setVitamines(!vitamines)}>Riches en vitamines</Puce>
        {nbPerso > 0 && <Puce actif={nosRecettes} onClick={() => setNosRecettes(!nosRecettes)}>Nos recettes ({nbPerso})</Puce>}
      </div>

      <p className="text-[13px] text-doux mt-4 mb-2">Filtrer par aliment</p>
      <div className="flex gap-2 overflow-x-auto -mx-5 px-5 pb-1 no-scrollbar">
        {pucesTriees.map((al) => (
          <Puce key={al.id} actif={aliments.includes(al.id)} onClick={() => basculerAliment(al.id)}>{al.nom}</Puce>
        ))}
      </div>

      <div className="flex items-center justify-between gap-3 mt-4 mb-3 text-sm">
        <span className="text-doux">
          {liste.length} recette{liste.length > 1 ? 's' : ''}
          {nbFiltres > 0 && <button type="button" onClick={effacer} className="ml-2 font-semibold text-accent">Effacer les filtres</button>}
        </span>
        <select value={tri} onChange={(e) => setTri(e.target.value)} aria-label="Trier les recettes"
          className="bg-carte rounded-xl h-10 px-3 text-[13px] font-semibold text-clair outline-none">
          <option value="">Suggestions</option>
          {TRIS.map((t) => <option key={t.id} value={t.id}>{t.nom}</option>)}
        </select>
      </div>

      {liste.length === 0 && (
        <p className="text-sm text-doux py-8 text-center">
          {seulementFavoris && !nbFavoris ? 'Pas encore de favori : touche l’étoile d’une recette pour la garder ici.' : 'Aucune recette ne correspond à ces filtres.'}
        </p>
      )}
      <div className="flex flex-col gap-2 mb-4">
        {liste.map((rec) => (
          <CarteRecette key={rec.id} rec={rec} profilId={profil.id} ouvert={ouvert === rec.id} favori={favoris.has(rec.id)}
            onOuvrir={() => setOuvert(ouvert === rec.id ? null : rec.id)} onFavori={() => favori(rec.id)} onCourses={() => versCourses(rec)}
            onModifier={peutModifier(rec) ? () => setEditeur({ recette: rec }) : null}
            onSupprimer={peutModifier(rec) ? () => setASupprimer(rec) : null} />
        ))}
      </div>
      <p className="text-xs text-doux mb-2">Calories, protéines et prix par portion, calculés à partir des ingrédients. « Petit budget » = {PRIX_PETIT_BUDGET} € ou moins par portion (prix indicatifs). La note sur 10 dit si la recette convient à l’objectif de {profil.nom}.</p>

      {editeur && <EditeurRecette profil={profil} recette={editeur.recette} notifier={notifier} onFermer={() => setEditeur(null)} />}
      <Feuille ouverte={Boolean(aSupprimer)} onFermer={() => setASupprimer(null)} titre="Supprimer la recette ?">
        <p className="text-sm text-clair mb-5">« {aSupprimer?.nom} » sera retirée pour Kader et pour Morgane.</p>
        <div className="flex gap-2">
          <BoutonSecondaire className="flex-1" onClick={() => setASupprimer(null)}>Annuler</BoutonSecondaire>
          <button type="button" className="flex-1 h-11 rounded-xl bg-[#E5484D] text-white text-sm font-semibold"
            onClick={async () => { await supprimer('recettesPerso', aSupprimer.id); synchroBientot(); setASupprimer(null); notifier('Recette supprimée') }}>
            Supprimer
          </button>
        </div>
      </Feuille>
    </>
  )
}

function CarteRecette({ rec, profilId, ouvert, favori, onOuvrir, onFavori, onCourses, onModifier, onSupprimer }) {
  const note = noterRecette(rec, profilId)
  return (
    <div id={`recette-${rec.id}`} className={`bg-carte rounded-2xl scroll-mt-4 ${ouvert ? 'ring-2 ring-accent' : ''}`}>
      <div className="flex items-start">
        <button type="button" onClick={onOuvrir} aria-expanded={ouvert} className="flex-1 min-w-0 flex items-center gap-2 p-4 pr-1 text-left">
          <span className="flex-1 min-w-0">
            <span className="block font-semibold leading-snug">{rec.nom}</span>
            {rec.perso && <span className="block text-[12px] text-accent-clair mt-0.5">Recette de {rec.auteur ?? 'la maison'}</span>}
            <span className="flex items-center gap-1 text-[13px] text-doux mt-1">
              <IcoHorloge taille={14} /> {rec.tempsTxt ?? `${rec.minutes} min`} · {MOMENT_NOM[rec.moment]}
            </span>
            <span className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className={`h-6 px-2 rounded-lg text-[12px] font-bold leading-6 ${styleNote(note.note)}`} aria-label={`Note ${note.noteTexte}`}>{note.noteTexte}</span>
              <Etiquette>≈ {rec.kcal.toLocaleString('fr-FR')} kcal</Etiquette>
              <Etiquette fort>{rec.prot} g prot.</Etiquette>
              <Etiquette>≈ {formatPrix(rec.prix)}</Etiquette>
              {estPetitBudget(rec) && <Etiquette vert>Petit budget</Etiquette>}
            </span>
          </span>
          <IcoDroite taille={20} className={`text-doux shrink-0 transition-transform ${ouvert ? 'rotate-90' : ''}`} />
        </button>
        <button type="button" onClick={onFavori} aria-pressed={favori} aria-label={favori ? `Retirer ${rec.nom} des favoris` : `Ajouter ${rec.nom} aux favoris`}
          className={`w-12 h-14 shrink-0 flex items-center justify-center ${favori ? 'text-accent' : 'text-doux'}`}>
          <IcoEtoile plein={favori} taille={22} className={favori ? 'anim-pop' : ''} />
        </button>
      </div>
      {ouvert && (
        <div className="px-4 pb-4 flex flex-col gap-4 text-sm">
          {rec.portions > 1 && <p className="text-[13px] text-accent-clair">Pour {rec.portions} portions : les chiffres ci-dessus sont pour une portion.</p>}
          <PanneauNote rec={rec} profilId={profilId} />
          <RicheEn rec={rec} profilId={profilId} />
          {Object.values(PROFILS_NUTRITION).filter((p) => p.id !== profilId).map((p) => (
            <p key={p.id} className="text-[13px] text-doux -mt-2">Pour {p.nom} : <b className="text-texte">{noterRecette(rec, p.id).noteTexte}</b></p>
          ))}
          <div>
            <span className="block text-[13px] text-doux mb-1.5">Ingrédients</span>
            <ul className="flex flex-col">
              {rec.ingredients.map(({ al, q, u }) => (
                <li key={al.id + u} className="flex justify-between gap-3 py-1.5 border-b border-carte2 last:border-0">
                  <span>{al.nom}</span><span className="text-clair shrink-0">{formatQte(q, u, al)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <span className="block text-[13px] text-doux mb-1.5">Préparation</span>
            <ol className="flex flex-col gap-2">
              {rec.etapes.length === 0 && <li className="text-doux">Pas d’étapes écrites.</li>}
              {rec.etapes.map((x, i) => (
                <li key={i} className="flex gap-2.5 leading-relaxed">
                  <span className="w-5 h-5 mt-0.5 shrink-0 rounded-full bg-carte2 text-accent text-[11px] font-semibold flex items-center justify-center">{i + 1}</span>
                  <span>{x}</span>
                </li>
              ))}
            </ol>
          </div>
          <button type="button" onClick={onCourses} className="h-12 rounded-xl bg-carte2 font-semibold flex items-center justify-center gap-2">
            <IcoPanier taille={20} /> Ajouter à ma liste de courses
          </button>
          {onModifier && (
            <div className="flex gap-2">
              <BoutonSecondaire className="flex-1" onClick={onModifier}>Modifier</BoutonSecondaire>
              <BoutonSecondaire className="flex-1 text-[#FF8A80]" onClick={onSupprimer}>Supprimer</BoutonSecondaire>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function Etiquette({ children, fort, vert }) {
  return (
    <span className={`h-6 px-2 rounded-lg text-[12px] font-semibold leading-6 ${vert ? 'bg-ok/15 text-ok' : fort ? 'bg-accent/15 text-accent-clair' : 'bg-carte2 text-clair'}`}>
      {children}
    </span>
  )
}
