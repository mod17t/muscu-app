import { useMemo, useState } from 'react'
import { enregistrer, nouvelId } from '../../lib/db'
import { apercuRecette, MOMENTS } from '../../lib/recettes'
import { alimentParId, chercherAliments, formatPrix } from '../../lib/aliments'
import { noterRecette } from '../../lib/notation'
import { PROFILS_NUTRITION } from '../../lib/nutrition'
import { synchroBientot } from '../../lib/sync'
import { jouer } from '../../lib/sons'
import { Feuille, BoutonPrincipal, Puce, Recherche, IcoCroix, IcoPlus } from '../../components/ui'
import { PanneauNote } from './PanneauNote'

const UNITES = { g: 'g', ml: 'ml', pc: 'pièce(s)', cs: 'c. à soupe', cc: 'c. à café' }
const POUR = [{ id: 'tous', nom: 'Pour tous' }, { id: 'kader', nom: 'Kader' }, { id: 'morgane', nom: 'Morgane' }]

// Création (ou modification) d'une recette. Les ingrédients viennent du catalogue des
// aliments : c'est ce qui permet de calculer calories, protéines, prix… et la note sur 10.
export default function EditeurRecette({ profil, recette = null, onFermer, notifier }) {
  const b = recette?.brute
  const [nom, setNom] = useState(b?.nom ?? '')
  const [moment, setMoment] = useState(b?.moment ?? 'repas')
  const [pour, setPour] = useState(b?.pour ?? 'tous')
  const [portions, setPortions] = useState(b?.portions ?? 1)
  const [minutes, setMinutes] = useState(b?.minutes ?? 15)
  const [ingredients, setIngredients] = useState(b?.ingredients ?? [])
  const [etapes, setEtapes] = useState((b?.etapes ?? []).join('\n'))
  const [recherche, setRecherche] = useState('')

  const resultats = useMemo(() => chercherAliments(recherche, 6).filter((al) => !al.porc), [recherche])
  const apercu = useMemo(() => (ingredients.length ? apercuRecette({ nom, moment, pour, portions, minutes, ingredients }) : null), [nom, moment, pour, portions, minutes, ingredients])
  const valide = nom.trim().length >= 2 && ingredients.length > 0

  const ajouter = (al) => {
    jouer('ajout')
    setIngredients((l) => (l.some(([id]) => id === al.id) ? l : [...l, [al.id, al.portion * portions]]))
    setRecherche('')
  }
  const changerQte = (i, texte) => {
    const q = Math.min(5000, Math.max(0, Number(String(texte).replace(',', '.')) || 0))
    setIngredients((l) => l.map((x, k) => (k === i ? [x[0], q, ...(x[2] ? [x[2]] : [])] : x)))
  }
  const retirer = (i) => { jouer('retrait'); setIngredients((l) => l.filter((_, k) => k !== i)) }

  const sauver = async () => {
    if (!valide) return
    const lignes = etapes.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 15).map((x) => Array.from(x).slice(0, 300).join(''))
    await enregistrer('recettesPerso', {
      id: b?.id ?? nouvelId(), nom: nom.trim(), moment, pour, portions, minutes: Math.max(1, Math.min(600, Math.round(minutes) || 1)),
      ingredients: ingredients.filter(([, q]) => q > 0), etapes: lignes, auteur: b?.auteur ?? profil.nom, auteurId: b?.auteurId ?? null,
    })
    synchroBientot()
    jouer('record')
    notifier(b ? 'Recette modifiée' : 'Recette ajoutée : Kader et Morgane la voient')
    onFermer()
  }

  return (
    <Feuille ouverte onFermer={onFermer} titre={b ? 'Modifier la recette' : 'Nouvelle recette'}>
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-[13px] text-doux">Nom de la recette
          <input value={nom} onChange={(e) => setNom(e.target.value)} maxLength={80} placeholder="Ex. : Bowl thon, riz et avocat"
            className="h-12 rounded-xl bg-carte2 px-4 text-[16px] text-texte outline-none" />
        </label>

        <div>
          <p className="text-[13px] text-doux mb-1.5">Moment</p>
          <div className="flex flex-wrap gap-2">{MOMENTS.map((m) => <Puce key={m.id} actif={moment === m.id} onClick={() => setMoment(m.id)}>{m.nom}</Puce>)}</div>
        </div>
        <div>
          <p className="text-[13px] text-doux mb-1.5">Pour qui</p>
          <div className="flex flex-wrap gap-2">{POUR.map((x) => <Puce key={x.id} actif={pour === x.id} onClick={() => setPour(x.id)}>{x.nom}</Puce>)}</div>
        </div>
        <div className="flex gap-3">
          <label className="flex-1 flex flex-col gap-1.5 text-[13px] text-doux">Portions
            <span className="flex items-center gap-2">
              <button type="button" aria-label="Une portion de moins" onClick={() => setPortions((p) => Math.max(1, p - 1))} className="w-11 h-11 rounded-xl bg-carte2 text-xl">−</button>
              <span className="w-8 text-center text-[17px] font-semibold text-texte tabular-nums" aria-live="polite">{portions}</span>
              <button type="button" aria-label="Une portion de plus" onClick={() => setPortions((p) => Math.min(12, p + 1))} className="w-11 h-11 rounded-xl bg-carte2 text-xl">+</button>
            </span>
          </label>
          <label className="w-28 flex flex-col gap-1.5 text-[13px] text-doux">Temps (min)
            <input type="number" inputMode="numeric" value={minutes} min={1} max={600} onChange={(e) => setMinutes(Number(e.target.value))}
              className="h-11 rounded-xl bg-carte2 px-3 text-[16px] text-texte text-center outline-none" />
          </label>
        </div>

        <div>
          <p className="text-[13px] text-doux mb-1.5">Ingrédients{portions > 1 ? ` (pour ${portions} portions)` : ''}</p>
          {ingredients.length > 0 && (
            <ul className="flex flex-col mb-2 bg-carte rounded-2xl">
              {ingredients.map(([id, q, u], i) => {
                const al = alimentParId(id)
                if (!al) return null
                return (
                  <li key={id} className="flex items-center gap-2 px-3 py-2 border-b border-carte2 last:border-0">
                    <span className="flex-1 min-w-0 text-[15px] leading-snug">{al.nom}</span>
                    <input aria-label={`Quantité : ${al.nom}`} type="number" inputMode="decimal" value={q} min={0} onChange={(e) => changerQte(i, e.target.value)}
                      className="w-[72px] h-10 rounded-lg bg-carte2 px-2 text-center text-[15px] outline-none" />
                    <span className="w-16 text-[12px] text-doux">{UNITES[u ?? al.u]}</span>
                    <button type="button" aria-label={`Retirer ${al.nom}`} onClick={() => retirer(i)} className="w-8 h-8 rounded-full flex items-center justify-center text-doux"><IcoCroix taille={14} /></button>
                  </li>
                )
              })}
            </ul>
          )}
          <Recherche valeur={recherche} onChange={setRecherche} placeholder="Ajouter un ingrédient (poulet, riz…)" />
          {resultats.length > 0 && (
            <div className="flex flex-col gap-1 mt-2">
              {resultats.map((al) => (
                <button key={al.id} type="button" onClick={() => ajouter(al)} className="flex items-center gap-2 h-11 px-3 rounded-xl bg-carte text-left">
                  <IcoPlus taille={16} className="text-accent" /><span className="flex-1">{al.nom}</span>
                </button>
              ))}
            </div>
          )}
          {recherche.length >= 2 && resultats.length === 0 && <p className="text-[13px] text-doux mt-2">Pas dans le catalogue : choisis l’aliment le plus proche.</p>}
        </div>

        <label className="flex flex-col gap-1.5 text-[13px] text-doux">Préparation (une étape par ligne, facultatif)
          <textarea value={etapes} onChange={(e) => setEtapes(e.target.value)} rows={4} maxLength={4000}
            className="rounded-xl bg-carte2 p-3 text-[15px] text-texte outline-none leading-relaxed" />
        </label>

        {apercu && (
          <div className="flex flex-col gap-3">
            <p className="text-[13px] text-doux">Par portion : <b className="text-texte">{apercu.kcal.toLocaleString('fr-FR')} kcal</b> · <b className="text-texte">{apercu.prot} g de protéines</b> · ≈ {formatPrix(apercu.prix)}</p>
            <PanneauNote rec={apercu} profilId={profil.id} />
            {Object.values(PROFILS_NUTRITION).filter((p) => p.id !== profil.id).map((p) => (
              <p key={p.id} className="text-[13px] text-doux">Pour {p.nom} : <b className="text-texte">{noterRecette(apercu, p.id).noteTexte}</b></p>
            ))}
          </div>
        )}

        <BoutonPrincipal onClick={sauver} disabled={!valide}>{b ? 'Enregistrer les modifications' : 'Ajouter la recette'}</BoutonPrincipal>
        {!valide && <p className="text-[12px] text-doux -mt-2 text-center">Il faut un nom et au moins un ingrédient.</p>}
      </div>
    </Feuille>
  )
}
