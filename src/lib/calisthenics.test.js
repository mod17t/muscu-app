import { describe, it, expect } from 'vitest'
import {
  PALIERS, BRANCHES, PALIER_PAR_ID, CALI_EX, MOBILITE_EX, SEANCES_MOBILITE, SKILLS,
  lundiDe, semainesEntrainement, paliersMontres, etatRoute, seanceDuJour, texteObjectif, planTest,
} from './calisthenics'
import { TECHNIQUES } from './techniques'
import { dureeCible } from './seanceActive'

const seance = (id, date, fin = 1) => ({ id, date, fin, deleted: 0 })
const serie = (seanceId, exerciceId, reps, dureeS) => ({ seanceId, exerciceId, reps, dureeS, deleted: 0 })

describe('données de la route', () => {
  it('chaque palier a un exercice connu, des prérequis valides et une technique', () => {
    const connus = new Set(['tractions', 'dips', 'pompes', 'pompes-inclinees', 'pompes-piquees', 'gainage', 'squat-pdc', ...Object.keys(CALI_EX)])
    for (const p of PALIERS) {
      expect(connus.has(p.ex), p.id).toBe(true)
      for (const r of p.prerequis) expect(PALIER_PAR_ID.has(r), `${p.id} → ${r}`).toBe(true)
      expect(TECHNIQUES[p.ex], p.ex).toBeTruthy()
      if (p.type === 'duree') expect(p.cible).toBeLessThan(60)
    }
    expect(new Set(PALIERS.map((p) => p.id)).size).toBe(PALIERS.length)
    expect(BRANCHES.every((b) => PALIERS.some((p) => p.branche === b.id))).toBe(true)
    expect(SKILLS.map((s) => s.nom)).toEqual(expect.arrayContaining(['Muscle-up', 'Front lever', 'Drapeau humain', 'Pistol squat']))
  })

  it('exercices de mobilité : tous avec technique, en durée, noms courts', () => {
    for (const [id, [nom, , type]] of Object.entries({ ...CALI_EX, ...MOBILITE_EX })) {
      expect(TECHNIQUES[id], id).toBeTruthy()
      expect(nom.length).toBeLessThanOrEqual(100)
      expect(['charge', 'corps', 'duree']).toContain(type)
      expect(id.length).toBeLessThanOrEqual(64)
    }
    for (const s of SEANCES_MOBILITE) for (const l of s.plan) {
      expect(MOBILITE_EX[l.exerciceId], l.exerciceId).toBeTruthy()
      expect(dureeCible(l.repsCibles)).toBeGreaterThanOrEqual(45)
      expect(dureeCible(l.repsCibles)).toBeLessThanOrEqual(60)
    }
  })

  it('textes lisibles', () => {
    expect(texteObjectif(PALIER_PAR_ID.get('tirage-5'))).toBe('3 × 10')
    expect(texteObjectif(PALIER_PAR_ID.get('tirage-8'))).toBe('1 répétition')
    expect(texteObjectif(PALIER_PAR_ID.get('gainage-1'))).toBe('3 × 45 s')
    expect(texteObjectif(PALIER_PAR_ID.get('tirage-7'))).toBe('3 × 4 par côté')
    expect(planTest(PALIER_PAR_ID.get('gainage-1'))[0]).toMatchObject({ exerciceId: 'gainage', seriesCibles: 3, repsCibles: '45 s' })
    expect(dureeCible(planTest(PALIER_PAR_ID.get('gainage-1'))[0].repsCibles)).toBe(45)
  })
})

describe('déblocage', () => {
  it('lundi de la semaine', () => {
    expect(lundiDe('2026-12-02')).toBe('2026-11-30')
    expect(lundiDe('2026-12-06')).toBe('2026-11-30')
    expect(lundiDe('2026-11-30')).toBe('2026-11-30')
  })

  it('4 semaines non consécutives avec 2 séances terminées', () => {
    const s = [
      seance('a', '2026-10-05'), seance('b', '2026-10-07'),
      seance('c', '2026-10-19'), seance('d', '2026-10-20'),
      seance('e', '2026-11-02'), seance('f', '2026-11-03'), seance('g', '2026-11-04'),
      seance('h', '2026-11-16'), // une seule : ne compte pas
      seance('i', '2026-11-23'), seance('j', '2026-11-24', null), // non terminée
    ]
    expect(semainesEntrainement(s).valides).toBe(3)
    expect(etatRoute({ seances: s }).debloque).toBe(false)
    s.push(seance('k', '2026-11-26'))
    expect(etatRoute({ seances: s }).debloque).toBe(true)
  })

  it('séances supprimées ignorées', () => {
    const s = [seance('a', '2026-10-05'), { ...seance('b', '2026-10-06'), deleted: 1 }]
    expect(semainesEntrainement(s).valides).toBe(0)
  })
})

