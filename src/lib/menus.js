// Menu de la semaine : 4 repas par jour (petit-déj, déjeuner, collation, dîner) pris dans
// les recettes du profil, avec quelques « en plus » pour atteindre ses repères.
// L'appli peut le composer (un menu différent à chaque fois), ou on le fait soi-même ;
// puis la liste de courses se remplit en un appui, quantités ajustées aux portions.

import { recettesPour, recetteParId } from './recettes'
import { alimentParId, apports, cout } from './aliments'
import { NUTRIMENTS, cibleMicro, cibleAssiette, microsVides, ajouterMicros } from './micros'

export const CRENEAUX = [
  { id: 'matin', nom: 'Petit-déj', moment: 'matin' },
  { id: 'midi', nom: 'Déjeuner', moment: 'repas' },
  { id: 'collation', nom: 'Collation', moment: 'collation' },
  { id: 'soir', nom: 'Dîner', moment: 'repas' },
]
export const CRENEAU_IDS = CRENEAUX.map((c) => c.id)
export const JOURS_POSSIBLES = [3, 5, 7]

// Budget : 50 € de courses pour 7 jours (au prorata pour 3 ou 5 jours).
export const BUDGET_SEMAINE = 50
export const budgetPour = (nbJours) => Math.round(((BUDGET_SEMAINE * nbJours) / 7) * 100) / 100

// Apports minimum par jour (bas des fourchettes de l'onglet Repères), et plafond de calories.
export const CIBLES = {
  kader: { kcal: 3300, prot: 150 },
  morgane: { kcal: 2100, prot: 80 },
}
const PLAFOND = 1.2
const cibleDe = (profilId) => CIBLES[profilId] ?? CIBLES.kader

// « En plus » simples et bon marché, propres à chaque profil.
const EXTRAS = {
  kader: [['lait-entier', 250], ['avoine', 60], ['banane', 1], ['pain-complet', 60], ['beurre-cacahuete', 30], ['oeufs', 2], ['yaourt', 1], ['skyr', 150], ['kiwi', 2], ['orange', 1], ['noix', 30], ['carotte', 150]],
  morgane: [['yaourt', 1], ['banane', 1], ['pomme', 1], ['lait-demi', 250], ['skyr', 150], ['oeufs', 2], ['amandes', 20], ['kiwi', 2], ['orange', 1], ['noix', 20], ['carotte', 150]],
}

// Vitamines et minéraux : repère par jour (part par l'assiette pour la vitamine D).
// Ils sont visés en moyenne sur le menu (un jour plus riche compense un autre),
// comme le recommandent les repères nutritionnels.
const ciblesMicros = new Map()
export function ciblesMicrosDe(profilId) {
  if (!ciblesMicros.has(profilId)) ciblesMicros.set(profilId, NUTRIMENTS.map((n) => cibleAssiette(n, profilId)))
  return ciblesMicros.get(profilId)
}
// Manque relatif (0 à 12) : somme des parts manquantes de chaque nutriment.
function manqueMicros(micros, cibles, n = 1) {
  let m = 0
  for (let i = 0; i < cibles.length; i++) m += Math.max(0, 1 - micros[i] / (cibles[i] * n))
  return m
}
export const extrasPossibles = (profilId) => EXTRAS[profilId] ?? EXTRAS.kader
const infosExtras = new Map()
function extrasInfos(profilId) {
  if (!infosExtras.has(profilId)) {
    infosExtras.set(profilId, extrasPossibles(profilId).map(([id, q]) => {
      const al = alimentParId(id)
      return { id, q, ...apports(al, q), prix: cout(al, q) }
    }))
  }
  return infosExtras.get(profilId)
}

