<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-horizontal-dark.svg">
  <img src=".github/assets/logo-horizontal.svg" alt="Hackathon Hunter" width="520">
</picture>

<p>Tableau de bord privé qui affiche les hackathons repérés chaque jour par <code>hackathon-hunter</code>.</p>

[![CI](https://github.com/dinozaoro/hackathon-hunter-web/actions/workflows/ci.yml/badge.svg)](https://github.com/dinozaoro/hackathon-hunter-web/actions/workflows/ci.yml)
[![Licence](https://img.shields.io/github/license/dinozaoro/hackathon-hunter-web)](#)
[![Node](https://img.shields.io/badge/node-%3E%3D24-5BA03A?logo=nodedotjs&logoColor=white)](.nvmrc)

</div>

## Présentation

Hackathon Hunter Web ne cherche aucun hackathon lui-même. Le dépôt privé `hackathon-hunter` produit deux fichiers JSON (`data/hackathons.json` et `data/status.json`), et cette application :

1. protège l'accès par une page de connexion (un compte partagé, deux emails autorisés) ;
2. lit ces fichiers **côté serveur uniquement** via l'API GitHub ;
3. les affiche dans un tableau de bord en français, pensé pour le mobile.

Le navigateur ne contacte jamais GitHub et ne voit jamais le jeton.

## Fonctionnalités

- **Connexion** : email + mot de passe, bouton afficher/masquer, erreur annoncée aux lecteurs d'écran, limitation des tentatives.
- **Tableau de bord** : nombre de hackathons actifs, nouveaux (moins de 48 h), dates limites de la semaine, graphique hachuré des trouvailles sur 7 jours.
- **Onglets** Tous / En ligne / Madagascar.
- **Filtres** : inscription ouverte, thème, source, recherche par nom (sans tenir compte des accents), hackathons terminés masqués par défaut.
- **Tris** : date limite la plus proche (par défaut), date de début, plus récent.
- **Cartes** : lieu, dates, compte à rebours (`J-3`), thèmes, prix, source, lien vers le site officiel ; badges « Nouveau » et « À vérifier » ; bordure orange si la date limite est à moins de 3 jours.
- **Page État** : dernière exécution, durée, état de chaque source, erreurs.
- **Alerte** orange si la dernière exécution date de plus de 26 heures (page État et tableau de bord).
- Dates en français, fuseau `Indian/Antananarivo`.

## Captures d'écran

Captures réalisées avec les données d'exemple de `fixtures/`.

| Connexion | Tableau de bord (mobile) |
| --- | --- |
| <img src=".github/assets/screenshots/login.png" alt="Page de connexion" width="480"> | <img src=".github/assets/screenshots/dashboard-mobile.png" alt="Tableau de bord sur mobile" width="240"> |

<img src=".github/assets/screenshots/dashboard.png" alt="Tableau de bord sur ordinateur" width="820">

<img src=".github/assets/screenshots/status.png" alt="Page État" width="820">

## Installation locale

Prérequis : Node.js 24 ou plus récent (voir `.nvmrc`).

```bash
git clone https://github.com/dinozaoro/hackathon-hunter-web.git
cd hackathon-hunter-web
npm ci
cp .env.example .env.local   # puis remplir les valeurs (voir ci-dessous)
npm run dev                  # http://localhost:3000
```

Avec `USE_FIXTURES=true`, l'application utilise les données d'exemple de `fixtures/` : pas besoin de jeton GitHub pour développer.

Commandes utiles :

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run lint` | ESLint |
| `npm run typecheck` | Vérification des types (`tsc --noEmit`) |
| `npm test` | Tests Vitest |
| `npm run build` | Build de production |

## Variables d'environnement

Toutes sont lues **côté serveur**. Aucune ne commence par `NEXT_PUBLIC_` : elles ne sont jamais envoyées au navigateur.

| Variable | Obligatoire | Description |
| --- | --- | --- |
| `ALLOWED_EMAILS` | oui | Emails autorisés, séparés par des virgules (casse ignorée). |
| `PASSWORD_HASH` | oui | Empreinte bcrypt du mot de passe partagé (voir plus bas). |
| `JWT_SECRET` | oui | Clé de signature des sessions, 32 caractères minimum. Ex. : `openssl rand -base64 48`. |
| `GH_TOKEN` | en production | Jeton GitHub fine-grained, lecture seule sur `hackathon-hunter`. |
| `GH_DATA_REPO` | en production | Dépôt des données, ex. `owner/hackathon-hunter`. |
| `GH_DATA_BRANCH` | non | Branche lue (par défaut `main`). |
| `USE_FIXTURES` | non | `true` pour utiliser `fixtures/` au lieu de GitHub (local et CI). |

## Génération du hash du mot de passe

```bash
node scripts/hash-password.mjs
```

Le script demande le mot de passe sans l'afficher (12 caractères minimum) et imprime deux formes de l'empreinte :

- la **valeur brute**, à coller telle quelle dans Vercel ;
- la forme pour **`.env.local`**, où chaque `$` est échappé en `\$` (sinon Next.js interprète les `$` comme des variables).

## Création du jeton GitHub

1. GitHub → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. **Resource owner** : le propriétaire du dépôt `hackathon-hunter`.
3. **Repository access** : *Only select repositories* → `hackathon-hunter` uniquement.
4. **Permissions** → *Repository permissions* → **Contents : Read-only** (Metadata passe automatiquement en lecture seule). Rien d'autre.
5. Choisir une date d'expiration, générer, puis copier le jeton dans `GH_TOKEN`.

Les fichiers sont mis en cache 10 minutes côté serveur (1 minute en cas d'erreur) : un changement dans `hackathon-hunter` apparaît donc au plus tard 10 minutes après.

## Déploiement sur Vercel

1. Sur [vercel.com/new](https://vercel.com/new), importer `dinozaoro/hackathon-hunter-web` (framework détecté : Next.js).
2. Dans **Settings → Environment Variables**, ajouter pour *Production* (et *Preview* si besoin) : `ALLOWED_EMAILS`, `PASSWORD_HASH` (valeur brute), `JWT_SECRET`, `GH_TOKEN`, `GH_DATA_REPO`, `GH_DATA_BRANCH`. Ne pas définir `USE_FIXTURES`.
3. Déployer. Chaque fusion dans `main` redéploie la production ; chaque PR reçoit une URL de prévisualisation.

Avec la CLI : `vercel env add <NOM>` pour chaque variable, puis `vercel --prod`.

## Workflow Git

- On ne committe **jamais** directement sur `main`.
- Une branche par tâche : `feat/…`, `fix/…`, `docs/…`, `ci/…`, `refactor/…`, `chore/…`.
- Messages de commit et PR en anglais, au format [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`…).
- Chaque branche est livrée par une Pull Request vers `main`, fusionnée en **squash merge** avec suppression de la branche, uniquement si la CI est verte :

  ```bash
  gh pr merge --squash --auto --delete-branch
  ```

### CI

`.github/workflows/ci.yml` s'exécute sur chaque PR vers `main` et chaque push sur `main` :

| Job | Étapes |
| --- | --- |
| `Lint, types, tests, build` | `npm ci` (avec cache), ESLint, `tsc --noEmit`, Vitest, `next build` avec des variables factices |
| `Secret scan (gitleaks)` | Scan de tout l'historique Git à la recherche de secrets |

### Rendre la CI obligatoire sur `main`

Sans cette protection, `gh pr merge --auto` fusionne immédiatement, même si la CI échoue.

1. **Settings** → **General** → *Pull Requests* : cocher **Allow auto-merge** et **Automatically delete head branches**.
2. **Settings** → **Rules** → **Rulesets** → **New ruleset** → *New branch ruleset*.
3. Nom : `main`, **Enforcement status** : *Active*, **Target branches** : *Include default branch*.
4. Cocher **Restrict deletions**, **Block force pushes**, **Require a pull request before merging** (méthode autorisée : *Squash*).
5. Cocher **Require status checks to pass**, puis ajouter les deux checks `Lint, types, tests, build` et `Secret scan (gitleaks)` (ils apparaissent après une première exécution).
6. Enregistrer. `gh pr merge --squash --auto` attend désormais que les deux checks soient verts.

## Sécurité

- **Aucun identifiant dans le code** : emails, empreinte du mot de passe et clé JWT viennent des variables d'environnement.
- **Mot de passe** vérifié avec bcrypt ; la comparaison a lieu même si l'email est inconnu, et le message d'erreur est identique quel que soit le champ faux.
- **Session** : JWT HS256 signé avec `jose`, valable 7 jours, stocké uniquement dans un cookie `httpOnly`, `Secure`, `SameSite=Strict`. Il n'est jamais renvoyé dans le corps d'une réponse ni stocké dans `localStorage`.
- **Contrôle d'accès** : `proxy.ts` (nom de `middleware.ts` depuis Next.js 16) vérifie le JWT sur toutes les pages et routes API sauf `/login` et `/api/auth/login` (redirection pour les pages, 401 pour l'API). Les pages et routes de données revérifient la session.
- **Limitation des tentatives** : 5 échecs par IP sur 15 minutes. Le compteur vit en mémoire : en serverless, chaque instance a le sien, la protection est donc partielle. Pour une limite stricte, passer à un stockage partagé (Redis, etc.).
- **Données** : lues côté serveur avec un jeton en lecture seule limité à un dépôt, puis validées avec zod (les URL doivent être en `http(s)`).
- **En-têtes** : Content-Security-Policy, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
- **Secrets** : `.env*` est ignoré par Git (sauf `.env.example`), et gitleaks bloque toute clé committée par erreur.
- **Déconnecter toutes les sessions** : changer `JWT_SECRET` puis redéployer.

## Stack

![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-000000?style=for-the-badge&logo=shadcnui&logoColor=white)
![jose](https://img.shields.io/badge/jose-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![zod](https://img.shields.io/badge/zod-3E67B1?style=for-the-badge&logo=zod&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)
![ESLint](https://img.shields.io/badge/ESLint-4B32C3?style=for-the-badge&logo=eslint&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)
