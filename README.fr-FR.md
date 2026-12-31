<h1 align="center">
  <picture>
    <img src="https://github.com/user-attachments/assets/37038107-f934-47c7-872c-0f577f38bfc4" width="340" alt="NocoBase">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/nocobase/nocobase/stargazers"><img src="https://img.shields.io/github/stars/nocobase/nocobase?style=flat&logo=github" alt="GitHub Stars"></a>
  <a href="./package.json"><img src="https://img.shields.io/badge/node-%3E%3D24-339933?style=flat&logo=node.js&logoColor=white" alt="Node.js 24+"></a>
  <a href="./LICENSE.txt"><img src="https://img.shields.io/badge/license-NocoBase%20License-blue?style=flat" alt="Licence"></a>
  <a href="https://docs.nocobase.com/"><img src="https://img.shields.io/badge/docs-docs.nocobase.com-black?style=flat" alt="Documentation"></a>
  <a href="https://forum.nocobase.com/"><img src="https://img.shields.io/badge/community-forum-orange?style=flat" alt="Forum communautaire"></a>
</p>

<p align="center">
  <a href="https://trendshift.io/repositories/4112" target="_blank"><img src="https://trendshift.io/api/badge/repositories/4112" alt="nocobase/nocobase | Trendshift" style="width: 250px; height: 55px;" width="250" height="55"/></a>
  <a href="https://www.producthunt.com/posts/nocobase?embed=true&utm_source=badge-top-post-topic-badge&utm_medium=badge&utm_souce=badge-nocobase" target="_blank"><img src="https://api.producthunt.com/widgets/embed-image/v1/top-post-topic-badge.svg?post_id=456520&theme=light&period=weekly&topic_id=267" alt="NocoBase | Product Hunt" style="width: 250px; height: 54px;" width="250" height="54" /></a>
</p>

<p align="center">
  <a href="./README.md">English</a> | <a href="./README.es-ES.md">Español</a> | Français | <a href="./README.de-DE.md">Deutsch</a> | <a href="./README.pt-BR.md">Português</a> | <a href="./README.ru-RU.md">Русский</a> | <a href="./README.id-ID.md">Bahasa Indonesia</a> | <a href="./README.vi-VN.md">Tiếng Việt</a> | <a href="./README.zh-CN.md">简体中文</a> | <a href="./README.zh-TW.md">繁體中文</a> | <a href="./README.ja-JP.md">日本語</a> | <a href="./README.ko-KR.md">한국어</a>
</p>

**Créez avec l’IA. Sur NocoBase.**

NocoBase est le socle open source pour créer des logiciels métier avec l’IA. Il intègre plus de 30 fonctions d’entreprise prêtes à l’emploi — authentification, permissions, organisation, validations — afin que vos agents de code s’appuient sur des briques éprouvées et livrent plus vite des systèmes fiables.

https://github.com/user-attachments/assets/7b83afd9-d397-4628-b7e2-31cab8fcfc0d

