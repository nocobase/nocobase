import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  openAgentSettings: 'Ouvrir les paramètres des agents',
  myConversations: 'Mes conversations',
  fileUsage: 'Pièces jointes du chat',
  modelSuggestions: {
    design:
      'Raisonnement le plus avancé : propositions, architecture, enquêtes difficiles et revue des modifications importantes ; aussi implémentation courante et modifications entre paquets.',
    large:
      'Implémentations importantes, modifications entre paquets, refactorisation et implémentation courante ; aussi propositions, revue de code et petites modifications.',
    review:
      'Revue de code et analyse des échecs CI ; aussi propositions et enquêtes difficiles.',
    routine:
      'Implémentation courante, petites corrections, tests et textes ; aussi analyse des échecs CI.',
    small:
      'Petites modifications, éditions mécaniques et tests, économiques et rapides ; aussi analyse des échecs CI.',
    explanation:
      'Compréhension des besoins, explications et rédaction de propositions.',
  },
  goodAtTemplates: {
    fill: 'Remplir avec un modèle',
    design: 'Conception et revue',
    large: 'Implémentation importante',
    review: 'Revue de code et CI',
    routine: 'Implémentation courante',
    small: 'Petites modifications',
    explanation: 'Explications et propositions',
    undo: 'Annuler',
  },
  actions: {
    back: 'Retour',
    cancel: 'Annuler',
    close: 'Fermer',
    delete: 'Supprimer',
    edit: 'Modifier',
    save: 'Enregistrer',
  },
  common: {
    refresh: 'Actualiser',
    cancel: 'Annuler',
    copy: 'Copier',
    copied: 'Copié',
    save: 'Enregistrer',
    close: 'Fermer',
    create: 'Créer',
    createNamed: 'Créer "{{name}}"',
    creating: 'Création…',
    noOptions: 'Aucune option',
    forbidden: "Vous n'êtes pas autorisé à faire cela.",
    loading: 'Chargement',
    notFound: "Il n'existe plus.",
    requestFailed: 'La demande a échoué. Essayer à nouveau.',
    retry: 'Réessayer',
    secretKeptTail:
      'Défini, se termine par {{tail}} — laissez vide pour le garder',
    secretKept: 'Définir — laisser vide pour le conserver',
  },
  status: {
    loading: 'Chargement',
  },
  unsavedChanges: {
    description: "Ce que vous avez entré n'a pas été soumis et sera perdu.",
    discard: 'Jeter',
    keepEditing: 'Continuer à éditer',
    title: 'Supprimer les modifications non enregistrées ?',
  },
  errors: {
    boundRunnerIncompatible:
      'Cet environnement ne peut pas exécuter l’Agent sélectionné. Changez d’environnement pour continuer.',
    CONFLICT: 'Entre-temps, cela a changé. Rechargez et réessayez.',
    REVISION_CONFLICT: 'Entre-temps, cela a changé. Rechargez et réessayez.',
    FORBIDDEN: "Vous n'êtes pas autorisé à faire cela.",
    AGENT_NOT_FOUND: "Il n'existe plus.",
    RUN_NOT_FOUND: "Il n'existe plus.",
    SKILL_NOT_FOUND: "Il n'existe plus.",
    SKILL_VERSION_NOT_FOUND: "Il n'existe plus.",
    CONVERSATION_NOT_FOUND: "Il n'existe plus.",
    RUNNER_NOT_FOUND: "Il n'existe plus.",
    VARIABLE_NOT_FOUND: "Il n'existe plus.",
    MODEL_SERVICE_NOT_FOUND: "Il n'existe plus.",
    SCOPE_NOT_FOUND: "Il n'existe plus.",
    INVALID_INPUT: 'Certaines valeurs ne sont pas valides.',
    SECRETS_KEY_MISSING:
      "Les variables ne peuvent pas être enregistrées ou affichées : le serveur n'a pas de clé secrète. Demandez à un administrateur de définir secrets.keys dans la configuration de l'application.",
  },
  command: {
    copy: 'Commande de copie',
    copied: 'Copié',
    copyFailed:
      'Impossible de copier. Sélectionnez la commande et copiez-la vous-même.',
  },
  tools: {
    claude: 'Claude Code',
    codex: 'Codex',
    opencode: 'OpenCode',
    pi: 'Pi',
    antigravity: 'Antigravity CLI',
    gemini: 'Gemini CLI',
    copilot: 'GitHub Copilot',
    cursor: 'Cursor',
    qwen: 'Qwen Code',
    kimi: 'Kimi CLI',
    codebuddy: 'CodeBuddy Code',
    qoder: 'Qoder CLI',
    goose: 'Goose',
    auggie: 'Auggie',
    droid: 'Factory Droid',
    kilo: 'Kilo Code',
    cline: 'Cline',
    amp: 'Amp',
    vibe: 'Mistral Vibe',
    dsh: 'DeepSeek Harness',
  },
  agents: {
    filter: {
      label: 'Show agents',
      all: 'All',
      api: 'Model API',
      machine: 'On a machine',
      disabled: 'Disabled',
      search: 'Search agents',
    },
    add: {
      open: 'Add agent',
      title: 'Add an agent',
      description:
        'Choose how it answers. You can change its settings afterwards.',
      api: {
        title: 'Through a model API',
        description:
          'Answers with a model service you set up, with its own name, instructions and skills.',
      },
      machine: {
        title: 'On a machine',
        description:
          'A coding tool and model a runtime runs, such as Claude Code or Codex.',
      },
    },
    api: {
      preview: 'How it shows in chat',
      newHint:
        'Its name, model and what it may do show here once it is created. People find it in the agent picker under Model API.',
      heading: 'Model API agents',
      hint: 'Answer through a model service. The built-in assistant can be renamed and given another model, not deleted.',
      builtInName: 'Assistant',
      builtIn: 'Built-in',
      noDescription: 'No description',
      defaultModel: 'Default chat model',
      everyone: 'Everyone',
      someRoles_one: '{{count}} role',
      someRoles_other: '{{count}} roles',
      someRoles_many: '{{count}} roles',
      status: { enabled: 'Enabled', disabled: 'Disabled' },
      columns: {
        agent: 'Agent',
        model: 'Model',
        who: 'Who can chat',
        status: 'Status',
      },
      actionsFor: 'Actions for {{name}}',
      edit: 'Edit',
      delete: 'Delete',
      deleted: '{{name}} deleted.',
      deleteTitle: 'Delete {{name}}?',
      deleteHint:
        'People can no longer start conversations with it. Its conversations stay.',
      newTitle: 'New model API agent',
      editTitle: 'Edit agent',
      formHint:
        'What people chat with: its name, the model it calls, what it is told and what it may do.',
      name: 'Name',
      description: 'What it is for',
      model: 'Model',
      newService: 'Nouveau service de modèles…',
      tabs: {
        label: 'Sections de l’agent',
        settings: 'Paramètres',
        activity: 'Conversations et utilisation',
        history: 'Historique des modifications',
      },
      activity: {
        loadFailed: 'Impossible de charger les conversations et l’utilisation',
        conversations: 'Conversations, 30 derniers jours',
        members: 'Membres',
        tokens: 'Tokens',
        cost: 'Coût estimé',
        capped: 'Seules les conversations les plus récentes sont comptées.',
        none: 'Aucune conversation au cours des 30 derniers jours',
        title: 'Conversation',
        member: 'Membre',
        time: 'Dernier message',
        untitled: 'Sans titre',
        privacy:
          'Titres uniquement : les messages d’une conversation ne sont visibles que par la personne concernée. L’utilisation complète est sur la page Utilisation.',
        usageLink: 'Ouvrir Utilisation',
      },
      history: {
        loadFailed: 'Impossible de charger l’historique',
        empty: 'Aucune modification enregistrée',
        emptyHint:
          'Les modifications enregistrées à partir de maintenant apparaissent ici.',
        someone: 'Quelqu’un',
        on: 'Activé',
        off: 'Désactivé',
        none: 'Aucune',
        skills_one: '{{count}} compétence',
        skills_other: '{{count}} compétences',
        skills_many: '{{count}} compétences',
        actions: {
          created: 'l’a créé',
          updated: 'l’a modifié',
          enabled: 'l’a activé',
          disabled: 'l’a désactivé',
          restored: 'a rétabli ses valeurs par défaut',
          variables: 'a modifié ses variables',
          archived: 'l’a archivé',
        },
        fields: {
          name: 'Nom',
          description: 'Objectif',
          model: 'Modèle',
          instructions: 'Instructions',
          capabilities: 'Capacités',
          skillIds: 'Compétences',
          chatRoles: 'Qui peut discuter',
          enabled: 'Activé',
        },
      },
      builtInTitle: 'Intégré à l’application',
      builtInHint:
        'Il ne peut pas être supprimé. Son nom, son modèle, ses instructions et qui peut discuter se modifient, et « Restaurer les valeurs par défaut » les rétablit.',
      modelHint: 'The default chat model follows the model services page.',
      instructions: 'Instructions',
      instructionsPlaceholder: 'What it is told before every conversation',
      capabilitiesLabel: 'What it may do',
      capabilities: {
        webSearch: 'Search the web',
        attachments: 'Read attached files',
        appData: 'Read and change application data',
      },
      skills: 'Skills',
      enabled: 'Enabled',
      restore: 'Restore defaults',
      create: 'Create',
      created: 'Agent created.',
      saved: 'Agent saved.',
    },
    unavailableNow: 'Indisponible actuellement',
    title: 'Agents',
    description:
      'Ajoutez des Agents à partir des modèles signalés par les environnements d’exécution. Le Lead Agent confie chaque étape d’une tâche à l’Agent dont la description correspond.',
    fromRunners: 'Agents des environnements d’exécution',
    display: {
      search: 'Rechercher des modèles ou des fournisseurs',
      select: 'Sélectionnez {{name}}',
      showDisabled: 'Afficher désactivés',
      hideDisabled: 'Masquer désactivés',
    },
    filterLabel: 'Afficher les Agents',
    filters: {
      all: 'Tous les {{count}}',
      enabled: 'Activé {{count}}',
      unreported: 'Aucun environnement d’exécution {{count}}',
      disabled: 'Désactivée',
      enabledOnly: 'Activée',
    },
    loadFailed: 'Impossible de charger les Agents',
    loadMore: 'Charger plus',
    emptyTitle: "Aucun Agent pour l'instant",
    emptyDescription:
      'Connectez un environnement d’exécution disposant d’un outil de codage avec une session ouverte, puis ajoutez un Agent depuis « Modèles disponibles ».',
    noneInFilter: 'Aucun Agent ici.',
    howToAdd:
      'Pour ajouter un Agent, installez un outil de développement sur un environnement d’exécution et connectez-vous à un modèle que vous pouvez utiliser : une fois signalé par l’environnement, ajoutez-le depuis Modèles disponibles en décrivant ses points forts. Un Agent présent uniquement sur des environnements personnels ne travaille que sur les tâches lancées par leurs propriétaires.',
    goodAtMissing: 'Pas encore écrit',
    columns: {
      agent: 'Agent',
      goodAt: 'Bon à',
      where: 'Où il court',
      effort: 'Effort de raisonnement',
      state: 'Statut',
      chatRoles: 'Qui peut discuter',
    },
    where: {
      none: 'Aucun environnement d’exécution',
      team_one: "Exécuteur d'équipe {{count}}",
      team_other: "Exécuteurs de l'équipe {{count}}",
      personal_one: 'Exécuteur personnel {{count}} en ligne',
      personal_other: 'Exécuteurs personnels {{count}} en ligne',
      both: 'Équipe {{team}} · Personnel {{personal}}',
      names: '{{names}}',
      noneOnline: 'Aucun environnement d’exécution en ligne actuellement',
      personalOnly: 'Exécuteurs personnels uniquement',
      lastReported: 'Dernier rapport {{when}}',
      team_many: "Exécuteurs de l'équipe {{count}}",
      personal_many: 'Exécuteurs personnels {{count}} en ligne',
    },
    state: {
      enabled: 'Activé',
      disabled: 'Désactivé',
      unreported: 'Aucun environnement d’exécution',
    },
    effort: {
      default: "Valeur par défaut de l'outil",
      off: 'Désactivé',
      minimal: 'Minime',
      low: 'Faible',
      medium: 'Moyen',
      high: 'Élevé',
      xhigh: 'Très élevé',
      max: 'Max.',
      ultra: 'Ultra',
    },
    enable: {
      reportedBy_one:
        'Rapporté par le environnement d’exécution {{count}} en ligne : {{names}}.',
      reportedBy_other:
        'Rapporté par les environnements d’exécution de {{count}} en ligne : {{names}}.',
      noRunnerNow:
        "Aucun environnement d’exécution qui l'a n'est en ligne actuellement.",
      goodAtHint:
        "Le Lead Agent décide ce qu'il doit donner à cet Agent par ces mots. Dites ce qui convient et ce qui ne convient pas.",
      goodAtRequired: "Écrivez ce pour quoi il est bon avant de l'activer.",
      effortHint:
        "Le Lead Agent ne peut pas le modifier lorsqu'il lui confie le travail.",
      personalOnly:
        'Seuls des environnements personnels l’ont : le Lead Agent ne lui confie que les tâches lancées par leurs propriétaires.',
      reportedBy_many:
        'Rapporté par les environnements d’exécution de {{count}} en ligne : {{names}}.',
    },
    edit: {
      button: 'Modifier',
      buttonFor: 'Modifier {{name}}',
      title: 'Modifier {{name}}',
      enabled: 'Activé',
      done: '{{name}} enregistré',
      model: 'Modèle',
    },
    runnerEmpty: {
      title: 'Aucun agent sur une machine pour l’instant',
      hint: 'Ajoutez-en un à partir des outils et modèles signalés ; les membres le choisissent ensuite dans la conversation.',
      add: 'Ajouter des agents sur des machines',
    },
    why: {
      summary_one: '{{count}} agent ne peut pas discuter normalement',
      summary_other: '{{count}} agents ne peuvent pas discuter normalement',
      summary_many: '{{count}} agents ne peuvent pas discuter normalement',
      separator: ' : ',
      more_one: 'et {{count}} autre.',
      more_other: 'et {{count}} autres.',
      more_many: 'et {{count}} autres.',
      view: 'Voir',
      queuedTitle: 'Les nouvelles conversations attendront',
      cannotTitle: 'Il ne peut pas discuter pour l’instant',
      noRunner:
        'Aucun environnement qui l’a n’est en ligne ; les nouvelles conversations attendent.',
      othersPersonal:
        'Seuls les environnements personnels d’autres personnes l’ont, et ils ne prennent que le travail de leur propriétaire.',
      unreported:
        'Aucun environnement n’a signalé récemment son outil et son modèle.',
      noDefault:
        'Il utilise le modèle de conversation par défaut, qui n’est pas défini.',
      service: {
        refused:
          'son service de modèles {{service}} a refusé la clé : {{message}}',
        off: 'son service de modèles {{service}} est désactivé.',
        missing: 'son service de modèles {{service}} n’existe plus.',
      },
      fix: {
        runtimes: 'Ouvrir les environnements',
        defaultModel: 'Définir le modèle par défaut',
        chooseModel: 'Choisir un autre modèle',
        replaceKey: 'Remplacer la clé',
        turnOn: 'Activer le service',
      },
    },
    machine: {
      description:
        'S’exécute sur les machines de l’équipe : ses points forts, qui peut discuter et où il tourne.',
      toolModel: 'Outil et modèle',
      toolModelHint:
        'Fixé une fois ajouté. Pour un autre modèle, ajoutez un autre agent.',
      advanced: 'Avancé',
      whereTitle: 'Où il s’exécute',
      whereAny:
        'Tout environnement disponible où son outil et son modèle sont connectés. Une conversation reste sur un environnement ; un environnement personnel ne prend que les conversations de son propriétaire.',
      noneOnline: 'Aucun n’est en ligne pour l’instant.',
      more_one: 'et {{count}} autre',
      more_other: 'et {{count}} autres',
      more_many: 'et {{count}} autres',
    },
    available: {
      dialogTitle: 'Ajouter des agents sur des machines',
      dialogDescription:
        'Choisissez parmi les outils et modèles signalés par vos environnements d’exécution. Chaque agent est « outil / modèle » et s’exécute sur tout environnement qui le possède.',
      refresh: 'Vérifier à nouveau',
      missingTool: 'Vous ne voyez pas l’outil ou la machine voulue ?',
      missingToolHint:
        'Installez l’outil sur une machine et connectez-la comme environnement d’exécution ; ses outils apparaissent ici une fois signalés.',
      connectRuntime: 'Ajouter un environnement',
      noRuntimeTitle: 'Aucun environnement en ligne pour l’instant',
      noRuntimeHint:
        'Connectez une machine équipée de Claude Code, Codex ou d’un autre outil ; ses outils et modèles apparaissent ici une fois en ligne.',
      open: 'Ajouter un Agent',
      title: 'Modèles disponibles',
      description:
        'Seuls les outils cochés sur l’environnement d’exécution sont détectés et apparaissent ici. Les combinaisons recommandées par l’application se créent et s’activent d’elles-mêmes dès qu’un environnement d’exécution les signale ; ajoutez-en un Agent à partir de n’importe quelle autre.',
      recommended: 'Activé automatiquement dès le signalement',
      added: 'Ajouté',
      add: 'Ajouter',
      status: {
        available: 'Disponible',
        needsSetup: 'Configuration requise',
        versionTooOld: 'Version trop ancienne',
        failed: 'Détection échouée',
      },
      details: 'Détails de l’outil',
      setupCommand: 'Exécutez {{command}} sur l’environnement d’exécution.',
      setupUnknown:
        'Cet outil doit être configuré, mais nous ne connaissons pas la commande correspondante.',
      upgradeAdvice:
        'Mettez à jour l’outil et son adaptateur ACP dans l’environnement, puis relancez la détection.',
      minimumVersionUnknown:
        'La version minimale compatible de l’outil est inconnue. Consultez sa documentation de compatibilité.',
      noDetail: 'L’outil n’a donné aucun détail supplémentaire.',
      showMore: 'Afficher plus',
      showLess: 'Afficher moins',
      groupSearchPlaceholder: 'Rechercher les modèles de cet outil',
      group_one: '{{tool}} · {{count}} modèle · {{runners}}',
      group_other: '{{tool}} · {{count}} modèles · {{runners}}',
      group_many: '{{tool}} · {{count}} modèles · {{runners}}',
      runners_one: '{{count}} environnement d’exécution',
      runners_other: '{{count}} environnements d’exécution',
      runners_many: '{{count}} environnements d’exécution',
      noModels: 'Aucun modèle ici.',
      selectedCount_one: '{{count}} sélectionné',
      selectedCount_other: '{{count}} sélectionnés',
      selectedCount_many: '{{count}} sélectionnés',
      addSelected: 'Ajouter {{count}}',
      confirmTitle_one: 'Ajouter {{count}} Agent',
      confirmTitle_other: 'Ajouter {{count}} Agents',
      confirmTitle_many: 'Ajouter {{count}} agents',
      confirmAction_one: 'Ajouter {{count}}',
      confirmAction_other: 'Ajouter {{count}}',
      confirmAction_many: 'Ajouter {{count}}',
      goodAtNeeded: 'En quoi est-il bon ?',
      addedCount_one: '{{count}} Agent ajouté.',
      addedCount_other: '{{count}} Agents ajoutés.',
      addedCount_many: '{{count}} agents ajoutés.',
      addedPartial:
        '{{succeeded}} ajoutés, {{failed}} n’ont pas pu être ajoutés. Raison sous chacun.',
      addFailed:
        '{{failed}} n’ont pas pu être ajoutés. Raison sous chacun ; réessayez.',
    },
    chatRoles: {
      label: 'Qui peut discuter',
      everyone: 'Tous les membres',
      roles: 'Rôles spécifiques',
      placeholder: 'Choisir des rôles',
      hint: 'Les membres sans l’un de ces rôles ne voient pas cet agent dans le panneau de discussion et ne peuvent pas engager de conversation avec lui. Administrer les agents ne change pas ce droit. Seul root peut discuter avec tous les agents.',
      required: 'Choisissez au moins un rôle.',
    },
    detail: {
      view: 'Consulter',
      viewFor: 'Afficher {{name}}',
      readOnly:
        'Vous pouvez consulter cet agent. Seules les personnes autorisées à gérer les agents peuvent le modifier.',
      tabs: {
        settings: 'Paramètres',
        actions: 'Actions métier',
        skills: 'Compétences par défaut',
        runs: 'Exécutions',
      },
      actionsHint:
        'Actions que l’application autorise cet agent à effectuer sur les données métier. La personne qui l’a lancé doit également y être autorisée.',
      actionsNone: 'Cet agent n’a aucune action métier.',
      skillsHint:
        'Compétences par défaut de l’équipe utilisées à chaque exécution de chaque agent. Modifiez-les sur la page des compétences.',
      skillsNone: 'L’équipe n’a pas encore de compétences par défaut.',
      skillsUnavailable:
        'Vous devez avoir le droit de consulter les compétences pour les voir.',
    },
    teamDefault: {
      label: 'Agent par défaut de l’équipe',
      none: 'Aucune',
      hint: 'Les nouvelles conversations lui sont adressées, sauf si la personne a choisi son propre agent par défaut. L’agent par défaut de l’équipe doit être activé et accessible à tous les membres.',
      saved: 'Agent par défaut de l’équipe enregistré',
    },
  },
  agentTypes: {
    label: "Type d'agent",
    question: "Quel genre d'Agent?",
    online: 'En ligne',
    runner: 'Exécuteur',
    onlineHint:
      "Réponses en quelques secondes sur le serveur via un service de modèle. Aucun runtime n'est nécessaire ; il ne peut pas toucher au code.",
    runnerHint:
      'Pilote un outil de codage sur un runtime et travaille dans un répertoire de travail : code, fichiers, commandes.',
    immutable:
      "Un Agent garde son type ; créer un autre Agent pour l'autre type.",
    onServer: 'Sur le serveur',
    filterAll: 'Tous types',
    noneOfType: 'Aucun Agent de ce type.',
  },
  agentSkills: {
    title: 'Compétences',
    description:
      "Manuels que l'Agent lit lorsqu'une tâche correspond à sa description. Placé dans son répertoire de travail avant chaque exécution.",
    manage: 'Gérer les compétences',
    placeholder: 'Sélectionner les compétences',
    empty: "Aucune compétence pour l'instant.",
    save: 'Sauvegarder les compétences',
    descriptionOnline:
      "Manuels que l'Agent lit lorsqu'une tâche correspond à sa description, dans un bac à sable en lecture seule sur le serveur.",
  },
  brief: {
    preview: "Aperçu de l'invite complète",
    previewTitle: "Aperçu de l'invite complète",
    previewDescription:
      "Quelle série de cet Agent serait envoyée maintenant, sur un sujet inventé. Rien n'est mis en file d'attente.",
    scenario: 'Scénario',
    sample:
      'Sur un sujet inventé : {{subject}}. Les valeurs marquées [échantillon] sont constituées.',
    previewFailed: "Impossible d'afficher l'invite complète.",
    system: 'Invite système',
    showAs: 'Afficher comme',
    rendered: 'Rendu',
    raw: 'Brut',
    platform:
      'Règles et tâches de la plateforme · à propos des caractères {{size}} (anglais)',
    platformNote:
      "Les règles de la plateforme sont envoyées en anglais ; l'Agent répond toujours dans votre langue.",
    agentPrompt: "Invite de l'agent (écrite par vous)",
    noAgentPrompt: "Cet Agent n'a pas d'invite propre.",
    firstMessage: 'Premier message',
    empty: 'Vide',
    previewPlaceholders:
      "Les notes entre crochets sur le runtime sont remplies par le runtime qui l'exécute : ses répertoires de travail et les invites d'initialisation des répertoires qu'il vient de préparer.",
    placeholders:
      "Les espaces réservés {{runner.…}} sont remplis par le moteur d'exécution qui l'exécute : ses répertoires de travail et les invites d'initialisation des répertoires qu'il vient de préparer.",
    layers: {
      system: 'Règles',
      task: 'Tâche',
      context: 'Contexte',
      agent: "Invite de l'agent",
      turn: 'Premier tour',
    },
  },
  envVars: {
    title: "Variables d'environnement",
    description:
      "Transmis à l'outil de codage à chaque exécution et masqué dans les enregistrements d'exécution ; les valeurs ne s’affichent plus après l’enregistrement. Toute personne pouvant utiliser un Agent partagé peut recevoir ces valeurs sur son propre ordinateur ; marquez les secrets à haut risque « Exécutions d'équipe uniquement ».",
    add: 'Ajouter une variable',
    addTitle: "Ajouter une variable d'environnement",
    editTitle: 'Remplacer {{name}}',
    writeOnly:
      'La valeur est stockée cryptée et remplace la valeur précédente.',
    name: 'Nom',
    nameHint: 'Lettres majuscules, chiffres et traits de soulignement.',
    value: 'Valeur',
    valueTooLong: 'La valeur est supérieure à 8 Ko.',
    keepValueHint: 'Laissez-le vide pour conserver la valeur actuelle.',
    teamRunnersOnly: "Runtimes d'équipe uniquement",
    teamRunnersOnlyHint:
      "Sans cela, une exécution envoie la valeur au runtime qui la prend, y compris le runtime personnel de toute personne susceptible d'utiliser l'Agent. Avec lui, seul un runtime d'équipe effectue des exécutions qui obtiennent cette variable.",
    teamRunnersOnlyBadge: "Runtimes d'équipe uniquement",
    fromRunner: 'Extraire du runtime',
    fromRunnerHint:
      "Aucune valeur n'est conservée ici : le runtime qui effectue une exécution la fournit depuis sa propre machine, définie ici avec {{command}} ou transmise avec `--pass-env`. Un environnement d'exécution qui ne le fournit pas échoue avant son démarrage.",
    fromRunnerBadge: "Depuis l'exécution",
    valueRequired:
      'Entrez une valeur ou continuez à la récupérer à partir du runtime.',
    empty: "Aucune variable d'environnement.",
    scope: 'Périmètre',
    updated: 'Mis à jour',
    actionsHead: 'Actions',
    edit: 'Remplacer la valeur',
    actions: 'Actions pour {{name}}',
    accessLog: "Journal d'accès",
    accessLogAll: "Afficher le journal d'accès complet",
    accessLogOf: "Journal d'accès de {{name}}",
    accessLogDescription:
      'Qui a consulté, défini ou supprimé les variables, quand et quelles exécutions les ont reçues.',
    delete: 'Supprimer',
    deleteTitle: 'Supprimer {{name}} ?',
    deleteDescription:
      'Les exécutions ultérieures ne reçoivent plus la variable.',
    deleteConfirm: 'Supprimer',
    deleted: '{{name}} supprimé.',
    saved: '{{name}} enregistré.',
    updatedBy: '{{name}} · {{time}}',
    reveal: 'Révéler les valeurs',
    revealTitle: 'Révéler les valeurs ?',
    revealAudit:
      "La révélation est enregistrée dans le journal d'accès avec votre nom et l'heure.",
    revealedTitle: 'Valeurs variables',
    revealedNote:
      'Cette révélation a été enregistrée. Fermez-le lorsque vous avez terminé.',
    runner: 'Exécution {{id}}',
    auditsEmpty: "Rien d'enregistré pour l'instant.",
    auditAction: {
      reveal: 'révélé',
      set: 'réglé',
      delete: 'supprimé',
      deliver: 'reçu pour une course',
    },
    nameProblems: {
      required: 'Entrez un nom.',
      pattern:
        'Utilisez uniquement des lettres majuscules, des chiffres et des traits de soulignement, sans commencer par un chiffre.',
      reserved: 'Ce nom est réservé.',
      duplicate: 'Une variable portant ce nom existe ; modifiez-le à la place.',
    },
  },
  scopeVariables: {
    title: 'Variables et secrets',
    description:
      'Donné à chaque Agent travaillant ici. Des variables plus spécifiques (celui d’un répertoire de travail, puis celui de l’Agent) l’emportent.',
  },
  scopes: {
    workdir: 'Répertoire de travail',
  },
  subjects: {
    conversation: 'Conversation',
    consultation: 'Consultations',
  },
  usage: {
    summary: {
      cost: 'Cost',
      tokens: 'Tokens',
      runs: 'Runs',
      failed: 'Failed runs',
      change: '{{change}} vs previous period',
      noPrevious: 'Nothing to compare with',
    },
    otherUse: {
      title: 'Autre utilisation du modèle',
      description:
        "Appels de modèles en dehors des exécutions d'Agents, comme l'indexation et la recherche dans la base de connaissances.",
      purpose: 'Utiliser',
      source: 'Interrogé par',
      model: 'Modèle',
      calls: 'Appels',
      units: 'Objets',
      purposes: {
        embedding: 'Intégrations',
        rerank: 'Reclassement',
        text: 'Génération de texte',
      },
    },
    title: 'Utilisation',
    description:
      "Quelles sont les exécutions d'Agent utilisées et leur coût aux prix actuels des modèles.",
    loadFailed: "Impossible de charger l'utilisation",
    groupBy: 'Regrouper par',
    groupByValue: 'Groupe par {{group}}',
    emptyState: {
      title: 'Aucune exécution sur cette période',
      hint: 'L’utilisation apparaît ici dès que des membres discutent avec des agents ou que des agents travaillent sur des machines. Essayez une autre période.',
      wider: 'Afficher les 90 derniers jours',
      chat: 'Aller à la conversation',
    },
    empty: 'Aucune course sur cette période.',
    total: 'Total',
    noGroup: 'Aucun',
    unknown: 'Inconnu',
    onlineTool: 'En ligne (services modèles)',
    setPrices: 'Définir les prix',
    chart: {
      title: 'Tendance quotidienne',
      metric: 'Afficher',
      cost: 'Coût',
      tokens: 'Jetons',
      total: 'Total',
      other: 'Autres',
    },
    pricedNote:
      "Le coût couvre les exécutions {{priced}} des {{total}} ; ces modèles n'ont pas encore de prix : {{models}}.",
    filters: {
      allGroups: 'Tous : {{group}}',
      agent: 'Agent',
      allAgents: 'Tous les Agents',
      person: 'Réveillé par',
      allPeople: 'Tout le monde',
      range: 'Plage de dates',
      presets: 'Portées rapides',
    },
    presets: {
      last7: '7 derniers jours',
      last30: '30 derniers jours',
      thisMonth: 'Ce mois-ci',
      lastMonth: 'Le mois dernier',
      last90: '90 derniers jours',
    },
    groups: {
      agent: 'Agent',
      person: 'Réveillé par',
      group: 'Groupe',
      subject: 'Objet',
      day: 'Jour',
      model: 'Modèle',
      tool: 'Outil de codage',
      type: "Type d'agent",
    },
    columns: {
      failed: 'Échecs',
      runs: 'Exécutions',
      duration: 'Durée',
      input: 'Entrée',
      output: 'Sortie',
      cacheRead: 'Lecture du cache',
      cacheWrite: 'Écriture dans le cache',
      cost: 'Coût estimé',
    },
    tabs: { usage: 'Consommation', prices: 'Tarifs' },
  },
  defaultSkills: {
    title: 'Compétences par défaut',
    description:
      'Chaque Agent travaillant ici acquiert également ces compétences.',
    save: 'Sauvegarder les compétences',
    saved: 'Compétences par défaut enregistrées.',
  },
  runs: {
    title: "Journal d'exécution",
    empty: 'Aucune course pour l’instant.',
    loadFailed: "Impossible de charger le journal d'exécution",
    unknownAgent: 'Agent',
    attempt: 'tentative {{attempt}} de {{max}}',
    viewTranscript: 'Voir la transcription',
    transcriptTitle: 'Transcription de l’exécution',
    viewAll: 'Tout afficher {{count}}',
    allTitle: 'Toutes les exécutions ({{count}})',
    filters: {
      agent: 'Agent',
      status: 'Statut',
      allAgents: 'Tous les Agents',
      allStatuses: 'Tous les statuts',
    },
    noMatch: 'Aucune exécution ne correspond à ces filtres.',
    cancel: 'Arrêter',
    stopping: 'Arrêter…',
    cancelTitle: 'Arrêter cette exécution ?',
    cancelDescription: '{{name}} sera arrêté. Ce que cela a déjà changé reste.',
    cancelRequested: 'Arrêt demandé',
    retry: 'Réessayer',
    retried: "Exécution à nouveau en file d'attente",
    viewBrief: "Afficher l'invite complète",
    briefTitle: 'Invite complète',
    briefDescription:
      "Ce qu'on a dit à l'Agent lors de la dernière réclamation de ce run.",
    briefOf: 'Tentative {{attempt}}, réclamation {{time}}',
    briefUnavailable:
      "Aucune invite complète n'est disponible pour cette exécution.",
    processDataCleared:
      "Les données du processus d'exécution ont été effacées dans le cadre de la stratégie de rétention.",
    briefFailed: "Impossible de charger l'invite complète",
    workspaceReset: {
      button: 'Nettoyer le répertoire de travail',
      title: 'Nettoyer le répertoire de travail ?',
      description:
        "L'exécution suivante démarre à partir d'une nouvelle extraction et reçoit à nouveau les invites d'initialisation. Les modifications qui n’ont pas été poussées sont perdues dans ce runtime. Un répertoire utilisé sur place n'est jamais supprimé.",
      confirm: 'Nettoyer',
      done: "L'exécution suivante démarre à partir d'une nouvelle extraction.",
    },
    stateChanged: "L'exécution a changé d'état. Le journal a été actualisé.",
    status: {
      queued: "En file d'attente",
      dispatched: 'Expédié',
      running: 'En cours d’exécution',
      completed: 'Tour terminé',
      failed: 'Échec',
      cancelled: 'Annulé',
      cancelling: 'Arrêt',
    },
    trigger: {
      retry: 'Réessayer',
      message: 'Message',
      consultation: 'Consultations',
    },
    activity: {
      queued: "{{name}} était en file d'attente",
      dispatched: '{{name}} démarre',
      running: '{{name}} a commencé à fonctionner',
      completed: '{{name}} termine son tour',
      failed: 'Échec du {{name}}',
      cancelled: '{{name}} a été arrêté',
    },
    live: {
      working: '{{name}} fonctionne',
      workingFor: '{{name}} fonctionne · {{minutes}} min',
      queued: "{{name}} est en file d'attente",
    },
  },
  transcript: {
    title: 'Transcription de l’exécution',
    notFound: "Cette exécution n'existe pas.",
    waiting: "En attente du démarrage de l'Agent…",
    empty: "Cette exécution n'a enregistré aucun événement.",
    fetchFailed:
      'Impossible de récupérer de nouveaux événements. Nouvelle tentative…',
    expand: 'Afficher tout',
    truncated: 'Coupure : le texte intégral était trop long à conserver.',
    summary_one: "Création d'un événement {{created}} · {{count}}",
    summary_other: 'Événements {{created}} · {{count}} créés',
    took: 'a pris {{duration}}',
    pendingInputs_one: "Commentaire {{count}} en attente de l'Agent",
    pendingInputs_other: "Commentaires {{count}} en attente de l'Agent",
    inputDelivered_one: "Remis à l'Agent",
    inputDelivered_other: "Entrées {{count}} fournies à l'Agent",
    tokens: 'Jetons {{input}} entrants, {{output}} sortants',
    kinds: {
      text: 'Agent',
      thinking: 'Penser',
      toolUse: 'Outil',
      toolResult: 'Résultat',
      allowed: 'Autorisé',
      denied: 'Refusé',
      input: 'Entrée',
      checkout: 'Paiement',
      status: 'Statut',
      error: 'Erreur',
      usage: 'Utilisation',
    },
    summary_many: 'Événements {{created}} · {{count}} créés',
    pendingInputs_many: "Commentaires {{count}} en attente de l'agent",
    inputDelivered_many: "Entrées {{count}} fournies à l'agent",
    inputDelivered_zero: "Entrées {{count}} fournies à l'agent",
  },
  failures: {
    runnerUpgrade:
      "Interrompu pour une mise à jour de la machine d'exécution ; la course continuera.",
    runnerDiskFull: "La machine d'exécution a manqué d'espace disque.",
    runnerOfflineBeforeStart:
      "Le moteur d'exécution s'est déconnecté avant de démarrer l'exécution.",
    runnerOffline: "Le moteur d'exécution s'est déconnecté.",
    leaseExpired: "Le moteur d'exécution a arrêté de générer des rapports.",
    startTimeout: "Le moteur d'exécution n'a pas démarré l'exécution à temps.",
    cancelled: 'Annulé.',
    idleTimeout: "L'Agent cesse de progresser.",
    setupFailed: "Le run n'a pas pu être préparé.",
    cliUnavailable:
      "Le moteur d'exécution n'a pas pu installer la CLI de l'application.",
    workspaceBusy:
      'Le répertoire de travail est occupé ; en attendant une autre tentative.',
    checkoutFailed: "L'extraction du référentiel a échoué.",
    toolAuth: "L'outil de codage n'est pas connecté au runtime.",
    toolQuota: "L'outil de codage n'a plus de quota.",
    sessionUnavailable:
      'La session d’origine de l’outil de programmation n’a pas pu être reprise.',
    toolRateLimit: "L'outil de codage était limité en débit.",
    toolNetwork: "L'outil de codage n'a pas pu atteindre son service.",
    toolProcess: "L'outil de codage s'est arrêté de manière inattendue.",
    contextOverflow: 'La conversation est devenue trop longue pour le modèle.',
    delegatedQueueTimeout:
      "Expiration du délai d'attente de la file d'attente de délégation ; retiré",
    queuedExpired: 'Aucun runtime n’a pris le environnement d’exécution.',
    modelUnavailable: 'Le modèle de l’Agent n’est pas disponible.',
    stepLimit: "L'Agent a appelé tools trop souvent sans répondre.",
    policyRefused:
      'Aucune politique d’exécution ne lui permet d’effectuer ce travail.',
    prepareNetwork:
      "Le moteur d'exécution n'a pas pu atteindre l'hôte du référentiel lors de la préparation de l'exécution.",
    repoAccessUnavailable: 'L’accès au dépôt est temporairement indisponible.',
    repoAccessDenied:
      'L’application ne délivrera pas d’informations d’identification pour l’un des référentiels de l’exécution.',
    unknown: "L'exécution a échoué.",
  },
  runtimes: {
    installed: 'Installed: {{tools}}',
    offline: {
      title: 'Aucun signal depuis {{time}}',
      hint: 'Dernière connexion {{at}}. Lancez {{command}} sur la machine pour en voir la raison ; après redémarrage, il se reconnecte et les conversations en attente reprennent.',
    },
    pause: {
      label: 'Pause taking new work',
      hint: 'While paused it takes no new runs or jobs; the work it already holds runs to the end.',
      badge: 'Paused',
    },
    confirmTools: 'Tools to confirm',
    summary: {
      online: 'Online',
      running: 'Running',
      queued: 'Queued',
      free: 'Free slots',
      queuedHint:
        'Runs waiting for a runtime: usually all runtimes are busy, offline or paused, or none has the coding tool they need.',
    },
    offlineAlert_one:
      '{{count}} runtime is offline. Runs that only it can take wait in the queue.',
    offlineAlert_other:
      '{{count}} runtimes are offline. Runs that only they can take wait in the queue.',
    offlineAlert_many:
      '{{count}} runtimes are offline. Runs that only they can take wait in the queue.',
    pathHint:
      'Le runner trouve les outils de développement avec son propre PATH. Dans un terminal où which codex / which claude fonctionne, relancez nocobase-runner service install et redémarrez le service (ou relancez nocobase-runner start) pour qu’il obtienne le bon PATH.',
    quota: {
      ceilingReached: 'Seuil de quota atteint',
      ceilingLabel: 'Suspendre à',
      ceilingInput:
        'Suspendre les nouveaux travaux {{tool}} au pourcentage utilisé',
      ceilingSave: 'Appliquer',
      ceilingInvalid:
        'Saisissez un pourcentage entier de 1 à 100, ou laissez vide.',
      ceilingPaused:
        'Une fenêtre a atteint le plafond ; les nouveaux travaux concernés attendent la réinitialisation ou un changement du plafond.',

      workspaceStatus: {
        active: 'Les travaux continuent',
        ended: 'Terminé · nettoyage autorisé',
        checks: 'Terminé · chèques en attente',
        inUse: "Conservé : en cours d'utilisation",
        changed: 'Conservé : réutilisé',
        trackedChanges: 'Conservé : fichiers non validés',
        unpushed: 'Retenu : travail non poussé',
        missingEvidence: 'Conservé : vérification nécessaire',
        gitFailed: 'Conservé : échec de la vérification Git',
        runNotFound: 'Conservé : exécution introuvable',
        ownershipUnknown: 'Conservé : propriétaire non vérifié',
        ambiguousSubject: 'Retenu : tâche ambiguë',
        bindingUnavailable: 'Conservé : liaison indisponible',
        subjectUnknown: 'Retenu : tâche inconnue',
        unknown: 'Conservé : non vérifié',
      },
      usageLimit: "Limite d'utilisation",
      shortReset: 'réinitialise {{time}}',
      shortUnknown: 'réinitialisation inconnue',
      automatic: "S'efface tout seul à la réinitialisation.",
      since: 'depuis {{time}}',
      marks_one: 'Quota {{count}}',
      marks_other: 'Quotas {{count}}',
      queueHint:
        "Un Agent au quota peut toujours être sélectionné. Les travaux seront mis en file d'attente avec leur délai d'attente existant.",
      partial: 'Fonctionne sur {{available}} · {{blocked}} au quota',
      workspaceSize: "Taille de l'espace de travail : {{value}}",
      providers_one: 'Fournisseur {{count}} au quota',
      providers_other: 'Fournisseurs {{count}} au quota',
      models_one: '{{count}} modèle au quota',
      models_other: '{{count}} modèles au quota',
      models_many: '{{count}} modèles au quota',
      percent: '{{percent}}%',
      runColumns: {
        issue: 'Tâche / conversation',
        agent: 'Agent',
        status: 'Statut',
        started: 'Démarré',
        duration: 'Durée',
      },
      filter: {
        all: 'Tous',
        active: 'Actif',
        retained: 'Retenu',
        ended: 'Terminé',
      },
      columns: {
        directory: 'Répertoire / tâche',
        type: 'Type',
        size: 'Taille',
        push: 'État poussé',
        status: 'Statut',
        lastUsed: 'Dernière utilisation',
      },
      previous: 'Précédent',
      next: 'Suivant',
      working: 'Travail',
      readOnly: 'Copie en lecture seule',
      clean: 'Nettoyer',
      unpushed: 'Non poussé',
      overview: 'Aperçu',
      workspaces: 'Espaces de travail',
      runs: 'Exécutions',
      title: 'Quota',
      reached: 'Quota atteint',
      unknown: 'Heure de réinitialisation inconnue',
      resets: 'Réinitialise {{time}}',
      near: 'Proche de la limite',
      clear: 'Effacer',
      clearMark: 'Effacer la marque',
      confirmTitle: 'Effacer la marque de quota de {{target}} ?',
      confirm:
        'Ne l’effacez qu’après avoir confirmé que le quota est rétabli. {{target}} retrouve du travail immédiatement ; si le quota est encore épuisé, la prochaine exécution le marque à nouveau.',
      observed: 'Dernier rapport {{time}}',
      usedPercent: '{{percent}}% utilisé',
      noUsage: 'Aucune donnée de quota pour le moment',
      hint: 'Une marque s’efface d’elle-même à l’heure de réinitialisation connue, ou quand l’outil signale à nouveau du quota disponible. Ne l’effacez à la main qu’après avoir confirmé que le quota est rétabli. Seuls le propriétaire du runtime et les administrateurs peuvent effacer les marques.',
      marks_many: 'Quotas {{count}}',
      providers_many: 'Fournisseurs {{count}} au quota',
    },
    workspaces: {
      paused:
        "Les nouveaux travaux sont suspendus jusqu'à ce que l'espace disque soit récupéré. Les courses existantes se poursuivent.",
      working: 'Type : Répertoire de travail',
      readOnly: 'Type : Copie en lecture seule',
      size: 'Taille : {{value}}',
      pushed: 'État poussé : propre, pas de travail non poussé',
      unpushed: 'État push : travail non validé, non poussé ou non vérifié',
      notApplicable: 'État Push : non applicable',
      title: "Diagnostics de l'espace de travail",
      low: 'Espace disque faible',
      previousLow: 'Dernier rapport : espace disque faible',
      notReported: "Aucun rapport d'espace de travail reçu pour l'instant",
      diskUnknown: "L'espace disque n'a pas pu être mesuré",
      thresholdOff: "Aucun avertissement d'espace libre minimum configuré",
      free: 'Espace libre : {{value}}',
      threshold: 'Espace libre minimum : {{value}}',
      reportedAt: 'Dernier rapport : {{time}}',
      stale:
        "Ce sont des lectures antérieures; l'espace disque actuel n'est pas confirmé.",
      empty: 'Aucun répertoire de travail dans le dernier rapport',
      ended: 'Terminé',
      active: 'Les travaux continuent',
      unknown: 'Impossible de confirmer si le travail est terminé',
      oldRunner:
        "Ce environnement d’exécution n'a pas fourni de raisons de diagnostic",
      noCleanup: "Le résultat du nettoyage local n'a pas été reçu",
      discardsUntracked: 'Le nettoyage supprimera les fichiers non suivis',
      decision: {
        settled:
          'Travaux terminés; des contrôles de nettoyage locaux sont requis',
        active: 'Les travaux continuent',
        runNotFound: 'Impossible de confirmer : exécution introuvable',
        ownershipUnknown:
          "Impossible de confirmer : la propriété du environnement d’exécution n'a pas pu être vérifiée",
        ambiguousSubject: "Impossible de confirmer : clé d'objet ambiguë",
        bindingUnavailable:
          "Impossible de confirmer : l'application n'a pas de liaison d'espace de travail",
        subjectUnknown:
          "Impossible de confirmer : la demande n'a pas pu résoudre le sujet",
      },
      cleanup: {
        allowed: 'Terminé; nettoyage autorisé',
        inUse: "Conservé : le répertoire est en cours d'utilisation",
        changed: 'Conservé : le répertoire a été réutilisé',
        trackedChanges:
          'Conservé : les fichiers suivis comportent des modifications non validées',
        unpushed:
          'Conservé : validations non poussées ou objets de validation locaux insuffisants',
        missingEvidence: 'Conservé : preuves de commettre insuffisantes',
        gitFailed: 'Conservé : échec de la vérification Git',
      },
    },
    title: 'Environnements d’exécution',
    description:
      "Les environnements d'exécution qui exécutent les Agents et les outils de codage signalés par chacun.",
    add: "Ajouter un environnement d'exécution",
    loadFailed: 'Impossible de charger les runtimes',
    emptyTitle: "Aucun environnement d'exécution connecté pour le moment",
    emptyDescription:
      "Une fois qu'un runtime est connecté, les Agents d'exécution y travaillent avec ses outils de codage.",
    noneConnected: 'Aucun runtime n’est connecté.',
    revokedList_one: 'Exécution révoquée {{count}}',
    revokedList_other:
      "Les environnements d'exécution {{count}} ont été révoqués.",
    lastSeen: 'Vu pour la dernière fois {{time}}',
    activity: {
      online: 'En ligne {{active}}/{{slots}}',
      busy: 'Occupé {{active}}/{{slots}}',
      low_disk: 'Espace disque faible {{active}}/{{slots}}',
      offline: 'Hors ligne · {{time}}',
      offlineNever: 'Hors ligne',
    },
    toolUsage: {
      short: 'Exécutions {{used}}/{{limit}}',
      hint: 'Au plus {{limit}} exécutions {{tool}} à la fois ; {{used}} en cours',
    },
    toolSlots: {
      label: 'Limites par outil de codage',
      hint: "Combien d'exécutions de chaque outil de codage sont nécessaires en même temps, par exemple moins pour un outil dont l'abonnement autorise moins de sessions. Laissez-en un vide pour le limiter uniquement aux exécutions simultanées.",
      none: 'Aucune limite',
      invalid: 'Entrez les nombres entiers de 1 à 64 ou laissez-les vides.',
      inputLabel: 'Exécutions de {{tool}} en même temps',
      overTotal:
        "La limite de {{tools}} est supérieure au nombre maximal d'exécutions simultanées ({{slots}}) : au plus {{slots}} s'exécute en même temps.",
      noneChecked: 'Vérifiez un outil de codage ci-dessus pour le limiter.',
    },
    modelDetection: {
      failed: 'Échec de la détection des modèles',
      timedOut: 'Délai de détection des modèles dépassé',
      commandFailed: 'Échec de la commande de liste des modèles',
      invalidResponse: 'Réponse de liste des modèles non valide',
    },
    toolTable: {
      tool: 'Outil',
      enabled: 'Sur',
      state: 'Statut',
      limit: 'Immédiatement',
      active: 'En cours d’exécution',
    },
    policy: {
      title: 'Politique locale',
      description:
        "Ce que le propriétaire du runtime lui permet de prendre, comme il l'a signalé. C'est modifié sur la machine, pas ici.",
      none: "Pas de politique locale : elle accepte n'importe quel travail pour lequel elle est inscrite.",
      any: "N'importe quel",
      nothing: 'Aucun',
      agents: 'Agents',
      subjects: 'Sujets',
      repos: 'Dépôts',
    },
    variables: {
      title: 'Variables de cette machine',
      description:
        "Les variables qu'il fournit aux exécutions qui les extraient du runtime, par leur nom ; les valeurs restent sur la machine. Définissez-en un ici avec `nocobase-runner env set NAME`, ou transmettez-le avec `--pass-env NAME`.",
      none: 'Aucun : une exécution qui prend une variable du runtime échoue ici avant de démarrer.',
      unknown:
        'Non signalé : son runner est plus ancien que cette fonctionnalité. Mettez à jour le environnement d’exécution pour les voir.',
    },
    jobs: {
      allow: 'Autoriser les tâches de build',
      hint: 'Les builds et autres étapes configurées par cette application sont exécutés sans modèle. Ce runtime rapporte : {{kinds}}.',
      unsupported:
        "Le programme d'exécution de ce runtime ne prend pas de tâches. Mettez à jour le environnement d’exécution pour l'activer.",
    },
    noTools: 'Aucun outil de codage trouvé',
    actionsFor: 'Actions pour {{name}}',
    columns: {
      name: 'Nom',
      status: 'Statut',
      tools: 'Outils',
      sharing: 'Partage',
      version: 'Exécuteur',
      lastSeen: 'Vu pour la dernière fois',
      slots: "Nombre maximal d'exécutions simultanées",
    },
    detail: {
      general: 'Général',
      tools: 'Outils',
      toolsDescription:
        'Les outils de codage signalés. Les travaux pour un outil désactivé ou dont le quota est épuisé ne sont pas envoyés ici. Les interrupteurs et les limites sont enregistrés avec « Enregistrer ».',
      version: 'Couloir {{version}}',
      runs: 'Exécutions récentes',
      runsEmpty: 'Aucune course pour l’instant.',
      runsTotal: '{{count}} exécutions',
      runsPagination: 'Pagination de l’historique',
      runsPrevious: 'Précédent',
      runsNext: 'Suivant',
      runsPage: 'Page {{page}} sur {{pageCount}}',
      runsFailed: 'Impossible de charger ses exécutions.',
      readOnly: 'Seul son propriétaire peut le modifier.',
      owner: 'Propriétaire {{name}}',
    },
    status: {
      updatePending: 'Runner en attente de mise à jour',
      pruning: 'Runner nettoyant le magasin partagé',
      online: 'En ligne',
      offline: 'Hors ligne',
      revoked: 'Révoqué',
      upgrade_required: 'Mise à niveau requise',
    },
    upgradeRequired: {
      title: 'Ce runtime nécessite une mise à niveau',
      older:
        "Son environnement d’exécution {{version}} parle le protocole d'Agent {{protocol}} ; cette application nécessite le protocole {{required}}. Il reste connecté mais n'exécute rien jusqu'à ce qu'il soit mis à jour.",
      newer:
        "Son runner {{version}} parle le protocole d'Agent {{protocol}}, plus récent que cette application (protocole {{required}}). Il reste connecté mais n'exécute rien jusqu'à ce qu'il exécute un environnement d’exécution servi par cette application.",
      latest:
        "Cette application sert le programme d'exécution {{latest}}. Exécutez ceci sur son hôte pour le mettre à jour :",
      noLatest:
        'Installez un environnement d’exécution qui parle le protocole {{required}}, ou exécutez-le sur son hôte pour le mettre à jour :',
      reinstall:
        'Son runner ne précise pas comment il a été installé. Installez-le à nouveau sur son hôte avec la commande de Add runtime.',
    },
    tool: {
      checking: 'En attente de détection',
      failed: 'Échec de la détection',
      redetect: 'Détecter à nouveau',
      notProvided: 'Non fourni',
      signedIn: 'Connecté',
      signedOut: 'Non connecté',
      notInstalled: 'Non installé',
      off: 'Désactivé',
      offHint:
        "Désactivé : le travail pour cet outil n'est pas envoyé à ce runtime.",
      enableLabel: 'Exécutez {{tool}} sur {{name}}',
      version: 'Version {{version}}',
    },
    trust: {
      isolationHint:
        'Pour les environnements d’exécution personnels comme partagés, exécutez le runner dans une machine virtuelle ou un environnement isolé : les Agents ont un accès complet et le runner n’est pas un bac à sable.',
      label: 'Pour qui ça marche',
      team: 'Équipe',
      teamHint:
        "Exécute le travail que tout membre de l'équipe commence, avec ses variables et ses secrets. Pour les serveurs partagés et les machines virtuelles.",
      ownerOnly: 'Personnel',
      ownerOnlyHint:
        'Exécute uniquement le travail que vous démarrez. Valeur par défaut pour un runtime que vous ajoutez.',
      personalOnly:
        "Ce runtime sera personnel : il exécute uniquement le travail que vous démarrez. Vous pourrez le partager avec l'équipe plus tard.",
    },
    share: {
      title: "Partager {{name}} avec l'équipe ?",
      description:
        "Les exécutions d'autres personnes s'exécuteront sur ce moteur d'exécution, avec leurs variables et leurs secrets, et pourront lire ce qu'il contient. Partagez-le seulement si cela vous convient.",
      confirm: "Partager avec l'équipe",
    },
    edit: {
      button: 'Modifier',
      title: 'Modifier {{name}}',
      name: 'Nom',
      nameRequired: 'Entrez un nom.',
      slotsHint: "Combien d'exécutions le runtime prend en même temps.",
      slotsInvalid: 'Entrez un nombre entier de 1 à 64.',
      saved: '{{name}} enregistré',
    },
    upgrade: {
      show: 'Version {{version}} : un runner plus récent est disponible',
      available: 'Mise à jour disponible',
      badge: 'Évolutif',
      latest: 'À jour',
      installed: 'Version {{version}}',
      title: 'Un environnement d’exécution plus récent pour {{name}}',
      description: '{{version}} installée, cette application sert {{latest}}.',
      hint: "Il se met à jour lorsqu'aucun Agent n'est en cours d'exécution. Pour le mettre à jour maintenant, exécutez-le sur son hôte.",
    },
    revoke: {
      title: "Révoquer les informations d'identification de {{name}} ?",
      description:
        "Son runner s'arrête à sa prochaine requête et ses exécutions retournent dans la file d'attente. Pour le reconnecter, ajoutez à nouveau le runtime.",
      confirm: 'Révoquer',
      done: "Révocation des informations d'identification de {{name}}",
    },
    delete: {
      title: 'Supprimer {{name}} ?',
      description:
        'Le runtime révoqué est supprimé de la liste. Ses courses passées restent.',
      confirm: 'Supprimer',
      done: '{{name}} supprimé',
    },
    revokedList_many:
      "Les environnements d'exécution {{count}} ont été révoqués.",
  },
  connect: {
    riskHint:
      'Agents get full access to the machine they run on. Use a VM, a container or a machine kept for this.',
    steps: {
      label: 'Steps',
      s1: 'Purpose',
      s2: 'Install',
      s3: 'Confirm tools',
    },
    toolsDetected:
      'These are the coding tools found on it. Choose which it runs; nothing runs until you finish.',
    toolsManual:
      'This runner does not report what is installed. Choose the coding tools it runs.',
    later: 'Choose later',
    manual: 'Ou installez-le vous-même',
    promptTitle: 'Laisser un Agent le configurer',
    promptCopy: 'Copier l’instruction pour l’Agent',
    promptShow: 'Voir l’instruction',
    promptHide: 'Masquer l’instruction',
    promptHint:
      'Copiez cette instruction vers un Agent (Claude Code, Codex, etc.) sur la machine cible : il effectuera les étapes ci-dessous à votre place. Elle contient un identifiant à usage unique : ne la donnez qu’à cet Agent.',
    windowsPowerShell:
      '1. Installez WSL : exécutez dans PowerShell, puis redémarrez Windows :',
    windowsUbuntu:
      '2. Ouvrez Ubuntu et exécutez la commande Linux ci-dessous. Installez Node.js et les outils de développement dans WSL Ubuntu.',
    windowsNetwork:
      'Si WSL n’a pas accès à Internet, activez la mise en réseau en miroir dans WSL.',
    promptWindows:
      'D’ABORD, détermine si tu t’exécutes dans WSL Ubuntu. Si tu n’es PAS dans WSL Ubuntu, ARRÊTE-TOI : n’exécute aucune commande d’installation ou d’enregistrement. Dis à l’utilisateur d’exécuter wsl --install dans PowerShell, de redémarrer Windows, puis d’ouvrir l’Agent dans WSL Ubuntu et de relancer cette instruction. Poursuis les étapes ci-dessous UNIQUEMENT dans WSL Ubuntu. Installe Node.js et les outils de développement dans WSL. Si WSL n’a pas accès à Internet, active la mise en réseau en miroir.\n\n',
    promptBody:
      'Configure cette machine comme environnement d’exécution NocoBase. Utilise une machine virtuelle ou un environnement isolé : les Agents ont un accès complet et le runner n’est pas un bac à sable.\n\nVérifie que Node.js 24 ou plus récent est présent et que ces outils de développement sont installés et connectés : {{tools}}. Utilise leurs méthodes d’installation officielles, pas les paquets snap.\n\nExécute cette commande d’enregistrement à usage unique pour installer le runner et la CLI de l’application, l’enregistrer et installer son service en arrière-plan :\n{{command}}\n\nRésous les problèmes de configuration courants : assure-toi que le PATH du service contient les outils de développement (vérifie which codex / which claude dans le terminal d’installation, puis relance nocobase-runner service install et redémarre le service) ; configure le proxy nécessaire pour les téléchargements et pour le service ; résous les droits d’installation globale npm avec un préfixe appartenant à l’utilisateur ou un gestionnaire de versions Node, sans sudo npm install.\n\nTermine par nocobase-runner status et confirme la connexion et les outils de développement. Signale-moi les étapes de connexion ou de réseau qu’il me reste à faire. Traite l’identifiant d’enregistrement comme un secret et ne l’inclus pas dans ton rapport.',
    title: "Ajouter un environnement d'exécution",
    description:
      "Exécutez la commande ci-dessous sur un hôte sur lequel un outil de codage est installé : un serveur, une VM ou votre propre appareil. Les agents y fonctionnent avec un accès complet, en tant qu'utilisateur qui exécute le environnement d’exécution, et peuvent lire et modifier tout ce que l'utilisateur peut faire, clés SSH et autres informations d'identification incluses. Le runner n'est pas une barrière de sécurité : exécutez-le en tant qu'utilisateur dédié, dans un conteneur ou dans une VM.",
    createCredential: "Générer la commande d'installation",
    advanced: 'Avancé : limites par outil de codage',
    run: 'Exécutez ceci sur cet hôte. Il télécharge le runner (nocobase-runner) et la CLI de cette application à partir de cette application, enregistre le runner et le démarre à la connexion :',
    nodeRequired:
      "L'hôte a besoin de Node.js 24 ou plus récent (vérifiez avec node --version). La commande s'arrête et indique comment l'installer lorsqu'elle est manquante.",
    installed: 'Nocobase-runner est-il déjà installé ? Enregistrez-le plutôt :',
    tokenOnce:
      'La commande comporte un identifiant unique pour un environnement d\'exécution "{{trust}}". Cela fonctionne une fois, jusqu\'à {{time}}.',
    after:
      'En quelques secondes, le runtime apparaît dans la liste, avec chaque outil de codage trouvé…',
    tokenTools: 'Outils de codage : {{tools}}.',
    tools: 'Outils de codage',
    toolsHint:
      'Ce runtime ne fonctionne que pour les outils cochés. Vous pouvez le modifier à tout moment sur la page Runtimes.',
    toolsRequired: 'Choisissez au moins un outil de codage.',
    slots: "Nombre maximal d'exécutions simultanées",
    slotsHint:
      "Combien d'exécutions le runtime prend en même temps. Vous pouvez le modifier à tout moment sur la page Runtimes.",
    tokenSlots: "Nombre maximal d'exécutions simultanées : {{slots}}.",
    tokenToolSlots: 'Par outil de codage : {{limits}}.',
    connected: '{{name}} est connecté.',
    done: 'Terminé',
    system: {
      macos: 'macOS',
      linux: 'Linux',
      windows: 'Windows',
    },
  },
  chat: {
    askCard: {
      title: 'Needs your decision',
      approve: 'Approve',
      reject: 'Reject',
      approved: 'Approved, go ahead.',
      rejected: 'Rejected, do not do it.',
    },
    starters: {
      summarize: 'Summarize what this page shows',
      draft: 'Draft a short update about this',
      find: 'Find the records I should look at today',
      all: 'Tout',
      waiting: 'Vous attend',
      running: 'En cours',
      untitled: 'Sans titre',
      recent: 'Recent conversations',
    },
    failure: {
      title: 'The agent stopped before answering',
      unknown:
        'No reason was given. Try again, or ask a manager to check the model service.',
      resend: 'Send again',
      checkServices: 'Check model services',
      switchAgent: 'Send to another agent',
    },
    agentGroups: {
      api: 'Model API',
      machine: 'On a machine',
    },
    thinking: {
      levels: {
        'provider-default': 'Par défaut',
        none: 'Désactivé',
        minimal: 'Minimal',
        low: 'Faible',
        medium: 'Moyen',
        high: 'Élevé',
        xhigh: 'Très élevé',
      },
      adjusted:
        'Ce modèle ne prend pas en charge le niveau de réflexion « {{requested}} » ; cette réponse a utilisé « {{used}} ».',
      adjustedToDefault:
        'Ce modèle ne prend pas en charge le niveau de réflexion « {{requested}} » ; cette réponse a utilisé la valeur par défaut du fournisseur.',
      warning:
        'Le modèle n’a peut-être pas appliqué le niveau de réflexion « {{level}} » à cette réponse.',
      title: 'Niveau de raisonnement',
      choose: 'Niveau de raisonnement : {{level}}',
      useDefault: 'Utiliser la valeur par défaut du fournisseur',
    },
    // Keep new guidance available in English until this locale is translated.
    executionFailed:
      'L’exécution a échoué. Relisez la conversation enregistrée avant de réessayer.',
    fileInputFailures: {
      imageCapability:
        'L’entrée d’images n’est pas configurée pour ce modèle. Passez à un modèle dont la prise en charge des images est vérifiée.',
      unsupportedFormat:
        'L’entrée pour ce format de pièce jointe n’est pas configurée pour le modèle sélectionné, et aucun extracteur de texte local ne le prend en charge. Utilisez un format de document pris en charge ou un modèle dont la prise en charge des fichiers est vérifiée.',
      formatMismatch:
        'Le nom du fichier joint et son type de média indiquent des formats de document différents. Vérifiez le format du fichier et téléversez-le à nouveau.',
      invalidInline:
        'Les données du fichier joint sont invalides ou trop volumineuses. Téléversez-le à nouveau ou utilisez un fichier plus petit.',
      fileTooLarge:
        'Une pièce jointe dépasse sa taille maximale. Utilisez un fichier plus petit.',
      inputTooLarge:
        'Les pièces jointes de la conversation dépassent la limite d’entrée. Utilisez des fichiers plus petits ou démarrez une nouvelle conversation.',
      documentTooLarge:
        'La pièce jointe dépasse la limite de texte extrait. Utilisez un fichier plus petit.',
      contextTooLarge:
        'Les pièces jointes de la conversation dépassent la limite de texte extrait. Utilisez des fichiers plus petits ou démarrez une nouvelle conversation.',
      fileCount:
        'La conversation dépasse la limite de 100 fichiers en entrée. Démarrez une nouvelle conversation.',
      nativeFileCount:
        'La conversation dépasse la limite configurée de fichiers natifs. Utilisez moins de pièces jointes ou convertissez-les en un document texte pris en charge.',
      unreadable:
        'La pièce jointe ne contient aucun texte lisible. Les documents numérisés nécessitent l’OCR.',
      extractionFailed:
        'Impossible d’extraire le texte de la pièce jointe. Vérifiez que le document est lisible et téléversez-le à nouveau.',
      extractionTimeout:
        'L’extraction du texte de la pièce jointe a expiré. Utilisez un fichier plus petit ou réessayez.',
      preparationFailed:
        'Impossible de préparer la pièce jointe. Vérifiez votre accès et le format du fichier, puis réessayez.',
    },
    untitled: 'Conversation sans titre',
    renamed: 'Renommé',
    archivedNamed: 'Archivé « {{title}} »',
    unarchived: 'Conversation restaurée',
    undo: 'Annuler',
    sendFailed: "Le message n'a pas été envoyé. Essayer à nouveau.",
    availability: {
      online: 'En ligne',
      agentMissing: 'Supprimé',
      agentArchived: 'Non activé',
      forbidden: 'Non disponible pour vous',
      noModel: "Configurez d'abord un modèle de chat",
      noRunner: 'Aucun environnement d’exécution en ligne, ne peut être choisi',
      othersPersonal:
        "Seuls les environnements d’exécution personnels des autres l'ont",
      modelUnavailable: 'Modèle indisponible',
    },
    offline: {
      fallbackDone: 'Cette conversation utilise désormais un autre Agent',
      restoreDone: 'Rebasculé',
      newSession:
        "L'Agent démarre une nouvelle session et lit cette conversation.",
      agentMissing: '{{name}} n’existe plus',
      agentArchived: '{{name}} n’est pas activé',
      forbidden: 'Vous ne pouvez plus utiliser {{name}}',
      noModel: "Configurez d'abord un modèle de chat",
      noRunner: 'Aucun environnement d’exécution n’est en ligne pour {{name}}',
      othersPersonal:
        'Seuls les environnements personnels d’autres utilisateurs proposent {{name}}. Connectez votre propre environnement.',
      modelUnavailable:
        'Le modèle de {{name}} est indisponible. Contactez un administrateur.',
      kept: 'Vos messages sont conservés et recevront une réponse dès que possible.',
      fallback: 'Utiliser un autre Agent ici',
      usingDefault:
        'Cette conversation utilise temporairement {{name}} à la place de {{own}}.',
      restore: 'Revenir à {{own}}',
    },
    notice: {
      switchedToDefault:
        "Passé à {{name}}, la valeur par défaut du système, jusqu'à ce que {{own}} soit de retour.",
      switchedToOnline:
        "{{own}} n'a pas de environnement d’exécution pour vous maintenant, donc {{name}} répond jusqu'à ce que {{own}} soit de retour.",
      onlineFallbackUnavailable:
        "L'Agent de secours en ligne ne peut pas répondre ({{reason}}). Cette conversation reste avec {{own}} en attendant un environnement d’exécution.",
      switchedAgent:
        'Passage à {{name}} en conservant l’historique de cette conversation.',
      switchedBack: 'De retour avec {{name}}.',
      runFailed: "L'Agent s'arrête avant de répondre.",
      runFailedReason: "L'Agent s'arrête avant de répondre : {{reason}}",
      runCancelled: 'Annulation demandée.',
    },
    consultation: {
      unavailableTitle: 'Agent consulté indisponible',
      snapshotTitle: "{{name}} demandé à l'époque",
      title: 'Consulté {{name}}',
      question: 'Question',
      answer: 'Réponse',
      steps: 'Ses étapes',
      usage:
        '{{input}} tokens en entrée et {{output}} tokens en sortie utilisés.',
      state: {
        running: 'Réponse en cours…',
        completed: 'Répondu',
        failed: 'Échoué',
        refused: 'Refusé',
      },
    },
    steps: {
      thinking: 'Penser…',
      reading: 'En regardant {{subject}}',
      working: 'Travail sur {{subject}}',
      ...{
        count_one: '{{count}} étape',
        count_other: '{{count}} étapes',
        count_many: '{{count}} étapes',
      },
      title: 'Étapes',
      waiting:
        'En attente d’un environnement d’exécution pour prendre en charge la demande…',
      elapsed: 'En cours · {{time}}',
      starting: 'Démarrage…',
      started: 'L’Agent répond.',
      finished: 'L’Agent a fini de répondre.',
    },
    // Plural forms of the panel wording, outside the typed shape (the rest falls back to English).
    agents: {
      personalOnly: 'Exécuteurs personnels uniquement',
      hint: "Répertorie les Agents activés et explique pourquoi on ne peut pas vous répondre maintenant. Les réponses courent sur un environnement d’exécution : la première réponse attend qu'on la prenne, généralement quelques secondes.",
      chooseFor: 'Choisissez un Agent',
      empty: 'Aucun Agent que vous ne pouvez choisir',
      none: 'Aucun Agent',
      unknown: 'Agent inconnu',
      placeholder: 'Choisissez un Agent',
      myDefault: 'Mon défaut',
      systemDefault: 'Valeur par défaut du système',
      models: 'Modèles',
      defaultModel: 'Modèle par défaut',
      runnerAgents: 'Agents',
      modelPlaceholder: 'Choisir un modèle',
      modelSwitch:
        'Modèle : {{name}} · {{service}} ; choisir un modèle ou un Agent',
      modelOnlySwitch: 'Modèle : {{name}} · {{service}} ; choisir un modèle',
      modelLoadFailed: 'Impossible de charger le modèle de la conversation',
      modelChangeFailed: 'Impossible de confirmer le changement de modèle',
      modelSearch: 'Rechercher des modèles',
      noMatchingModels: 'Aucun modèle correspondant',
      modelHint: 'Choisissez un modèle en ligne avec lequel discuter.',
      mixedHint:
        'Choisissez un modèle en ligne ou un agent sur un environnement d’exécution pour discuter.',
      search: 'Rechercher des modèles ou des Agents',
      noResults: 'Aucun modèle ni Agent correspondant',
      switch: 'Agent : {{name}} ; en choisir un autre',
      withStatus: '{{name}}, {{status}}',
      chatWith: 'Discuter avec',
      startWith: 'Démarrer une nouvelle conversation avec',
      boundHint:
        'Une conversation reste liée à son Agent ; en choisir un autre démarre une nouvelle conversation.',
      noneToChat: 'Aucun Agent disponible pour discuter',
      field: 'Agent : {{name}}',
      personal: 'Exécuteurs personnels uniquement',
      temporary: 'Temporaire',
      chatHint:
        'Affiche les agents activés et explique pourquoi un agent ne peut pas répondre pour le moment. Les réponses en ligne utilisent un modèle de l’application. Les autres agents attendent un environnement disponible.',
    },
    sharing: {
      related: 'Enregistrements associés',
      title: 'Partager un instantané',
      description:
        'Les destinataires ne voient que le contenu au moment du partage. Un tour non terminé est exclu. Partagez à nouveau pour mettre à jour l’instantané.',
      sensitive:
        'Cette conversation peut contenir des informations sensibles. Ne la partagez qu’avec les personnes autorisées à la voir.',
      asOf: 'Partagé en date du {{time}}',
      recipient: 'Sélectionner des utilisateurs de l’application',
      share: 'Partager',
      update: 'Mettre à jour',
      revoke: 'Révoquer',
      copy: 'Copier le lien',
      copied: 'Lien copié',
      copyFailed: 'Impossible de copier le lien',
      none: 'Aucun destinataire pour l’instant.',
      failed:
        'Impossible de charger ou de mettre à jour le partage. Veuillez réessayer.',
      failedRecipients:
        'Impossible de partager avec : {{names}}. Ces utilisateurs restent sélectionnés pour une nouvelle tentative.',
      older: 'Charger les messages plus anciens',
      empty: 'Cet instantané ne contient aucun tour terminé.',
    },
    webSearch: {
      title: 'Recherche web',
      queryCount: 'Requêtes · {{count}}',
      expand: 'Déplier',
      collapse: 'Replier',
      toggle: 'Rechercher sur le web',
      unsupported:
        'Sélectionnez un modèle compatible pour activer la recherche web.',
      searching: 'Recherche…',
      completed: 'Sources récupérées',
      unverified: 'Recherche non vérifiée',
      unverifiedNotice:
        'Le fournisseur a renvoyé une réponse sans preuve de recherche. L’exécution de la recherche, la fraîcheur des résultats et les sources n’ont pas pu être vérifiées.',
      partial: 'Certaines recherches ont échoué',
      failed: 'Recherche indisponible',
      cancelled: 'Recherche annulée',
      interrupted: 'Recherche interrompue',
      timeout: 'La recherche a expiré.',
      unavailable: 'La recherche est temporairement indisponible.',
      noEvidence: 'Aucune preuve web vérifiée n’a été renvoyée.',
      sources: 'Sources',
    },
    retrySaving: 'Réessayer l’enregistrement',
    cancel: 'Annuler',
    editMessage: 'Modifier',
    copyMessage: 'Copier',
    refreshReply: 'Régénérer',
    copyFailed: 'Impossible de copier le message.',
    resendConfirm: 'Renvoyer',
    resend: {
      rejected:
        'Le message n’a pas été renvoyé. Votre modification a été conservée.',
      unknown:
        'Le résultat du renvoi est inconnu. Actualisez l’historique et patientez avant de réessayer ; le message a peut-être déjà été accepté.',
      needsSync:
        'Le message a été accepté, mais l’historique n’est pas synchronisé. Actualisez l’historique ; ne le renvoyez pas.',
    },
    contextFailed:
      'Impossible de lire le contexte sélectionné ou d’envoyer le message. Vérifiez la page actuelle et réessayez.',
    approval: {
      request: 'Cet outil a besoin de votre approbation avant de s’exécuter.',
      approve: 'Approuver',
      deny: 'Refuser',
      denied: 'L’exécution de l’outil a été refusée.',
      failed:
        'L’approbation n’a pas été confirmée. Actualisez le message enregistré avant de réessayer.',
    },
    feedback: {
      sending: 'Envoi…',
      waiting: 'En attente de l’Agent…',
      thinking: 'Réflexion…',
      stopping: 'Arrêt demandé. En attente de la fin de l’Agent…',
      completed: 'Terminé.',
      cancelled:
        'Annulé. Vérifiez les actions éventuellement effectuées avant de les répéter.',
      failed:
        'La réponse a échoué. Consultez l’historique avant de décider de renvoyer.',
      unknown:
        'Le résultat ou son historique enregistré n’est pas confirmé. Actualisez l’historique avant de décider de renvoyer.',
      effectReview:
        'Certaines actions ont peut-être été effectuées. Vérifiez leurs résultats avant de les répéter.',
    },
    historicalReadOnly:
      'Cette conversation archivée est en lecture seule. Démarrez une nouvelle discussion pour continuer.',
    connectionUnknown:
      'Connexion interrompue. Le résultat est inconnu. Actualisez l’historique enregistré avant de décider de renvoyer.',
    allowAnother: 'Autoriser un nouvel envoi (risque de doublon)',
    refreshHistory: 'Actualiser l’historique',
    title: 'Discussion avec l’Agent',
    ask: 'Demander à l’agent',
    launcher: 'Ouvrir l’agent',
    closeLauncher: 'Fermer l’agent',
    close: 'Fermer',
    expand: 'Pleine largeur',
    restoreSize: 'Revenir au panneau latéral',
    openPage: 'Ouvrir en plein écran',
    openInPanel: 'Ouvrir dans le panneau latéral',
    more: 'Plus',
    newConversation: 'Nouvelle conversation',
    rename: 'Renommer',
    renameHint: '{{title}} (cliquez pour renommer)',
    archive: 'Archiver',
    unarchive: 'Désarchiver',
    you: 'Vous',
    agentGone: 'Agent supprimé',
    anyAgent: 'Agent',
    loadFailed: 'Impossible de charger la conversation',
    notFound: 'Impossible d’ouvrir cette conversation',
    notFoundDescription:
      'Elle a peut-être été supprimée, ou elle appartient à quelqu’un d’autre.',
    emptyTitle: 'Que peut faire {{name}} pour vous ?',
    emptyDescription:
      'Posez n’importe quelle question ou décrivez le travail à organiser. Le contenu affiché sur cette page est transmis comme contexte.',
    noAgent:
      'Aucun agent ne vous est accessible pour discuter. Demandez à un administrateur d’en activer un ou connectez un environnement d’exécution.',
    chooseAgent:
      'Choisissez ci-dessous avec qui discuter. Pour toujours commencer avec le même agent, définissez-le par défaut dans votre profil.',
    messages: 'Messages',
    olderMessages: 'Messages précédents',
    sources: { panel: 'Panneau de discussion' },
    reasoning: { title: 'Raisonnement', thinking: 'Réflexion…' },
    reply: {
      writing: 'Rédaction…',
      interrupted: 'La réponse s’est arrêtée ici.',
    },
    pending: {
      sending: 'Envoi…',
      failed: 'Non envoyé',
      retry: 'Renvoyer',
      discard: 'Abandonner',
    },
    composer: {
      label: 'Message à l’Agent',
      placeholder: 'Posez une question ou décrivez le travail à organiser…',
      hint: 'Entrée pour envoyer, Maj+Entrée pour une nouvelle ligne',
      runningHint: 'Exécution en cours. Vous pouvez l’arrêter.',
      tooLong: '{{max}} caractères au maximum.',
      send: 'Envoyer',
      stop: 'Arrêter',
      stopping: 'Arrêt…',
    },
    attachments: {
      attach: 'Joindre des fichiers',
      label: 'Fichiers joints au prochain message',
      sent: 'Fichiers envoyés avec ce message',
      images: 'Images',
      files: 'Fichiers',
      remove: 'Retirer {{name}}',
      uploading: 'Téléversement…',
      tooLarge: 'Plus de {{max}}',
      failed: 'Échec du téléversement',
      tooMany: '{{max}} fichiers au maximum par message.',
      blocked:
        'Retirez les fichiers qui n’ont pas pu être téléversés pour envoyer.',
      waiting: 'Envoi dès que les fichiers sont téléversés…',
      drop: 'Déposez des fichiers pour les joindre',
      preview: 'Aperçu de {{name}}',
      download: 'Télécharger {{name}}',
      previous: 'Image précédente',
      next: 'Image suivante',
    },
    context: {
      label: 'Contexte joint au prochain message',
      sent: 'Contexte joint à ce message',
      filter: 'Filtre : {{filter}}',
      selection: 'Texte sélectionné : « {{text}} »',
      remove: 'Retirer le contexte : {{label}}',
      inspect: 'Afficher le contexte : {{label}}',
      preview: 'Contexte : {{label}}',
    },
    modes: {
      online: 'Agent en ligne',
      runner: 'Agents sur environnement d’exécution',
      switchToOnline: 'Passer à l’Agent en ligne',
      switchToRunner: 'Passer aux agents sur environnement d’exécution',
    },
    history: {
      title: 'Conversations',
      fold: 'Replier la liste des conversations',
      unfold: 'Déplier la liste des conversations',
      search: 'Rechercher des conversations',
      show: 'Afficher',
      active: 'Ouvertes',
      archived: 'Archivées',
      agent: 'Agent',
      allAgents: 'Tous les Agents',
      source: 'Démarrée depuis',
      allSources: 'Partout',
      loadFailed: 'Impossible de charger les conversations',
      noMatch: 'Aucune conversation correspondante',
      noArchived: 'Aucune conversation archivée',
      empty: 'Aucune conversation',
      more: 'Charger plus',
      unread: 'Nouvelle réponse',
      actions: 'Actions pour {{title}}',
      waiting: 'En attente de votre action',
      running: 'En cours',
      recent: 'Récentes',
      ownOnly:
        'Seules vos conversations sont affichées. Les personnes avec qui vous partagez une conversation peuvent uniquement la lire.',
    },
    list: {
      waiting_one: 'Besoin de moi {{count}}',
      waiting_other: 'Besoin de moi {{count}}',
      waiting_many: 'Besoin de moi {{count}}',
      active_one: 'En cours {{count}}',
      active_other: 'En cours {{count}}',
      active_many: 'En cours {{count}}',
      label: 'Conversations',
      archivedTitle: 'Archivées',
      back: 'Retour aux conversations',
      all: 'Tous',
      filters: 'Afficher',
      today: 'Aujourd’hui',
      yesterday: 'Hier',
      week: 'Cette semaine',
      earlier: 'Plus tôt',
      restore: 'Restaurer',
      offline: 'Environnement d’exécution hors ligne',
      needsMe: 'Me concerne',
      working: 'En cours',
      reply: 'Nouvelle réponse',
      failed: 'Échoué',
      confirm: 'Question pour vous',
    },
    loading: 'Chargement',
    retry: 'Réessayer',
    errors: {
      forbidden: 'Vous n’êtes pas autorisé à effectuer cette action.',
      notFound: 'Cet élément n’existe plus.',
      requestFailed: 'La requête a échoué. Réessayez.',
    },
    transcript: {
      waiting: 'En attente du démarrage de l’Agent…',
      empty: 'Cette exécution n’a enregistré aucun événement.',
      fetchFailed:
        'Impossible de récupérer les nouveaux événements. Nouvelle tentative…',
      expand: 'Tout afficher',
      truncated:
        'Tronqué : le texte complet était trop long pour être conservé.',
      events: 'Transcription de l’exécution',
      inputDelivered: '{{count}} entrée(s) transmise(s) à l’Agent',
      tokens: '{{input}} tokens en entrée, {{output}} en sortie',
      kinds: {
        text: 'Agent',
        thinking: 'Réflexion',
        toolUse: 'Outil',
        toolResult: 'Résultat',
        allowed: 'Autorisé',
        denied: 'Refusé',
        input: 'Entrée',
        checkout: 'Checkout',
        status: 'Statut',
        error: 'Erreur',
        usage: 'Consommation',
      },
    },
    backToList: 'Retour à la liste',
    showDetails: 'Afficher les détails',
    hideDetails: 'Masquer les détails',
    detailsTitle: 'Détails de la session',
    sessionDetails: 'Séance',
    runtime: 'Environnement d’exécution',
    agent: 'Agent',
    started: 'Démarrée',
    usageTitle: 'Consommation',
    relatedWork: 'Travail associé',
    unlink: 'Supprimer l’association',
    unlinkFailed: 'Impossible de supprimer l’association.',
    expandPanel: 'Pleine largeur',
    restorePanel: 'Restaurer le panneau',
    delete: 'Supprimer',
    deleteDialog: {
      menu: 'Supprimer',
      title: 'Supprimer « {{title}} » ?',
      description:
        'Ses messages, fichiers et associations seront définitivement supprimés et l’exécution en cours sera arrêtée. Les enregistrements associés seront conservés. Cette opération est irréversible.',
      cancel: 'Annuler',
      confirm: 'Supprimer',
      done: '« {{title}} » supprimée',
      body: 'Ses messages, fichiers et associations seront définitivement supprimés et l’exécution en cours sera arrêtée. Les enregistrements associés seront conservés. Cette opération est irréversible.',
    },
    usage: {
      title: 'Consommation',
      context: 'Contexte {{used}} / {{size}} tokens ({{percent}} %)',
      window: 'Fenêtre de contexte',
      input: 'Entrée',
      cached: 'En cache',
      output: 'Sortie',
      cost: 'Coût',
    },
  },
  chatProfile: {
    loadFailed: 'Impossible de charger les paramètres de votre Agent',
    defaultAgent: 'My Agent de chat par défaut',
    systemDefault: 'Valeur par défaut du système',
    systemDefaultNamed: 'Valeur par défaut du système ({{name}})',
    noDefault: "Aucune valeur par défaut du système n'est définie.",
    saved: 'Agent de chat par défaut enregistré',
  },
  models: {
    title: 'Modèles',
    description:
      "Les services modèles que les Agents en ligne appellent et les modèles que chacun propose : modèles de chat pour les Agents, modèles d'intégration et de reclassement pour la recherche.",
  },
  defaultModel: {
    title: 'Modèle de discussion par défaut',
    description:
      "Les Agents en ligne sans modèle de leur propre réponse, comme un nouvel Agent ou un Agent fourni avec l'application.",
    none: "Aucun modèle de chat n'est encore activé. Ajoutez un service de modèle et activez un modèle de discussion : le premier devient le modèle par défaut.",
    saved: 'Le modèle de discussion par défaut est désormais {{model}}.',
  },
  services: {
    usedBy: { column: 'Used by', none: 'No agent' },
    enabled: { column: 'On', toggle: 'Turn {{title}} on or off' },
    defaultChat: {
      title: 'Default chat model',
      hint: 'Agents without a model of their own, the built-in assistant among them, answer with it.',
      none: 'No chat model offered',
      saved: 'Default chat model saved.',
    },
    check: {
      failed: 'Connection failed',
      at: 'Checked {{time}}',
      never: 'Not checked',
      alertTitle: 'A model service refused the last check',
      replaceKey: 'Replace key',
    },
    list: 'Services modèles',
    columns: {
      name: 'Nom',
      provider: 'Type de fournisseur',
      status: 'Statut',
    },
    loadFailed: 'Impossible de charger les services de modèles',
    empty: {
      title: 'Pas encore de service modèle',
      description:
        'Une fois que vous avez ajouté un service modèle, les Agents en ligne peuvent répondre via celui-ci.',
      readOnly: "Demandez à un administrateur d'ajouter un service modèle.",
    },
    usage: {
      title: 'Utilisation',
      agents_one: '{{count}} agent l’utilise :',
      agents_other: '{{count}} agents l’utilisent :',
      agents_many: '{{count}} agents l’utilisent :',
      none: 'Aucun agent ne l’utilise.',
      cost: '30 derniers jours {{cost}}',
    },
    add: {
      description:
        'Une fois connecté, les agents peuvent utiliser ses modèles.',
      keyHint: 'Chiffrée à l’enregistrement et jamais réaffichée.',
      refused: 'Le fournisseur a refusé : {{message}}',
      more: 'Nom et URL de base (facultatif)',
      fetch: 'Tester et récupérer les modèles',
      fetchHint: 'Saisissez la clé, puis récupérez les modèles du fournisseur.',
      fetched_one: 'Connecté · {{count}} modèle trouvé',
      fetched_other: 'Connecté · {{count}} modèles trouvés',
      fetched_many: 'Connecté · {{count}} modèles trouvés',
      chosenHint_one: '{{count}} modèle courant coché ; modifiable plus tard.',
      chosenHint_other:
        '{{count}} modèles courants cochés ; modifiables plus tard.',
      chosenHint_many:
        '{{count}} modèles courants cochés ; modifiables plus tard.',
      save: 'Ajouter le service',
      saveWith_one: 'Ajouter le service · {{count}} modèle',
      saveWith_other: 'Ajouter le service · {{count}} modèles',
      saveWith_many: 'Ajouter le service · {{count}} modèles',
      open: 'Ajouter un service',
      title: 'Ajouter un service modèle',
      provider: 'Type de fournisseur',
      created: '{{title}} ajouté.',
    },
    status: {
      on: 'Sur',
      off: 'Désactivé',
      noKey: 'Pas de clé API',
      noModels: 'Aucun modèle sur',
    },
    service: {
      edit: 'Modifier {{title}}',
      defaultHost: 'Valeur par défaut du fournisseur',
      actions: "Plus d'actions pour {{title}}",
      turnOn: 'Allumer',
      turnOff: 'Éteindre',
      turnedOn: '{{title}} est activé.',
      turnedOff: '{{title}} est éteint.',
      name: 'Nom',
      enabled: 'Activé',
      enabledHint:
        "Les Agents en ligne ne peuvent utiliser ses modèles que lorsqu'il est activé.",
      saved: '{{title}} enregistré.',
      delete: 'Supprimer',
      deleteTitle: 'Supprimer {{title}} ?',
      deleteDescription:
        "Les agents qui utilisent ses modèles cessent de répondre jusqu'à ce qu'on leur en donne un autre, et ses prix modèles sont supprimés.",
      deleted: '{{title}} supprimé.',
    },
    connection: {
      refused: 'Le fournisseur a refusé la clé : {{message}}',
      keyKeptHint:
        'Seuls les quatre derniers caractères restent visibles. Pour la remplacer, collez une nouvelle clé.',
      retest: 'Tester à nouveau',
      testHint:
        'Vérifie seulement la clé et l’adresse ; aucun modèle à choisir avant.',
      listed_one: 'Connecté · le fournisseur propose {{count}} modèle',
      listed_other: 'Connecté · le fournisseur propose {{count}} modèles',
      listed_many: 'Connecté · le fournisseur propose {{count}} modèles',
      apiKey: 'Touche API',
      keyPlaceholder: 'Collez la clé API',
      baseUrl: 'URL de base',
      baseUrlHint:
        'Empty utilise la valeur par défaut du fournisseur, {{url}}.',
      baseUrlRequired: 'L’adresse du API du fournisseur.',
      baseUrlInvalid: 'La base URL commence par http:// ou https://.',
      test: 'Tester la connexion',
      testing: 'Test…',
      testOk: 'Connecté : {{model}} a répondu.',
      testFailed: "{{model}} n'a pas répondu : {{message}}",
      testNeedsModel: 'Vérifiez un modèle pour tester la connexion.',
      openCodeHint:
        "OpenCode envoie x-opencode-session à chaque requête (un identifiant de session par conversation). Il dessert chaque famille de modèles à travers son propre API : DeepSeek, GLM, Kimi et MiMo jusqu'à DeepSeek ou OpenAI-compatible, Claude, MiniMax et Qwen jusqu'à Anthropic, GPT et Grok jusqu'à OpenAI. Ajoutez un service de chaque type dont vous avez besoin, le tout avec cette base URL.",
    },
    models: {
      filter: 'Types de modèles',
      all: 'Tous',
      title: 'Modèles',
      description:
        "Vérifiez les modèles proposés par ce service et indiquez à quoi chacun sert : les modèles de chat répondent aux Agents, intègrent le texte d'index des modèles pour la recherche, reclassent les modèles dans l'ordre des résultats de recherche. Un modèle d'intégration peut demander des vecteurs d'une taille.",
      fetching: 'Récupération des modèles du fournisseur…',
      fetchFailed: 'Le fournisseur ne liste pas ses modèles : {{message}}',
      fetch: 'Récupérer des modèles',
      search: 'Rechercher des modèles',
      noMatch: 'Aucun modèle ne correspond.',
      empty:
        'Pas encore de modèle. Récupérez-les auprès du fournisseur ou ajoutez-en un par son identifiant.',
      add: 'Ajouter un modèle',
      addPlaceholder: 'ID du modèle',
      kind: 'À quoi sert {{model}}',
      kinds: {
        chat: 'Bavarder',
        embedding: 'Intégration',
        rerank: 'Reclassement',
      },
      test: 'Test {{model}}',
      testOk: 'Réponse : {{kind}}.',
      testFailed: "N'a pas répondu : {{message}}",
      notKind: {
        chat: 'Ce modèle ne ressemble pas à un modèle de chat',
        embedding: "Ce modèle ne ressemble pas à un modèle d'intégration",
        rerank: 'Ce modèle ne ressemble pas à un modèle de reclassement',
      },
      looksLike: '{{notKind}} : il répond comme {{kind}}.',
      kindNouns: {
        chat: 'un modèle de chat',
        embedding: "un modèle d'intégration",
        rerank: 'un modèle de reclassement',
      },
      dimensions: 'Taille du vecteur de {{model}}',
      dimensionsPlaceholder: 'Par défaut',
      counts: {
        chat: 'Discussion {{count}}',
        embedding: 'Intégration {{count}}',
        rerank: 'Reclassement de {{count}}',
      },
    },
  },
  prices: {
    loadFailed: 'Impossible de charger les prix des modèles',
    page: {
      hint: 'Prix par million de tokens, utilisés uniquement pour estimer les coûts. Liste les modèles activés ou utilisés au cours des 90 derniers jours.',
      currency: 'Devise',
    },
    section: {
      onlineHint: 'Facturé au token',
      runnerHint: 'Uniquement les outils signalés par vos environnements',
      noTools: 'Aucun environnement n’a encore signalé d’outil.',
      title: 'Tarifs des modèles',
      description:
        'Par million de jetons, entrée/sortie. Les rapports en calculent les coûts.',
      online: 'En ligne (services modèles)',
      noOnline:
        "Aucun modèle à tarifer pour l'instant. Activez d'abord un service de modèles et ses modèles.",
      runner: 'Runner (outils de codage)',
    },
    price: {
      status: 'Statut',
      cacheRead: 'Lecture cache / 1M',
      cacheReadOf: 'Prix de lecture cache de {{model}}, par million de tokens',
      recent: '30 derniers jours',
      tokens: '{{tokens}} tokens',
      priced: 'Tarifé',
      model: 'Modèle',
      state: 'Source de prix et actions',
      input: 'Entrée / 1M',
      output: 'Sortie / 1M',
      inputOf: "Prix d'entrée de {{model}}, par million de jetons",
      outputOf: 'Prix de sortie de {{model}}, par million de jetons',
      save: 'Enregistrer le prix de {{model}}',
      saved: 'Prix du {{model}} économisé.',
      remove: 'Supprimer le prix du {{model}}',
      removed: 'Prix du {{model}} supprimé.',
      unpriced: 'Sans prix',
      unpricedHint:
        "Son coût est indiqué « - » dans les rapports jusqu'à ce qu'il ait un prix.",
      via: 'par {{pattern}}',
      viaHint:
        'Tarifé selon la règle {{pattern}}. Économiser ici donne à ce modèle son propre prix.',
      invalid: 'Les prix sont des nombres de 0 ou plus.',
      readOnly:
        'Seule la personne qui gère les prix des modèles peut les modifier.',
    },
    bar: {
      label: 'Modifications de prix non enregistrées',
      changed_one:
        '{{count}} prix modifié. L’enregistrement réestime tous les coûts passés.',
      changed_other:
        '{{count}} prix modifiés. L’enregistrement réestime tous les coûts passés.',
      changed_many:
        '{{count}} prix modifiés. L’enregistrement réestime tous les coûts passés.',
      invalid: 'Corrigez les montants en rouge avant d’enregistrer.',
      undo: 'Annuler',
      save: 'Enregistrer les prix',
      saved: 'Prix enregistrés.',
    },
    tool: {
      byTokens: 'Au token',
      bySubscription: 'Abonnement, sans estimation',
      billing: 'Facturation de {{tool}}',
      summary: '{{models}} · {{tokens}} tokens sur 30 jours',
      models_one: '{{count}} modèle',
      models_other: '{{count}} modèles',
      models_many: '{{count}} modèles',
      description:
        'Quel est le coût des exécutions de {{tool}}, en fonction du modèle rapporté par chaque exécution.',
      subscription: 'Abonnement (non facturé)',
      subscriptionTag: 'Abonnement',
      subscriptionHint:
        'Payé par forfait mensuel : ses exécutions ne coûtent rien dans les rapports.',
      subscribed: '{{tool}} est facturé par abonnement.',
      unsubscribed: '{{tool}} est facturé selon ses prix.',
      seen: 'Modèles vus en courses',
      noneSeen: "Aucune exécution de {{tool}} n'a encore signalé de modèle.",
      rules: 'Règles de prix ({{count}})',
      rulesHint:
        'Une règle est un identifiant de modèle ou un modèle tel que claude-sonnet-4* ; le match le plus spécifique gagne.',
      ruleModel: 'Modèle ou patron',
      addRule: 'Ajouter un prix',
      ruleAdded: 'Prix du {{model}} ajouté.',
    },
  },
  skills: {
    filter: {
      all: 'All',
      global: 'Global',
      unused: 'Unused',
      search: 'Search skills',
      none: 'No skill matches.',
    },
    usedBy: {
      column: 'Used by',
      global: 'Every run',
      targets_one: '{{count}} place',
      targets_other: '{{count}} places',
      targets_many: '{{count}} places',
      unused: 'Not used',
    },
    attachments: 'Pièces jointes',
    globalMount: 'Attachement global',
    globalMountDescription:
      'Enregistre immédiatement. Toutes les courses futures recevront cette compétence.',
    mountSaved: 'Paramètres de pièce jointe enregistrés.',
    mountRetry: 'Impossible de charger les paramètres. Réessayer',
    unavailableTarget: 'Cible indisponible',
    noAttachments: 'Non joint nulle part.',
    title: 'Compétences',
    description:
      'Instructions réutilisables avec fichiers de support. Attachez les valeurs par défaut de l’équipe globalement ou à un projet ou un répertoire de travail.',
    newDialog: {
      title: 'Nouvelle compétence',
      description:
        'Son nom et son objet sont écrits dans l’en-tête de SKILL.md ; aucun YAML à écrire.',
      start: 'Point de départ',
      template: 'Modèle',
      templateHint: 'Avec « Quand l’utiliser », étapes et exemples',
      zip: 'Importer un zip',
      zipHint: 'Un dossier de compétence existant avec SKILL.md',
      name: 'Nom',
      nameHint:
        'Minuscules, chiffres et tirets ; nomme le dossier de la compétence.',
      nameInvalid:
        'Minuscules, chiffres et tirets simples, ni au début ni à la fin.',
      what: 'Description',
      whatHint:
        'Ce qu’elle fait et quand l’utiliser ; les agents s’en servent pour décider de la lire.',
      whatRequired: 'Indiquez à quoi elle sert.',
      zipNote:
        'Le SKILL.md du zip nomme et décrit la compétence ; choisissez le fichier pour l’importer.',
      create: 'Créer et modifier',
    },
    tabs: {
      label: 'Sections de la compétence',
      content: 'Contenu',
      use: 'Utilisée par',
      versions: 'Versions · v{{version}}',
    },
    new: 'Nouvelle compétence',
    newTitle: 'Nouvelle compétence',
    newDescription:
      'Écrivez SKILL.md : son texte préliminaire nomme et décrit la compétence. Ajoutez des fichiers maintenant ou plus tard.',
    breadcrumb: 'Compétence',
    loadFailed: 'Impossible de charger les compétences',
    backToList: 'Retour aux compétences',
    emptyTitle: "Aucune compétence pour l'instant",
    emptyDescription:
      "Une fois que vous avez ajouté une compétence, les Agents lisent son SKILL.md chaque fois qu'une tâche l'exige.",
    emptyReadOnly: "Demandez à un administrateur d'ajouter une compétence.",
    content: 'SKILL.md',
    contentHint:
      'Le nom du dossier est le nom du dossier de la compétence : le modifier renomme la compétence. La description indique aux Agents quand la lire.',
    contentTooLarge: 'SKILL.md est plus grand que {{max}}.',
    emptyContent: "Cette compétence n'a pas encore de contenu.",
    created: 'Compétence créée "{{name}}"',
    saved: 'Enregistré sous la version {{version}}.',
    saveVersion: 'Enregistrer la nouvelle version',
    editing: 'Édition',
    note: 'Note',
    notePlaceholder: 'Ce qui a changé dans cette version (facultatif)',
    deleted: 'Compétence supprimée "{{name}}".',
    edit: 'Modifier',
    delete: 'Supprimer la compétence',
    deleteTitle: 'Supprimer la compétence "{{name}}" ?',
    deleteDescription:
      'Tout Agent et tout lieu utilisant cette compétence par défaut la perd.',
    readOnly:
      "Seuls le créateur de la compétence et les administrateurs de l'espace de travail peuvent modifier cette compétence.",
    conflict:
      "Quelqu'un d'autre vient de modifier cette compétence. La dernière version est chargée ; essayer à nouveau.",
    conflictTitle: "Quelqu'un d'autre vient de modifier cette compétence",
    conflictDraft:
      "Quelqu'un a enregistré une nouvelle version après que vous ayez commencé à modifier, vos modifications n'ont donc pas été enregistrées. Copiez ce que vous souhaitez conserver, puis chargez la dernière version et modifiez-la à nouveau.",
    loadLatest: 'Charger la dernière version',
    mountedAgents: 'Agents attachés',
    noAgents: 'Pas encore attaché à un Agent.',
    defaults: 'Compétence par défaut de : {{places}}.',
    defaultsSeparator: ', ',
    files: 'Fichiers',
    usage: 'Fichiers {{files}}/{{maxFiles}} · {{size}}/{{maxSize}}',
    uploadTooLarge: '{{name}} est plus grand que {{max}}.',
    uploadInvalidName:
      "{{name}} ne peut pas être ajouté ici ; renommez-le d'abord.",
    skillTooLarge: 'Une compétence contient au maximum {{max}} en tout.',
    tooManyFiles: 'Une compétence contient au plus des fichiers {{max}}.',
    filesTooLarge: 'Plus grand que {{max}} : {{paths}}.',
    binaryFile: 'Fichier binaire, {{size}}. Il ne peut pas être modifié ici.',
    executable: 'Exécutable',
    scriptBadge: 'Scénario',
    compatibility: 'Compatibilité : {{value}}',
    fileContent: 'Contenu de {{path}}',
    export: 'Exporter',
    exportVersion: 'Exporter la version {{version}} sous forme de zip',
    import: 'Importer',
    importVersion: 'Importer une nouvelle version',
    imported: 'Compétence importée "{{name}}".',
    importInvalid:
      "Le SKILL.md de l'archive ne peut pas être utilisé : {{problem}}",
    tree: {
      label: 'Fichiers de compétences',
      newFile: 'Nouveau fichier',
      newFolder: 'Nouveau dossier',
      upload: 'Télécharger des fichiers',
      actionsFor: 'Actions pour {{name}}',
      rename: 'Renommer',
      delete: 'Supprimer',
      download: 'Télécharger',
      replace: 'Remplacer',
      markExecutable: 'Marquer comme exécutable',
      unmarkExecutable: 'Marquer comme non exécutable',
      dropHint: 'Déposez les fichiers sur un dossier pour les y télécharger.',
    },
    entry: {
      description:
        'Les noms sont vérifiés par rapport aux fichiers déjà présents.',
      folderHint:
        "Un dossier vide n'est pas enregistré : ajoutez-y un fichier avant d'enregistrer.",
      location: 'Localisation',
      root: 'Dossier de compétences (/)',
      name: 'Nom',
      renameTitle: 'Renommer "{{name}}"',
      conventional: {
        scripts: 'Du code que les Agents peuvent exécuter.',
        references:
          'Les Agents de documentation lisent quand ils en ont besoin.',
        assets: 'Modèles, images et autres ressources.',
      },
      problems: {
        required: 'Entrez un nom.',
        invalid: 'Utilisez un nom sans "/", autre que "." et "..".',
        taken: 'Un fichier ou un dossier portant ce nom existe déjà.',
        reserved:
          'SKILL.md est la compétence elle-même ; choisissez un autre nom.',
      },
      deleteFileTitle: 'Supprimer le fichier "{{name}}" ?',
      deleteFolderTitle:
        'Supprimer le dossier "{{name}}" et tout ce qu\'il contient ?',
      deleteDescription:
        'Il est retiré de ce projet ; les versions enregistrées le conservent.',
    },
    editor: {
      write: 'Écrire',
      preview: 'Aperçu',
      nothingToPreview: "Rien à prévisualiser pour l'instant.",
      noPreview: "Pas d'aperçu pour ce genre de fichier.",
    },
    frontMatter: {
      line: 'Line {{line}}:',
      title: 'Correction de la façade de SKILL.md',
      reasons: {
        missing:
          'Démarrez SKILL.md avec les préambules entre deux lignes "---", avec le nom et la description.',
        yaml: "Le sujet initial n'est pas un YAML valide.",
        notMapping:
          'Le premier élément doit être constitué de clés et de valeurs, telles que « nom : ma-compétence ».',
        required: 'Ajouter {{field}}.',
        empty: '{{field}} ne doit pas être vide.',
        type: 'Le type de {{field}} est incorrect.',
        tooLong: '{{field}} est plus long que les caractères {{max}}.',
        pattern:
          "utilise des lettres minuscules, des chiffres et des traits d'union simples, et ne commence ni ne se termine par un trait d'union.",
        mismatch: 'doit être le nom du dossier contenant SKILL.md.',
        taken: 'Une autre compétence porte ce nom ; choisissez-en un autre.',
      },
    },
    template: {
      description:
        "Que fait cette compétence et quand un Agent doit l'utiliser.",
      title: 'Nouvelle compétence',
      whenToUse: 'Quand utiliser',
      whenToUseHint: 'Décrire les tâches qui font appel à cette compétence.',
      steps: 'Étapes',
      stepsHint: '1. La première chose à faire.\n2. La suivante.',
      examples: 'Exemples',
      examplesHint: 'Afficher une entrée et à quoi ressemble un bon résultat.',
    },
    columns: {
      name: 'Nom',
      description: 'Description',
      files: 'Fichiers',
      version: 'Version',
      agents: 'Agents',
      updated: 'Mis à jour',
    },
    versions: {
      title: 'Versions',
      description:
        'Chaque enregistrement crée une nouvelle version ; les Agents reçoivent toujours la plus récente.',
      current: 'Actuel',
      compare: 'Comparer',
      compareTitle: 'Version {{version}} → version {{current}}',
      compareDescription:
        'Lignes supprimées depuis en rouge, ajoutées en vert.',
      unchanged: 'inchangé',
      restore: 'Restaurer',
      restoreTitle: 'Restaurer la version {{version}} ?',
      restoreDescription:
        "Elle est à nouveau enregistrée en tant que version la plus récente ; les Agents l'obtiennent lors de leur prochaine exécution. Rien n'est perdu : la version actuelle reste dans l'historique.",
      restored: 'Version restaurée {{version}} comme version {{current}}.',
    },
  },
  runWait: {
    capacity:
      'Emplacements utilisés ici {{used}}/{{limit}} ; {{detail}}; signalé comme étant gratuit dans toutes les applications {{reportedFree}}',
    reasons: {
      updatePending:
        'Runner en attente de mise à jour ; le nouveau travail est suspendu',
      pruning:
        'Exécuteur nettoyant magasin partagé; le nouveau travail est suspendu',
      toolNotInstalled:
        "Aucun environnement d’exécution connecté n'a installé cet outil",
      incompatible:
        'Les environnements d’exécution connectés ne prennent pas en charge cette charge de travail ; mise à niveau requise',
      restricted:
        "Restrictions liées à la stratégie d'exécution, au répertoire ou aux variables",
      unknown: "L'éligibilité à la charge de travail n'est pas établie",
      agentArchived: "L'Agent est archivé",
      delayed: 'Prévu pour {{until}}',
      noRunnerOnline: "Pas d'exécution en ligne",
      runnersOffline: "Ses environnements d'exécution sont hors ligne",
      toolQuota: 'Quota de l’outil épuisé ; réinitialisation : {{until}}',
      toolUnavailable:
        'Outil non connecté, désactivé ou modèle demandé indisponible ({{tool}})',
      noSharedRunner:
        'Seuls les environnements d’exécution personnels des autres personnes sont en ligne',
      missingFeatures:
        "Aucun moteur d'exécution ne prend en charge {{features}}",
      secretsNotAllowed:
        "Nécessite un environnement d'exécution en équipe : {{variables}} est uniquement destiné aux environnements d'exécution en équipe.",
      sameWorkActive: 'Après la course, déjà dessus',
      concurrencyFull: 'Accès simultané complet ({{active}}/{{limit}})',
      runnersBusy: 'Les environnements d’exécution compatibles sont pleins',
      toolSlotsFull: 'Emplacements {{tool}} pleins ({{used}}/{{limit}})',
      setupRetrying:
        'La préparation a échoué ; nouvelle tentative : {{detail}}',
      next: 'Next pour un runtime gratuit',
    },
    unknown: "En file d'attente ({{reason}})",
    quotaResetUnknown: 'inconnue',
    unknownValue: '—',
  },
  access: {
    section: 'Équipe d’agents',
    businessSection: 'Équipe d’agents',
    businesses: {
      agents: {
        title: 'Agents et compétences',
        description:
          "Les agents de l'équipe et les compétences qu'ils utilisent.",
        actions: {
          edit: {
            title: 'Agents de changement et compétences',
            description:
              "Modifier les paramètres, les compétences et les variables d'un Agent, l'archiver, le restaurer et le supprimer, et modifier les compétences. Un Agent ne dispose d'aucune capacité autre que celle de l'éditeur.",
            related:
              "Agents de changement et compétences (Agents qu'ils possèdent et compétences qu'ils ont créées)",
            relatedLabel:
              "Agents que je possède et compétences que j'ai créées",
            relatedHint:
              "Agents dont je suis propriétaire et compétences que j'ai créées",
            all: 'Agents de changement et compétences (tous)',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'Agents',
        runners: 'Environnements d’exécution',
        prices: 'Tarifs des modèles',
        services: 'Services modèles',
        skills: 'Compétences',
      },
    },
    actions: {
      read: 'Afficher',
      manage: 'Gérer',
    },
    humanOnly: {
      servicesManage:
        'Gérer les services de modèles écrit des clés de fournisseurs ; seule une personne peut le faire.',
    },
    keyScopes: {
      agents: {
        title: 'Agents',
        description:
          "Voir Agents, compétences et courses ; changer d'Agent et de compétence, annuler et réessayer les exécutions.",
      },
      runners: {
        title: 'Environnements d’exécution',
        description:
          "Voir environnements d’exécution et jetons d'inscription ; gérer les environnements d’exécution.",
      },
      prices: {
        title: 'Tarifs des modèles',
        description:
          'Voir le modèle de prix à partir duquel les coûts sont estimés ; changez-les.',
      },
      services: {
        title: 'Services modèles',
        description:
          "Voir les services modèles et les modèles qu'ils proposent, jamais leurs clés.",
      },
    },
  },
  me: {
    navigation: 'Agent',
    title: 'Agent',
    description:
      'Vos paramètres d’agent : la destination des nouvelles conversations, les environnements ajoutés et la consommation de vos exécutions.',
    defaultAgent: { title: 'Mon agent par défaut' },
    effort: {
      title: 'Effort de raisonnement',
      description:
        'L’effort de raisonnement dans les conversations que vous lancez, sauf choix différent dans la conversation. Si l’outil de programmation ne prend pas en charge ce réglage, l’agent utilise sa valeur par défaut.',
      label: 'Mon effort de raisonnement',
      default: 'Valeur par défaut de chaque agent',
      saved: 'Effort de raisonnement enregistré',
    },
    runtimes: {
      title: 'Environnements d’exécution que j’ai ajoutés',
      description:
        'Les environnements personnels exécutent uniquement vos travaux. Ajoutez-en un depuis la page des environnements d’exécution dans les paramètres système ou contactez un administrateur.',
      none: 'Vous n’avez ajouté aucun environnement d’exécution.',
      loadFailed: 'Impossible de charger vos environnements d’exécution',
      status: { online: 'En ligne', offline: 'Hors ligne', revoked: 'Révoqué' },
    },
    usage: {
      title: 'Ma consommation',
      description:
        'Consommation de vos exécutions au cours des 30 derniers jours.',
      runs: 'Exécutions',
      tokens: 'Jetons',
      cost: 'Coût estimé',
      loadFailed: 'Impossible de charger votre consommation',
    },
  },
};

export default frFR;
