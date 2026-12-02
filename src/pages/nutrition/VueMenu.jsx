import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, enregistrer, supprimer, dateDuJour } from '../../lib/db'
import { recetteParId, recettesPour } from '../../lib/recettes'
import { alimentParId, formatQte, formatPrix, normaliserTexte } from '../../lib/aliments'
import {
  CRENEAUX, CIBLES, JOURS_POSSIBLES, BUDGET_SEMAINE, budgetPour, genererMenu, changerRecette, poserRecette, menuVide,
  totalJour, resumeMenu, microsDuMenu, articlesDuMenu, dateDuJourMenu, portionDe, nouvelleGraine, momentsSansFavori,
} from '../../lib/menus'
import { ajouterArticles } from '../../lib/courses'
import PanneauMicros from './PanneauMicros'
import FicheRecette from './FicheRecette'
import { synchroBientot } from '../../lib/sync'
import { jouer } from '../../lib/sons'
import { dateLisible } from '../../lib/stats'
import { Carte, BoutonPrincipal, BoutonSecondaire, Puce, Feuille, Recherche, IcoPanier, IcoPlus, IcoRafraichir, IcoCroix, IcoDroite } from '../../components/ui'

const nombre = (n) => n.toLocaleString('fr-FR')
const portionTexte = (f) => (f === 1.5 ? '× 1,5' : f === 2 ? '× 2' : '')

// Ajoute les courses d'un menu à la liste (utilisé aussi depuis l'onglet Courses).
export async function coursesDuMenu(menu) {
  const { articles, placard } = articlesDuMenu(menu)
  const ajoutes = await ajouterArticles(articles)
  synchroBientot()
  return { ajoutes, placard }
}

export function useMenu(profilId) {
  return useLiveQuery(async () => {
    const m = await db.menus.get(profilId)
    return m && !m.deleted ? m : null
  }, [profilId])
}

const NOM_MOMENT = { matin: 'petit-déj', repas: 'repas', collation: 'collation' }