[Site web](https://www.nocobase.com/fr-FR/) · [Fonctionnalités](https://www.nocobase.com/fr-FR/features/) · [Documentation](https://docs.nocobase.com/) · [Démarrage rapide](#démarrage-rapide) · [NocoBase Studio](https://www.nocobase.com/fr-FR/studio/) · [Applications open source](https://www.nocobase.com/fr-FR/solutions/) · [Éditions et tarifs](https://www.nocobase.com/fr-FR/pricing/) · [Communauté](https://forum.nocobase.com/)

> Vous cherchez la plateforme no-code NocoBase 2 ? Consultez la [branche `2.0`](https://github.com/nocobase/nocobase/tree/2.0) et [nocode.nocobase.com](https://nocode.nocobase.com/).

## Pourquoi partir sur NocoBase

**L’IA code vite. Pourquoi recréer le socle à chaque projet ?**

- **Les fonctions communes sont complexes à recréer**

  Authentification, droits fins, validations et structures d’organisation regorgent de cas limites. Les reconstruire de zéro avec l’IA — interfaces d’administration comprises — expose à des failles difficiles à vérifier. NocoBase fournit ces briques dans un socle open source maintenu en continu, pour que vos agents de code se concentrent sur votre logique métier.

- **L’architecture varie selon les équipes et les modèles**

  Chaque développeur et chaque modèle code à sa manière. Au fil des itérations, le code perd sa cohérence et devient difficile à tester ou à reprendre. NocoBase apporte une structure uniforme, des règles dans `AGENTS.md` et des skills synchronisées avec chaque version afin de garder l’architecture stable dans la durée.

- **Le provisoire résiste mal à la croissance**

  Lorsqu’une application unique s’étend à plusieurs services, plusieurs apps ou plusieurs clients, un montage improvisé oblige souvent à tout réécrire. NocoBase prend nativement en charge la reprise ciblée de code par page ou par API (`eject`), ainsi que le multi-portail, le multi-application, le multi-tenant et la haute disponibilité.

Votre code métier reste dans votre propre dépôt Git. Une fois déployée, chaque application tourne de façon autonome, sans dépendre de vos outils de code ni de Studio.

## Plus de 30 fonctions métier prêtes à l’emploi

| Domaine                               | Capacités intégrées                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Identité et accès**                 | [Authentification](https://www.nocobase.com/fr-FR/features/authentication/) (OIDC, connexion sociale, LDAP, 2FA, passkeys, clés API), [Permissions](https://www.nocobase.com/fr-FR/features/permissions/) (page, action, ligne et champ), [Organisation](https://www.nocobase.com/fr-FR/features/organization/), [Journaux d’audit](https://www.nocobase.com/fr-FR/features/audit/)                                       |
| **Workflow et collaboration**         | [Validations](https://www.nocobase.com/fr-FR/features/approvals/) (flux en code et éditeur visuel, vote, délégation, pré-revue par agent), [Cycles de vie d’enregistrements](https://www.nocobase.com/fr-FR/features/lifecycles/), [Notifications](https://www.nocobase.com/fr-FR/features/notifications/) (in-app, e-mail, SMS, Feishu, DingTalk, Web Push), [Messagerie](https://www.nocobase.com/fr-FR/features/mail/) |
| **Données et fichiers**               | [Base de données](https://www.nocobase.com/fr-FR/features/database/) (connexions multiples, migrations versionnées et retours arrière), [Stockage de fichiers](https://www.nocobase.com/fr-FR/features/storage/) (local et S3/OSS, aperçu navigateur, droits par enregistrement), [Impression sur modèles](https://www.nocobase.com/fr-FR/features/printing/) (Word / Excel / PowerPoint)                                 |
| **IA**                                | [Agents métier](https://www.nocobase.com/fr-FR/features/agents/) (modèles cloud et locaux, permissions héritées, validation humaine), [Base de connaissances](https://www.nocobase.com/fr-FR/features/knowledge/) (versions et revues, recherche plein texte et sémantique, citations)                                                                                                                                    |
| **Développement et extensions**       | [Code prêt pour les agents](https://www.nocobase.com/fr-FR/features/agent-ready/) (structure cohérente, conventions, skills et CLI), [Plugins et eject](https://www.nocobase.com/fr-FR/features/plugins/) (`eject` par page ou par API), [Tâches et messagerie](https://www.nocobase.com/fr-FR/features/jobs/) (tâches planifiées, files persistantes, messagerie transactionnelle)                                       |
| **Multi-application et exploitation** | [Déploiement et mises à jour](https://www.nocobase.com/fr-FR/features/deployment/) (mises à jour standardisées et retour arrière automatique), [Multi-portail et multi-application](https://www.nocobase.com/fr-FR/features/multi-app/), [Multi-tenant](https://www.nocobase.com/fr-FR/features/multi-tenant/), [Haute disponibilité](https://www.nocobase.com/fr-FR/features/high-availability/)                         |

**Aucune dépendance à un outil de code, un modèle ou une base de données :**

- **Agents de code** : Claude Code, Codex, OpenCode, Cursor et plus de 20 autres
- **Modèles** : Claude, GPT, Gemini, DeepSeek, Qwen, Kimi, GLM, Ollama (local) et toute API compatible OpenAI
- **Bases de données** : PostgreSQL, MySQL, SQL Server, Oracle, SQLite, ainsi que Dameng, KingbaseES et OceanBase

## Démarrage rapide

Nécessite **Node.js 24+**, **pnpm 11.11+** et Git. Sous Windows, utilisez WSL (Ubuntu). Les étapes ci-dessous démarrent avec SQLite, sans serveur de base de données séparé.

### 1. Créer et lancer une application

**Avec un agent de code (recommandé) :** Ouvrez Claude Code, Codex, Cursor, OpenCode ou tout autre agent dans un dossier vide et envoyez :

```text
Read https://docs.nocobase.com/manual/start/create-and-start/ and create a local NocoBase 3 app in this empty directory using the default template and SQLite. Start it and share the local URL and initial sign-in credentials.
```

<details>
<summary>Ou créer l’application manuellement dans le terminal</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app my-app
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. Se connecter et construire une première fonction métier

Ouvrez l’URL renvoyée par votre agent ou `pnpm dev` (par exemple `http://127.0.0.1:13000/main/`, en conservant `/main/`) et connectez-vous avec le compte administrateur par défaut : identifiant `nocobase`, mot de passe `admin123`.

Depuis la racine du projet, décrivez ensuite un besoin métier à votre agent de code :

```text
Crée la gestion des clients. Chaque client possède un nom, des coordonnées, des notes, un commercial assigné, une date de prochain suivi et un statut (prospect, en cours ou gagné).
Les utilisateurs peuvent créer, consulter, modifier et supprimer des clients, rechercher par nom et filtrer par statut.
Les responsables commerciaux gèrent tous les clients ; les commerciaux voient uniquement les clients qui leur sont assignés et peuvent mettre à jour leur statut ; les utilisateurs en lecture seule consultent tous les clients sans modification.
```

Décrivez uniquement vos règles métier. Votre agent s’appuie sur les skills intégrées pour produire migrations, routes API, règles d’accès, pages et tests dans une architecture cohérente. Consultez le [guide de démarrage rapide](https://docs.nocobase.com/manual/start/create-and-start/) pour d’autres bases de données et le déploiement en production (Docker / PM2).

## Stack technique et structure du projet

NocoBase repose sur une stack TypeScript full-stack standard, sans langage propriétaire ni métadonnées fermées :

- **Backend** : Node.js 24+, TypeScript, Hono, Better Auth, `@nocobase/db` (couche de données basée sur Knex et migrations versionnées)
- **Frontend** : React, Vite, Tailwind CSS, Base UI / shadcn (`ui-library`), TanStack Table / Query, React Router, React Hook Form, ECharts, TipTap, React Flow
- **Qualité et déploiement** : Vitest, Playwright, Oxlint, Prettier, Docker, PM2, `@nocobase/app-installer`

Chaque application générée adopte une arborescence claire, immédiatement lisible par les développeurs comme par les agents :

```text
my-app/
├── AGENTS.md                 # Règles d’architecture et conventions lues par les agents de code
├── .agents/skills/           # Skills synchronisées par version pour le développement, les plugins, les mises à jour et le déploiement
├── client/                   # Pages React, composants, traductions et thème
├── server/                   # Routes API Hono, logique métier et plugins
├── database/                 # Migrations de schéma et données initiales (historique immuable)
├── cli/                      # Commandes CLI propres à l’application
└── tests/                    # Tests unitaires, tests de permissions API et tests navigateur Playwright
```

Lors d’une mise à jour, `pnpm nocobase skills sync` met à jour les skills embarquées et fusionne les évolutions du modèle sans écraser votre code métier ni vos migrations exécutées.

<details>
<summary>Explorer la structure du dépôt</summary>

| Dossier               | Contenu                                                                                                                                                                                     |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | Runtime applicatif (`app-server`, `app-client`, `app-cli`, `app-skills`, `app-websocket`, `app-host`, `agent-runner`)                                                                       |
| `packages/plugins/`   | Plugins fonctionnels (authentification, autorisations, organisation, validations, fichiers, notifications, messagerie, planificateur, agents, connaissances, releases, etc.)                |
| `packages/libs/`      | Bibliothèques autonomes (`db` et dialectes SQL, `lifecycle`, `authorization`, `secrets`, `audit`, `queue`, `jobs`, `message-broker`, `realtime`, `drive`, `i18n`, `mailer`, `backup`, etc.) |
| `packages/templates/` | Modèle de démarrage généré par `create-app` (`app-template-default`)                                                                                                                        |
| `packages/examples/`  | Plugins d’exemple illustrant chaque brique intégrée                                                                                                                                         |
| `packages/tools/`     | Outils de génération, tests, installation et build (`create-app`, `create-plugin`, `app-installer`, `app-testing`, `dev-config`)                                                            |
| `ui-library/`         | Bibliothèque partagée de composants React sur Tailwind CSS et Base UI / shadcn                                                                                                              |
| `skills/`             | Skills globales pour agents (`nocobase-create-app`, `nocobase-app-installer`, `nocobase-app-plugin-development`)                                                                            |

</details>

## NocoBase Studio et applications open source

Vous pouvez développer, déployer et exploiter vos applications métier en totale autonomie avec NocoBase seul. Pour aller plus loin, il s’associe naturellement avec :

- **[NocoBase Studio](https://www.nocobase.com/fr-FR/studio/)** — Plateforme d’entreprise de développement et de livraison d’applications par IA, déployée de manière centralisée et entièrement optionnelle. La DSI configure une fois environnements, droits, critères qualité et politiques de mise en production afin que chaque service puisse exprimer ses besoins en langage courant sur ordinateur ou mobile, valider les aperçus et déployer automatiquement. Les outils de code avancent en parallèle 24 h/24 avec tests automatisés et revues multi-modèles ; même si Studio est arrêté, vos applications déployées continuent de tourner de façon autonome. Voir [installer Studio](https://docs.nocobase.com/studio/setup/).
- **[NocoBase Apps](https://www.nocobase.com/fr-FR/solutions/)** — Applications métier open source avec IA, prêtes à l’emploi et personnalisables avec vos outils de code ou Studio :
  - [NocoCRM](https://www.nocobase.com/fr-FR/solution-crm/) (ventes et relation client)
  - [NocoITAM](https://www.nocobase.com/fr-FR/solution-itam/) (gestion des actifs IT)
  - [NocoSupport](https://www.nocobase.com/fr-FR/solution-support/) (support client et tickets)
  - [NocoReach](https://www.nocobase.com/solution-reach/) (contenu et croissance)

## Éditions, communauté et licence

NocoBase Community est gratuit et open source sous le [contrat de licence NocoBase](./LICENSE.txt), sans limite d’utilisateurs ni d’applications — prêt pour vos systèmes internes en production et vos livraisons clients. Lorsque vous avez besoin de validations visuelles, de connexion d’entreprise, de multi-tenant, de haute disponibilité ou d’un support officiel, Professional et Enterprise proposent des licences perpétuelles à achat unique. Voir [Éditions et tarifs](https://www.nocobase.com/fr-FR/pricing/) et [Licence](https://www.nocobase.com/license/).

- **Documentation** : [docs.nocobase.com](https://docs.nocobase.com/)
- **Forum communautaire** : [forum.nocobase.com](https://forum.nocobase.com/)
- **Bugs et suggestions** : [GitHub Issues](https://github.com/nocobase/nocobase/issues)
- **Contribuer** : Merci de lire [AGENTS.md](./AGENTS.md) avant de modifier ce dépôt
