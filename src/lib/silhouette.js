// Silhouette dessinée pour montrer un mouvement (échauffement, étirement).
// Une pose = des angles en degrés. Les longueurs des membres restent fixes : le
// passage d'une pose à l'autre garde donc un corps crédible.
// Angles absolus : 0 = vers le bas, 90 = vers l'avant (à droite), 180 = vers le haut,
// -90 = vers l'arrière (à gauche). En vue de face, 90 = vers la droite de l'écran.
// Rien ici ne dépend de React : le même dessin sert à l'écran et aux tests.

export const L = { tronc: 50, cou: 8, tete: 11.5, humerus: 27, avantBras: 25, cuisse: 40, tibia: 39, pied: 11 }
export const CADRE = { x: -110, y: -24, largeur: 220, hauteur: 214, sol: 180 }

// Cadre d'un mouvement : les postures au sol sont zoomées pour rester lisibles.
// Le zoom garde le sol au même endroit relatif (en bas) et centre en x sur « centreX ».
export function cadreDe(mouvement) {
  const z = mouvement.zoom ?? 1
  const largeur = CADRE.largeur / z
  const hauteur = CADRE.hauteur / z
  const bas = CADRE.y + CADRE.hauteur
  const x = (mouvement.centreX ?? 0) - largeur / 2
  return { x, y: bas - hauteur, largeur, hauteur }
}
export const EP = { membre: 10, pied: 8, tronc: 15 }
export const COULEURS = { proche: '#ECEDEF', loin: '#666B74', cible: '#FF7A1A', sol: '#2E3238', decor: '#30343B' }

const rad = (a) => (a * Math.PI) / 180
const vers = (p, a, l) => [p[0] + Math.sin(rad(a)) * l, p[1] + Math.cos(rad(a)) * l]
const lerp = (a, b, t) => a + (b - a) * t

// Complète une pose avec les valeurs par défaut (debout, bras le long du corps).
export function completer(pose, vue = 'profil') {
  const tronc = pose.tronc ?? 180
  const bras = pose.bras ?? [[0, 0], [0, 0]]
  const jambes = pose.jambes ?? [[0, 0], [0, 0]]
  // Pieds à plat par défaut (debout) ; tibia très incliné : pied dans son prolongement.
  const pieds = pose.pieds ?? jambes.map(([, t], i) => (vue === 'face' ? (i === 0 ? 90 : -90) : Math.abs(t) <= 60 ? 90 : t + 90))
  return { x: pose.x ?? 0, tronc, dos: pose.dos ?? 0, tete: pose.tete ?? tronc, bras, jambes, pieds }
}

export function melanger(a, b, t) {
  return {
    x: lerp(a.x, b.x, t), tronc: lerp(a.tronc, b.tronc, t), dos: lerp(a.dos, b.dos, t), tete: lerp(a.tete, b.tete, t),
    bras: a.bras.map((m, i) => [lerp(m[0], b.bras[i][0], t), lerp(m[1], b.bras[i][1], t)]),
    jambes: a.jambes.map((m, i) => [lerp(m[0], b.jambes[i][0], t), lerp(m[1], b.jambes[i][1], t)]),
    pieds: a.pieds.map((p, i) => lerp(p, b.pieds[i], t)),
  }
}

