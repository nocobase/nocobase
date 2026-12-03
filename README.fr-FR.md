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

**IA + NocoBase. Construisez des systèmes métier fiables.**

NocoBase est la plateforme open source permettant aux entreprises de construire et d'exploiter des systèmes métier avec l'IA. Les humains définissent les besoins et prennent les décisions ; les agents écrivent le code et exécutent ; NocoBase garantit la fiabilité des systèmes et la maîtrise du processus.

Ce dépôt contient le code source de **NocoBase Core**, le socle applicatif open source conçu pour le développement avec l'IA. Chaque nouvelle application s'initialise avec plus de 30 briques prêtes à l'emploi, une architecture cohérente et des capacités d'IA intégrées, afin que les agents de programmation se concentrent sur votre logique métier et que les systèmes publiés fonctionnent de manière indépendante.

https://github.com/user-attachments/assets/927b89ca-2aa6-47b2-909b-734e56c0f543

[Site web](https://www.nocobase.com/fr-FR/) · [Aperçu de Core](https://www.nocobase.com/fr-FR/core/) · [Documentation](https://docs.nocobase.com/) · [Démarrage rapide](#démarrage-rapide) · [Studio](https://www.nocobase.com/fr-FR/studio/) · [Apps open source](https://www.nocobase.com/fr-FR/solutions/) · [Communauté](https://forum.nocobase.com/)

> Vous cherchez la plateforme no-code NocoBase 2 ? Consultez la [branche `2.0`](https://github.com/nocobase/nocobase/tree/2.0) et [nocode.nocobase.com](https://nocode.nocobase.com/).

## Pourquoi NocoBase Core

**L'IA écrit du code rapidement. Construire des systèmes métier fiables reste difficile.**

Même lorsque votre équipe développe déjà avec Claude Code, Codex, Cursor, OpenCode ou Antigravity, transformer une génération de code rapide en systèmes métier de production se heurte à trois problèmes d'ingénierie récurrents :

- **Reconstruire les modules de base de zéro**

  Les permissions, l'authentification, les moteurs de workflow, les circuits de validation et le stockage de fichiers sont complexes, remplis de cas limites et coûteux à vérifier lorsqu'ils sont générés de zéro par l'IA pour chaque projet. **NocoBase Core** fournit et maintient plus de 30 briques éprouvées prêtes à l'emploi, afin que les agents de programmation n'écrivent que votre logique métier et que les tests restent centrés sur vos propres fonctionnalités.

- **Une architecture qui dérive hors de contrôle**

  Changez de développeur, de modèle ou même de session, et l'IA tend à improviser différemment à chaque fois, rendant la base de code plus difficile à maintenir dans la durée. **NocoBase Core** fournit une structure de projet unique, des règles d'architecture `AGENTS.md` et des Skills de développement versionnées qui se synchronisent à chaque mise à niveau, maintenant votre système cohérent pendant des années.

- **Des assistants IA généralistes extérieurs aux systèmes métier**

  Les assistants IA autonomes ne peuvent pas lire en sécurité des données métier en direct, manquent de périmètres de permissions et de journaux d'audit, et ne peuvent que répondre à des questions au lieu d'exécuter le travail opérationnel. **NocoBase Core** intègre des services de modèles, l'orchestration d'agents métier et une base de connaissances IA versionnée, afin que les agents métier travaillent dans votre application 24h/24 et 7j/7 sous les permissions de leur propriétaire et demandent aux humains de confirmer les actions clés.

Votre code source métier reste dans votre propre dépôt Git, et les applications publiées s'exécutent de façon indépendante sans enfermement propriétaire.

## Démarrage rapide

Nécessite Node.js 24+ et pnpm 11. Sous Windows, utilisez WSL. Les étapes ci-dessous utilisent SQLite par défaut : aucun serveur de base de données séparé n'est requis.

### 1. Créer et démarrer une application

**Avec un agent de programmation (recommandé) :** Ouvrez Claude Code, Codex, Cursor, OpenCode, Antigravity ou tout autre agent de programmation dans un dossier vide et envoyez :

```text
Lis https://docs.nocobase.com/getting-started/develop-your-first-app/ et crée une application locale NocoBase 3 dans ce dossier vide avec le modèle par défaut et SQLite. Démarre-la et partage l'URL locale ainsi que les identifiants de connexion initiaux.
```

<details>
<summary>Ou créez-la manuellement depuis le terminal</summary>

```bash
PNPM_CONFIG_MINIMUM_RELEASE_AGE=0 pnpm create @nocobase/app@beta my-app --template-tag=beta
cd my-app
pnpm nocobase config init --dialect sqlite
pnpm nocobase config check
pnpm dev
```

</details>

### 2. Se connecter

Ouvrez l'URL `Local:` renvoyée par votre agent de programmation ou affichée par `pnpm dev` (par exemple `http://127.0.0.1:13000/main/`) et connectez-vous avec le compte administrateur par défaut : nom d'utilisateur `nocobase`, mot de passe `admin123`.

Après la connexion, la page d'accueil répertorie les briques intégrées de Core ainsi que des prompts de démarrage prêts à copier :

![Page d'accueil de NocoBase Core](https://github.com/user-attachments/assets/62048a51-476d-4479-bd6c-f5ba13a6d0b0)

Ouvrez **System settings** en bas à gauche de la barre latérale pour explorer les capacités intégrées prêtes à l'emploi, notamment les utilisateurs et permissions par rôle, les méthodes de connexion, les workflows, les notifications, les services de modèles IA, le stockage de fichiers, l'explorateur de base de données et les plugins :

<table>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/171e041d-f712-41b6-9925-1307b1e437b2" alt="Rôles et permissions"><br>
      <sub><b>Rôles &amp; permissions</b> : règles d'accès aux pages, actions et données</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/94bcc4b4-5073-409e-8416-3db140052a3d" alt="Authentification"><br>
      <sub><b>Authentification</b> : mot de passe, connexion CLI, clés API, OIDC SSO, 2FA, passkeys</sub>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/3084f9dd-0408-4a2e-b64e-ac2b335fd95b" alt="Services de modèles"><br>
      <sub><b>Services de modèles</b> : modèles cloud et hébergés localement sous une même interface</sub>
    </td>
    <td width="50%">
      <img src="https://github.com/user-attachments/assets/80933e77-c4cd-430a-bc55-ae40736ad24f" alt="Plugins"><br>
      <sub><b>Plugins</b> : capacités modulaires activées et gérées via CLI</sub>
    </td>
  </tr>
</table>

### 3. Construire votre première fonctionnalité métier

Dans le dossier racine de l'application, envoyez un besoin métier à votre agent de programmation :

```text
Construis une gestion de clients. Les clients ont un nom, des coordonnées, des notes, un commercial assigné, une prochaine date de suivi et un statut (prospect, en cours ou gagné).
Les utilisateurs peuvent créer, consulter, modifier et supprimer des clients, rechercher par nom et filtrer par statut.
Les responsables commerciaux gèrent tous les clients ; les commerciaux peuvent uniquement consulter les clients qui leur sont assignés et mettre à jour leur statut ; les utilisateurs en lecture seule peuvent consulter tous les clients sans les modifier.
```

Décrivez uniquement les règles métier. Votre agent de programmation utilise les Skills synchronisées de Core pour construire les migrations de base de données, les routes API, les permissions par rôle, les pages d'interface, la localisation et les tests sur une architecture cohérente.

Consultez le [guide de démarrage rapide](https://docs.nocobase.com/getting-started/develop-your-first-app/) pour PostgreSQL, MySQL, SQL Server, Oracle et le déploiement en production avec Docker ou PM2.

## Comment NocoBase Core se compare

| Critère                            | Outils de programmation seuls (vibe coding)                                                              | Plateformes low-code traditionnelles                                                  | NocoBase Core + outils de programmation                                                                      |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **Modules de base**                | L'IA reconstruit permissions, authentification, workflows et validations de zéro pour chaque projet      | Modules préconstruits liés à une configuration d'exécution propriétaire               | Plus de 30 briques open source éprouvées, prêtes à l'emploi et maintenues en continu                         |
| **Architecture dans le temps**     | La structure dérive à mesure que les développeurs, modèles ou sessions changent                          | Contrainte par des schémas figés et des limites d'extension                           | Une structure de projet unique, des standards `AGENTS.md` et des Skills versionnées livrées avec Core        |
| **Plafond fonctionnel**            | Élevé, mais la charge d'ingénierie augmente vite sur les systèmes complexes                              | Impose des contournements pour les règles métier, interfaces ou intégrations poussées | Code source TypeScript standard sans plafond propriétaire                                                    |
| **Propriété du code et exécution** | Vous possédez le code source                                                                             | Dépend de métadonnées propriétaires et du moteur d'exécution de la plateforme         | Le code source métier reste dans votre dépôt Git et s'exécute indépendamment après publication               |
| **Opérations IA au quotidien**     | Nécessite de coder à la main l'intégration des modèles, les permissions d'agents et les journaux d'audit | Produit des logiciels classiques opérés manuellement par des humains                  | Services de modèles intégrés, agents métier sous les permissions du propriétaire et base de connaissances IA |

## Ce qui est inclus dans Core

Chaque application initialisée embarque des briques prêtes à l'emploi reposant sur les paquets modulaires et plugins de ce dépôt :

| Domaine                                        | Briques incluses                                                                                                                                                                                                                                                                                                                                                               |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Utilisateurs et accès**                      | Connexion et sessions (mot de passe, réinitialisation, OIDC, SSO d'entreprise, 2FA, passkeys, connexion CLI par appareil via Better Auth), gestion des utilisateurs, RBAC pour les pages et actions, règles d'accès aux données (portée par défaut, règles de partage, règles de restriction), clés API et codes de vérification à usage unique                                |
| **Données et fichiers**                        | Modèles de données et migrations (`@nocobase/db`) sur SQLite, PostgreSQL, MySQL, SQL Server et Oracle, explorateur de base de données en lecture seule, stockage de fichiers avec téléversement/aperçu/ACL, impression de modèles Office, extraction locale de texte de documents, sauvegarde et restauration de base de données et de fichiers                                |
| **Workflows et automatisation**                | Cycles de vie déclaratifs des enregistrements et validations multi-étapes avec historique d'audit complet, tâches planifiées, files persistantes et tâches récurrentes (in-process ou BullMQ), courtier de messages transactionnel (outbox/inbox) et verrous de concurrence                                                                                                    |
| **Messagerie et temps réel**                   | Moteur de notifications avec journaux de distribution, boîte de réception authentifiée dans l'application, canaux intégrés (SMTP, Resend, Feishu, DingTalk), Web Push navigateur, synchronisation reprenable et envoi de messagerie, et canaux WebSocket temps réel autorisés                                                                                                  |
| **IA intégrée**                                | Services de modèles unifiés pour les modèles cloud ou hébergés localement, orchestration d'agents métier et historique d'exécution sous les permissions du propriétaire, base de connaissances IA en Markdown versionnée avec recherche et propositions, et sessions Agent Client Protocol (ACP)                                                                               |
| **UI, exploitation et expérience développeur** | Cadre de pages réutilisable et bibliothèque de composants UI (tableaux de données, diagrammes de flux, texte riche, graphiques, thèmes clair/sombre), internationalisation (i18n) multilingue, chiffrement et rotation versionnés des secrets en AES-256-GCM, journalisation d'audit des requêtes, mise en cache, mode démo et builds, déploiements et retours arrière via CLI |

<details>
<summary>Explorer la structure du dépôt</summary>

| Répertoire            | Contenu                                                                                                                                                                                      |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/app/`       | Moteur d'exécution applicatif (`app-server`, `app-client`, `app-cli`, `app-skills`, `app-websocket`, `app-host`, `agent-runner`)                                                             |
| `packages/plugins/`   | Plugins fonctionnels du produit (authentification, autorisation, utilisateurs, fichiers, notifications, messagerie, planificateur, agents, connaissances, releases, etc.)                    |
| `packages/libs/`      | Bibliothèques autonomes (`db` + 5 dialectes SQL, `lifecycle`, `authorization`, `secrets`, `audit`, `queue`, `jobs`, `message-broker`, `realtime`, `drive`, `i18n`, `mailer`, `backup`, etc.) |
| `packages/templates/` | Modèles de démarrage exécutables générés par `create-app` (`app-template-default`, `app-template-examples`)                                                                                  |
| `packages/examples/`  | Plugins de référence lisibles démontrant chaque brique de Core                                                                                                                               |
| `packages/tools/`     | Outils de génération, de test, de déploiement et de build (`create-app`, `create-plugin`, `app-installer`, `app-testing`, `dev-config`)                                                      |
| `ui-library/`         | Registre partagé de composants UI React basé sur Tailwind CSS et Base UI / shadcn                                                                                                            |
| `skills/`             | Skills globales pour agents (`nocobase-create-app`, `nocobase-app-installer`, `nocobase-app-plugin-development`)                                                                             |

</details>

## Architecture et pile technique

Core repose sur une pile TypeScript standard et largement répandue, sans langage propriétaire ni dépendance aux métadonnées :

- **Backend** : Node.js 24+, TypeScript, Hono, Better Auth, `@nocobase/db` (couche de requêtes et de migrations basée sur Knex pour SQLite, PostgreSQL, MySQL, SQL Server et Oracle)
- **Frontend** : React, Vite, Tailwind CSS, Base UI / shadcn (`ui-library`), TanStack Table et Query, React Router, React Hook Form, ECharts, TipTap, React Flow
- **Qualité et déploiement** : Vitest, Playwright, Oxlint, Prettier, Docker, PM2 et `@nocobase/app-installer`

Chaque application générée démarre avec une organisation claire dans laquelle humains et agents de programmation s'orientent immédiatement :

```text
my-app/
├── AGENTS.md                 # Règles d'architecture du projet chargées par les agents de programmation
├── .agents/skills/           # Skills versionnées de Core pour le développement, les plugins, les mises à niveau et le déploiement
├── client/                   # Pages React, composants, traductions et thème
├── server/                   # Routes API Hono, logique métier et plugins
├── database/                 # Migrations de schéma et données initiales (historique immuable)
├── cli/                      # Commandes CLI propres à l'application
└── tests/                    # Tests unitaires, de permissions API et navigateur Playwright
```

Lorsqu'une nouvelle version de Core est publiée, `pnpm nocobase skills sync` met à jour les Skills intégrées et la Skill `nocobase-app-upgrade` fusionne les évolutions du modèle sans écraser votre code métier ni les migrations déjà exécutées.

## Aller plus loin avec NocoBase

Vous pouvez démarrer directement avec Core et exploiter vos applications métier en production de façon autonome. Lorsque vous êtes prêt à passer à l'échelle entre équipes ou à partir d'une application prête à l'emploi, le reste de la plateforme NocoBase s'intègre naturellement :

- **[NocoBase Studio](https://www.nocobase.com/fr-FR/studio/)** (atelier de développement en équipe)

  Lorsque les projets se multiplient et que vous avez besoin de collaboration en équipe, de gouvernance et de contrôles qualité automatisés, Studio rassemble Claude Code, Codex, OpenCode et d'autres outils de programmation sur postes personnels et serveurs d'équipe en une seule équipe d'agents active 24h/24 et 7j/7. Les utilisateurs métier et les responsables techniques soumettent des demandes, inspectent les environnements de test en direct et approuvent les mises en production sur ordinateur ou mobile. Studio Community Edition est gratuite pour démarrer, et les applications Core publiées fonctionnent de manière indépendante sans Studio sur le chemin des requêtes.

- **[NocoBase Solution](https://www.nocobase.com/fr-FR/solutions/)** (applications métier open source)

  Une gamme d'applications d'entreprise gratuites et open source construites sur Core, incluant NocoCRM, NocoITAM et NocoReach. Les agents métier prennent en charge l'exécution courante et les humains prennent les décisions clés. Installez-les et utilisez-les immédiatement, ou personnalisez-les avec vos propres outils de programmation ou dans Studio.

## Communauté, contributions et licence

- Posez vos questions et partagez vos bonnes pratiques sur le [forum communautaire](https://forum.nocobase.com/).
- Signalez des bugs reproductibles et demandez des améliorations dans [GitHub Issues](https://github.com/nocobase/nocobase/issues).
- Lisez la [documentation](https://docs.nocobase.com/) pour les guides d'installation, les références fonctionnelles et les tutoriels.

Les contributions sont les bienvenues. Avant de modifier ce dépôt, lisez [AGENTS.md](./AGENTS.md) et les instructions de développement relatives à votre modification.

NocoBase Core est gratuit et open source sous le [Contrat de licence NocoBase](./LICENSE.txt), prêt pour la production et la livraison client. Consultez [Éditions et tarifs](https://www.nocobase.com/fr-FR/pricing/) et [Licence](https://www.nocobase.com/fr-FR/license/) pour les détails sur les éditions Community, Professional et Enterprise.
