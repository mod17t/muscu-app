import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { PROFILS_NUTRITION, profilPourPlanning } from '../lib/nutrition'
import { lirePlanningActif } from '../lib/programmeDefaut'
import { Page, Carte, Puce, IcoDroite } from '../components/ui'

const nf = (n) => n.toLocaleString('fr-FR')

export default function Nutrition() {
  const planning = useLiveQuery(() => lirePlanningActif(), [])
  const [choix, setChoix] = useState(null)
  if (planning === undefined) return <Page titre="Nutrition" />
  const profil = PROFILS_NUTRITION[choix ?? profilPourPlanning(planning)]

  const total = profil.journee.reduce((t, r) => ({ kcal: t.kcal + r.kcal, prot: t.prot + r.prot }), { kcal: 0, prot: 0 })

  return (
    <Page titre="Nutrition">
      <div className="flex gap-2 mb-4">
        {Object.values(PROFILS_NUTRITION).map((p) => (
          <Puce key={p.id} actif={p.id === profil.id} onClick={() => setChoix(p.id)}>{p.nom}</Puce>
        ))}
      </div>

      <Carte className="mb-4">
        <span className="block text-[13px] text-doux mb-1">Objectif</span>
        <p className="leading-relaxed">{profil.objectif}</p>
      </Carte>

      <h2 className="font-semibold mb-2">Tes repères par jour</h2>
      <div className="flex flex-col gap-2 mb-6">
        {profil.reperes.map((r) => (
          <Carte key={r.libelle} className="py-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm text-doux">{r.libelle}</span>
              <span className="font-titre text-lg font-bold text-right">{r.valeur}</span>
            </div>
            <p className="text-[13px] text-clair mt-1 leading-relaxed">{r.detail}</p>
          </Carte>
        ))}
      </div>

      <h2 className="font-semibold mb-2">Les règles simples</h2>
      <ol className="flex flex-col gap-2 mb-6">
        {profil.regles.map((r, i) => (
          <li key={i} className="flex gap-3 text-sm leading-relaxed">
            <span className="w-6 h-6 shrink-0 rounded-full bg-carte2 text-accent text-xs font-semibold flex items-center justify-center">{i + 1}</span>
            <span className="text-clair">{r}</span>
          </li>
        ))}
      </ol>

      <h2 className="font-semibold mb-2">Une journée type</h2>
      <Carte className="mb-6 py-2">
        {profil.journee.map((r) => (
          <div key={r.repas} className="flex items-start justify-between gap-3 py-2.5 border-b border-carte2 last:border-0">
            <span>
              <span className="block text-[13px] text-doux">{r.repas}</span>
              <span className="block text-sm">{r.menu}</span>
            </span>
            <span className="text-right text-[13px] text-clair shrink-0">≈ {nf(r.kcal)} kcal<br />{r.prot} g prot.</span>
          </div>
        ))}
        <div className="flex justify-between pt-2.5 text-sm font-semibold">
          <span>Total</span><span>≈ {nf(total.kcal)} kcal · {total.prot} g prot.</span>
        </div>
      </Carte>

      <h2 className="font-semibold mb-2">Les meilleurs aliments</h2>
      <div className="flex flex-col gap-2 mb-6">
        {profil.aliments.map((a) => (
          <Carte key={a.groupe} className="py-3">
            <span className="block text-sm font-semibold text-accent-clair">{a.groupe}</span>
            <span className="block text-sm text-clair mt-0.5 leading-relaxed">{a.liste}</span>
          </Carte>
        ))}
      </div>

      <h2 className="font-semibold mb-2">Recettes simples et rapides</h2>
      <div className="flex flex-col gap-2 mb-6">
        {profil.recettes.map((r) => <Recette key={r.nom} recette={r} />)}
      </div>

      <h2 className="font-semibold mb-2">Bon à savoir</h2>
      <ul className="flex flex-col gap-2 mb-4">
        {profil.bonASavoir.map((b, i) => <li key={i} className="text-sm text-clair leading-relaxed">• {b}</li>)}
      </ul>
      <p className="text-xs text-doux mb-2">Ce sont des repères pour bien démarrer, pas un avis médical. Ajuste selon ta faim, ton énergie et ta progression.</p>
    </Page>
  )
}

function Recette({ recette: r }) {
  const [ouvert, setOuvert] = useState(false)
  return (
    <div className={`bg-carte rounded-2xl ${ouvert ? 'ring-2 ring-accent' : ''}`}>
      <button type="button" onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert}
        className="w-full flex items-center justify-between gap-3 p-4 text-left">
        <span>
          <span className="block font-semibold">{r.nom}</span>
          <span className="block text-[13px] text-doux">{r.temps} · ≈ {nf(r.kcal)} kcal · {r.prot} g de protéines</span>
        </span>
        <IcoDroite taille={20} className={`text-doux shrink-0 transition-transform ${ouvert ? 'rotate-90' : ''}`} />
      </button>
      {ouvert && (
        <div className="px-4 pb-4 flex flex-col gap-3 text-sm">
          <div>
            <span className="block text-[13px] text-doux mb-1">Ingrédients</span>
            <ul className="flex flex-col gap-1">{r.ingredients.map((x) => <li key={x}>• {x}</li>)}</ul>
          </div>
          <div>
            <span className="block text-[13px] text-doux mb-1">Préparation</span>
            <ol className="flex flex-col gap-1">{r.etapes.map((x, i) => <li key={i}>{i + 1}. {x}</li>)}</ol>
          </div>
        </div>
      )}
    </div>
  )
}
