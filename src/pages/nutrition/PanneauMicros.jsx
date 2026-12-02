import { useState } from 'react'
import { ROLES } from '../../lib/micros'
import { IcoBas, IcoHaut } from '../../components/ui'

const chiffre = (v, unite) => {
  const n = v >= 100 ? Math.round(v) : v >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100
  return `${n.toLocaleString('fr-FR')} ${unite}`
}

// Vitamines et minéraux d'un menu : moyenne par jour face au repère, rangés par rôle.
export default function PanneauMicros({ micros }) {
  const [ouvert, setOuvert] = useState(false)
  const atteints = micros.filter((m) => m.atteint).length
  const tous = atteints === micros.length
  return (
    <div className="rounded-2xl bg-carte2/60">
      <button type="button" onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left">
        <span>
          <span className="block text-sm font-semibold">Vitamines et minéraux</span>
          <span className={`block text-[13px] ${tous ? 'text-[#8FE3B0]' : 'text-[#FFD66B]'}`}>
            {tous ? `Les ${micros.length} repères sont atteints` : `${atteints} / ${micros.length} repères atteints`} (moyenne par jour)
          </span>
        </span>
        {ouvert ? <IcoHaut taille={18} className="text-doux" /> : <IcoBas taille={18} className="text-doux" />}
      </button>
      {ouvert && (
        <div className="px-4 pb-4 flex flex-col gap-4">
          {Object.entries(ROLES).map(([role, titre]) => (
            <section key={role} aria-label={titre}>
              <h3 className="text-[13px] font-semibold text-doux mb-2">{titre}</h3>
              <ul className="flex flex-col gap-2.5">
                {micros.filter((m) => m.role === role).map((m) => (
                  <li key={m.id}>
                    <div className="flex items-baseline justify-between gap-2 text-[14px]">
                      <span className="font-semibold">{m.nom}</span>
                      <span className={m.atteint ? 'text-clair' : 'text-[#FFD66B]'}>
                        {chiffre(m.moyenne, m.unite)} / {chiffre(m.cible, m.unite)}
                      </span>
                    </div>
                    <div className="h-1.5 mt-1 rounded-full bg-carte overflow-hidden" role="progressbar" aria-label={m.nom}
                      aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round(m.part * 100))}>
                      <div className={`h-full rounded-full ${m.atteint ? 'bg-ok' : 'bg-[#FFD66B]'}`} style={{ width: `${Math.min(100, m.part * 100)}%` }} />
                    </div>
                    <p className="text-[12px] text-doux mt-1 leading-snug">
                      {m.utile}
                      {m.assiette < m.cible && ` · l’assiette vise ${chiffre(m.assiette, m.unite)}, le reste vient du soleil. En hiver, demande conseil à un médecin ou un pharmacien.`}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <p className="text-[12px] text-doux leading-snug">Valeurs indicatives (tables Ciqual) et repères ANSES pour adultes. Le menu les vise en moyenne sur la semaine.</p>
        </div>
      )}
    </div>
  )
}
