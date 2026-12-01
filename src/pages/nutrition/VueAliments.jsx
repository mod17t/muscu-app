import { useMemo, useState } from 'react'
import { ALIMENTS, CATEGORIES, infosPortion, normaliserTexte, formatPrix } from '../../lib/aliments'
import { recettesPour } from '../../lib/recettes'
import { ajouterArticles, idPourAliment, retirerArticle } from '../../lib/courses'
import { synchroBientot } from '../../lib/sync'
import { jouer } from '../../lib/sons'
import { Puce, Recherche, IcoPlus, IcoCheck, IcoEtoile } from '../../components/ui'

const TRIS = [
  { id: 'categorie', nom: 'Par catégorie' },
  { id: 'protEuro', nom: 'Le plus de protéines pour 1 €' },
  { id: 'prot', nom: 'Le plus de protéines' },
  { id: 'prix', nom: 'Le moins cher' },
]

export default function VueAliments({ profil, courses, notifier, aller }) {
  const [texte, setTexte] = useState('')
  const [filtre, setFiltre] = useState('tout')
  const [tri, setTri] = useState('categorie')

  const top = useMemo(() => new Set(profil.indispensables), [profil])
  const dansListe = new Set(courses.filter((l) => !l.coche).map((l) => l.id))
  const nbRecettes = useMemo(() => {
    const m = new Map()
    for (const r of recettesPour(profil.id)) for (const id of r.alimentIds) m.set(id, (m.get(id) ?? 0) + 1)
    return m
  }, [profil])

  const lignes = useMemo(() => {
    const t = normaliserTexte(texte)
    const liste = ALIMENTS
      .filter((al) => filtre === 'tout' || (filtre === 'top' ? top.has(al.id) : al.cat === filtre))
      .filter((al) => !t || [al.nom, al.atout, ...(al.mots ?? [])].some((x) => normaliserTexte(x).includes(t)))
      .map((al) => ({ al, ...infosPortion(al) }))
    const comparer = {
      prot: (x, y) => y.prot - x.prot,
      prix: (x, y) => x.prix - y.prix,
      protEuro: (x, y) => y.prot / y.prix - x.prot / x.prix,
    }[tri]
    return comparer ? liste.sort(comparer) : liste
  }, [texte, filtre, tri, top])

  const basculer = async (al) => {
    const id = idPourAliment(al.id)
    if (dansListe.has(id)) {
      await retirerArticle(id)
      jouer('retrait')
      notifier(`${al.nom} retiré de ta liste`)
    } else {
      await ajouterArticles([{ al }])
      jouer('ajout')
      notifier(`${al.nom} ajouté à ta liste de courses`)
    }
    synchroBientot()
  }

  const ligne = (x) => (
    <LigneAliment key={x.al.id} {...x} top={top.has(x.al.id)} dansListe={dansListe.has(idPourAliment(x.al.id))}
      nbRecettes={nbRecettes.get(x.al.id) ?? 0} onBasculer={() => basculer(x.al)}
      onRecettes={() => aller('recettes', { al: x.al.id })} />
  )

  return (
    <>
      <Recherche valeur={texte} onChange={setTexte} placeholder={`Chercher parmi ${ALIMENTS.length} aliments`} />
      <div className="flex gap-2 overflow-x-auto -mx-5 px-5 py-3 no-scrollbar">
        <Puce actif={filtre === 'tout'} onClick={() => setFiltre('tout')}>Tout</Puce>
        <Puce actif={filtre === 'top'} onClick={() => setFiltre('top')}>★ Pour {profil.nom}</Puce>
        {CATEGORIES.map((c) => <Puce key={c.id} actif={filtre === c.id} onClick={() => setFiltre(c.id)}>{c.nom}</Puce>)}
      </div>
      <label className="flex items-center justify-between gap-3 mb-3 text-sm">
        <span className="text-doux">{lignes.length} aliment{lignes.length > 1 ? 's' : ''}</span>
        <select value={tri} onChange={(e) => setTri(e.target.value)} aria-label="Trier les aliments"
          className="bg-carte rounded-xl h-10 px-3 text-[13px] font-semibold text-clair outline-none">
          {TRIS.map((t) => <option key={t.id} value={t.id}>{t.nom}</option>)}
        </select>
      </label>
      <p className="text-xs text-doux mb-3">Pour une portion. Prix indicatifs en supermarché (marque distributeur). Touche + pour l’ajouter à tes courses.</p>

      {lignes.length === 0 && <p className="text-sm text-doux py-6 text-center">Aucun aliment ne correspond.</p>}
      {tri === 'categorie'
        ? CATEGORIES.map((c) => {
          const du = lignes.filter((x) => x.al.cat === c.id)
          if (!du.length) return null
          return (
            <section key={c.id} className="mb-5">
              <h2 className="text-[13px] font-semibold text-doux uppercase tracking-wide mb-2">{c.nom}</h2>
              <div className="flex flex-col gap-2">{du.map(ligne)}</div>
            </section>
          )
        })
        : <div className="flex flex-col gap-2 mb-5">{lignes.map(ligne)}</div>}
    </>
  )
}

function LigneAliment({ al, texte, kcal, prot, prix, top, dansListe, nbRecettes, onBasculer, onRecettes }) {
  return (
    <div className="bg-carte rounded-2xl p-3.5 flex gap-3 items-start">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold leading-snug">{al.nom}</span>
          {top && <IcoEtoile plein taille={14} className="text-accent shrink-0" aria-label="Recommandé pour toi" />}
        </div>
        <p className="text-[13px] text-accent-clair leading-snug">{al.atout}</p>
        <p className="text-[12px] text-doux mt-1">
          {texte} · {kcal} kcal · <span className="text-clair font-semibold">{prot.toLocaleString('fr-FR')} g prot.</span> · ≈ {formatPrix(prix)}
        </p>
        {nbRecettes > 0 && (
          <button type="button" onClick={onRecettes} className="mt-1.5 text-[13px] font-semibold text-accent">
            {nbRecettes} recette{nbRecettes > 1 ? 's' : ''} avec cet aliment
          </button>
        )}
      </div>
      <button type="button" onClick={onBasculer} aria-pressed={dansListe}
        aria-label={dansListe ? `Retirer ${al.nom} de la liste` : `Ajouter ${al.nom} à la liste`}
        className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center ${dansListe ? 'bg-ok/15 text-ok' : 'bg-carte2 text-texte'}`}>
        {dansListe ? <IcoCheck taille={20} /> : <IcoPlus taille={20} />}
      </button>
    </div>
  )
}
