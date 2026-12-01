import { useMenu, coursesDuMenu } from './VueMenu'
import { useState } from 'react'
import { chercherAliments, formatPrix } from '../../lib/aliments'
import {
  ajouterSaisie, ajouterArticles, ajouterBasiques, analyserSaisie, basculerCoche, retirerArticle,
  retirerCoches, viderListe, grouperListe, quantiteLigne, texteListe, coutEstime,
} from '../../lib/courses'
import { synchroBientot } from '../../lib/sync'
import { jouer } from '../../lib/sons'
import { Carte, Feuille, BoutonSecondaire, IcoPlus, IcoCheck, IcoCroix, IcoPartage, IcoPanier, IcoMenu, IcoCorbeille } from '../../components/ui'

export default function VueCourses({ profil, courses, notifier, aller }) {
  const menu = useMenu(profil.id)
  const [saisie, setSaisie] = useState('')
  const [confirmer, setConfirmer] = useState(false)
  const { groupes, panier } = grouperListe(courses)
  const aAcheter = courses.length - panier.length
  const { total, sansPrix } = coutEstime(courses)
  const analyse = analyserSaisie(saisie)
  const suggestions = saisie.trim() ? chercherAliments(analyse.nom, 5) : []

  const apres = (message) => { synchroBientot(); if (message) notifier(message) }

  // Le champ est vidé tout de suite : on peut taper l'article suivant sans attendre l'enregistrement.
  const ajouter = async () => {
    const texte = saisie
    if (!texte.trim()) return
    setSaisie('')
    jouer('ajout')
    await ajouterSaisie(texte)
    apres()
  }
  const choisir = async (al) => {
    // « 2 kg pommes » puis toucher la suggestion : la quantité tapée est gardée.
    const { qte, unite } = analyse
    setSaisie('')
    jouer('ajout')
    await ajouterArticles([{ al, qte, unite }])
    apres()
  }
  const depuisMenu = async () => {
    if (!menu) { aller?.('menu'); return }
    const { ajoutes, placard } = await coursesDuMenu(menu)
    jouer('ajout')
    notifier(`${ajoutes} article${ajoutes > 1 ? 's' : ''} du menu ajouté${ajoutes > 1 ? 's' : ''}${placard.length ? `. Vérifie tes placards : ${placard.slice(0, 4).join(', ').toLowerCase()}…` : ''}`)
  }
  const basiques = async () => {
    const n = await ajouterBasiques(profil)
    jouer('ajout')
    apres(`${n} basiques de ${profil.nom} ajoutés à ta liste`)
  }
  const partager = async () => {
    const texte = texteListe(courses)
    try {
      if (navigator.share) { await navigator.share({ title: 'Liste de courses', text: texte }); return }
    } catch (e) {
      if (e?.name === 'AbortError') return
    }
    try {
      await navigator.clipboard.writeText(texte)
      notifier('Liste copiée : colle-la dans Notes ou dans un message')
    } catch {
      notifier('Impossible de partager depuis ce navigateur')
    }
  }

  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); ajouter() }} className="flex gap-2">
        <input value={saisie} onChange={(e) => setSaisie(e.target.value)} enterKeyHint="done" autoComplete="off"
          aria-label="Article à ajouter" placeholder="Ajouter : « 1 kg poulet », « œufs »…"
          className="flex-1 min-w-0 h-12 px-3.5 rounded-2xl bg-carte outline-none text-[15px] placeholder:text-doux border border-transparent focus:border-bord" />
        <button type="submit" disabled={!saisie.trim()} aria-label="Ajouter"
          className="w-12 h-12 shrink-0 rounded-2xl bg-accent text-[#141414] flex items-center justify-center disabled:opacity-40">
          <IcoPlus taille={22} />
        </button>
      </form>
      {suggestions.length > 0 && (
        <div className="flex gap-2 overflow-x-auto -mx-5 px-5 pt-2.5 no-scrollbar">
          {suggestions.map((al) => (
            <button key={al.id} type="button" onClick={() => choisir(al)}
              className="shrink-0 h-9 px-3 rounded-full bg-carte2 text-[13px] font-semibold whitespace-nowrap">
              + {al.nom}{analyse.qte != null ? ` (${quantiteLigne({ id: `a-${al.id}`, qte: analyse.qte, unite: analyse.unite })})` : ''}
            </button>
          ))}
        </div>
      )}

      <BoutonSecondaire className="w-full mt-3 flex items-center justify-center gap-1.5" onClick={depuisMenu}>
        <IcoMenu taille={18} /> {menu ? 'Ajouter les courses de mon menu' : 'Créer un menu et sa liste'}
      </BoutonSecondaire>
      <div className="flex gap-2 mt-2 mb-5">
        <BoutonSecondaire className="flex-1 flex items-center justify-center gap-1.5" onClick={basiques}>
          <IcoPanier taille={18} /> Basiques de la semaine
        </BoutonSecondaire>
        {courses.length > 0 && (
          <BoutonSecondaire className="flex items-center justify-center gap-1.5" onClick={partager} disabled={!aAcheter}>
            <IcoPartage taille={18} /> Partager
          </BoutonSecondaire>
        )}
      </div>

      {courses.length === 0 ? (
        <Carte className="text-sm text-clair leading-relaxed">
          <p className="font-semibold text-texte mb-1.5">Ta liste est vide</p>
          <p>Quatre façons de la remplir en quelques secondes :</p>
          <ul className="mt-1.5 flex flex-col gap-1">
            <li>• <b>Mon menu</b> : l’appli compose ta semaine et ajoute ce qu’il faut.</li>
            <li>• <b>Basiques de la semaine</b> : tes produits de base d’un coup.</li>
            <li>• Dans <b>Recettes</b> : « Ajouter à ma liste de courses ».</li>
            <li>• Dans <b>Aliments</b> : le bouton + à côté de chaque aliment.</li>
          </ul>
        </Carte>
      ) : (
        <>
          <div className="mb-4">
            <div className="flex items-center justify-between gap-3 text-[13px] mb-1.5">
              <span className="text-doux">
                {panier.length} / {courses.length} dans le panier
                {total > 0 && <span className="text-clair"> · ≈ {formatPrix(total)}{sansPrix ? ` + ${sansPrix} sans prix` : ''}</span>}
              </span>
              <button type="button" onClick={() => setConfirmer(true)} aria-label="Vider toute la liste"
                className="shrink-0 h-9 px-3 -my-1 rounded-full bg-[#3A1A1A] text-[#FF8A80] font-semibold flex items-center gap-1.5">
                <IcoCorbeille taille={15} />Vider
              </button>
            </div>
            <div className="h-1.5 rounded-full bg-carte2 overflow-hidden">
              <div className="h-full bg-ok rounded-full transition-all" style={{ width: `${(panier.length / courses.length) * 100}%` }} />
            </div>
          </div>

          {groupes.map((g) => (
            <section key={g.rayon.id} className="mb-4">
              <h2 className="text-[13px] font-semibold text-doux uppercase tracking-wide mb-1.5">{g.rayon.nom}</h2>
              <div className="bg-carte rounded-2xl">
                {g.articles.map((l) => <Article key={l.id} ligne={l} onCocher={() => { jouer('coche'); basculerCoche(l.id).then(() => apres()) }} onRetirer={() => { jouer('retrait'); retirerArticle(l.id).then(() => apres()) }} />)}
              </div>
            </section>
          ))}

          {panier.length > 0 && (
            <section className="mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <h2 className="text-[13px] font-semibold text-doux uppercase tracking-wide">Dans le panier</h2>
                <button type="button" className="text-[13px] font-semibold text-accent" onClick={async () => { const n = await retirerCoches(); apres(`${n} article${n > 1 ? 's' : ''} retiré${n > 1 ? 's' : ''}`) }}>
                  Retirer de la liste
                </button>
              </div>
              <div className="bg-carte rounded-2xl opacity-70">
                {panier.map((l) => <Article key={l.id} ligne={l} onCocher={() => basculerCoche(l.id).then(() => apres())} onRetirer={() => retirerArticle(l.id).then(() => apres())} />)}
              </div>
            </section>
          )}

          <p className="text-xs text-doux mt-1 mb-2">Total estimé avec des prix indicatifs : le vrai prix dépend du magasin.</p>
        </>
      )}

      <Feuille ouverte={confirmer} onFermer={() => setConfirmer(false)} titre="Vider la liste ?">
        <p className="text-sm text-clair mb-5">Les {courses.length} articles seront retirés de la liste, sur tous tes appareils.</p>
        <div className="flex gap-2">
          <BoutonSecondaire className="flex-1" onClick={() => setConfirmer(false)}>Annuler</BoutonSecondaire>
          <button type="button" className="flex-1 h-11 rounded-xl bg-[#E5484D] text-white text-sm font-semibold"
            onClick={async () => { await viderListe(); setConfirmer(false); apres('Liste vidée') }}>
            Vider
          </button>
        </div>
      </Feuille>
    </>
  )
}

function Article({ ligne, onCocher, onRetirer }) {
  const qte = quantiteLigne(ligne)
  return (
    <div className="flex items-center border-b border-carte2 last:border-0">
      <button type="button" onClick={onCocher} aria-pressed={ligne.coche} className="flex-1 min-w-0 flex items-center gap-3 pl-3.5 py-3 text-left">
        <span className={`w-6 h-6 shrink-0 rounded-full border-2 flex items-center justify-center transition-colors duration-200 ${ligne.coche ? 'anim-pop bg-ok border-ok text-[#141414]' : 'border-bord'}`}>
          {ligne.coche && <IcoCheck taille={14} />}
        </span>
        <span className={`flex-1 min-w-0 text-[15px] ${ligne.coche ? 'line-through text-doux' : ''}`}>{ligne.nom}</span>
        {qte && <span className="text-[13px] text-clair shrink-0">{qte}</span>}
      </button>
      <button type="button" onClick={onRetirer} aria-label={`Retirer ${ligne.nom}`} className="w-11 h-12 shrink-0 flex items-center justify-center text-doux">
        <IcoCroix taille={16} />
      </button>
    </div>
  )
}