describe('paliers', () => {
  it('validé par une séance : séries à la cible dans la même séance', () => {
    const series = [serie('s1', 'tractions', 10), serie('s1', 'tractions', 10), serie('s1', 'tractions', 9), serie('s2', 'tractions', 10)]
    expect(paliersMontres(series).has('tirage-5')).toBe(false)
    series.push(serie('s1', 'tractions', 11))
    expect(paliersMontres(series).has('tirage-5')).toBe(true)
  })

  it('durée validée par les secondes', () => {
    const series = [1, 2, 3].map(() => serie('s1', 'gainage', null, 50))
    expect(paliersMontres(series).has('gainage-1')).toBe(true)
  })

  it('niveau de départ proportionnel : un palier haut valide les précédents', () => {
    const series = [1, 2, 3].map(() => serie('s1', 'tractions', 10))
    const e = etatRoute({ series })
    for (const id of ['tirage-1', 'tirage-2', 'tirage-3', 'tirage-4', 'tirage-5']) expect(e.statut.get(id)).toBe('acquis')
    expect(e.source.get('tirage-2')).toBe('deduit')
    expect(e.source.get('tirage-5')).toBe('seance')
    expect(e.statut.get('tirage-6')).toBe('en-cours')
    expect(e.statut.get('tirage-7')).toBe('verrouille')
  })

  it('test validé et prérequis entre branches', () => {
    const e1 = etatRoute({ valides: new Set(['tirage-7']) })
    expect(e1.statut.get('tirage-8')).toBe('verrouille') // il faut aussi les dips (poussee-4)
    expect(e1.statut.get('front-lever-1')).toBe('verrouille') // il faut le gainage creux
    const e2 = etatRoute({ valides: new Set(['tirage-7', 'poussee-4', 'gainage-2']) })
    expect(e2.statut.get('tirage-8')).toBe('en-cours')
    expect(e2.statut.get('front-lever-1')).toBe('en-cours')
    expect(e2.source.get('tirage-7')).toBe('test')
  })

  it('débutant : premier palier de chaque branche sans prérequis en cours', () => {
    const e = etatRoute({})
    expect(e.nbAcquis).toBe(0)
    expect(e.enCours.map((p) => p.id).sort()).toEqual(['equilibre-1', 'gainage-1', 'jambes-1', 'poussee-1', 'tirage-1'])
  })
})

describe('séance du jour', () => {
  it('un exercice par palier en cours, sous la cible', () => {
    const plan = seanceDuJour(etatRoute({}))
    expect(plan).toHaveLength(5)
    const tir = plan.find((l) => l.palier === 'tirage-1')
    expect(tir).toMatchObject({ exerciceId: 'cali-suspension', seriesCibles: 3, repsCibles: '20-30 s' })
    const pou = plan.find((l) => l.palier === 'poussee-1')
    expect(pou.repsCibles).toBe('9-12')
    expect(plan[0].palier).toBe('equilibre-1')
  })

  it('au plus 6 exercices, qui tournent d’une séance à l’autre', () => {
    const valides = new Set(['tirage-7', 'poussee-4', 'gainage-2', 'poussee-3', 'equilibre-1', 'jambes-1'])
    const e = etatRoute({ valides })
    expect(e.enCours.length).toBe(7)
    const a = seanceDuJour(e, 0).map((l) => l.palier)
    const b = seanceDuJour(e, 1).map((l) => l.palier)
    expect(a).toHaveLength(6)
    expect(b).toHaveLength(6)
    expect(new Set([...a, ...b]).size).toBe(7)
  })
})
