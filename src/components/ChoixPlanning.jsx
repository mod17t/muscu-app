import { PLANNINGS } from '../lib/programmeDefaut'
import { IcoCheck, Objectif } from './ui'

const GROUPES = [
  { pour: 'kader', titre: 'Pour Kader' },
  { pour: 'morgane', titre: 'Pour Morgane' },
]

// Liste des plannings au choix (premier lancement, ou « Changer » dans Programmes).
export default function ChoixPlanning({ actif, onChoisir }) {
  return (
    <div className="flex flex-col gap-3">
      {GROUPES.map((g) => (
        <section key={g.pour} className="flex flex-col gap-3">
          <h2 className="text-[13px] font-semibold text-doux uppercase tracking-wide mt-1">{g.titre}</h2>
          {Object.values(PLANNINGS).filter((pl) => pl.pour === g.pour).map((pl) => {
        const estActif = pl.id === actif
        return (
          <button key={pl.id} type="button" onClick={() => onChoisir(pl.id)}
            className={`w-full text-left rounded-2xl p-4 flex flex-col gap-1.5 ${estActif ? 'bg-carte ring-2 ring-accent' : 'bg-carte'}`}>
            <span className="flex items-center justify-between gap-2">
              <span className="font-titre text-xl font-bold">{pl.nom}</span>
              {estActif
                ? <span className="flex items-center gap-1 text-xs text-accent-clair bg-[#3A2412] px-2.5 py-1 rounded-full"><IcoCheck taille={14} />Actif</span>
                : pl.recommande && <span className="text-xs text-accent-clair bg-[#3A2412] px-2.5 py-1 rounded-full">Recommandé</span>}
            </span>
            {pl.etiquette && <span className="text-[12px] font-semibold text-accent-clair">{pl.etiquette}</span>}
            <Objectif texte={pl.objectif} className="my-0.5" />
            <span className="text-[13px] text-doux">{pl.jours} séances par semaine · {pl.semaine}</span>
            <span className="text-sm text-clair leading-relaxed">{pl.resume}</span>
          </button>
        )
          })}
        </section>
      ))}
      <p className="text-xs text-doux">Tu peux changer de planning à tout moment dans l'onglet Programmes. Tes séances déjà faites restent dans l'historique.</p>
    </div>
  )
}
