# Muscu — suivi d'entraînement (PWA iPhone)

Une appli web installable sur l'iPhone, sans passer par l'App Store, pour suivre tes séances, tes temps de repos, ta progression et ta présence à la salle.

- **Hors ligne d'abord** : tout est enregistré sur le téléphone (IndexedDB), même sans réseau à la salle.
- **Cloud** : synchro automatique avec Supabase dès qu'il y a du réseau. Tu retrouves tout sur un autre téléphone.
- **7 plannings au choix** : V-Taper 4 jours, Upper Lower Full, Morgane, Morgane Gym Kley (haltères seulement), Push Pull Legs, Express 45 min, Sans matériel — et tes propres entraînements.
- **Séance** : fiche technique de chaque exercice (points clés, erreur à éviter, vidéo de démonstration), réglages au pouce, repos plein écran, chrono intégré pour les exercices en durée (lancé avec la série, enregistrement automatique à la fin), bilan de fin.
- **Recettes créées par Kader ou Morgane** : partagées entre les comptes invités (lecture pour tous, modification par l'auteur seulement), calories / protéines / prix calculés depuis les ingrédients du catalogue, et note sur 10 pour l'objectif de chacun (protéines, calories, prix, fruits et légumes).
- **Menu de la semaine** (onglet Nutrition) : composé par l'appli pour Kader ou pour Morgane (3, 5 ou 7 jours, 4 repas), apports minimum atteints chaque jour (calories, protéines) pour 50 € de courses maximum la semaine, différent à chaque fois, éventuellement à partir des favoris seulement ; chaque repas se change ou se choisit à la main ; la liste de courses se remplit en un appui, quantités ajustées aux portions.
- **Échauffement et étirements guidés** : adaptés au haut ou au bas du corps selon la séance, avec la consigne de chaque mouvement, une démo vidéo (recherche YouTube) et un minuteur ; désactivables dans Réglages.
- **Nutrition** : profils Kader et Morgane (repères, journée type), 105 aliments (apports et prix par portion), 47 recettes (filtres par aliment, tri par prix, petit budget, favoris).
- **Liste de courses** : basiques de la semaine en un geste, ingrédients d'une recette, saisie rapide (« 1 kg poulet »), rangée par rayon, total estimé, partage.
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
| Cloud | Supabase : Postgres + Auth (email + mot de passe) + Cron + Edge Function |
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

## Mise en ligne (déjà faite)

- **Site** : https://muscu-app-silk.vercel.app (Vercel, redéployé à chaque push sur `main`).
- **Supabase** : projet `ccmgwtggbjvajzzbvtwn` (Paris). URL et clé publique dans `src/config.js`.
- Migrations appliquées dans l'ordre : `20261130000000_schema.sql`, `20261130000100_cron.sql`, `20261201000000_planning.sql`, `20261201000100_courses.sql`, `20261201000200_menus.sql`, `20261201000300_recettes_perso.sql`.
- Edge function `send-push` déployée avec `verify_jwt = false` (elle vérifie elle-même la signature du cron).
- Aucun secret à saisir : le secret du cron et les clés VAPID sont générés côté serveur.
- Auth : email + mot de passe (10 caractères minimum, lettres et chiffres), email de confirmation, liens magiques désactivés.

### Inviter quelqu'un

Le premier compte créé est celui du propriétaire. Pour qu'une autre personne puisse s'inscrire, ajoute son email dans **Supabase > SQL Editor** :

```sql
insert into public.emails_autorises (email) values ('prenom@exemple.fr');
```

Chacun ne voit que ses propres données (RLS). Le propriétaire du projet Supabase peut techniquement les voir dans le tableau de bord.

### Refaire l'installation sur un nouveau projet

1. Exécuter les migrations ci-dessus (SQL Editor), en remplaçant l'adresse du projet dans `20261130000100_cron.sql`.
2. Déployer `supabase/functions/send-push` (`npx supabase functions deploy send-push --no-verify-jwt`), puis la migration cron.
3. Authentication : Site URL et Redirect URL = l'adresse du site.
4. Mettre l'URL et la clé publique dans `src/config.js` et l'adresse dans `connect-src` de `vercel.json`.

## Bon à savoir

- Le minuteur se base sur l'heure de fin : il reste juste même si iOS met l'appli en pause. Le bip ne sonne que si l'appli est à l'écran ; la notification, elle, arrive même écran verrouillé.
- Sans réseau à la salle, pas de notification : le bip prend le relais, et la séance est synchronisée plus tard.
- **Réglages → Sauvegarde en fichier** exporte toutes tes données en JSON (à ranger dans iCloud Drive), en plus du cloud.
- Le calendrier marque « présent » automatiquement les jours avec une séance. Tu peux corriger chaque jour à la main (présent, absent, repos, malade).
