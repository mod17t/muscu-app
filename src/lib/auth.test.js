import { describe, it, expect, beforeEach } from 'vitest'
import {
  problemeMotDePasse, messageErreurAuth, nettoyerAdresse, lireJetonsRecuperation, oublierJetonsRecuperation, ROUTE_RECUPERATION,
} from './auth'

describe('problemeMotDePasse', () => {
  it.each([
    ['', 'trop court'],
    ['abc123', 'trop court'],
    ['abcdefghij', 'lettre et un chiffre'],
    ['1234567890', 'lettre et un chiffre'],
    ['a' + 'é'.repeat(36) + '1', 'trop long'], // 74 octets en UTF-8 (lettre ASCII exigée, comme Supabase)
  ])('%s -> refusé (%s)', (mdp, motif) => {
    expect(problemeMotDePasse(mdp)).toContain(motif)
  })
  it('accepte 10 caractères avec lettres et chiffres', () => {
    expect(problemeMotDePasse('abcdefghi1')).toBeNull()
    expect(problemeMotDePasse('a1'.repeat(36))).toBeNull() // 72 octets pile
  })
  it('compte les caractères, pas les unités UTF-16 (emoji)', () => {
    expect(problemeMotDePasse('💪💪💪💪a1')).toContain('trop court')
  })
  it('refuse ce qui n\'est pas une chaîne', () => {
    expect(problemeMotDePasse(null)).toContain('trop court')
    expect(problemeMotDePasse(12345678901)).toContain('trop court')
  })
})

describe('messageErreurAuth : toujours un message clair en français, jamais le texte du serveur', () => {
  it.each([
    [{ name: 'AuthRetryableFetchError', message: 'Failed to fetch' }, 'Pas de réseau'],
    [{ message: 'Load failed' }, 'Pas de réseau'],
    [{ code: 'invalid_credentials', message: 'Invalid login credentials' }, 'Email ou mot de passe incorrect.'],
    [{ code: 'email_not_confirmed' }, 'Confirme d\'abord ton email'],
    [{ message: 'Database error saving new user' }, 'Inscriptions fermées'],
    [{ code: 'user_already_exists' }, 'Un compte existe déjà'],
    [{ code: 'weak_password' }, 'Mot de passe trop faible'],
    [{ code: 'same_password' }, 'différent de l\'ancien'],
    [{ code: 'email_address_invalid' }, 'Adresse email invalide.'],
    [{ status: 429, code: 'over_request_rate_limit' }, 'Trop d\'essais'],
    [{ code: 'session_not_found' }, 'Lien ou session expirés'],
    [{ message: 'relation "auth.users" does not exist <script>' }, 'Une erreur est survenue'],
    [null, 'Une erreur est survenue'],
  ])('%o', (e, attendu) => {
    const m = messageErreurAuth(e)
    expect(m).toContain(attendu)
    expect(m).not.toContain('<script>')
  })
})

describe('nettoyerAdresse : les jetons d\'un lien d\'email ne restent pas dans l\'adresse', () => {
  let historique
  const hist = { state: { k: 1 }, replaceState: (state, _t, url) => historique.push({ state, url }) }
  const loc = (pathname, search = '', hash = '') => ({ pathname, search, hash })
  beforeEach(() => { historique = []; oublierJetonsRecuperation() })

  it('page de récupération : jetons gardés en mémoire puis retirés de l\'adresse', () => {
    nettoyerAdresse(loc(ROUTE_RECUPERATION, '', '#access_token=a.b.c&refresh_token=r1&type=recovery&expires_in=3600'), hist)
    expect(historique).toEqual([{ state: { k: 1 }, url: ROUTE_RECUPERATION }])
    expect(lireJetonsRecuperation()).toEqual({ accessToken: 'a.b.c', refreshToken: 'r1', type: 'recovery', erreur: false })
  })

  it('ailleurs (ex. confirmation d\'inscription) : jetons retirés et jamais gardés', () => {
    nettoyerAdresse(loc('/', '?utm=1&code=abc', '#access_token=x.y.z&refresh_token=r&type=signup'), hist)
    expect(historique).toEqual([{ state: { k: 1 }, url: '/?utm=1' }])
    expect(lireJetonsRecuperation()).toBeNull()
  })

  it('lien en erreur (expiré) : noté comme erreur', () => {
    nettoyerAdresse(loc(ROUTE_RECUPERATION, '?error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid'), hist)
    expect(historique[0].url).toBe(ROUTE_RECUPERATION)
    expect(lireJetonsRecuperation().erreur).toBe(true)
  })

  it('adresse normale : on ne touche à rien', () => {
    nettoyerAdresse(loc('/progres', '?vue=poids', '#haut'), hist)
    expect(historique).toEqual([])
  })
})
