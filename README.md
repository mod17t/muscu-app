# Muscu — suivi d'entraînement (PWA iPhone)

Une appli web installable sur l'iPhone, sans passer par l'App Store, pour suivre tes séances, tes temps de repos, ta progression et ta présence à la salle.

- **Hors ligne d'abord** : tout est enregistré sur le téléphone (IndexedDB), même sans réseau à la salle.
- **Cloud** : synchro automatique avec Supabase dès qu'il y a du réseau. Tu retrouves tout sur un autre téléphone.
- **Notification de fin de repos**, même écran verrouillé (iOS 16.4+).
- **Suggestion de charge** : quand tu atteins le haut de la fourchette sur toutes les séries, l'appli propose +2,5 kg la fois suivante.
- **Suivi du poids de corps** avec tendance mensuelle (objectif +0,5 à +1 kg / mois) et rappel de pesée chaque semaine.
- **Programme par défaut** : Upper / Lower / Full body + Bonus bras + Bonus abdos (repris de la page Notion « Programme muscu — Physique en V »). Tu peux créer tes propres entraînements.

## Stack

| Partie | Techno |
|---|---|
| Interface | React 19 + Vite + Tailwind CSS 4 |
| Appli installable / hors ligne | vite-plugin-pwa (service worker `src/sw.js`) |
| Base locale | Dexie (IndexedDB) — `src/lib/db.js` |
| Cloud | Supabase : Postgres + Auth (code par email) + Cron + Edge Function |
| Hébergement | Vercel |

## Arborescence

```
src/
  lib/db.js               base locale (tables du diagramme de classes)
  lib/programmeDefaut.js  programme Upper / Lower / Full / bonus
  lib/sync.js             synchro local <-> Supabase
  lib/minuteur.jsx        minuteur de repos (basé sur l'heure de fin)
  lib/push.js             abonnement aux notifications + NotifRepos
  lib/seanceActive.js     séance en cours, rotation des programmes
  pages/                  un fichier par écran
  sw.js                   service worker (cache + notifications)
supabase/
  migrations/             SQL à exécuter dans Supabase
  functions/send-push/    edge function qui envoie les notifications
```

## Tests

```bash
npm test
```

## Lancer en local

```bash
npm install
cp .env.example .env.local   # puis remplis les 3 variables (optionnel : sans elles, l'appli marche en 100 % local)
npm run dev
```

## Mise en ligne (à faire une seule fois)

### 1. Supabase (base de données)

1. Crée un compte sur [supabase.com](https://supabase.com) puis un projet (offre gratuite).
2. **SQL Editor** → colle et exécute, dans l'ordre, `supabase/migrations/20261130000000_schema.sql` puis `supabase/migrations/20261130000200_pesees.sql`.
3. **Authentication → Email Templates → Magic Link** : ajoute le code dans le mail, par exemple :
   ```html
   <h2>Ton code de connexion</h2>
   <p style="font-size:28px;letter-spacing:6px"><b>{{ .Token }}</b></p>
   ```
   > Pourquoi un code et pas seulement le lien ? Sur iPhone, le lien s'ouvre dans Safari et pas dans l'appli installée (ce sont deux espaces séparés). Avec le code, tu restes dans l'appli. C'est le même email, sans mot de passe.
4. **Project Settings → API** : note l'URL du projet et la clé `anon` (publique).

### 2. Clés pour les notifications (VAPID)

```bash
npx web-push generate-vapid-keys
```
Garde la clé publique et la clé privée. **La clé privée ne doit jamais aller dans GitHub.**

### 3. Edge function `send-push`

```bash
npx supabase login
npx supabase link --project-ref TON_ID_DE_PROJET
npx supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:ton@email.fr CRON_SECRET=une-longue-phrase-secrete
npx supabase functions deploy send-push --no-verify-jwt
```

### 4. Cron des notifications

Dans **SQL Editor** :
```sql
select vault.create_secret('https://TON_ID_DE_PROJET.supabase.co', 'project_url');
select vault.create_secret('la-meme-phrase-que-CRON_SECRET', 'cron_secret');
```
Puis exécute `supabase/migrations/20261130000100_cron_notifs.sql`.

Toutes les 5 secondes, une requête SQL regarde s'il y a une notif à envoyer. La fonction n'est appelée que si c'est le cas, donc ça reste gratuit. Une notif peut arriver jusqu'à 5 s après la fin du repos.

### 5. Vercel (hébergement)

1. Sur [vercel.com](https://vercel.com), **Add New → Project** → importe le dépôt GitHub `muscu-app`.
2. Ajoute les variables d'environnement :
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_VAPID_PUBLIC_KEY`
3. Déploie. Chaque `git push` sur `main` redéploie automatiquement.
4. Dans Supabase, **Authentication → URL Configuration** : mets l'URL Vercel comme *Site URL*.

### 6. Sur l'iPhone

1. Ouvre l'URL Vercel dans **Safari**.
2. Bouton **Partager** → **Sur l'écran d'accueil**.
3. Ouvre l'appli depuis l'icône → **Réglages** (roue dentée sur l'accueil) :
   - connecte-toi avec ton email + le code reçu ;
   - **Activer les notifications**.

## Bon à savoir

- Le minuteur se base sur l'heure de fin : il reste juste même si iOS met l'appli en pause. Le bip ne sonne que si l'appli est à l'écran ; la notification, elle, arrive même écran verrouillé.
- Sans réseau à la salle, pas de notification : le bip prend le relais, et la séance est synchronisée plus tard.
- **Réglages → Sauvegarde en fichier** exporte toutes tes données en JSON (à ranger dans iCloud Drive), en plus du cloud.
- Le calendrier marque « présent » automatiquement les jours avec une séance. Tu peux corriger chaque jour à la main (présent, absent, repos, malade).