export default function VueMenu({ profil, notifier, aller, favoris = new Set() }) {
  const menu = useMenu(profil.id)
  const [nbJours, setNbJours] = useState(7)
  const [depuisFavoris, setDepuisFavoris] = useState(false)
  const [remplacer, setRemplacer] = useState(false)
  const [choix, setChoix] = useState(null) // { d, creneau } : liste pour choisir une recette
  const [fiche, setFiche] = useState(null) // { d, creneau } : recette ouverte en fenêtre

  if (menu === undefined) return null
  const sauver = async (m) => { await enregistrer('menus', m); synchroBientot() }
  const cible = CIBLES[profil.id]

  const generer = async () => {
    jouer('ajout')
    setRemplacer(false)
    const seulement = depuisFavoris ? favoris : null
    await sauver(genererMenu({ profilId: profil.id, nbJours, graine: nouvelleGraine(), precedent: menu, debut: dateDuJour(), seulement }))
    if (seulement) {
      const manquants = momentsSansFavori(profil.id, seulement)
      if (manquants.length) notifier(`Pas encore de favori pour : ${manquants.map((m) => NOM_MOMENT[m]).join(', ')}. L’appli a complété avec ses recettes.`)
    }
  }
  const aLaMain = async () => {
    jouer('clic')
    await sauver(menuVide({ profilId: profil.id, nbJours, debut: dateDuJour() }))
  }
  const courses = async () => {
    const { ajoutes, placard } = await coursesDuMenu(menu)
    jouer('ajout')
    notifier(`${ajoutes} article${ajoutes > 1 ? 's' : ''} du menu ajouté${ajoutes > 1 ? 's' : ''}${placard.length ? `. Vérifie tes placards : ${placard.slice(0, 4).join(', ').toLowerCase()}…` : ''}`)
    aller('courses')
  }

  if (!menu) {
    return (
      <Carte className="flex flex-col gap-3">
        <h2 className="font-titre text-xl font-bold">Ton menu de la semaine</h2>
        <p className="text-sm text-clair leading-relaxed">
          L’appli compose un menu pour {profil.nom} : 4 repas par jour, au moins {nombre(cible.kcal)} kcal et {cible.prot} g de protéines chaque jour,
          pour {BUDGET_SEMAINE} € de courses maximum la semaine, avec les vitamines et minéraux du jour (fer, magnésium, B12, zinc, oméga-3…). Un menu différent à chaque fois. Tu changes ce que tu veux, puis ta liste de courses se remplit en un appui.
        </p>
        <Options nbJours={nbJours} setNbJours={setNbJours} depuisFavoris={depuisFavoris} setDepuisFavoris={setDepuisFavoris} nbFavoris={favoris.size} />
        <BoutonPrincipal onClick={generer}>Créer mon menu</BoutonPrincipal>
        <button type="button" onClick={aLaMain} className="h-11 text-[15px] font-semibold text-clair">Le faire moi-même</button>
      </Carte>
    )
  }

  const resume = resumeMenu(menu)
  return (
    <>
      <Carte className="flex flex-col gap-3">
        <div>
          <h2 className="font-titre text-xl font-bold">Menu de {profil.nom} · {menu.jours.length} jours</h2>
          <p className="text-[13px] text-doux mt-1">
            {resume.repas ? <>≈ {nombre(resume.kcal)} kcal et {resume.prot} g de protéines par jour en moyenne</> : 'Choisis tes recettes jour par jour.'}
          </p>
        </div>
        {resume.repas > 0 && (
          <div className={`rounded-2xl px-4 py-3 text-sm ${resume.dansLeBudget ? 'bg-ok/10 text-[#8FE3B0]' : 'bg-[#3A2E10] text-[#FFD66B]'}`}>
            <span className="font-semibold">Courses ≈ {formatPrix(resume.prix)}</span> · budget {formatPrix(resume.budget)}
            {!resume.dansLeBudget && <span className="block text-[13px] mt-0.5">Au-dessus du budget : touche ↻ sur un plat cher, ou compose un nouveau menu.</span>}
          </div>
        )}
        {resume.repas > 0 && <PanneauMicros micros={microsDuMenu(menu)} />}
        <BoutonPrincipal onClick={courses} disabled={!resume.repas}><IcoPanier taille={20} />Faire ma liste de courses</BoutonPrincipal>
        <div className="flex gap-2">
          <BoutonSecondaire className="flex-1 h-12 flex items-center justify-center gap-1.5" onClick={() => setRemplacer(true)}><IcoRafraichir taille={18} />Nouveau menu</BoutonSecondaire>
          <BoutonSecondaire className="h-12 px-4" onClick={async () => { await supprimer('menus', profil.id); synchroBientot() }}>Effacer</BoutonSecondaire>
        </div>
      </Carte>

      <div className="flex flex-col gap-3 mt-3 mb-4">
        {menu.jours.map((jour, d) => {
          const t = totalJour(jour)
          return (
            <Carte key={d} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between gap-2 mb-1">
                <h3 className="font-semibold">{dateLisible(dateDuJourMenu(menu.debut, d), true)}</h3>
                {t.kcal > 0 && <span className="text-[12px] text-doux tabular-nums">{nombre(t.kcal)} kcal · {t.prot} g prot.</span>}
              </div>
              {CRENEAUX.map((c) => {
                const r = recetteParId(jour[c.id])
                const f = portionDe(jour, c.id)
                return (
                  <div key={c.id} className="flex items-center gap-2 py-1.5 border-t border-carte2 first-of-type:border-0">
                    <span className="w-[74px] shrink-0 text-[12px] text-doux">{c.nom}</span>
                    {/* Toucher un repas ouvre sa recette ; on ne la change que depuis la fenêtre. */}
                    <button type="button" onClick={() => (r ? setFiche({ d, creneau: c }) : setChoix({ d, creneau: c }))}
                      aria-label={`${c.nom} du ${dateLisible(dateDuJourMenu(menu.debut, d), true)} : ${r ? `voir ${r.nom}` : 'choisir'}`}
                      className="flex-1 min-w-0 min-h-9 flex items-center justify-between gap-2 text-left text-[14px] leading-snug">
                      {r ? <span>{r.nom}{f > 1 && <span className="ml-1.5 text-[12px] font-semibold text-accent-clair">{portionTexte(f)}</span>}</span> : <span className="text-accent font-semibold flex items-center gap-1"><IcoPlus taille={14} />Choisir</span>}
                      {r && <IcoDroite taille={16} className="text-doux shrink-0" />}
                    </button>
                  </div>
                )
              })}
              {jour.extras?.length > 0 && (
                <p className="text-[12px] text-doux pt-1.5 border-t border-carte2">
                  En plus : {jour.extras.map(([id, q]) => { const al = alimentParId(id); return !al ? '' : al.u === 'pc' && al.pc ? formatQte(q, al.u, al) : `${al.nom.toLowerCase()} (${formatQte(q, al.u, al)})` }).filter(Boolean).join(', ')}
                </p>
              )}
            </Carte>
          )
        })}
      </div>
      <p className="text-xs text-doux mb-2">« × 1,5 » : une portion et demie, pour atteindre tes apports. Touche un repas pour voir sa recette ; dedans, « Une autre idée » ou « Choisir moi-même » pour le changer. Prix indicatifs (marques distributeur), hors produits de placard.</p>

      <Feuille ouverte={remplacer} onFermer={() => setRemplacer(false)} titre="Nouveau menu">
        <p className="text-sm text-clair mb-3">Ton menu actuel sera remplacé par un nouveau, différent.</p>
        <Options nbJours={nbJours} setNbJours={setNbJours} depuisFavoris={depuisFavoris} setDepuisFavoris={setDepuisFavoris} nbFavoris={favoris.size} />
        <div className="flex flex-col gap-2 mt-4">
          <BoutonPrincipal onClick={generer}>Composer un nouveau menu</BoutonPrincipal>
          <BoutonSecondaire className="h-12" onClick={async () => { setRemplacer(false); await aLaMain() }}>Repartir d’un menu vide</BoutonSecondaire>
        </div>
      </Feuille>

      {fiche && (() => {
        const id = menu.jours[fiche.d]?.[fiche.creneau.id]
        return (
          <FicheRecette rec={recetteParId(id)} profilId={profil.id} facteur={portionDe(menu.jours[fiche.d], fiche.creneau.id)}
            sousTitre={`${fiche.creneau.nom} · ${dateLisible(dateDuJourMenu(menu.debut, fiche.d), true)}`}
            onFermer={() => setFiche(null)}
            onAutreIdee={() => { jouer('clic'); sauver(changerRecette(menu, fiche.d, fiche.creneau.id, undefined, depuisFavoris ? favoris : null)) }}
            onChoisir={() => { setChoix(fiche); setFiche(null) }} />
        )
      })()}

      {choix && (
        <ChoixRecette profil={profil} creneau={choix.creneau} actuelle={menu.jours[choix.d]?.[choix.creneau.id]}
          titre={`${choix.creneau.nom} · ${dateLisible(dateDuJourMenu(menu.debut, choix.d), true)}`}
          onFermer={() => setChoix(null)}
          onChoisir={async (id) => { jouer('clic'); setChoix(null); await sauver(poserRecette(menu, choix.d, choix.creneau.id, id)) }} />
      )}
    </>
  )
}

