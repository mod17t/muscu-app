import { describe, it, expect } from 'vitest'
import { fourchette, suggestionCharge, unRM } from './stats'

const ligne = { seriesCibles: 3, repsCibles: '6-10' }
const s = (poidsKg, reps) => ({ poidsKg, reps })

describe('fourchette', () => {
  it('lit les formats du programme', () => {
    expect(fourchette('6-10')).toEqual({ bas: 6, haut: 10 })
    expect(fourchette('15')).toEqual({ bas: 15, haut: 15 })
    expect(fourchette('10 / jambe')).toEqual({ bas: 10, haut: 10 })
    expect(fourchette('')).toBeNull()
  })
})

describe('suggestion de charge', () => {
  it('propose +2,5 kg et le bas de la fourchette quand tout est au max', () => {
    expect(suggestionCharge([s(24, 10), s(24, 10), s(24, 11)], ligne, 'charge')).toMatchObject({ poidsKg: 26.5, reps: 6 })
  })
  it('ne propose rien si une série est en dessous', () => {
    expect(suggestionCharge([s(24, 10), s(24, 9), s(24, 10)], ligne, 'charge')).toBeNull()
  })
  it('ne propose rien s\'il manque des séries', () => {
    expect(suggestionCharge([s(24, 10), s(24, 10)], ligne, 'charge')).toBeNull()
  })
  it('ignore les exercices au poids du corps sans lest et les durées', () => {
    expect(suggestionCharge([s(0, 10), s(0, 10), s(0, 10)], ligne, 'corps')).toBeNull()
    expect(suggestionCharge([{ dureeS: 60 }, { dureeS: 60 }, { dureeS: 60 }], ligne, 'duree')).toBeNull()
  })
  it('marche avec du lest', () => {
    expect(suggestionCharge([s(5, 10), s(5, 10), s(5, 10)], ligne, 'corps')).toMatchObject({ poidsKg: 7.5 })
  })
})

it('1RM estimé (Epley)', () => {
  expect(unRM(100, 10)).toBeCloseTo(133.33, 1)
  expect(unRM(100, 20)).toBe(0)
})
