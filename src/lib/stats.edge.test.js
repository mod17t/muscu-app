import { describe, it, expect, afterEach } from 'vitest'
import {
  fourchette, suggestionCharge, statutDuJour, dateLisible, joursDeLaSemaine, lundiDe,
  unRM, arrondi, formatKg, resumeSerie, dureeLisible, NOMS_JOURS, NOMS_MOIS,
} from './stats'

const TZ_INITIAL = process.env.TZ
afterEach(() => { process.env.TZ = TZ_INITIAL })

const s = (poidsKg, reps) => ({ poidsKg, reps })

describe('fourchette', () => {
  it.each([
    ['6-10', { bas: 6, haut: 10 }],
    ['12-15', { bas: 12, haut: 15 }],
    ['15', { bas: 15, haut: 15 }],
    ['10 / jambe', { bas: 10, haut: 10 }],
    ['30-60 s', { bas: 30, haut: 60 }],
    ['30 s / côté', { bas: 30, haut: 30 }],
    ['8 à 12', { bas: 8, haut: 12 }],
    [12, { bas: 12, haut: 12 }],
  ])('%s', (texte, attendu) => {
    expect(fourchette(texte)).toEqual(attendu)
  })

  it.each([null, undefined, '', 'max', 'AMRAP'])('sans nombre (%s) -> null', (texte) => {
    expect(fourchette(texte)).toBeNull()
  })
})

describe('suggestionCharge', () => {
  const ligne = { seriesCibles: 3, repsCibles: '6-10' }

  it('rien sans historique ou sans ligne', () => {
    expect(suggestionCharge(null, ligne, 'charge')).toBeNull()
    expect(suggestionCharge([], ligne, 'charge')).toBeNull()
    expect(suggestionCharge([s(20, 10)], null, 'charge')).toBeNull()
  })

  it('rien si la fourchette n\'a pas de nombre', () => {
    expect(suggestionCharge([s(20, 10), s(20, 10), s(20, 10)], { seriesCibles: 3, repsCibles: 'max' }, 'charge')).toBeNull()
  })

  it('rien pour une durée, même avec un poids', () => {
    expect(suggestionCharge([s(10, 10), s(10, 10), s(10, 10)], ligne, 'duree')).toBeNull()
  })

  it('rien si aucune série n\'a de poids (même pour type charge)', () => {
    expect(suggestionCharge([s(0, 12), s(0, 12), s(0, 12)], ligne, 'charge')).toBeNull()
    expect(suggestionCharge([s(null, 12), s(null, 12), s(null, 12)], ligne, 'charge')).toBeNull()
  })

  it('part du poids le plus lourd et renvoie bas/haut/pas', () => {
    expect(suggestionCharge([s(20, 10), s(22.5, 10), s(20, 12)], ligne, 'charge'))
      .toEqual({ poidsKg: 25, reps: 6, pas: 2.5, haut: 10 })
  })

  it('pas personnalisé', () => {
    expect(suggestionCharge([s(100, 10), s(100, 10), s(100, 10)], ligne, 'charge', 5)).toMatchObject({ poidsKg: 105, pas: 5 })
  })

  it('séries en plus de l\'objectif : il faut que toutes soient au max', () => {
    expect(suggestionCharge([s(20, 10), s(20, 10), s(20, 10), s(20, 10)], ligne, 'charge')).toMatchObject({ poidsKg: 22.5 })
    expect(suggestionCharge([s(20, 10), s(20, 10), s(20, 10), s(20, 4)], ligne, 'charge')).toBeNull()
  })

  it('reps manquantes comptent comme 0', () => {
    expect(suggestionCharge([s(20, 10), s(20, 10), { poidsKg: 20 }], ligne, 'charge')).toBeNull()
  })

  it('fourchette fixe ("15")', () => {
    expect(suggestionCharge([s(15, 15), s(15, 15)], { seriesCibles: 2, repsCibles: '15' }, 'charge')).toMatchObject({ poidsKg: 17.5, reps: 15 })
  })

  it('poids du corps lesté', () => {
    expect(suggestionCharge([s(0, 10), s(5, 10), s(5, 10)], ligne, 'corps')).toMatchObject({ poidsKg: 7.5 })
  })
})