function Options({ nbJours, setNbJours, depuisFavoris, setDepuisFavoris, nbFavoris }) {
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {JOURS_POSSIBLES.map((n) => <Puce key={n} actif={nbJours === n} onClick={() => setNbJours(n)}>{n} jours</Puce>)}
        <Puce actif={depuisFavoris} onClick={() => setDepuisFavoris(!depuisFavoris)}>★ Seulement mes favoris{nbFavoris ? ` (${nbFavoris})` : ''}</Puce>
      </div>
      {depuisFavoris && !nbFavoris && <p className="text-[12px] text-[#FFD66B] mt-2">Tu n’as pas encore de favori : touche l’étoile d’une recette dans l’onglet Recettes.</p>}
      <p className="text-[12px] text-doux mt-2">Budget courses : {formatPrix(budgetPour(nbJours))} maximum pour {nbJours} jours.</p>
    </div>
  )
}

function ChoixRecette({ profil, creneau, actuelle, titre, onFermer, onChoisir }) {
  const [texte, setTexte] = useState('')
  const liste = useMemo(() => recettesPour(profil.id).filter((r) => r.moment === creneau.moment).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')), [profil, creneau])
  const t = normaliserTexte(texte)
  const filtrees = t ? liste.filter((r) => normaliserTexte(r.nom).includes(t)) : liste
  return (
    <Feuille ouverte onFermer={onFermer} titre={titre}>
      <Recherche valeur={texte} onChange={setTexte} placeholder="Chercher une recette" />
      {actuelle && (
        <div className="flex gap-2 mt-3">
          <BoutonSecondaire className="flex-1 h-11 flex items-center justify-center gap-1.5" onClick={() => onChoisir(null)}><IcoCroix taille={14} />Retirer ce repas</BoutonSecondaire>
        </div>
      )}
      <div className="flex flex-col gap-2 mt-3">
        {filtrees.map((r) => (
          <button key={r.id} type="button" onClick={() => onChoisir(r.id)}
            className={`text-left rounded-2xl px-4 py-3 ${r.id === actuelle ? 'ring-2 ring-accent bg-accent/10' : 'bg-carte'}`}>
            <span className="block font-semibold leading-snug">{r.nom}</span>
            <span className="block text-[12px] text-doux mt-0.5">{nombre(r.kcal)} kcal · {r.prot} g prot. · {formatPrix(r.prix)} · {r.minutes} min</span>
          </button>
        ))}
        {filtrees.length === 0 && <p className="text-sm text-doux text-center py-6">Aucune recette trouvée.</p>}
      </div>
    </Feuille>
  )
}
