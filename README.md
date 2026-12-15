<div align="center">

<img src=".github/assets/logo.png" alt="Hackathon Hunter" width="480">

<p>Tableau de bord privé qui affiche les hackathons repérés chaque jour par <code>hackathon-hunter</code>.</p>

[![CI](https://github.com/dinozaoro/hackathon-hunter-web/actions/workflows/ci.yml/badge.svg)](https://github.com/dinozaoro/hackathon-hunter-web/actions/workflows/ci.yml)
[![Licence](https://img.shields.io/github/license/dinozaoro/hackathon-hunter-web)](#)
[![Node](https://img.shields.io/badge/node-%3E%3D24-5BA03A?logo=nodedotjs&logoColor=white)](.nvmrc)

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

</div>

## Captures d'écran

| Connexion | Tableau de bord (mobile) |
| --- | --- |
| <img src=".github/assets/screenshots/login.png" alt="Page de connexion" width="480"> | <img src=".github/assets/screenshots/dashboard-mobile.png" alt="Tableau de bord sur mobile" width="240"> |

<img src=".github/assets/screenshots/dashboard.png" alt="Tableau de bord sur ordinateur" width="820">

<img src=".github/assets/screenshots/status.png" alt="Page État" width="820">

## Installation locale

Node.js 24 ou plus récent.

```bash
npm ci
cp .env.example .env.local   # puis remplir les valeurs
npm run dev                  # http://localhost:3000
```

`npm run lint`, `npm run typecheck`, `npm test` et `npm run build` lancent les mêmes vérifications que la CI.

## Variables d'environnement

| Variable | Description |
| --- | --- |
| `ALLOWED_EMAILS` | Emails autorisés, séparés par des virgules. |
| `PASSWORD_HASH` | Empreinte bcrypt du mot de passe. |
| `JWT_SECRET` | 32 caractères minimum (`openssl rand -base64 48`). Le changer déconnecte toutes les sessions. |
| `GH_TOKEN` | Jeton GitHub en lecture seule sur `hackathon-hunter`. |
| `GH_DATA_REPO` | Ex. `owner/hackathon-hunter`. |
| `GH_DATA_BRANCH` | Optionnel, `main` par défaut. |
| `USE_FIXTURES` | `true` pour utiliser `fixtures/` au lieu de GitHub (local, CI). |

## Génération du hash du mot de passe

```bash
node scripts/hash-password.mjs
```

Coller la valeur brute dans Vercel, et la forme échappée (`\$`) dans `.env.local`.

## Création du jeton GitHub

GitHub → Settings → Developer settings → Fine-grained tokens → Generate new token :
- **Repository access** : *Only select repositories* → `hackathon-hunter`
- **Permissions** : *Contents* → **Read-only**

## Déploiement sur Vercel

Importer le dépôt sur [vercel.com/new](https://vercel.com/new), ajouter les variables d'environnement (sans `USE_FIXTURES`), puis déployer.

## Workflow Git

Une branche par tâche (`feat/…`, `fix/…`, `docs/…`), commits [Conventional Commits](https://www.conventionalcommits.org/) en anglais, PR vers `main`, fusion quand la CI est verte :

```bash
gh pr merge --squash --auto --delete-branch
```

Pour rendre la CI obligatoire : **Settings → Rules → Rulesets → New branch ruleset** sur la branche par défaut, cocher *Require a pull request before merging* et *Require status checks to pass* avec `Lint, types, tests, build` et `Secret scan (gitleaks)`. Activer aussi **Settings → General → Allow auto-merge**.
