import { formatQte, formatPrix } from '../../lib/aliments'
import { richeEn, ROLES } from '../../lib/micros'
import { Feuille, IcoCroix, IcoRafraichir, IcoHorloge } from '../../components/ui'

// Nutriments dont une portion couvre au moins 30 % du repère du jour.
export function RicheEn({ rec, profilId, facteur = 1 }) {
  const liste = richeEn((rec.micros ?? []).map((x) => x * facteur), profilId)
  if (!liste.length) return null
  return (
    <div>
      <span className="block text-[13px] text-doux mb-1.5">Riche en (au moins 30 % du repère du jour)</span>
      {Object.entries(ROLES).map(([role, titre]) => {
        const l = liste.filter((n) => n.role === role)
        return l.length ? <p key={role} className="text-[13px] leading-snug"><span className="text-doux">{titre} : </span>{l.map((n) => n.nom).join(', ')}</p> : null
      })}
    </div>
  )
}

const nombre = (n) => Math.round(n).toLocaleString('fr-FR')
const facteurTexte = (f) => (f === 1.5 ? '1 portion et demie' : f === 2 ? '2 portions' : '1 portion')

// Recette d'un repas du menu, en fenêtre : on la lit et on la ferme sans quitter le menu.
// Quantités pour ce repas (une portion × le facteur du menu). Changer la recette
// se fait seulement avec les boutons du bas, jamais en touchant la recette.
export default function FicheRecette({ rec, sousTitre, facteur = 1, profilId, onFermer, onAutreIdee, onChoisir }) {
  if (!rec) return null
  const parPortion = facteur / rec.portions
  return (
    <Feuille ouverte onFermer={onFermer}>
      <div className="flex items-start justify-between gap-3 mb-1">
        <div className="min-w-0">
          <p className="text-[12px] text-doux">{sousTitre}</p>
          <h2 className="font-titre text-xl font-bold leading-tight">{rec.nom}</h2>
        </div>
        <button type="button" onClick={onFermer} aria-label="Fermer la recette"
          className="w-10 h-10 -mr-1 shrink-0 rounded-full bg-carte2 flex items-center justify-center text-clair"><IcoCroix taille={18} /></button>
      </div>
      <p className="flex items-center gap-1 text-[13px] text-doux mb-3">
        <IcoHorloge taille={14} /> {rec.minutes} min · {facteurTexte(facteur)}
        {rec.portions > 1 && <> (la recette en fait {rec.portions})</>}
      </p>
      <div className="flex flex-wrap gap-1.5 mb-4">
        <span className="h-6 px-2 rounded-lg text-[12px] font-semibold leading-6 bg-carte2 text-clair">≈ {nombre(rec.kcal * facteur)} kcal</span>
        <span className="h-6 px-2 rounded-lg text-[12px] font-semibold leading-6 bg-accent/15 text-accent-clair">{nombre(rec.prot * facteur)} g prot.</span>
        <span className="h-6 px-2 rounded-lg text-[12px] font-semibold leading-6 bg-carte2 text-clair">≈ {formatPrix(rec.prix * facteur)}</span>
      </div>

      <div className="flex flex-col gap-4 text-sm">
        <div>
          <span className="block text-[13px] text-doux mb-1.5">Ingrédients pour ce repas</span>
          <ul className="flex flex-col">
            {rec.ingredients.map(({ al, q, u }) => (
              <li key={al.id + u} className="flex justify-between gap-3 py-1.5 border-b border-carte2 last:border-0">
                <span>{al.nom}</span><span className="text-clair shrink-0">{formatQte(Math.round(q * parPortion * 100) / 100, u, al)}</span>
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
          {rec.portions > 1 && <p className="text-[12px] text-doux mt-2">Les étapes sont écrites pour la recette entière ({rec.portions} portions) : garde le reste pour un autre repas.</p>}
        </div>
        <RicheEn rec={rec} profilId={profilId} facteur={facteur} />
      </div>

      <div className="mt-5 pt-4 border-t border-carte2">
        <p className="text-[12px] text-doux mb-2">Envie d’autre chose pour ce repas ?</p>
        <div className="flex gap-2">
          <button type="button" onClick={onAutreIdee} aria-label={`Changer : ${rec.nom}`}
            className="flex-1 h-11 rounded-xl border border-bord text-clair text-sm font-semibold flex items-center justify-center gap-1.5"><IcoRafraichir taille={16} />Une autre idée</button>
          <button type="button" onClick={onChoisir} className="flex-1 h-11 rounded-xl border border-bord text-clair text-sm font-semibold">Choisir moi-même</button>
        </div>
      </div>
      <button type="button" onClick={onFermer} className="w-full h-12 mt-2.5 rounded-xl bg-carte2 font-semibold">Fermer</button>
    </Feuille>
  )
}