describe('statutDuJour', () => {
  const dates = new Set(['2026-11-30'])
  it('statut manuel prioritaire, même un jour avec séance', () => {
    const p = new Map([['2026-11-30', { date: '2026-11-30', statut: 'ABSENT', deleted: 0 }]])
    expect(statutDuJour('2026-11-30', p, dates)).toEqual({ statut: 'ABSENT', source: 'MANUEL' })
  })
  it('présent automatique si une séance a eu lieu', () => {
    expect(statutDuJour('2026-11-30', new Map(), dates)).toEqual({ statut: 'PRESENT', source: 'AUTO' })
  })
  it('un statut manuel supprimé redonne le statut auto', () => {
    const p = new Map([['2026-11-30', { statut: 'MALADE', deleted: 1 }], ['2026-11-29', { statut: 'REPOS', deleted: 1 }]])
    expect(statutDuJour('2026-11-30', p, dates)).toEqual({ statut: 'PRESENT', source: 'AUTO' })
    expect(statutDuJour('2026-11-29', p, dates)).toEqual({ statut: null, source: null })
  })
  it('aucun statut sinon', () => {
    expect(statutDuJour('2026-11-28', new Map(), dates)).toEqual({ statut: null, source: null })
  })
  it.each(['PRESENT', 'ABSENT', 'REPOS', 'MALADE'])('statut manuel %s', (statut) => {
    const p = new Map([['2026-11-28', { statut, deleted: 0 }]])
    expect(statutDuJour('2026-11-28', p, new Set())).toEqual({ statut, source: 'MANUEL' })
  })
})

describe('dateLisible', () => {
  it.each([
    ['2026-11-30', 'lun. 30 nov.', 'Lundi 30 novembre'],
    ['2026-12-01', 'mar. 1 déc.', 'Mardi 1 décembre'],
    ['2026-03-01', 'dim. 1 mars', 'Dimanche 1 mars'],
    ['2024-02-29', 'jeu. 29 févr.', 'Jeudi 29 février'],
    ['2027-01-03', 'dim. 3 janv.', 'Dimanche 3 janvier'],
    ['2026-08-15', 'sam. 15 août', 'Samedi 15 août'],
  ])('%s', (iso, court, long) => {
    expect(dateLisible(iso)).toBe(court)
    expect(dateLisible(iso, true)).toBe(long)
  })

  it.each(['America/Los_Angeles', 'Pacific/Kiritimati', 'UTC', 'Europe/Paris'])('ne dépend pas du fuseau (%s)', (tz) => {
    process.env.TZ = tz
    expect(dateLisible('2026-03-29')).toBe('dim. 29 mars')
    expect(dateLisible('2026-10-25', true)).toBe('Dimanche 25 octobre')
  })

  it('noms des jours et des mois', () => {
    expect(NOMS_JOURS).toHaveLength(7)
    expect(NOMS_MOIS).toHaveLength(12)
    expect(NOMS_MOIS[11]).toBe('décembre')
  })
})

