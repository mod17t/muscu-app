import { noterRecette } from '../../lib/notation'
import { PROFILS_NUTRITION } from '../../lib/nutrition'

const COULEURS = {
  vert: 'bg-ok/15 text-[#8FE3B0]',
  accent: 'bg-accent/15 text-accent-clair',
  jaune: 'bg-[#3A2E10] text-[#FFD66B]',
  rouge: 'bg-[#3A1A1A] text-[#FF8A80]',
}
export const styleNote = (note) => COULEURS[note >= 8 ? 'vert' : note >= 6 ? 'accent' : note >= 4 ? 'jaune' : 'rouge']

// Note sur 10 d'une recette pour un profil, avec le détail des 4 critères.
export function PanneauNote({ rec, profilId }) {
  const n = noterRecette(rec, profilId)
  const nom = PROFILS_NUTRITION[profilId]?.nom ?? ''
  return (
    <section className="rounded-2xl bg-carte2/60 p-4" aria-label={`Note pour ${nom} : ${n.noteTexte}`}>
      <div className="flex items-center gap-3">
        <span className={`h-12 min-w-[64px] px-2 rounded-xl font-titre text-[20px] font-bold flex items-center justify-center ${styleNote(n.note)}`}>{n.noteTexte}</span>
        <span className="min-w-0">
          <span className="block font-semibold leading-snug">{n.verdict}</span>
          <span className="block text-[12px] text-doux">Note pour {nom}{n.portion > 1 ? ` · en portion × ${String(n.portion).replace('.', ',')}` : ''}</span>
        </span>
      </div>
      <ul className="flex flex-col gap-1.5 mt-3">
        {n.details.map((d) => (
          <li key={d.critere} className="flex gap-2 text-[13px] leading-snug">
            <span className="w-11 shrink-0 font-semibold tabular-nums text-clair">{String(d.points).replace('.', ',')}/{String(d.max).replace('.', ',')}</span>
            <span><span className="text-texte">{d.critere}</span> — <span className="text-clair">{d.texte}</span></span>
          </li>
        ))}
      </ul>
    </section>
  )
}
