import { useCallback, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, vivants, lireMeta } from '../lib/db'
import { PROFILS_NUTRITION, profilPourPlanning } from '../lib/nutrition'
import { idRecetteActuel, definirRecettesPerso } from '../lib/recettes'
import { lirePlanningActif } from '../lib/programmeDefaut'
import { Page, Puce, Segments, Toast } from '../components/ui'
import VueReperes from './nutrition/VueReperes'
import VueAliments from './nutrition/VueAliments'
import VueRecettes from './nutrition/VueRecettes'
import VueCourses from './nutrition/VueCourses'
import VueMenu, { useMenu } from './nutrition/VueMenu'

const VUES = ['reperes', 'aliments', 'recettes', 'menu', 'courses']

export default function Nutrition() {
  const planning = useLiveQuery(() => lirePlanningActif(), [])
  const courses = useLiveQuery(async () => vivants(await db.courses.toArray()), [])
  const favoris = useLiveQuery(async () => new Set(vivants(await db.favoris.toArray()).map((f) => idRecetteActuel(f.id))), [])
  // Recettes créées par Kader ou Morgane (partagées) : ajoutées au catalogue de l'appli.
  const lignesPerso = useLiveQuery(async () => vivants(await db.recettesPerso.toArray()), [])
  const moi = useLiveQuery(() => lireMeta('proprietaire'), [])
  const perso = useMemo(() => (lignesPerso ? definirRecettesPerso(lignesPerso) : null), [lignesPerso])
  const [params, setParams] = useSearchParams()
  const [toast, setToast] = useState(null)
  const minuterie = useRef(null)

  const notifier = useCallback((message) => {
    setToast(message)
    clearTimeout(minuterie.current)
    minuterie.current = setTimeout(() => setToast(null), 3500)
  }, [])

  if (planning === undefined || courses === undefined || favoris === undefined || perso == null || moi === undefined) return <Page titre="Nutrition" />

  const profil = PROFILS_NUTRITION[params.get('p')] ?? PROFILS_NUTRITION[profilPourPlanning(planning)]
  const vue = VUES.includes(params.get('vue')) ? params.get('vue') : 'reperes'
  // Change de vue (et passe un filtre ou une recette à ouvrir) sans empiler l'historique.
  const aller = (v, extra = {}) => setParams({ p: profil.id, vue: v, ...extra }, { replace: true })
  const aAcheter = courses.filter((l) => !l.coche).length

  return (
    <Page titre="Nutrition">
      <div className="flex gap-2 mb-3">
        {Object.values(PROFILS_NUTRITION).map((p) => (
          <Puce key={p.id} actif={p.id === profil.id} onClick={() => setParams({ p: p.id, vue }, { replace: true })}>{p.nom}</Puce>
        ))}
      </div>
      <Segments className="mb-5" valeur={vue} onChange={(v) => aller(v)} options={[
        { id: 'reperes', label: 'Repères' },
        { id: 'aliments', label: 'Aliments' },
        { id: 'recettes', label: 'Recettes' },
        { id: 'menu', label: 'Menu' },
        { id: 'courses', label: 'Courses', badge: aAcheter || null },
      ]} />

      {vue === 'reperes' && <VueReperes profil={profil} aller={aller} />}
      {vue === 'aliments' && <VueAliments profil={profil} courses={courses} notifier={notifier} aller={aller} />}
      {vue === 'recettes' && (
        <VueRecettes key={`${profil.id}-${params.get('r') ?? ''}-${params.get('al') ?? ''}`} profil={profil} favoris={favoris}
          notifier={notifier} recetteOuverte={params.get('r')} alimentFiltre={params.get('al')} aller={aller} perso={perso} moi={moi} />
      )}
      {vue === 'menu' && <VueMenu key={profil.id} profil={profil} notifier={notifier} aller={aller} favoris={favoris} />}
      {vue === 'courses' && <VueCourses profil={profil} courses={courses} notifier={notifier} aller={aller} />}

      <Toast message={toast} />
    </Page>
  )
}
