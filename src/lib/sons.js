// Sons courts et doux, synthétisés à la volée (Web Audio) : aucun fichier à
// télécharger, rien qui passe par le réseau. Sur iPhone (iOS 16.4+), ils se
// mélangent à ta musique au lieu de la couper, et le mode silencieux les coupe.

const CLE = 'sonsActifs'
let ctx = null

export function sonsActifs() {
  try { return localStorage.getItem(CLE) !== '0' } catch { return true }
}

export function activerSons(oui) {
  try { localStorage.setItem(CLE, oui ? '1' : '0') } catch { /* stockage indisponible */ }
}

// iOS : le son doit être « débloqué » pendant un appui de l'utilisateur.
export function debloquerSon() {
  try {
    if (navigator.audioSession && navigator.audioSession.type !== 'ambient') navigator.audioSession.type = 'ambient'
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
  } catch { /* pas de son, tant pis */ }
}

// Une note : attaque rapide, extinction douce (pas de clic), glissé de fréquence possible.
function note(freq, debut, duree, { type = 'sine', volume = 0.16, vers = null } = {}) {
  const t0 = ctx.currentTime + debut
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t0)
  if (vers) o.frequency.exponentialRampToValueAtTime(vers, t0 + duree * 0.8)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(volume, t0 + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duree)
  o.connect(g).connect(ctx.destination)
  o.start(t0)
  o.stop(t0 + duree + 0.02)
}

const accord = (freqs, ecart, duree, opts) => freqs.forEach((f, i) => note(f, i * ecart, duree, opts))

const SONS = {
  serie: () => { note(659, 0, 0.14); note(988, 0.08, 0.3) }, // série validée : « ding » montant
  record: () => accord([523, 659, 784, 1047], 0.08, 0.35, { volume: 0.15 }), // nouveau record
  compte: () => note(880, 0, 0.08, { type: 'triangle', volume: 0.09 }), // 3, 2, 1
  go: () => { note(784, 0, 0.18, { volume: 0.2 }); note(1175, 0.15, 0.45, { volume: 0.2 }) }, // fin du repos
  fin: () => accord([523, 659, 784, 1047, 1319], 0.1, 0.5, { volume: 0.13 }), // séance terminée
  ajout: () => note(520, 0, 0.1, { vers: 820, volume: 0.11 }), // ajouté à la liste
  retrait: () => note(560, 0, 0.1, { vers: 340, volume: 0.09 }),
  coche: () => note(1250, 0, 0.06, { type: 'triangle', volume: 0.07 }),
  favori: () => { note(880, 0, 0.1, { volume: 0.09 }); note(1319, 0.06, 0.22, { volume: 0.09 }) },
  clic: () => note(1500, 0, 0.03, { type: 'triangle', volume: 0.04 }),
}

const VIBRATIONS = { go: [200, 100, 200], record: [40, 60, 40], serie: [30] }

export function jouer(nom) {
  if (!sonsActifs()) return
  debloquerSon()
  try {
    if (ctx && SONS[nom]) SONS[nom]()
    // Android seulement : Safari sur iPhone ne permet pas de faire vibrer.
    if (VIBRATIONS[nom]) navigator.vibrate?.(VIBRATIONS[nom])
  } catch { /* ignore */ }
}