// Positions des articulations. Le point le plus bas touche le sol ; « ancre » garde un
// point fixe à l'horizontale (ex. le pied d'appui) pendant le mouvement.
export function articulations(pose, vue = 'profil', ancre = null, ancreX = 0) {
  const p = {}
  p.hanche = [pose.x, 0]
  p.cou = vers(p.hanche, pose.tronc, L.tronc)
  const d = [Math.sin(rad(pose.tronc)), Math.cos(rad(pose.tronc))]
  const cote = [-d[1], d[0]] // vers la droite du corps, en vue de face
  const dos = [d[1], -d[0]] // vers le dos, en vue de profil
  const base = [p.cou[0] - d[0] * 5, p.cou[1] - d[1] * 5]
  for (const i of [0, 1]) {
    const s = i === 0 ? 1 : -1
    p[`epaule${i}`] = vue === 'face' ? [base[0] + cote[0] * 15 * s, base[1] + cote[1] * 15 * s] : base
    p[`hanche${i}`] = vue === 'face' ? [p.hanche[0] + cote[0] * 8 * s, p.hanche[1] + cote[1] * 8 * s] : p.hanche
    p[`coude${i}`] = vers(p[`epaule${i}`], pose.bras[i][0], L.humerus)
    p[`main${i}`] = vers(p[`coude${i}`], pose.bras[i][1], L.avantBras)
    p[`genou${i}`] = vers(p[`hanche${i}`], pose.jambes[i][0], L.cuisse)
    p[`cheville${i}`] = vers(p[`genou${i}`], pose.jambes[i][1], L.tibia)
    p[`orteil${i}`] = vers(p[`cheville${i}`], pose.pieds[i], vue === 'face' ? 6 : L.pied)
  }
  p.tete = vers(p.cou, pose.tete, L.cou + L.tete)
  const milieu = [(p.hanche[0] + p.cou[0]) / 2, (p.hanche[1] + p.cou[1]) / 2]
  p.courbe = [milieu[0] + dos[0] * pose.dos * 14, milieu[1] + dos[1] * pose.dos * 14]

  // Le plus bas, épaisseur des traits comprise.
  const bas = Math.max(
    p.hanche[1] + EP.tronc / 2, p.cou[1] + EP.tronc / 2, (p.hanche[1] + 2 * p.courbe[1] + p.cou[1]) / 4 + EP.tronc / 2,
    p.tete[1] + L.tete,
    ...[0, 1].flatMap((i) => [p[`coude${i}`][1], p[`main${i}`][1], p[`genou${i}`][1], p[`cheville${i}`][1], p[`orteil${i}`][1]].map((y) => y + EP.membre / 2)),
  )
  const dy = CADRE.sol - bas
  const dx = ancre && p[ancre] ? ancreX - p[ancre][0] : 0
  for (const k of Object.keys(p)) p[k] = [p[k][0] + dx, p[k][1] + dy]
  return p
}

// Pose à l'instant t (secondes) : chaque image est tenue, puis on glisse vers la suivante.
// « aller-retour » : A → B → A… ; « boucle » : 0 → 1 → … → n-1, puis retour direct à 0
// (la dernière image doit alors être identique à la première).
export function poseAuTemps(mouvement, t) {
  const { poses, mode = 'aller-retour', transition = 0.6, tenue = 0.2 } = mouvement.anim
  const vue = mouvement.vue ?? 'profil'
  const images = poses.map((ps) => completer(ps, vue))
  if (images.length === 1) return images[0]
  const ordre = mode === 'boucle'
    ? images.map((_, i) => i)
    : [...images.map((_, i) => i), ...images.map((_, i) => i).slice(1, -1).reverse()]
  const tenir = (i) => (Array.isArray(tenue) ? tenue[i] ?? 0 : tenue)
  const etapes = ordre.map((i, k) => {
    const dernier = k === ordre.length - 1
    return { de: i, a: ordre[(k + 1) % ordre.length], tenue: tenir(i), glisse: mode === 'boucle' && dernier ? 0 : transition }
  })
  const periode = etapes.reduce((s, e) => s + e.tenue + e.glisse, 0)
  let r = ((t % periode) + periode) % periode
  for (const e of etapes) {
    if (r < e.tenue) return images[e.de]
    r -= e.tenue
    if (r < e.glisse) {
      const u = r / e.glisse
      return melanger(images[e.de], images[e.a], (1 - Math.cos(Math.PI * u)) / 2)
    }
    r -= e.glisse
  }
  return images[0]
}

export const dureeCycle = (mouvement) => {
  const { poses, mode = 'aller-retour', transition = 0.6, tenue = 0.2 } = mouvement.anim
  const n = poses.length
  const tenir = (i) => (Array.isArray(tenue) ? tenue[i] ?? 0 : tenue)
  if (mode === 'boucle') return poses.reduce((s, _, i) => s + tenir(i), 0) + transition * (n - 1)
  const ordre = [...poses.map((_, i) => i), ...poses.map((_, i) => i).slice(1, -1).reverse()]
  return ordre.reduce((s, i) => s + tenir(i) + transition, 0)
}

const pts = (...ps) => ps.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