// Hasard reproductible (même graine = même menu) : utile pour les tests.
export function hasard(graine) {
  let a = graine >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const nouvelleGraine = () => (Math.floor(Math.random() * 4294967295) ^ Date.now()) >>> 0

export const jourVide = () => ({ matin: null, midi: null, collation: null, soir: null, extras: [], portions: {} })
export const PORTIONS = [1, 1.5, 2]
export const portionDe = (jour, creneauId) => jour?.portions?.[creneauId] ?? 1
const recettesDuJour = (jour) => (jour ? CRENEAU_IDS.map((c) => jour[c]).filter(Boolean) : [])

// ---------------------------------------------------------------------------
// Ajuster un jour : portions (× 1, 1,5 ou 2) et « en plus » qui atteignent les
// apports minimum au moindre coût, sans dépasser le plafond de calories.
// Les 81 combinaisons de portions sont toutes essayées ; les « en plus » sont
// ajoutés au meilleur rapport (manque comblé / prix).
// ---------------------------------------------------------------------------
// Poids d'un nutriment manquant à 100 % sur un jour, en euros « équivalents ».
const POIDS_MICROS_JOUR = 3
const COMBINAISONS = []
for (const a of PORTIONS) for (const b of PORTIONS) for (const c of PORTIONS) for (const d of PORTIONS) COMBINAISONS.push([a, b, c, d])

export function ajusterJour(profilId, jour) {
  const cible = cibleDe(profilId)
  const recs = CRENEAU_IDS.map((c) => recetteParId(jour[c]))
  const presentes = recs.filter(Boolean).length
  if (!presentes) return { ...jour, portions: {}, extras: [] }
  const avecExtras = presentes >= 3 // menu fait à la main et incomplet : on ne rajoute rien
  const extras = extrasInfos(profilId)
  const cm = ciblesMicrosDe(profilId)
  let meilleur = null
  for (const combo of COMBINAISONS) {
    let kcal = 0, prot = 0, prix = 0, inutile = false
    const micros = microsVides()
    for (let i = 0; i < 4; i++) {
      const r = recs[i]
      if (!r) { if (combo[i] !== 1) inutile = true; continue }
      kcal += r.kcal * combo[i]; prot += r.prot * combo[i]; prix += r.prix * combo[i]
      ajouterMicros(micros, r.micros, combo[i])
    }
    if (inutile || kcal > cible.kcal * PLAFOND) continue
    const choisis = []
    if (avecExtras) {
      const pris = new Set()
      while (choisis.length < 4) {
        const avant = manqueMicros(micros, cm)
        let top = null, ratio = 0
        for (let k = 0; k < extras.length; k++) {
          if (pris.has(k)) continue
          const e = extras[k]
          if (kcal + e.kcal > cible.kcal * PLAFOND) continue
          const base = Math.min(Math.max(0, cible.kcal - kcal), e.kcal) / cible.kcal + Math.min(Math.max(0, cible.prot - prot), e.prot) / cible.prot
          const vit = (avant - manqueMicros(ajouterMicros([...micros], e.micros), cm)) * POIDS_MICROS_JOUR
          // Pour les seules vitamines, un « en plus » doit valoir son prix.
          if (base <= 0 && vit <= e.prix) continue
          const gain = base + vit
          if (gain > 0 && gain / e.prix > ratio) { ratio = gain / e.prix; top = k }
        }
        if (top == null) break
        pris.add(top)
        const e = extras[top]
        kcal += e.kcal; prot += e.prot; prix += e.prix
        ajouterMicros(micros, e.micros)
        choisis.push(top)
      }
    }
    const manque = Math.max(0, cible.kcal - kcal) / cible.kcal + Math.max(0, cible.prot - prot) / cible.prot
    // Un manque coûte cher (10 € pour 100 % manquant) : on paie d'abord les apports, puis le moins cher.
    const score = prix + manque * 10 + (kcal - cible.kcal) / cible.kcal * 0.5 + manqueMicros(micros, cm) * POIDS_MICROS_JOUR
    if (!meilleur || score < meilleur.score) meilleur = { score, combo, choisis }
  }
  if (!meilleur) meilleur = { combo: [1, 1, 1, 1], choisis: [] }
  const portions = {}
  CRENEAU_IDS.forEach((c, i) => { if (recs[i] && meilleur.combo[i] > 1) portions[c] = meilleur.combo[i] })
  return { ...jour, portions, extras: meilleur.choisis.map((k) => [extras[k].id, extras[k].q]) }
}

// Calories, protéines et prix d'un jour (recettes avec leurs portions + en plus).
export function totalJour(jour) {
  let kcal = 0, prot = 0, prix = 0
  const micros = microsVides()
  for (const c of CRENEAU_IDS) {
    const r = recetteParId(jour?.[c])
    const f = portionDe(jour, c)
    if (r) { kcal += r.kcal * f; prot += r.prot * f; prix += r.prix * f; ajouterMicros(micros, r.micros, f) }
  }
  for (const [id, q] of jour?.extras ?? []) {
    const al = alimentParId(id)
    if (!al) continue
    const e = apports(al, q)
    kcal += e.kcal; prot += e.prot; prix += cout(al, q)
    ajouterMicros(micros, e.micros)
  }
  return { kcal: Math.round(kcal / 10) * 10, prot: Math.round(prot), prix: Math.round(prix * 100) / 100, micros }
}

// Vitamines et minéraux du menu : moyenne par jour et part du repère.
export function microsDuMenu(menu) {
  const jours = menu.jours.filter((j) => recettesDuJour(j).length)
  const n = Math.max(1, jours.length)
  const somme = microsVides()
  for (const j of jours) ajouterMicros(somme, totalJour(j).micros)
  return NUTRIMENTS.map((nu, i) => {
    const moyenne = somme[i] / n
    const cible = cibleMicro(nu, menu.id)
    const assiette = cibleAssiette(nu, menu.id)
    return { ...nu, moyenne, cible, assiette, part: moyenne / cible, atteint: jours.length > 0 && moyenne >= assiette * TOLERANCE }
  })
}
const microsAtteints = (profilId, jours) => {
  const somme = microsVides()
  for (const j of jours) ajouterMicros(somme, totalJour(j).micros)
  return manqueMicros(somme, ciblesMicrosDe(profilId).map((c) => c * TOLERANCE), jours.length) === 0
}
// Comme pour les calories : 97 % du repère suffit (les valeurs des aliments sont des moyennes).
const TOLERANCE = 0.97
const atteint = (profilId, t) => {
  const c = cibleDe(profilId)
  return t.kcal >= c.kcal * 0.97 && t.kcal <= c.kcal * PLAFOND + 10 && t.prot >= c.prot * 0.97
}

// ---------------------------------------------------------------------------
// Composer le menu.
// 1. Chaque jour : 40 tirages au hasard (les recettes les moins chères par
//    calorie sont tirées plus souvent), chacun ajusté ; on garde le meilleur
//    selon le prix, la variété et un peu de hasard (menu différent à chaque fois).
// 2. Toute la semaine : recherche locale (jusqu'à 400 essais) qui échange des
//    repas tant que la liste de courses dépasse le budget ou manque de variété.
// ---------------------------------------------------------------------------
// seulement : identifiants de recettes autorisées (ex. les favoris). Si un moment n'a
// aucune recette autorisée, on prend toutes celles du profil pour ce moment.
export function momentsSansFavori(profilId, seulement) {
  const tous = recettesPour(profilId)
  return ['matin', 'repas', 'collation'].filter((m) => !tous.some((r) => r.moment === m && seulement.has(r.id)))
}

function pools(profilId, seulement = null) {
  const parMoment = {}
  for (const c of CRENEAUX) {
    const tous = recettesPour(profilId).filter((r) => r.moment === c.moment)
    const choisies = seulement ? tous.filter((r) => seulement.has(r.id)) : []
    const liste = choisies.length ? choisies : tous
    // Prix par calorie (une recette perso presque sans calories ne casse pas le calcul).
    const ratio = (r) => (r.prix + 0.01) / Math.max(r.kcal, 50)
    const min = Math.min(...liste.map(ratio))
    // Poids de tirage : 1 pour la moins chère par calorie, plus faible pour les chères.
    parMoment[c.id] = liste.map((r) => ({ r, poids: Math.max(1e-6, Math.exp(-2.2 * (ratio(r) / min - 1))) }))
  }
  return parMoment
}

function tirer(liste, alea, interdits) {
  const ok = liste.filter((x) => !interdits.has(x.r.id))
  const source = ok.length ? ok : liste
  const total = source.reduce((s, x) => s + x.poids, 0)
  let v = alea() * total
  for (const x of source) { v -= x.poids; if (v <= 0) return x.r.id }
  return source[source.length - 1].r.id
}

// Pénalités de variété (en euros « équivalents »).
function penaliteVariete(jours, avant) {
  let p = 0
  const compte = new Map()
  jours.forEach((j, d) => {
    for (const id of recettesDuJour(j)) {
      const n = compte.get(id) ?? 0
      p += n * 3 // chaque répétition dans la semaine
      compte.set(id, n + 1)
      if (avant.has(id)) p += 1.3 // déjà dans le menu précédent
      if (d > 0 && recettesDuJour(jours[d - 1]).includes(id)) p += 12 // deux jours de suite
      if (n >= 1 && recetteParId(id)?.unParSemaine) p += 40 // ex. foies de volaille : une fois par semaine
    }
    if (j.midi && j.midi === j.soir) p += 30 // même plat midi et soir
  })
  return p
}

function scoreSemaine(profilId, jours, budget, avant) {
  const { cout: prix } = articlesDuMenu({ id: profilId, jours })
  let manque = 0
  for (const j of jours) {
    const t = totalJour(j)
    const c = cibleDe(profilId)
    manque += Math.max(0, c.kcal * 0.97 - t.kcal) / c.kcal + Math.max(0, c.prot * 0.97 - t.prot) / c.prot + Math.max(0, t.kcal - c.kcal * PLAFOND) / c.kcal
  }
  const somme = microsVides()
  for (const j of jours) ajouterMicros(somme, totalJour(j).micros)
  const micros = manqueMicros(somme, ciblesMicrosDe(profilId), jours.length)
  return Math.max(0, prix - budget * 0.98) * 30 + manque * 250 + micros * POIDS_MICROS_SEMAINE + prix * 0.12 + penaliteVariete(jours, avant)
}
// Un nutriment manquant à 100 % sur la semaine pèse autant que 6 € de dépassement.
const POIDS_MICROS_SEMAINE = 180

// Liste dans le budget, apports atteints chaque jour, et ni plat deux jours de suite ni doublon midi/soir.
function finie(profilId, jours, budget) {
  if (articlesDuMenu({ id: profilId, jours }).cout > budget * 0.98) return false
  if (!microsAtteints(profilId, jours)) return false
  // Assez de plats différents midi et soir (9 sur 14 pour une semaine).
  if (new Set(jours.flatMap((j) => [j.midi, j.soir])).size < Math.ceil(jours.length * 2 * 0.64)) return false
  return jours.every((j, d) => atteint(profilId, totalJour(j)) && j.midi !== j.soir
    && !recettesDuJour(j).some((id) => d > 0 && recettesDuJour(jours[d - 1]).includes(id)))
}

export function genererMenu({ profilId, nbJours = 7, graine = nouvelleGraine(), precedent = null, debut, budget = budgetPour(nbJours), seulement = null }) {
  const alea = hasard(graine)
  const avant = new Set((precedent?.jours ?? []).flatMap(recettesDuJour))
  const P = pools(profilId, seulement)
  const jours = []

  // 1. Jour par jour.
  for (let d = 0; d < nbJours; d++) {
    const veille = new Set(recettesDuJour(jours[d - 1]))
    let meilleur = null
    for (let s = 0; s < 60; s++) {
      const jour = jourVide()
      const pris = new Set(veille)
      for (const c of CRENEAUX) { jour[c.id] = tirer(P[c.id], alea, pris); pris.add(jour[c.id]) }
      const ajuste = ajusterJour(profilId, jour)
      const t = totalJour(ajuste)
      const score = t.prix * 1.4 + (atteint(profilId, t) ? 0 : 25) + penaliteVariete([...jours, ajuste], avant) * 0.6 + alea() * 0.8
      if (!meilleur || score < meilleur.score) meilleur = { score, jour: ajuste }
    }
    jours.push(meilleur.jour)
  }

  // 2. Recherche locale sur la semaine.
  let score = scoreSemaine(profilId, jours, budget, avant)
  for (let k = 0; k < 900; k++) {
    // Les jours les plus chers ou incomplets sont retouchés plus souvent.
    const poidsJours = jours.map((j) => { const t = totalJour(j); return t.prix + (atteint(profilId, t) ? 0 : 25) })
    let v = alea() * poidsJours.reduce((a, b) => a + b, 0)
    let d = 0
    while (d < nbJours - 1 && (v -= poidsJours[d]) > 0) d++
    const c = CRENEAUX[Math.floor(alea() * 4)]
    const essai = { ...jours[d], [c.id]: tirer(P[c.id], alea, new Set([jours[d][c.id]])) }
    const nouveaux = jours.map((j, i) => (i === d ? ajusterJour(profilId, essai) : j))
    const s = scoreSemaine(profilId, nouveaux, budget, avant)
    if (s < score) { score = s; jours[d] = nouveaux[d] }
    // Sous le budget, apports atteints et bonne variété : inutile de chercher plus.
    if (k > 150 && k % 50 === 0 && finie(profilId, jours, budget)) break
  }
  // 3. Filet de sécurité : un jour qui n'atteint pas ses apports est corrigé en
  //    essayant toutes les recettes de chaque créneau (la moins chère qui suffit).
  for (let d = 0; d < nbJours; d++) {
    for (const c of CRENEAUX) {
      if (atteint(profilId, totalJour(jours[d]))) break
      let mieux = null
      for (const { r } of P[c.id]) {
        const j = ajusterJour(profilId, { ...jours[d], [c.id]: r.id })
        const t = totalJour(j)
        if (atteint(profilId, t) && (!mieux || t.prix < mieux.prix)) mieux = { prix: t.prix, j }
      }
      if (mieux) jours[d] = mieux.j
    }
  }
  // 4. Variété : si trop de plats reviennent midi et soir, on remplace un doublon par un
  //    plat pas encore servi qui garde budget, apports du jour et vitamines.
  const minPlats = Math.ceil(nbJours * 2 * 0.64)
  for (let essai = 0; essai < 6; essai++) {
    const plats = jours.flatMap((j) => [j.midi, j.soir])
    if (new Set(plats).size >= minPlats) break
    const vus = new Set(plats)
    let mieux = null
    jours.forEach((j, d) => {
      for (const c of ['midi', 'soir']) {
        if (plats.filter((x) => x === j[c]).length < 2) continue
        const voisins = new Set([...recettesDuJour(jours[d - 1]), ...recettesDuJour(jours[d + 1])])
        for (const { r } of P[c]) {
          if (vus.has(r.id) || voisins.has(r.id)) continue
          const nj = ajusterJour(profilId, { ...j, [c]: r.id })
          if (!atteint(profilId, totalJour(nj))) continue
          const nouveaux = jours.map((x, i) => (i === d ? nj : x))
          const prix = articlesDuMenu({ id: profilId, jours: nouveaux }).cout
          if (prix > budget * 0.98 || !microsAtteints(profilId, nouveaux)) continue
          if (!mieux || prix < mieux.prix) mieux = { prix, d, nj }
        }
      }
    })
    if (!mieux) break
    jours[mieux.d] = mieux.nj
  }
  // 5. Règles strictes : ni le même plat deux jours de suite, ni midi = soir.
  //    Chaque doublon restant est remplacé par le plat qui garde le meilleur score.
  for (let d = 0; d < nbJours; d++) {
    for (const c of CRENEAUX) {
      const j = jours[d]
      const veille = recettesDuJour(jours[d - 1])
      const lendemain = recettesDuJour(jours[d + 1])
      const memeJour = CRENEAU_IDS.filter((x) => x !== c.id).map((x) => j[x])
      const interdit = (id) => veille.includes(id) || lendemain.includes(id) || ((c.id === 'midi' || c.id === 'soir') && memeJour.includes(id))
      if (!j[c.id] || !interdit(j[c.id])) continue
      let mieux = null
      for (const { r } of P[c.id]) {
        if (interdit(r.id)) continue
        const nouveaux = jours.map((x, i) => (i === d ? ajusterJour(profilId, { ...x, [c.id]: r.id }) : x))
        const sc = scoreSemaine(profilId, nouveaux, budget, avant) + (atteint(profilId, totalJour(nouveaux[d])) ? 0 : 1000)
        if (!mieux || sc < mieux.sc) mieux = { sc, j: nouveaux[d] }
      }
      if (mieux) jours[d] = mieux.j
    }
  }
  // 6. Rare : vitamines encore juste en dessous → un seul échange de plat qui les atteint
  //    en gardant budget, apports du jour et règles (le moins cher).
  if (!microsAtteints(profilId, jours)) {
    let mieux = null
    for (let d = 0; d < nbJours; d++) {
      for (const c of CRENEAUX) {
        const autres = new Set([...recettesDuJour(jours[d - 1]), ...recettesDuJour(jours[d + 1]),
          ...(c.id === 'midi' || c.id === 'soir' ? [jours[d].midi, jours[d].soir] : [])])
        for (const { r } of P[c.id]) {
          if (autres.has(r.id) || r.id === jours[d][c.id]) continue
          const nj = ajusterJour(profilId, { ...jours[d], [c.id]: r.id })
          if (!atteint(profilId, totalJour(nj))) continue
          const nouveaux = jours.map((x, i) => (i === d ? nj : x))
          if (!microsAtteints(profilId, nouveaux)) continue
          const prix = articlesDuMenu({ id: profilId, jours: nouveaux }).cout
          if (prix > budget) continue
          if (!mieux || prix < mieux.prix) mieux = { prix, d, nj }
        }
      }
    }
    if (mieux) jours[mieux.d] = mieux.nj
  }
  return { id: profilId, debut, jours, graine }
}

// Une autre recette pour un seul créneau (bouton « Changer ») : la moins chère de
// 12 tirages qui garde le menu dans le budget, puis le jour est réajusté.
export function changerRecette(menu, d, creneauId, graine = nouvelleGraine(), seulement = null) {
  const alea = hasard(graine)
  const P = pools(menu.id, seulement)
  const budget = budgetPour(menu.jours.length)
  const actuel = menu.jours[d][creneauId]
  const interdits = new Set([actuel, ...recettesDuJour(menu.jours[d - 1]), ...recettesDuJour(menu.jours[d + 1])])
  let meilleur = null
  for (let s = 0; s < 12; s++) {
    const id = tirer(P[creneauId], alea, interdits)
    if (id === actuel) continue
    const jours = menu.jours.map((j, i) => (i === d ? ajusterJour(menu.id, { ...j, [creneauId]: id }) : j))
    const sc = scoreSemaine(menu.id, jours, budget, new Set()) + alea() * 1.5
    if (!meilleur || sc < meilleur.sc) meilleur = { sc, jours }
  }
  return meilleur ? { ...menu, jours: meilleur.jours } : menu
}

export function poserRecette(menu, d, creneauId, recetteId) {
  const jours = menu.jours.map((j, i) => (i === d ? ajusterJour(menu.id, { ...j, [creneauId]: recetteId }) : j))
  return { ...menu, jours }
}

export function menuVide({ profilId, nbJours = 7, debut }) {
  return { id: profilId, debut, jours: Array.from({ length: nbJours }, () => jourVide()), graine: 0 }
}

export function resumeMenu(menu) {
  const totaux = menu.jours.map(totalJour)
  const n = Math.max(1, totaux.length)
  const somme = (k) => totaux.reduce((s, t) => s + t[k], 0)
  const budget = budgetPour(menu.jours.length)
  const prix = articlesDuMenu(menu).cout
  return {
    kcal: Math.round(somme('kcal') / n / 10) * 10,
    prot: Math.round(somme('prot') / n),
    prix,
    budget,
    dansLeBudget: prix <= budget,
    joursComplets: menu.jours.filter((j) => atteint(menu.id, totalJour(j))).length,
    microsOk: microsDuMenu(menu).every((m) => m.atteint),
    repas: menu.jours.reduce((s, j) => s + recettesDuJour(j).length, 0),
  }
}

// Courses du menu : chaque recette compte pour le nombre de repas et de portions où
// elle apparaît (une recette « 3 portions » servie une fois = un tiers des ingrédients).
// Produits de placard à part ; cuillères sans quantité (mais comptées dans le prix) ;
// g et ml arrondis à 10 au-dessus, pièces à l'unité au-dessus.
// cout : prix estimé de la liste (hors placard).
export function articlesDuMenu(menu) {
  const parAliment = new Map()
  const placard = new Set()
  let coutCuilleres = 0
  const ajouter = (al, qte) => {
    const l = parAliment.get(al.id) ?? { al, qte: 0, avecQte: false }
    if (qte != null) { l.qte += qte; l.avecQte = true }
    parAliment.set(al.id, l)
  }
  const fois = new Map()
  for (const j of menu.jours) for (const c of CRENEAU_IDS) if (j[c]) fois.set(j[c], (fois.get(j[c]) ?? 0) + portionDe(j, c))
  for (const [id, n] of fois) {
    const r = recetteParId(id)
    if (!r) continue
    for (const { al, q, u, qBase } of r.ingredients) {
      if (al.placard) { placard.add(al.nom); continue }
      if (u === al.u) ajouter(al, (q * n) / r.portions)
      else { ajouter(al, null); coutCuilleres += cout(al, (qBase * n) / r.portions) }
    }
  }
  for (const j of menu.jours) {
    for (const [id, q] of j.extras ?? []) {
      const al = alimentParId(id)
      if (al) ajouter(al, q)
    }
  }
  let total = coutCuilleres
  const articles = [...parAliment.values()].map(({ al, qte, avecQte }) => {
    if (!avecQte) return { al, qte: null, unite: null }
    const arrondie = al.u === 'pc' ? Math.ceil(qte - 1e-9) : Math.ceil(qte / 10 - 1e-9) * 10
    const q = Math.max(al.u === 'pc' ? 1 : 10, arrondie)
    total += cout(al, q)
    return { al, qte: q, unite: al.u }
  })
  return { articles, placard: [...placard], cout: Math.round(total * 100) / 100 }
}

// Date (AAAA-MM-JJ) du jour d du menu.
export function dateDuJourMenu(debut, d) {
  const [a, m, j] = debut.split('-').map(Number)
  const x = new Date(a, m - 1, j + d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}
