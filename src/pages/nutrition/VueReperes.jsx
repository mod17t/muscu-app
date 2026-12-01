import { Carte, IcoDroite } from '../../components/ui'
import { journeeType } from '../../lib/nutrition'

const nf = (n) => n.toLocaleString('fr-FR')

export default function VueReperes({ profil, aller }) {
  const journee = journeeType(profil)
  const total = journee.reduce((t, r) => ({ kcal: t.kcal + r.kcal, prot: t.prot + r.prot }), { kcal: 0, prot: 0 })

  return (
    <>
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

      <h2 className="font-semibold mb-1">Une journée type</h2>
      <p className="text-[13px] text-doux mb-2">Touche un repas pour voir la recette.</p>
      <Carte className="mb-6 py-1">
        {journee.map((r) => (
          <button key={r.repas} type="button" onClick={() => aller('recettes', { r: r.recette.id })}
            className="w-full flex items-center justify-between gap-3 py-3 border-b border-carte2 last:border-0 text-left">
            <span className="min-w-0">
              <span className="block text-[13px] text-doux">{r.repas}</span>
              <span className="block text-sm">{r.menu}</span>
            </span>
            <span className="flex items-center gap-1 shrink-0">
              <span className="text-right text-[13px] text-clair">≈ {nf(r.kcal)} kcal<br />{r.prot} g prot.</span>
              <IcoDroite taille={18} className="text-doux" />
            </span>
          </button>
        ))}
        <div className="flex justify-between py-3 text-sm font-semibold border-t border-carte2">
          <span>Total</span><span>≈ {nf(total.kcal)} kcal · {total.prot} g prot.</span>
        </div>
      </Carte>

      <h2 className="font-semibold mb-2">Bon à savoir</h2>
      <ul className="flex flex-col gap-2 mb-4">
        {profil.bonASavoir.map((b, i) => <li key={i} className="text-sm text-clair leading-relaxed">• {b}</li>)}
      </ul>
      <p className="text-xs text-doux mb-2">Ce sont des repères pour bien démarrer, pas un avis médical. Ajuste selon ta faim, ton énergie et ta progression.</p>
    </>
  )
}