describe('joursDeLaSemaine / lundiDe', () => {
  const semaine = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']
  it.each([
    ['lundi', new Date(2026, 10, 30, 0, 0)],
    ['mardi', new Date(2026, 11, 1, 12, 0)],
    ['dimanche soir', new Date(2026, 11, 6, 23, 59)],
  ])('du lundi au dimanche (%s)', (_, d) => {
    expect(joursDeLaSemaine(d)).toEqual(semaine)
  })

  it('à cheval sur deux années', () => {
    expect(joursDeLaSemaine(new Date(2026, 11, 31))).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
  })

  it('année bissextile', () => {
    expect(joursDeLaSemaine(new Date(2024, 1, 29))).toEqual(['2024-02-26', '2024-02-27', '2024-02-28', '2024-02-29', '2024-03-01', '2024-03-02', '2024-03-03'])
  })

  it.each(['Europe/Paris', 'America/Los_Angeles', 'UTC'])('semaines de changement d\'heure (%s)', (tz) => {
    process.env.TZ = tz
    expect(joursDeLaSemaine(new Date(2026, 2, 29, 3, 30))).toEqual(['2026-03-23', '2026-03-24', '2026-03-25', '2026-03-26', '2026-03-27', '2026-03-28', '2026-03-29'])
    expect(joursDeLaSemaine(new Date(2026, 9, 25, 2, 30))).toEqual(['2026-10-19', '2026-10-20', '2026-10-21', '2026-10-22', '2026-10-23', '2026-10-24', '2026-10-25'])
    expect(joursDeLaSemaine(new Date(2026, 2, 30, 0, 15))).toEqual(['2026-03-30', '2026-03-31', '2026-04-01', '2026-04-02', '2026-04-03', '2026-04-04', '2026-04-05'])
  })

  it('lundiDe renvoie le lundi à minuit sans modifier la date reçue', () => {
    const d = new Date(2026, 11, 6, 18, 45)
    const l = lundiDe(d)
    expect([l.getFullYear(), l.getMonth(), l.getDate(), l.getHours(), l.getMinutes()]).toEqual([2026, 10, 30, 0, 0])
    expect(d.getDate()).toBe(6)
  })
})

describe('petits utilitaires', () => {
  it('unRM (Epley) seulement de 1 à 12 reps avec un poids', () => {
    expect(unRM(100, 1)).toBeCloseTo(103.33, 2)
    expect(unRM(100, 12)).toBeCloseTo(140, 5)
    expect(unRM(100, 13)).toBe(0)
    expect(unRM(0, 10)).toBe(0)
    expect(unRM(100, 0)).toBe(0)
    expect(unRM(null, 5)).toBe(0)
  })
  it('arrondi au demi-kilo (ou au pas donné)', () => {
    expect(arrondi(82.3)).toBe(82.5)
    expect(arrondi(82.2)).toBe(82)
    expect(arrondi(82.26, 0.1)).toBeCloseTo(82.3, 5)
  })
  it('formatKg', () => {
    expect(formatKg(80)).toBe('80 kg')
    expect(formatKg(82.5)).toBe('82,5 kg')
    expect(formatKg(0)).toBe('0 kg')
    expect(formatKg(null)).toBe('–')
    expect(formatKg(undefined)).toBe('–')
  })
  it('durées lisibles : secondes sous 1 min, sinon minutes et secondes', () => {
    expect(dureeLisible(0)).toBe('0 s')
    expect(dureeLisible(45)).toBe('45 s')
    expect(dureeLisible(59.6)).toBe('1 min')
    expect(dureeLisible(60)).toBe('1 min')
    expect(dureeLisible(90)).toBe('1 min 30 s')
    expect(dureeLisible(480)).toBe('8 min')
    expect(dureeLisible(605)).toBe('10 min 5 s')
    expect(dureeLisible(3600)).toBe('1 h')
    expect(dureeLisible(3900)).toBe('1 h 05 min')
    expect(dureeLisible(-5)).toBe('0 s')
    expect(dureeLisible(undefined)).toBe('0 s')
    expect(resumeSerie({ dureeS: 480 }, 'duree')).toBe('8 min')
    expect(resumeSerie({ dureeS: 40 }, 'duree')).toBe('40 s')
  })

  it('resumeSerie selon le type', () => {
    expect(resumeSerie({ poidsKg: 80, reps: 8 }, 'charge')).toBe('80 kg × 8')
    expect(resumeSerie({ poidsKg: 22.5, reps: 10 }, undefined)).toBe('22,5 kg × 10')
    expect(resumeSerie({ poidsKg: 0, reps: 12 }, 'corps')).toBe('12 reps')
    expect(resumeSerie({ poidsKg: null, reps: 12 }, 'corps')).toBe('12 reps')
    expect(resumeSerie({ poidsKg: 5, reps: 10 }, 'corps')).toBe('5 kg × 10')
    expect(resumeSerie({ dureeS: 45 }, 'duree')).toBe('45 s')
    expect(resumeSerie({ dureeS: null }, 'duree')).toBe('0 s')
  })
})