// Éléments SVG à tracer, dans l'ordre (le plus loin d'abord).
// pose : une pose déjà complétée. Retourne [{ tag, attrs }].
export function dessin(mouvement, pose) {
  const vue = mouvement.vue ?? 'profil'
  const p = articulations(pose, vue, mouvement.ancre, mouvement.ancreX ?? 0)
  const cible = new Set(mouvement.surligne ?? [])
  const el = []
  const trait = (points, couleur, largeur = EP.membre) => el.push({ tag: 'polyline', attrs: { points, stroke: couleur, strokeWidth: largeur, fill: 'none' } })

  // Décor : sol, mur, tapis.
  const { decor = {} } = mouvement
  if (decor.mur != null) el.push({ tag: 'rect', attrs: { x: decor.mur - 3, y: 10, width: 6, height: CADRE.sol - 8, rx: 2, fill: COULEURS.decor } })
  if (decor.tapis) el.push({ tag: 'rect', attrs: { x: decor.tapis[0], y: CADRE.sol - 1, width: decor.tapis[1] - decor.tapis[0], height: 5, rx: 2.5, fill: COULEURS.decor } })
  const c = cadreDe(mouvement)
  el.push({ tag: 'line', attrs: { x1: c.x + 6, y1: CADRE.sol + 1.5, x2: c.x + c.largeur - 6, y2: CADRE.sol + 1.5, stroke: COULEURS.sol, strokeWidth: 2 } })

  const couleurCote = (i) => (vue === 'profil' && i === 1 ? COULEURS.loin : COULEURS.proche)
  const jambe = (i) => {
    trait(pts(p[`hanche${i}`], p[`genou${i}`], p[`cheville${i}`]), couleurCote(i))
    trait(pts(p[`cheville${i}`], p[`orteil${i}`]), couleurCote(i), EP.pied)
    if (cible.has(`cuisse${i}`)) trait(pts(p[`hanche${i}`], p[`genou${i}`]), COULEURS.cible)
    if (cible.has(`tibia${i}`)) trait(pts(p[`genou${i}`], p[`cheville${i}`]), COULEURS.cible)
  }
  const bras = (i) => {
    trait(pts(p[`epaule${i}`], p[`coude${i}`], p[`main${i}`]), couleurCote(i))
    if (cible.has(`humerus${i}`)) trait(pts(p[`epaule${i}`], p[`coude${i}`]), COULEURS.cible)
    if (cible.has(`avantBras${i}`)) trait(pts(p[`coude${i}`], p[`main${i}`]), COULEURS.cible)
  }
  const tronc = () => {
    const couleur = cible.has('tronc') ? COULEURS.cible : COULEURS.proche
    if (vue === 'face') {
      el.push({ tag: 'polygon', attrs: { points: pts(p.epaule0, p.epaule1, p.hanche1, p.hanche0), fill: couleur, stroke: couleur, strokeWidth: 8 } })
    } else {
      const [h, c, q] = [p.hanche, p.cou, p.courbe]
      el.push({ tag: 'path', attrs: { d: `M${h[0].toFixed(1)},${h[1].toFixed(1)} Q${q[0].toFixed(1)},${q[1].toFixed(1)} ${c[0].toFixed(1)},${c[1].toFixed(1)}`, stroke: couleur, strokeWidth: EP.tronc, fill: 'none' } })
    }
    trait(pts(p.cou, vers(p.cou, pose.tete, L.cou)), COULEURS.proche, 7)
  }
  const tete = () => el.push({ tag: 'circle', attrs: { cx: +p.tete[0].toFixed(1), cy: +p.tete[1].toFixed(1), r: L.tete, fill: COULEURS.proche } })

  if (vue === 'face') {
    jambe(0); jambe(1); tronc(); bras(0); bras(1); tete()
  } else {
    jambe(1); bras(1); tronc(); tete(); jambe(0); bras(0)
  }
  return el
}

// Boîte englobante (traits compris) : sert aux tests pour vérifier que tout tient dans le cadre.
export function boite(mouvement, pose) {
  const p = articulations(pose, mouvement.vue ?? 'profil', mouvement.ancre, mouvement.ancreX ?? 0)
  const xs = []; const ys = []
  for (const [k, [x, y]] of Object.entries(p)) {
    if (k === 'courbe') continue
    const r = k === 'tete' ? L.tete : /^(hanche\d?|cou|epaule\d)$/.test(k) ? EP.tronc / 2 : EP.membre / 2
    xs.push(x - r, x + r); ys.push(y - r, y + r)
  }
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
}
