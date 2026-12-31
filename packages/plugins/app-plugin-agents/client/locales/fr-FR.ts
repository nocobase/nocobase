import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  openAgentSettings: 'Ouvrir les paramètres des agents',
  actionEditor: {
    title: 'Actions de l’agent',
    scopeTitle: 'Portée des permissions',
    hint: 'L’agent peut uniquement exécuter les actions choisies autorisées pour la personne qui le lance.',
    app: 'Actions métier',
    portals: 'Portails',
    settings: 'Paramètres système',
    optIn:
      'Aucun accès par défaut. Le préréglage remplace la sélection de cet onglet par des lectures seules.',
    preset: 'Diagnostic en lecture seule',
    clear: 'Effacer la sélection',
    all: 'Toutes',
    granted: 'Autorisées',
    risk: 'Risque',
    search: 'Rechercher une action',
    default: 'Par défaut',
    empty: 'Aucune action trouvée',
    scopes: {
      callerBusiness: {
        title: 'Suivre l’utilisateur actuel (opérations métier uniquement)',
        description:
          'Reprend automatiquement les autorisations métier de l’utilisateur actif (hors paramètres système et actions à haut risque). Les nouveaux modules métier fonctionnent automatiquement.',
      },
      custom: {
        title: 'Portée personnalisée',
        description:
          'Choisissez exactement les actions autorisées pour cet agent, toujours croisées avec les permissions de l’utilisateur actif. Les paramètres système s’activent ici.',
      },
    },
    templates: {
      businessReadOnly: 'Opérations métier en lecture seule',
      opsReadOnly: 'Diagnostic en lecture seule (Paramètres système)',
    },
    hidden: 'Actions masquées réservées aux humains',
  },
  myConversations: 'Mes conversations',
  fileUsage: 'Pièces jointes du chat',
  skillFileUsage: 'Fichiers des compétences',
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
    done: 'Terminé',
    delete: 'Supprimer',
    edit: 'Modifier',
    save: 'Enregistrer',
  },
  common: {
    filters: 'Filtres',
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
    secretKept: 'Définir — laisser vide pour le conserver',
  },
  status: { loading: 'Chargement' },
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
    details: {
      AGENT_EXISTS: 'Ce modèle a déjà un agent.',
      AGENT_CHAT_LIMITED:
        'L’agent par défaut de l’équipe doit être accessible à tous.',
      AGENT_MANAGED: 'Cette action n’est pas disponible pour cet agent.',
      CHAT_AGENT_UNAVAILABLE: 'Ce Chat Agent n’est pas disponible.',
      EFFORT_UNSUPPORTED:
        'Cet agent ne prend pas en charge le niveau de raisonnement choisi. Choisissez-en un autre.',
      MODEL_KEY_REQUIRED:
        'Saisissez à nouveau la clé API après avoir changé de fournisseur, de protocole, d’hôte ou de port.',
      MODEL_UNAVAILABLE: 'Ce modèle n’est pas disponible.',
      NO_CHAT_AGENT: 'Aucun Chat Agent ne vous est accessible.',
      SERVICE_UNAVAILABLE:
        'Ce service de modèles n’existe pas ou est désactivé.',
      NO_CHAT_MODEL: 'Aucun modèle de chat activé n’est configuré.',
      SKILL_ARCHIVE_INVALID: 'Ce fichier n’est pas une archive ZIP lisible.',
      SKILL_FILE_MISSING:
        'L’archive ne contient pas de SKILL.md à sa racine ni dans son unique dossier principal.',
      SKILL_TOO_LARGE: 'La compétence dépasse la taille totale autorisée.',
      SKILL_TOO_MANY_FILES: 'La compétence contient trop de fichiers.',
      tooLarge: 'Un fichier de la compétence dépasse la taille autorisée.',
    },
    AGENT_TEAM_DEFAULT:
      'Cet agent est l’Agent par défaut de l’équipe. Choisissez d’abord un autre agent par défaut ci-dessus.',
  },
  modelChecks: {
    timeout: 'le délai d’attente est dépassé',
    unreachable: 'impossible de joindre le fournisseur',
    httpStatus: 'le fournisseur a répondu HTTP {{status}}',
    noApiKey: 'le service n’a pas de clé API',
    baseUrlRequired: 'le fournisseur a besoin d’une URL de base',
    invalidModelList:
      'la liste de modèles du fournisseur n’est pas un JSON valide',
    badResponse: 'la réponse du fournisseur est illisible',
    noVector: 'le modèle n’a renvoyé aucun vecteur',
    wrongDimensions:
      'le modèle a renvoyé des vecteurs de {{size}} dimensions au lieu de {{dimensions}}',
    providerUnavailable:
      'le fournisseur « {{provider}} » n’est pas disponible : son plugin n’est pas installé ou activé',
    kindUnsupported: '{{provider}} ne propose pas ce type de modèle',
    unexpected: 'raison inconnue',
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
    'command-code': 'Command Code',
    trae: 'TRAE CLI',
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
    unavailableNow: 'Indisponible actuellement',
    title: 'Agents',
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
    noneEnabled: 'Aucun agent activé',
    noneEnabledHint:
      'Tous les agents sont désactivés. Changez le filtre d’état pour les voir.',
    columns: {
      agent: 'Agent',
      goodAt: 'Bon à',
      where: 'Où il court',
      effort: 'Niveau de raisonnement',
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
      none: 'Désactivé',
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
        'Environnements en ligne qui le signalent ({{count}}) : {{names}}.',
      reportedBy_other:
        'Environnements en ligne qui le signalent ({{count}}) : {{names}}.',
      noRunnerNow:
        "Aucun environnement d’exécution qui l'a n'est en ligne actuellement.",
      effortHint: 'Le niveau auquel l’agent exécute le travail.',
      personalOnly:
        'Seuls des environnements personnels l’ont : il ne prend que le travail lancé par leurs propriétaires.',
      reportedBy_many:
        'Environnements en ligne qui le signalent ({{count}}) : {{names}}.',
    },
    edit: {
      title: 'Modifier {{name}}',
      enabled: 'Activé',
      done: '{{name}} enregistré',
      model: 'Modèle',
    },
    available: {
      open: 'Ajouter un Agent',
      status: {
        available: 'Disponible',
        needsSetup: 'Configuration requise',
        versionTooOld: 'Version trop ancienne',
        failed: 'Détection échouée',
      },
      setupUnknown:
        'Cet outil doit être configuré, mais nous ne connaissons pas la commande correspondante.',
      upgradeAdvice:
        'Mettez à jour l’outil et son adaptateur ACP dans l’environnement, puis relancez la détection.',
      noDetail: 'L’outil n’a donné aucun détail supplémentaire.',
      runners_one: '{{count}} environnement d’exécution',
      runners_other: '{{count}} environnements d’exécution',
      runners_many: '{{count}} environnements d’exécution',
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
      unsaved: 'Modifications non enregistrées',
      unsavedRisky:
        'Modifications non enregistrées, y compris des actions à haut risque ou système',
      discard: 'Annuler les modifications',
      tabs: {
        basic: 'Paramètres de base',
        permissions: 'Permissions d’action',
        settings: 'Paramètres',
        actions: 'Actions métier',
        skills: 'Compétences par défaut',
        runs: 'Exécutions',
      },
      actionsHint:
        'Tous les agents ont les mêmes actions, déclarées par les plugins de l’application. Un agent n’agit que là où la personne qui l’a lancé peut agir aussi : pour permettre à quelqu’un de faire quelque chose via un agent, accordez-le à son rôle dans',
      actionsRoles: 'Rôles et permissions',
      actionsHumanOnly: 'Personnes uniquement',
      actionsNone: 'Cet agent n’a aucune action métier.',
      reachTitle: 'Aperçu pour une personne',
      reachPick: 'Choisir une personne',
      reachHint:
        'Choisissez une personne pour voir lesquelles de ces actions elle pourrait effectuer via cet agent.',
      reachUnavailable: 'L’aperçu n’est pas disponible.',
      reachAll: '{{name}} pourrait faire tout cela via cet agent.',
      reachNone:
        'Les rôles de {{name}} n’accordent aucune de ces actions : cet agent ne peut rien faire pour cette personne.',
      reachSome: 'Barré : non accordé aux rôles de {{name}}. Accordez-le dans',
      skillsHint:
        'Compétences par défaut de l’équipe utilisées à chaque exécution de chaque agent. Modifiez-les sur la page des compétences.',
      skillsNone: 'L’équipe n’a pas encore de compétences par défaut.',
      skillsUnavailable:
        'Vous devez avoir le droit de consulter les compétences pour les voir.',
    },
    kinds: {
      all: 'Tous',
      chat: 'Chat Agent',
      coding: 'Coding Agent',
      filterLabel: 'Filtrer par type',
      badgeChat: 'Chat',
      badgeCoding: 'Coding',
      chatHint:
        'Répond aux questions, consulte des données et traite des opérations métier selon vos autorisations. Aucun environnement d’exécution requis.',
      codingHint:
        'Avec un outil de codage, lit et écrit les fichiers du projet, exécute commandes et tests. Connectez d’abord un environnement d’exécution.',
    },
    search: 'Rechercher des agents',
    pageDescription:
      'Un Chat Agent se connecte avec la clé API d’un fournisseur de modèles : il répond aux questions, consulte des données et effectue des actions métier selon les autorisations de l’utilisateur. Un Coding Agent utilise un outil de développement sur un environnement d’exécution : il lit et écrit des fichiers, exécute des commandes et des tests dans le répertoire du projet.',
    goodAtHint:
      'Indiquez à quoi convient cet agent et à quoi il ne convient pas : ce texte est lu lors du choix d’un agent.',
    unusable: {
      modelUnavailable:
        'Le service de modèles « {{service}} » n’a pas {{model}} coché comme modèle de chat. Cochez-le dans Services de modèles.',
      serviceOff:
        'Le service de modèles « {{service}} » est désactivé. Activez-le dans Services de modèles.',
      serviceNoKey:
        'Le service de modèles « {{service}} » n’a pas encore de clé d’API.',
      serviceGone:
        'Le service de modèles a été supprimé. Supprimez cet Agent ou ajoutez-en un avec un autre modèle.',
    },
    source: {
      label: 'Source',
      gone: 'Service de modèles supprimé',
      serviceUnavailable: '{{service}} · indisponible',
      serviceOff: '{{service}} · désactivé',
      serviceNoKey: '{{service}} · sans clé d’API',
      modelUnavailable: '{{service}} · modèle non coché comme chat',
      coding: '{{tool}} · {{where}}',
      service: 'Fournisseur',
      tool: 'Outil de développement',
      keySet: 'Clé API définie',
      keyMissing: 'Aucune clé API',
      test: 'Tester la connexion',
      testOk: 'La connexion fonctionne',
      testFailed: 'Échec de la connexion : {{message}}',
      readOnly:
        'La source ne peut pas changer : pour utiliser un autre modèle, ajoutez un nouvel agent.',
      runners: 'Environnements d’exécution',
      chatSubtitle:
        'Utilise l’API {{service}} ; aucun environnement d’exécution requis',
      codingSubtitle: 'Fourni par {{tool}} sur des environnements d’exécution',
    },
    effortModelDefault: 'Valeur par défaut du modèle',
    add: {
      title: 'Ajouter un agent',
      type: 'Type',
      models: 'Modèles',
      search: 'Rechercher parmi {{count}} modèles à ajouter',
      clearSearch: 'Effacer la recherche',
      noMatch: 'Aucun modèle ne correspond à « {{query}} ».',
      connected: 'Connecté',
      ready: 'Disponible',
      new: 'Nouveau',
      chosen: '{{count}} sélectionné(s)',
      total_one: '{{count}} au total',
      total_other: '{{count}} au total',
      total_many: '{{count}} au total',
      addedCount_one: '{{count}} ajoutés',
      addedCount_other: '{{count}} ajoutés',
      addedCount_many: '{{count}} ajoutés',
      allAdded: 'Tous ajoutés',
      allAddedService: 'Tous les modèles de ce service ont un agent activé',
      allAddedTool: 'Tous les modèles de cet outil ont un agent activé',
      addedAs: 'Ajouté comme',
      addedTag: 'Ajouté',
      addedCountDisabled: '{{count}} ajoutés ({{disabled}} désactivés)',
      disabledTag: 'Désactivé',
      existingAgent: 'Agent existant :',
      existingDisabled: ' (désactivé)',
      willEnable: 'Sera activé :',
      keepSettings: ', réglages conservés',
      autoAdded: 'Ajouté automatiquement',
      lockedHint: 'Déjà ajouté ; impossible de le retirer ici.',
      matches_one: '{{count}} résultat',
      matches_other: '{{count}} résultats',
      matches_many: '{{count}} résultats',
      fromService: 'Modèles de ce service',
      fromTool:
        'Modèles de cet outil, tels que les environnements d’exécution les détectent',
      testConnection: 'Tester la connexion',
      connectionOk: 'La connexion fonctionne.',
      connectionFailed: 'Échec de la connexion : {{message}}',
      editService: 'Modifier dans Services de modèles',
      viewRuntimes: 'Voir les environnements d’exécution',
      selectAll: 'Sélectionner tous ceux à ajouter',
      selectNone: 'Effacer la sélection',
      goodAt: 'Points forts : {{text}}',
      tags: { webSearch: 'Recherche web' },
      showMore: 'Afficher {{count}} de plus',
      orSearch: 'ou recherchez ci-dessus',
      notOfferedNow:
        'Plus aucun environnement d’exécution ne le propose, il est resté tel quel.',
      noMatchAsk:
        'Aucun modèle ne correspond à « {{query}} ». Pour un modèle absent de la liste, demandez à un administrateur de l’ajouter dans Services de modèles.',
      noModels:
        'Aucun modèle récupéré : ce fournisseur ne liste peut-être pas ses modèles. Ajoutez-les par ID de modèle.',
      byId: {
        open: '+ Ajouter par ID de modèle',
        openHint:
          'Pour un modèle absent de la liste : un nouveau, ou un modèle sur un proxy ou un déploiement privé',
        title: 'Ajouter par ID de modèle à {{title}}',
        placeholder: 'Par exemple deepseek-r2-preview',
        add: 'Ajouter',
        hint: 'L’ID du modèle dans l’API du fournisseur, sensible à la casse. Coché, il rejoint les modèles de ce service lors de l’ajout.',
        empty: 'Saisissez un ID de modèle.',
        added: '{{title}} a déjà ce modèle, ajouté comme {{agent}}.',
        listed: '{{title}} a déjà ce modèle ; il est coché dans la liste.',
        done: '{{id}} sélectionné pour {{title}}. Il sera ajouté au service lorsque vous ajouterez l’agent.',
        tag: 'Ajouté par ID',
        remove: 'Retirer',
        onSubmit:
          'Rejoint les modèles de {{title}} avec un agent lors de l’ajout',
        off: 'Non ajouté à ce service s’il n’est pas coché',
        noMatch:
          'Aucun modèle ne correspond à « {{query}} ». Ajoutez-le par ID de modèle :',
        addTo: '+ Ajouter {{id}} à {{title}}',
        count: ' ({{n}} par ID)',
      },
      unavailable: { keyMissing: 'Aucune clé API', disabled: 'Désactivé' },
      why: {
        keyMissing:
          'Clé API manquante : connectez-le pour ajouter les modèles ci-dessous.',
        disabled:
          'Ce service est désactivé : activez-le pour ajouter les modèles ci-dessous.',
        signIn:
          'Cet outil n’est pas encore connecté : connectez-vous pour ajouter les modèles ci-dessous.',
        setup:
          'Cet outil n’est pas encore configuré : configurez-le pour ajouter les modèles ci-dessous.',
        tooOld:
          'La version de cet outil est trop ancienne : mettez-le à jour pour ajouter les modèles ci-dessous.',
        failed:
          'Impossible de vérifier cet outil : corrigez le problème ci-dessous, puis vérifiez à nouveau.',
      },
      fix: {
        checkingOn: 'Nouvelle détection sur {{names}}…',
        detected: '{{title}} a été détecté à nouveau.',
        stillUnavailable:
          "{{title}} n'est toujours pas utilisable : {{reason}}.",
        askOwner:
          "Demandez au propriétaire de l'environnement d'exécution de relancer la détection.",
        keyPlaceholder: 'Collez la clé API de {{title}}',
        saveKey: 'Enregistrer et connecter',
        connectFailed:
          'Échec de la connexion : {{message}}. Rien n’a été enregistré.',
        enable: 'Activer',
        runOnRuntime:
          'Exécutez ceci sur l’environnement d’exécution, puis vérifiez à nouveau :',
        recheck: 'Vérifier à nouveau',
      },
      fixed: {
        ready: '{{title}} est maintenant disponible.',
        connected:
          '{{title}} est connecté : {{count}} modèles de chat trouvés.',
        enabled: '{{title}} est activé.',
      },
      askAdminFix: 'Demandez à un administrateur de corriger cela.',
      addService: '+ Ajouter un service de modèles',
      addServiceHint: 'Pas le modèle souhaité ?',
      addRuntime: '+ Ajouter un environnement d’exécution',
      addRuntimeHint: 'Un autre outil de développement ou une autre machine ?',
      firstStep: 'Commencez ici',
      askAdminService:
        'Aucun service de modèles utilisable pour l’instant. Demandez à un administrateur d’en ajouter un.',
      askAdminRuntime:
        'Aucun environnement d’exécution utilisable pour l’instant. Demandez à un administrateur d’en ajouter un.',
      unreachable: {
        title: 'Impossible de joindre {{title}}',
        hint: 'Le serveur de l’application n’a reçu aucune réponse ; la clé API n’a donc pas été vérifiée. Vérifiez le réseau ou le proxy du serveur, ou la Base URL, puis réessayez. Rien n’a été enregistré.',
        detail: 'Détails : {{message}}',
      },
      serviceForm: {
        addedById:
          'Service de modèles {{title}} ajouté via {{id}}, coché ci-dessous.',
        byIdLabel:
          'Le fournisseur ne liste pas ses modèles ? Se connecter avec un ID de modèle',
        connectById: 'Se connecter avec ce modèle',
        byIdHint:
          'Une courte question est posée au modèle avec cette clé ; rien n’est enregistré s’il ne répond pas.',
        addedNoModels:
          'Service de modèles {{title}} ajouté. Aucun modèle de chat trouvé. Ajoutez-en un par ID.',
        intro:
          'Aucun service de modèles pour l’instant. Un Chat Agent répond via l’API d’un service de modèles : choisissez un fournisseur et collez sa clé API ; ses modèles de chat apparaissent dans cette liste dès la connexion établie.',
        provider: 'Fournisseur',
        apiKey: 'Clé API',
        keyPlaceholder: 'Collez la clé API',
        baseUrl: 'Base URL',
        baseUrlHint:
          'Laissez vide pour utiliser {{url}}. Pour un proxy ou un déploiement privé.',
        baseUrlRequired:
          'L’adresse de l’API du fournisseur, commençant par http:// ou https://.',
        customUrl: 'Base URL personnalisée (proxy ou déploiement privé)',
        connect: 'Se connecter et récupérer les modèles',
        connecting: 'Connexion et récupération des modèles…',
        savedAs:
          'Le service sera enregistré sous « {{title}} » et activé. Vous pourrez modifier son nom et ses autres paramètres dans Services de modèles.',
        failed: 'Échec de la connexion : {{message}}. Rien n’a été enregistré.',
        added:
          'Service de modèles {{title}} ajouté : {{count}} modèles de chat trouvés.',
      },
      runtime: {
        fixHint: 'Une fois corrigé, ses modèles apparaissent dans la liste.',
        joinedNoneFix:
          '{{name}} a rejoint · corrigez {{needs}} pour ajouter leurs modèles',
        signIn: 'Connexion requise',
        intro:
          'Aucun environnement d’exécution pour l’instant. Un environnement d’exécution est un ordinateur ou un serveur doté d’outils de développement, où les Coding Agents lisent et écrivent des fichiers et exécutent des commandes.',
        chooseTitle: 'Outils de développement et portée d’utilisation',
        slotsSummary: 'jusqu’à {{slots}} à la fois',
        moreTools: '{{count}} de plus…',
        change: 'Modifier',
        installTitle: 'Installer sur cette machine',
        installLocked: 'Affiché une fois la commande générée',
        installDone: 'Commande d’installation exécutée',
        orRun: 'Ou exécutez ceci sur cette machine :',
        waitTitle: 'En attente de la connexion',
        resultTitle: 'Résultat de la connexion',
        waiting: 'En attente de la connexion de l’environnement d’exécution…',
        checking:
          '{{name}} est connecté ; vérification de ses outils de développement…',
        closeHint:
          'Vous pouvez fermer cette fenêtre : une fois connecté, l’environnement d’exécution apparaît sur la page Environnements d’exécution, et ses modèles figureront dans cette liste à la prochaine ouverture.',
        found_one:
          '{{name}} est connecté : {{count}} outil de développement trouvé.',
        found_other:
          '{{name}} est connecté : {{count}} outils de développement trouvés.',
        found_many:
          '{{name}} est connecté : {{count}} outils de développement trouvés.',
        newTool_one: 'Nouvel outil · {{count}} modèle',
        newTool_other: 'Nouvel outil · {{count}} modèles',
        newTool_many: 'Nouvel outil · {{count}} modèles',
        known: 'Déjà listé · environnements d’exécution {{from}} → {{to}}',
        othersWork:
          'Les autres environnements d’exécution fonctionnent toujours',
        runOn: 'Exécutez ceci sur {{name}} :',
        readyHint: 'Leurs modèles peuvent être ajoutés dès maintenant.',
        loginHint:
          'Une fois la connexion faite, ses modèles apparaissent dans la liste.',
        goToModels: 'Choisir les modèles →',
        later: 'Plus tard',
        noneFound:
          '{{name}} est connecté, mais aucun de ces outils n’a été trouvé : {{tools}}.',
        noneHint:
          'Sur cette machine, vérifiez que les outils sont installés et se lancent directement dans un terminal (dans le PATH), puis vérifiez à nouveau. Ou revenez en arrière et choisissez d’autres outils.',
        chooseAgain: 'Choisir d’autres outils',
        joined: '{{name}} a rejoint · {{ready}} peuvent être ajoutés',
        joinedSome:
          '{{name}} a rejoint · {{ready}} peut être ajouté, {{needs}} demande une action',
        joinedNone:
          '{{name}} a rejoint · connectez-vous pour ajouter ses modèles',
      },
      defaults: {
        title: 'Ajouter avec les paramètres par défaut',
        later: 'Modifiables ensuite dans les paramètres de l’agent',
        labels: {
          name: 'Nom',
          goodAt: 'Points forts',
          effort: 'Niveau de raisonnement',
          audience: 'Qui peut discuter',
          actionScope: 'Permissions d’action',
          webSearch: 'Recherche web',
          permission: 'Autorisations',
          where: 'Où il s’exécute',
          state: 'Statut',
        },
        chat: {
          name: '« Service · Modèle », par exemple DeepSeek · DeepSeek V4 Pro',
          goodAt: 'La suggestion, ou vide s’il n’y en a pas',
          effort: 'Valeur par défaut du modèle',
          audience: 'Tous les membres',
          actionScope:
            'Suivre l’utilisateur actuel (opérations métier uniquement)',
          webSearch: 'Activée pour les modèles capables de chercher sur le web',
          state: 'Activé immédiatement',
        },
        coding: {
          name: '« Outil · Modèle », par exemple Claude · Sonnet 5.5',
          goodAt: 'La suggestion, ou vide s’il n’y en a pas',
          permission: 'Modifier le code',
          effort: 'Valeur par défaut du modèle',
          where: 'Tout environnement d’exécution disponible',
          audience: 'Tous les membres',
          actionScope:
            'Suivre l’utilisateur actuel (opérations métier uniquement)',
          state: 'Activé immédiatement',
        },
      },
      hint: 'Cochez des modèles : chacun devient un agent.',
      hintNoService: 'Ajoutez d’abord un service de modèles',
      hintNoRuntime: 'Connectez d’abord un environnement d’exécution',
      selected_one: '{{count}} sélectionné',
      selected_other: '{{count}} sélectionnés',
      selected_many: '{{count}} sélectionnés',
      submit: 'Ajouter',
      submitCount_one: 'Ajouter {{count}}',
      submitCount_other: 'Ajouter {{count}}',
      submitCount_many: 'Ajouter {{count}}',
      done_one: '{{count}} agent ajouté.',
      done_other: '{{count}} agents ajoutés.',
      done_many: '{{count}} agents ajoutés.',
      goChat: 'Discuter maintenant',
      partial: '{{succeeded}} ajouté(s), {{failed}} n’ont pas pu être ajoutés.',
      selectedEnable: '{{count}} sélectionnés : activer {{enable}} désactivés',
      selectedMixed:
        '{{count}} sélectionnés : {{create}} nouveaux, activer {{enable}} désactivés',
      submitEnable: 'Activer {{count}}',
      submitMixed: 'Ajouter {{create}}, activer {{enable}}',
      doneEnable_one: '{{count}} agent activé.',
      doneEnable_other: '{{count}} agents activés.',
      doneEnable_many: '{{count}} agents activés.',
      doneMixed: '{{create}} ajoutés et {{enable}} agents activés.',
      serviceManageRequired:
        'Ajouter un modèle que le service ne propose pas encore nécessite l’autorisation de gérer les services de modèles.',
    },
    menu: {
      label: 'Actions',
      actionsFor: 'Actions pour {{name}}',
      enable: 'Activer',
      disable: 'Désactiver',
      enabled: '{{name}} a été activé',
      disabled: '{{name}} a été désactivé',
      statusHint:
        'Vous pouvez aussi activer ou désactiver cet agent depuis son menu dans la liste.',
    },
    settings: {
      name: 'Nom',
      capabilities: 'Capacités',
      webSearch: 'Recherche web',
      webSearchHint: 'Peut chercher sur le web pour répondre',
      webSearchUnsupported: 'Ce modèle ne peut pas chercher sur le web',
      sandbox: 'Bac à sable',
      sandboxHint:
        'Toujours activé : exécute des scripts et traite des fichiers dans un environnement isolé, avec les compétences par défaut.',
      permission: 'Autorisations',
      permissions: {
        plan: 'Lire et planifier',
        acceptEdits: 'Modifier le code',
        bypass: 'Sans restriction',
      },
      permissionHints: {
        plan: '« Lire et planifier » : lit le code et planifie ; ne modifie aucun fichier.',
        acceptEdits:
          '« Modifier le code » : modifie les fichiers du répertoire de travail ; les commandes suivent la politique locale de l’environnement.',
        bypass:
          '« Sans restriction » : exécute toute commande sans demander, dans la limite de la politique locale de l’environnement.',
      },
      actionsNote:
        'Les actions métier suivent les autorisations de la personne qui discute dans',
      rolesLink: 'Rôles et autorisations',
      skillsNote: ' ; les compétences sont les',
      skillsLink: 'compétences par défaut globales',
      delete: 'Supprimer',
      deleteTitle: 'Supprimer {{name}} ?',
      deleteDescription:
        'Cette action est irréversible. Vous pouvez ajouter de nouveau ce modèle via Ajouter un agent. Si vous souhaitez simplement cesser de l’utiliser temporairement, désactivez-le.',
      deleted: '{{name}} supprimé',
      nameRequired: 'Saisissez un nom.',
    },
    teamDefault: {
      label: 'Agent par défaut de l’équipe',
      none: 'Aucun (le premier Chat Agent disponible)',
      hint: 'Les nouvelles conversations utilisent cet agent en l’absence de sélection actuelle ou mémorisée et d’agent par défaut personnel. L’agent par défaut de l’équipe doit être activé et accessible à tous les membres.',
      saved: 'Agent par défaut de l’équipe enregistré',
      badge: 'Par défaut de l’équipe',
      stale: 'N’est plus éligible',
      loadFailed: 'Impossible de charger l’Agent par défaut de l’équipe',
    },
    clearFilters: 'Effacer les filtres',
    emptyDescription:
      'Ajoutez un Chat Agent depuis un service de modèles, ou un Coding Agent depuis un outil de code signalé par un environnement d’exécution.',
    emptyReadOnly:
      'Aucun agent n’a encore été ajouté. Demandez à un administrateur d’en ajouter un.',
    noMatch: 'Aucun agent ne correspond à la recherche ou aux filtres.',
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
      'Règles de la plateforme et tâche · environ {{size}} caractères (en anglais)',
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
  scopes: { workdir: 'Répertoire de travail' },
  subjects: { conversation: 'Conversation', consultation: 'Consultations' },
  usage: {
    refreshFailed:
      'Impossible d’actualiser l’utilisation. Les chiffres ci-dessous datent du dernier chargement réussi.',
    legacyChat: {
      title: 'Conversations Chat antérieures à la mise à jour',
      description:
        'Enregistrées avant que les conversations des Chat Agents soient comptées avec les exécutions ci-dessus : elles se lisent par date et par modèle seulement, sans agent, personne ni conversation.',
      turns: 'Tours',
      origins: {
        panel: 'Panneau de chat',
        scope: 'Assistant de l’application',
        entry: 'Autre point d’entrée',
      },
    },
    export: {
      label: 'Exporter',
      csv: 'CSV',
      json: 'JSON',
      durationMs: 'Durée (ms)',
      reasoning: 'Raisonnement',
    },
    kpi: {
      label: 'Chiffres clés',
      cost: 'Coût estimé',
      coverage: '{{priced}} exécutions sur {{total}} avec un prix',
      runs: 'Exécutions et tours',
      duration: 'Temps de travail {{duration}}',
      tokens: 'Jetons',
      cacheHit: 'Taux de succès du cache {{rate}}',
      other: 'Autre utilisation de modèles',
      calls: 'Appels : {{count}}',
    },
    agentDeleted: 'Supprimé',
    builtinChat: 'Chat sans agent',
    otherUse: {
      refreshFailed:
        'Impossible d’actualiser l’autre utilisation de modèles. Les chiffres ci-dessous datent du dernier chargement réussi.',
      sources: {
        knowledgeIndexing: 'Indexation de la base de connaissances',
        knowledgeSearch: 'Recherche dans la base de connaissances',
        webSearch: 'Recherche web',
      },
      unpricedNote:
        'Certains de ces modèles n’ont pas encore de prix : leur coût s’affiche « — ».',
      loadFailed: 'Impossible de charger l’autre utilisation de modèles',
      title: 'Autre utilisation du modèle',
      description:
        'Les appels de modèles que l’application fait elle-même hors des agents, comme l’indexation et la recherche dans la base de connaissances.',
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
      'Ce qu’ont utilisé les conversations des Chat Agents et les exécutions des Coding Agents, et leur coût aux prix actuels des modèles.',
    loadFailed: "Impossible de charger l'utilisation",
    groupBy: 'Regrouper par',
    groupByValue: 'Groupe par {{group}}',
    empty: 'Aucune utilisation sur cette période',
    emptyHint:
      'Choisissez une période plus longue pour voir l’utilisation antérieure.',
    noMatch: 'Aucune utilisation de cette période ne correspond aux filtres.',
    total: 'Total',
    noGroup: 'Aucun',
    unknown: 'Inconnu',
    onlineTool: 'Chat Agent (service de modèles)',
    setPrices: 'Définir les prix',
    chart: {
      title: 'Tendance quotidienne',
      loadFailed: 'Impossible de charger le graphique',
      metric: 'Afficher',
      cost: 'Coût',
      tokens: 'Jetons',
      total: 'Total',
      other: 'Autres',
    },
    pricedNote:
      "Le coût couvre les exécutions {{priced}} des {{total}} ; ces modèles n'ont pas encore de prix : {{models}}.",
    filters: {
      reset: 'Réinitialiser les filtres',
      allTypes: 'Tous les types d’agents',
      agentType: 'Type d’agent',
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
      tool: 'Source',
      type: "Type d'agent",
    },
    columns: {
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
      'Les instructions reçues par l’agent lors de la dernière prise en charge de cette exécution.',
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
    inputDelivered_one: 'Transmis à l’agent',
    inputDelivered_other: '{{count}} entrées transmises à l’agent',
    tokens: 'Jetons {{input}} entrants, {{output}} sortants',
    kinds: {
      text: 'Agent',
      thinking: 'Penser',
      toolUse: 'Outil',
      toolResult: 'Résultat',
      allowed: 'Autorisé',
      denied: 'Refusé',
      input: 'Entrée',
      checkout: 'Checkout',
      status: 'Statut',
      error: 'Erreur',
      usage: 'Utilisation',
    },
    summary_many: 'Événements {{created}} · {{count}} créés',
    pendingInputs_many: "Commentaires {{count}} en attente de l'agent",
    inputDelivered_many: '{{count}} entrées transmises à l’agent',
    inputDelivered_zero: '{{count}} entrée transmise à l’agent',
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
    contextOverflow: 'La conversation dépasse la limite de contexte du modèle.',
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
      providers_one: '{{count}} fournisseur au quota épuisé',
      providers_other: '{{count}} fournisseurs au quota épuisé',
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
      clearMark: 'Effacer les relevés',
      confirmTitle: 'Effacer les anciens relevés de quota de {{target}} ?',
      confirm:
        'Ne les effacez qu’après avoir confirmé que le quota est rétabli. {{target}} retrouve du travail immédiatement et la prochaine exécution signale à nouveau l’utilisation réelle.',
      observed: 'Dernier rapport {{time}}',
      usedPercent: '{{percent}}% utilisé',
      noUsage: 'Aucune donnée de quota pour le moment',
      hint: 'Une marque s’efface d’elle-même à l’heure de réinitialisation connue, ou quand l’outil signale à nouveau du quota disponible. Ne l’effacez à la main qu’après avoir confirmé que le quota est rétabli. Seuls le propriétaire du runtime et les administrateurs peuvent effacer les marques.',
      marks_many: 'Quotas {{count}}',
      providers_many: '{{count}} fournisseurs au quota épuisé',
      ceilingSaved:
        '{{tool}} suspend désormais les nouvelles exécutions à {{value}} % d’utilisation',
      ceilingRemoved:
        '{{tool}} ne suspend plus les nouvelles exécutions selon l’utilisation',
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
      none: 'Aucune',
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
      redetectRequested: '{{name}} va détecter à nouveau ses outils de code',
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
    filters: {
      allSharing: 'Toute portée d’utilisation',
      allStatuses: 'Tout statut',
      allTools: 'Tout outil de code',
      clear: 'Effacer les filtres',
      sharing: 'Portée d’utilisation',
      status: 'Statut',
      tool: 'Outil de code',
    },
    noMatch:
      'Aucun environnement d’exécution ne correspond à la recherche ou aux filtres.',
    search: 'Rechercher par nom, machine ou propriétaire',
  },
  connect: {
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
    system: { macos: 'macOS', linux: 'Linux', windows: 'Windows' },
  },
  chat: {
    clamp: { more: 'Afficher plus', less: 'Afficher moins' },
    options: {
      title: 'Options de la conversation',
      summary: 'Options de la conversation : {{summary}}',
      effort: 'Niveau de raisonnement',
      effortValue: 'Niveau de raisonnement : {{level}}',
      providerDefault: 'Par défaut du fournisseur',
      agentDefault: 'Par défaut',
      defaultEffort: 'Par défaut',
      runner: "Environnement d'exécution",
      runnerValue: "Environnement d'exécution : {{name}}",
      chooseRunner: "Choisir un environnement d'exécution",
      online: '{{n}} en ligne',
      auto: 'Automatique',
      autoHint: 'Selon votre préférence',
      team: 'Équipe',
      personal: 'Personnel',
      noOtherRunner: "Aucun autre environnement d'exécution disponible",
      switchTitle: "Passer l'environnement d'exécution à {{name}} ?",
      switchDescription:
        "Rien ne s'arrête maintenant. Votre prochain message lie cette conversation à {{name}} et y démarre un nouveau contexte d'outils, sans l'état local de {{current}}.",
      switchConfirm: 'Changer',
      cancel: 'Annuler',
      pending:
        "Votre prochain message passe à l'environnement d'exécution {{name}} (nouveau contexte)",
      pendingShort: 'Le prochain message passe à {{name}}',
      pendingUnavailable:
        "{{name}} n'est plus disponible. Annulez le changement ou choisissez un autre environnement d'exécution.",
      runnerUnavailable:
        "{{name}} n'est pas disponible pour le moment. Choisissez un autre environnement d'exécution ou utilisez Automatique.",
      useAuto: 'Utiliser Automatique',
      undo: 'Annuler le changement',
      efforts: {
        off: 'Désactivé',
        minimal: 'Minimal',
        low: 'Faible',
        medium: 'Moyen',
        high: 'Élevé',
        xhigh: 'Très élevé',
        max: 'Maximal',
        ultra: 'Ultra',
      },
    },
    process: {
      separator: ' · ',
      plan: 'Plan {{done}}/{{total}}',
      inProgress: 'En cours…',
      thinking: 'Réflexion…',
      failed_one: '{{count}} échec',
      failed_other: '{{count}} échecs',
      failed_many: '{{count}} échecs',
      counts: {
        think_one: '{{count}} réflexion',
        think_other: '{{count}} réflexions',
        think_many: '{{count}} réflexions',
        execute_one: '{{count}} commande exécutée',
        execute_other: '{{count}} commandes exécutées',
        execute_many: '{{count}} commandes exécutées',
        read_one: '{{count}} fichier lu',
        read_other: '{{count}} fichiers lus',
        read_many: '{{count}} fichiers lus',
        skill_one: '{{count}} compétence lue',
        skill_other: '{{count}} compétences lues',
        skill_many: '{{count}} compétences lues',
        edit_one: '{{count}} fichier modifié',
        edit_other: '{{count}} fichiers modifiés',
        edit_many: '{{count}} fichiers modifiés',
        search_one: '{{count}} recherche',
        search_other: '{{count}} recherches',
        search_many: '{{count}} recherches',
        fetch_one: '{{count}} page consultée',
        fetch_other: '{{count}} pages consultées',
        fetch_many: '{{count}} pages consultées',
        other_one: '{{count}} outil utilisé',
        other_other: '{{count}} outils utilisés',
        other_many: '{{count}} outils utilisés',
      },
      kinds: {
        think: 'Réflexion',
        execute: 'Exécuter',
        read: 'Lire',
        skill: 'Compétence',
        edit: 'Modifier',
        search: 'Rechercher',
        fetch: 'Consulter',
        other: 'Outil',
      },
      actions: {
        write: 'Écrire',
        create: 'Créer',
        delete: 'Supprimer',
        move: 'Déplacer',
      },
      status: {
        running: 'En cours',
        stopped: 'Arrêté',
        interrupted: 'Interrompu',
        noOutput: 'Aucune sortie',
        exitCode: 'Code de sortie {{code}}',
      },
      meta: {
        lines_one: '{{count}} ligne',
        lines_other: '{{count}} lignes',
        lines_many: '{{count}} lignes',
        results_one: '{{count}} résultat',
        results_other: '{{count}} résultats',
        results_many: '{{count}} résultats',
      },
      output: {
        full: 'Afficher la sortie complète',
        hideFull: 'Masquer la sortie complète',
        truncated: 'La sortie a dépassé 64 Ko et a été tronquée.',
        unavailable: 'Impossible de lire la sortie enregistrée.',
        loading: 'Chargement de la sortie enregistrée…',
        omitted: '… Lignes précédentes omises : {{count}}',
        tail: '{{total}} lignes · les {{shown}} dernières affichées',
      },
      input: 'Entrée',
      result: 'Résultat',
      subAgent: {
        title: 'Sous-agent · {{task}}',
        untitled: 'Sous-agent',
        running: 'En cours…',
        done: 'Terminé',
        failed: 'Échec',
        interrupted: 'Interrompu',
        steps_one: '{{count}} étape',
        steps_other: '{{count}} étapes',
        steps_many: '{{count}} étapes',
      },
      turn: {
        cancelled: 'Arrêté',
        failed: 'Échec',
        seconds_one: 'Durée : {{count}} seconde',
        seconds_other: 'Durée : {{count}} secondes',
        seconds_many: 'Durée : {{count}} secondes',
        minutes: 'Durée : {{minutes}} min {{seconds}} s',
        input: 'Entrée {{count}}',
        cached: 'Cache {{count}}',
        output: 'Sortie {{count}}',
      },
      phase: {
        waiting:
          'En attente de prise en charge par un environnement d’exécution…',
        preparing: 'Préparation de l’espace de travail…',
        starting: 'Démarrage de l’agent…',
        thinking: 'Réflexion…',
      },
      stages: {
        waiting: 'Prise en charge',
        preparing: 'Préparer l’espace de travail',
        starting: 'Démarrer l’agent',
        thinking: 'Réflexion',
      },
    },
    review: {
      waiting: 'En attente de votre approbation · {{action}}',
      actions: {
        execute: 'Exécuter une commande',
        edit: 'Modifier un fichier',
        read: 'Lire un fichier',
        other: 'Utiliser {{tool}}',
      },
      approved: 'Vous avez approuvé',
      denied: 'Vous avez refusé',
      reason: 'Motif : {{reason}}',
    },
    queue: {
      queued: 'En file d’attente · traité après ce tour',
      withdrawn: 'Retiré',
      unanswered: 'Sans réponse : le tour s’est terminé avant',
      withdraw: 'Retirer',
      taken: 'L’agent l’a déjà reçu',
    },
    code: { copy: 'Copier', copied: 'Copié' },
    failure: {
      stepLimit:
        'Ce tour a été mis en pause à la limite de {{limit}} étapes. La conversation et les résultats des outils sont conservés.',
      detailsUnavailable:
        'Impossible de lire les détails de l’erreur du modèle.',
      detailsLoading: 'Chargement des détails…',
      providerCode: 'Code d’erreur du fournisseur : {{code}}',
      providerStatus: 'Statut HTTP du fournisseur : {{status}}',
      model: {
        quota:
          'Le quota du service de modèle est épuisé. Vérifiez le quota ou le plafond de dépenses du compte.',
        rateLimit:
          'Le service du modèle a reçu trop de requêtes. Réessayez plus tard.',
        authentication:
          'L’authentification auprès du service du modèle a échoué. Demandez à un administrateur de vérifier la configuration.',
        timeout: 'Le délai de la requête a expiré. Réessayez.',
        contextOverflow:
          'La conversation a dépassé la limite de contexte du modèle. Lancez une nouvelle conversation.',
        unavailable:
          'Le service du modèle est temporairement indisponible. Réessayez plus tard.',
      },
      failed: 'Échec de la réponse',
      unknown: 'Résultat non confirmé',
      cancelled: 'Annulée',
      paused: 'En pause',
      continue: 'Continuer',
      check:
        'Certaines actions ont peut-être déjà été effectuées. Vérifiez-les avant de renvoyer.',
      disconnected:
        'La connexion a été interrompue et cette réponse est peut-être terminée. Actualisez l’historique pour la vérifier avant de décider de renvoyer.',
      unconfirmed:
        'Certaines actions ont peut-être déjà été effectuées. Actualisez l’historique pour les vérifier avant de décider de renvoyer.',
      resend: 'Renvoyer',
      details: 'Voir les détails',
      hideDetails: 'Masquer les détails',
      retry: 'Réessayer',
      log: 'Voir le journal d’exécution',
      hideLog: 'Masquer le journal d’exécution',
      retryFailed:
        'Impossible de relancer l’exécution. Actualisez la conversation ; elle a peut-être déjà été relancée.',
      sendAgain:
        'Une nouvelle tentative ne transmettra peut-être pas à nouveau votre message à l’agent. Renvoyez-le pour continuer ou consultez le journal d’exécution.',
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
        '{{own}} n’a actuellement aucun environnement d’exécution pour vous ; {{name}} répond donc jusqu’à ce que {{own}} soit de nouveau disponible.',
      onlineFallbackUnavailable:
        'Le Chat Agent de secours ne peut pas répondre ({{reason}}). Cette conversation reste avec {{own}} en attendant un environnement d’exécution.',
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
      usage: 'Jetons utilisés : {{input}} en entrée, {{output}} en sortie.',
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
      count_one: '{{count}} étape',
      count_other: '{{count}} étapes',
      count_many: '{{count}} étapes',
      title: 'Étapes',
      waiting:
        'En attente d’un environnement d’exécution pour prendre en charge la demande…',
      starting: 'Démarrage…',
      started: 'L’Agent répond.',
      finished: 'L’Agent a fini de répondre.',
    },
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
        'Affiche les agents activés et explique pourquoi un agent ne peut pas répondre pour le moment. Les Chat Agents répondent via un service de modèles ; les Coding Agents attendent un environnement disponible.',
    },
    sharing: {
      related: 'Enregistrements associés',
      title: 'Partager un instantané',
      description:
        'Les destinataires ne voient que le contenu au moment du partage. Un tour non terminé est exclu. Partagez à nouveau pour mettre à jour l’instantané.',
      sensitive:
        'Cette conversation peut contenir des informations sensibles. Ne la partagez qu’avec les personnes autorisées à la voir.',
      asOf: 'Partagé en date du {{time}}',
      agentUnavailable: '{{name}} n’est plus disponible.',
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
    cancel: 'Annuler',
    editMessage: 'Modifier',
    copyMessage: 'Copier',
    refreshReply: 'Régénérer',
    copyFailed: 'Impossible de copier le message.',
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
      denyReason: 'Motif (facultatif)',
      confirmDeny: 'Confirmer le refus',
      cancelDeny: 'Annuler',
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
    },
    historicalReadOnly:
      'Cette conversation archivée est en lecture seule. Démarrez une nouvelle discussion pour continuer.',
    connectionUnknown:
      'Connexion interrompue. Le résultat est inconnu. Actualisez l’historique enregistré avant de décider de renvoyer.',
    allowAnother: 'Autoriser un nouvel envoi (risque de doublon)',
    refreshHistory: 'Actualiser l’historique',
    title: 'Discussion avec l’Agent',
    ask: 'Demander à l’agent',
    launcher: 'Ouvrir le chat',
    closeLauncher: 'Fermer le chat',
    close: 'Fermer',
    expand: 'Pleine largeur',
    restoreSize: 'Revenir au panneau latéral',
    openPage: 'Ouvrir en plein écran',
    openInPanel: 'Ouvrir dans le panneau latéral',
    openInPanelSending:
      'S’ouvre dans le panneau latéral une fois le message envoyé',
    openPageSending: 'S’ouvre en plein écran une fois le message envoyé',
    focusPageComposer: 'Aller à la zone de message',
    pageReadOnly: 'Cette conversation partagée est en lecture seule',
    resizePanel: 'Redimensionner le panneau',
    emptyDescriptionPage:
      'Posez une question ou décrivez le travail à organiser.',
    more: 'Plus',
    newConversation: 'Nouvelle conversation',
    rename: 'Renommer',
    renameHint: '{{title}} (cliquez pour renommer)',
    archive: 'Archiver',
    unarchive: 'Désarchiver',
    you: 'Vous',
    agentGone: 'Agent supprimé',
    chatAgentGone:
      'L’Agent de cette conversation n’est plus disponible : vous pouvez la lire, mais pas la poursuivre. Commencez-en une nouvelle avec un autre Agent.',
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
      attachmentsGone:
        'Certains fichiers ne sont plus disponibles : les fichiers non envoyés sont conservés un jour. Copiez le texte dont vous avez besoin, abandonnez ce message, puis ajoutez de nouveau les fichiers.',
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
      inputDelivered: 'Entrées transmises à l’agent : {{count}}',
      tokens: 'Jetons : {{input}} en entrée, {{output}} en sortie',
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
    backToConversation: 'Retour à la conversation',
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
      context: 'Contexte {{used}} / {{size}} jetons ({{percent}} %)',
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
    title: 'Services de modèles',
    description:
      'Gérez les modèles de chat, d’embedding et de reclassement, ainsi que les services qui les fournissent.',
  },
  defaultModel: {
    title: 'Modèle de discussion par défaut',
    description:
      "Une conversation qui n'indique pas de modèle répond avec celui-ci : une nouvelle conversation commence avec son Chat Agent, et les fonctions d'IA de l'application l'utilisent.",
    none: "Aucun modèle de chat n'est encore activé. Ajoutez un service de modèle et activez un modèle de discussion : le premier devient le modèle par défaut.",
    saved: 'Le modèle de discussion par défaut est désormais {{model}}.',
  },
  services: {
    agents: {
      option:
        'Ajouter des agents pour les modèles de chat nouvellement cochés ({{count}})',
      optionHint:
        'Chaque modèle reçoit son propre Chat Agent, que vous pourrez modifier ou désactiver plus tard dans la liste des agents.',
      has: 'A un agent',
      hasOff: 'A un agent (désactivé)',
      saved_one: '{{title}} enregistré, {{count}} agent ajouté.',
      saved_other: '{{title}} enregistré, {{count}} agents ajoutés.',
      saved_many: '{{title}} enregistré, {{count}} agents ajoutés.',
      added_one: '{{count}} agent ajouté.',
      added_other: '{{count}} agents ajoutés.',
      added_many: '{{count}} agents ajoutés.',
      failed_one: '{{count}} agent n’a pas pu être ajouté :',
      failed_other: '{{count}} agents n’ont pas pu être ajoutés :',
      failed_many: '{{count}} agents n’ont pas pu être ajoutés :',
      failedModel: '{{model}} ({{reason}})',
      retry: 'Réessayer',
      view: 'Voir',
      viewAgents: 'Voir les agents',
      existing: 'Avait déjà un agent :',
      checking: 'Vérification des modèles qui ont déjà un agent…',
      checkFailed:
        'Impossible de vérifier quels modèles ont déjà un agent ; l’enregistrement les ignore.',
    },
    list: 'Services de modèles',
    columns: { name: 'Nom', provider: 'Type de fournisseur', status: 'Statut' },
    loadFailed: 'Impossible de charger les services de modèles',
    empty: {
      title: 'Pas encore de service de modèles',
      description:
        'Une fois que vous avez ajouté un service de modèles, les Chat Agents peuvent répondre via celui-ci.',
      readOnly: "Demandez à un administrateur d'ajouter un service de modèles.",
    },
    add: {
      open: 'Ajouter un service',
      title: 'Ajouter un service de modèles',
      provider: 'Type de fournisseur',
      created: '{{title}} ajouté.',
    },
    status: {
      on: 'Activé',
      off: 'Désactivé',
      noKey: 'Pas de clé API',
      noModels: 'Aucun modèle activé',
    },
    service: {
      edit: 'Modifier {{title}}',
      defaultHost: 'Valeur par défaut du fournisseur',
      actions: "Plus d'actions pour {{title}}",
      turnOn: 'Activer',
      turnOff: 'Désactiver',
      turnedOn: '{{title}} est activé.',
      turnedOff: '{{title}} est désactivé.',
      name: 'Nom',
      enabled: 'Activé',
      enabledHint:
        "Les Chat Agents ne peuvent utiliser ses modèles que lorsqu'il est activé.",
      saved: '{{title}} enregistré.',
      delete: 'Supprimer',
      deleteTitle: 'Supprimer {{title}} ?',
      deleteDescription:
        'Les agents qui utilisent ses modèles cessent de répondre jusqu’à ce qu’on leur en attribue un autre. Son utilisation et ses prix de modèles sont conservés pour les rapports.',
      deleted: '{{title}} supprimé.',
    },
    connection: {
      apiKey: 'Clé API',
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
      baseUrlMissing: 'Saisissez l’adresse de l’API du fournisseur.',
    },
    models: {
      title: 'Modèles',
      description:
        'Sélectionnez les modèles proposés par ce service et indiquez à quoi sert chacun : les modèles de chat génèrent les réponses des agents, les modèles d’embedding indexent le texte pour la recherche et les modèles de reranking classent les résultats. Pour un modèle d’embedding, il peut être nécessaire d’indiquer la dimension des vecteurs.',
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
      dimensionsInvalid:
        'Saisissez un nombre entier de 1 à 8192, ou laissez vide.',
    },
    filters: {
      allProviders: 'Tout fournisseur',
      allStatuses: 'Tout statut',
      clear: 'Effacer les filtres',
      provider: 'Fournisseur',
      status: 'Statut',
    },
    noMatch:
      'Aucun service de modèles ne correspond à la recherche ou aux filtres.',
    search: 'Rechercher par nom, hôte ou fournisseur',
  },
  prices: {
    kinds: { chat: 'Chat', embedding: 'Embedding', rerank: 'Reclassement' },
    service: {
      disabled: 'Désactivé',
      deleted: 'Supprimé',
      priced: '{{priced}} sur {{total}} avec un prix',
    },
    loadFailed: 'Impossible de charger les prix des modèles',
    section: {
      noModels: 'Ce service n’a aucun modèle à tarifer.',
      inactive: 'Services désactivés ou supprimés',
      onlineHint:
        'Prix par service de modèles : modèles de chat pour les Chat Agents, modèles d’embedding et de reclassement pour la base de connaissances.',
      title: 'Tarifs des modèles',
      description:
        'Par million de jetons. Les rapports en déduisent les coûts.',
      online: 'Services de modèles',
      noOnline:
        'Aucun modèle à tarifer pour l’instant. Ajoutez d’abord un service de modèles et ses modèles.',
      runner: 'Coding Agents (outils de programmation)',
    },
    price: {
      reload: 'Charger le dernier prix',
      changed:
        'Quelqu’un d’autre a enregistré ce prix pendant que vous le modifiiez. Chargez sa version, puis refaites votre modification.',
      changedTitle: 'Ce prix a changé',
      conflict:
        'Quelqu’un d’autre a modifié les prix entre-temps. Les derniers prix sont affichés ; refaites votre modification.',
      unpriceDescription:
        'Son utilisation coûtera « — » dans les rapports jusqu’à ce qu’il ait de nouveau un prix.',
      unpriceTitle: 'Retirer le prix de {{model}} ?',
      unprice: 'Retirer le prix',
      dialogDescription: 'Chez {{source}}, par million de jetons.',
      dialogTitle: 'Prix de {{model}}',
      modelRequired: 'Saisissez un modèle ou un motif.',
      required: 'Saisissez un prix.',
      notePlaceholder: 'D’où vient le prix, ou pourquoi il a changé',
      note: 'Note',
      currency: 'Devise',
      edit: 'Modifier le prix de {{model}}',
      cacheWrite: 'Écriture du cache / 1M',
      cacheRead: 'Lecture du cache / 1M',
      model: 'Modèle',
      state: 'Source de prix et actions',
      input: 'Entrée / 1M',
      output: 'Sortie / 1M',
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
    tool: {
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
      'Gérez les compétences et définissez les compétences par défaut, globalement, pour un projet ou un répertoire de travail.',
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
      'Le champ « name » de l’en-tête YAML (front matter) est le nom du dossier de la compétence : le modifier renomme la compétence. Le champ « description » indique aux agents quand la lire.',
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
      global: 'Global',
    },
    shipped: {
      tag: 'Fournie par l’application',
      available: 'Nouvelle version disponible',
      follows:
        'Fournie avec {{app}} {{version}} et mise à jour avec l’application.',
      changed:
        'Fournie avec {{app}}. Modifiée ici, elle n’est plus mise à jour automatiquement.',
      offerTitle:
        '{{app}} {{version}} propose une nouvelle version de cette compétence',
      offerDescription:
        'Cette compétence a été modifiée ici et n’a donc pas été mise à jour automatiquement. Comparez les deux versions, puis mettez à jour ou conservez la vôtre.',
      offerRestored:
        'Cette compétence est revenue à la version fournie par {{app}} et sera donc mise à jour au prochain démarrage de {{app}}. Comparez les deux versions pour mettre à jour maintenant.',
      nameTaken:
        'Une autre compétence s’appelle désormais {{name}}, le nom que cette mise à jour rétablit. Renommez ou supprimez cette compétence, puis relancez la mise à jour, ou conservez votre version.',
      compare: 'Comparer',
      keep: 'Conserver ma version',
      update: 'Mettre à jour vers {{version}}',
      compareTitle: 'Version actuelle → {{app}} {{version}}',
      compareDescription:
        'Lignes supprimées en rouge, lignes ajoutées en vert. La version actuelle reste dans l’historique.',
      updated: 'Mise à jour vers la version de {{app}} {{version}}.',
      kept: 'Votre version est conservée. Une version plus récente de {{app}} sera signalée ici.',
      stale:
        'La compétence ou sa nouvelle version a changé entre-temps. Comparez-les à nouveau.',
      added: 'Ajoutée avec {{app}} {{version}}',
      updatedNote: 'Mise à jour avec {{app}} {{version}}',
      deleteHint:
        'Elle est fournie avec {{app}} et les mises à jour suivantes ne la rajouteront pas.',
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
      binaryFile: '[binaire · {{size}} · {{hash}}]',
      executableFile: '[exécutable]',
      loadFailed: 'Impossible de charger les versions',
      compareFailed: 'Impossible de charger cette version pour la comparer',
    },
    filters: {
      all: 'Toutes les compétences',
      global: 'Attachées globalement',
      notGlobal: 'Non attachées globalement',
      label: 'Attachement global',
      clear: 'Effacer les filtres',
    },
    globalMounted: 'Global',
    newForbidden: 'Vous ne pouvez pas créer de compétences',
    newForbiddenHint:
      'Créer une compétence nécessite l’autorisation de gérer les compétences. Demandez à un administrateur.',
    noMatch: 'Aucune compétence ne correspond à la recherche ou aux filtres.',
    search: 'Rechercher par nom ou description',
    globalLoadFailed:
      'Impossible de charger les compétences attachées globalement',
    globalUnknown: 'Inconnu',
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
      sameWorkActive:
        'En attente de la fin de l’exécution en cours pour la même tâche',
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
    section: 'IA',
    businessSection: 'IA',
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
            related: 'Gérer (les siens)',
            relatedDescription:
              "S'applique aux agents possédés et aux compétences créées par l'utilisateur. Modifier les paramètres, les compétences et les variables d'un Agent, l'archiver, le restaurer et le supprimer, et modifier les compétences. Un Agent ne dispose d'aucune capacité autre que celle de l'éditeur.",
            relatedLabel:
              "Agents que je possède et compétences que j'ai créées",
            relatedHint:
              "Agents dont je suis propriétaire et compétences que j'ai créées",
            all: 'Gérer (tous)',
          },
        },
      },
      cli: {
        title: 'CLI de l’application',
        description:
          'Installer et utiliser la CLI de l’application depuis des agents de codage externes.',
        actions: {
          use: {
            title: 'Utiliser dans des agents externes',
            description:
              'Télécharger la CLI de l’application et se connecter depuis des agents de codage externes.',
            all: 'Utiliser dans des agents externes',
          },
        },
      },
      mcpClient: {
        title: 'Clients MCP',
        description: 'Connectez des clients IA externes avec une clé API.',
        actions: {
          use: {
            title: 'Utiliser MCP',
            description:
              "Connecter des clients d'IA externes à l'application via son serveur MCP, dans la limite de ce que l'appelant peut faire.",
            all: 'Utiliser MCP',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'Agents',
        runners: 'Environnements d’exécution',
        prices: 'Utilisation',
        services: 'Services de modèles',
        skills: 'Compétences',
        mcp: 'Accès MCP',
        cliAccess: 'Accès CLI',
      },
    },
    mcpSettings: {
      read: 'Voir les paramètres',
      manage: 'Gérer les paramètres',
    },
    cliSettings: {
      read: 'Voir les paramètres',
      manage: 'Gérer les paramètres',
    },
    actions: { read: 'Afficher', manage: 'Gérer' },
    keyScopes: {
      agents: {
        title: 'Agents',
        description:
          'Voir les agents, les compétences et les exécutions ; modifier les agents et les compétences, annuler et relancer des exécutions.',
      },
      runners: {
        title: 'Environnements d’exécution',
        description:
          "Voir environnements d’exécution et jetons d'inscription ; gérer les environnements d’exécution.",
      },
      prices: {
        title: 'Utilisation',
        description:
          'Consulter l’utilisation de toutes les exécutions et les tarifs des modèles servant à estimer les coûts, et modifier ces tarifs.',
      },
      services: {
        title: 'Services de modèles',
        description:
          "Voir les services de modèles et les modèles qu'ils proposent, jamais leurs clés.",
      },
    },
  },
  me: {
    navigation: 'Agent',
    title: 'Agent',
    description:
      'Vos paramètres d’agent : la destination des nouvelles conversations, les environnements ajoutés et la consommation de vos exécutions.',
    refreshFailed:
      'Échec de l’actualisation. Les données chargées précédemment restent affichées.',
    preferences: { title: 'Préférences' },
    defaultAgent: {
      title: 'Mon agent par défaut',
      description:
        'Les nouvelles conversations que vous démarrez sont confiées à cet agent.',
      none: 'Aucun agent ne vous est encore accessible. Demandez à un administrateur d’en ajouter un ou de vous autoriser à discuter avec l’un d’eux.',
    },
    effort: {
      title: 'Niveau de raisonnement',
      description:
        'Le niveau de raisonnement dans les conversations que vous lancez, sauf choix différent dans la conversation. Si l’outil de programmation ne prend pas en charge ce réglage, l’agent utilise sa valeur par défaut.',
      label: 'Mon niveau de raisonnement',
      default: 'Valeur par défaut de chaque agent',
      saved: 'Niveau de raisonnement enregistré',
    },
    runner: {
      label: 'Préférence d’environnement d’exécution',
      description:
        'Les environnements d’exécution auxquels vos exécutions d’agents de code sont confiées en priorité. S’ils sont occupés, hors ligne ou ne peuvent pas l’exécuter, l’autre type prend le relais. S’applique aux exécutions mises en file à partir de maintenant.',
      auto: 'Automatique',
      personal: 'Mes environnements d’abord',
      team: 'Environnements de l’équipe d’abord',
      saved: 'Préférence d’environnement d’exécution enregistrée',
    },
    runtimes: {
      title: 'Environnements d’exécution que j’ai ajoutés',
      description:
        'Un environnement personnel n’exécute que vos propres travaux ; un environnement partagé avec l’équipe exécute aussi les siens.',
      askAdmin:
        'Pour ajouter un environnement d’exécution, contactez un administrateur.',
      add: 'Ajouter un environnement d’exécution',
      shared: 'Partagé avec l’équipe',
      none: 'Vous n’avez ajouté aucun environnement d’exécution',
      noneHint:
        'Ajoutez un environnement d’exécution pour que les agents travaillent sur votre propre appareil.',
      loadFailed: 'Impossible de charger vos environnements d’exécution',
      status: {
        online: 'En ligne',
        busy: 'Occupé',
        low_disk: 'Espace disque faible',
        offline: 'Hors ligne',
        revoked: 'Révoqué',
        upgrade_required: 'Mise à niveau requise',
        updatePending: 'En attente de mise à jour',
        pruning: 'Nettoyage en cours',
      },
    },
    usage: {
      title: 'Ma consommation',
      description:
        'Consommation de vos exécutions au cours des 30 derniers jours.',
      runs: 'Exécutions',
      tokens: 'Jetons',
      cost: 'Coût estimé',
      agent: 'Agent',
      unknownAgent: 'Agent supprimé',
      unpriced:
        'Le coût estimé couvre {{priced}} exécutions sur {{total}} ; les autres ont utilisé des modèles sans prix.',
      none: 'Vous n’avez aucune exécution au cours des 30 derniers jours',
      noneHint:
        'L’utilisation de vos exécutions apparaît ici dès que vous travaillez avec un agent.',
      loadFailed: 'Impossible de charger votre consommation',
    },
  },
  format: {
    accountWindow: 'Compte',
    days: '{{count}} j',
    hours: '{{count}} h',
    minutes: '{{count}} min',
    seconds: '{{count}} s',
    hoursMinutes: '{{hours}} h {{minutes}} min',
    minutesSeconds: '{{minutes}} min {{seconds}} s',
  },
  pagination: {
    previous: 'Précédent',
    next: 'Suivant',
    page: 'Page {{page}} sur {{pages}}',
    total: '{{count}} au total',
  },
  cli: {
    menuLabel: 'Utiliser {{appName}} dans un agent',
    dialogTitle: 'Utiliser {{appName}} dans un agent',
    dialogDescription:
      'Installez la CLI {{bin}} pour que votre agent de développement local (Claude Code, Codex, T3 Code, etc.) accède à {{appName}} avec vos autorisations.',
    readOnlyBadge: 'Appels en lecture seule',
    disabledTitle: 'L’accès CLI n’est pas activé',
    disabledDescription:
      'L’accès CLI externe n’est pas encore activé dans cette application. Une fois activé, les membres peuvent installer la CLI et se connecter depuis des agents de développement externes.',
    later: 'Plus tard',
    enableNow: 'Activer l’accès CLI maintenant',
    enabledToast: 'Accès CLI activé',
    usePermissionHint:
      'Votre rôle ne comprend pas « Utiliser dans des agents externes » ; aucun jeton de téléchargement temporaire n’est donc généré ici. Demandez cette autorisation pour la connexion par navigateur ou connectez-vous avec une clé API ci-dessous.',
    unavailableDescription:
      'Aucun paquet distribuable de la CLI {{bin}} n’est encore disponible sur cette instance.',
    unavailableTitle: 'Le paquet CLI de l’application n’est pas encore généré',
    unavailableHint:
      'Exécutez la commande ci-dessous pour générer le paquet universel de la CLI {{bin}} dans storage/runners/dist (ou liez-le localement pendant le développement). Les builds de production le font automatiquement.',
    buildUniversalLabel: 'Générer localement un paquet CLI distribuable',
    linkLocalLabel: 'Ou lier la CLI localement pour le développement',
    prerequisites:
      'Nécessite Node.js 24 ou version ultérieure. Le jeton de téléchargement temporaire est valable 30 minutes ({{maxDownloads}} téléchargements au maximum).',
    regenerateToken: 'Régénérer le jeton',
    mintingToken: 'Génération du jeton de téléchargement temporaire…',
    tokenError: 'Impossible de générer le jeton de téléchargement de la CLI.',
    tabs: {
      agent: 'Prompt pour l’agent',
      manual: 'Installation manuelle',
      apiKey: 'Mode clé API',
    },
    agentTabHint:
      'Collez ce prompt dans Claude Code, Codex ou T3 Code pour installer la CLI, lier les compétences et vous connecter :',
    apiKeyTabHint:
      'Pour les serveurs sans interface, les pipelines CI ou l’automatisation restreinte, authentifiez-vous avec une clé API via {{prefix}}_SERVER et {{prefix}}_API_KEY.',
    manageKeys: 'Gérer les clés API',
    promptIntro:
      'Configure la CLI de {{appName}} (`{{bin}}`) sur cette machine afin de pouvoir travailler avec {{appName}} à l’adresse {{serverUrl}}.',
    promptSteps: {
      checkNode:
        'Vérifie que Node.js 24 ou version ultérieure est installé (sous Windows, dans WSL).',
      install:
        'Installe la CLI avec ce jeton de téléchargement de courte durée (traite-le comme un secret et ne le répète pas dans ta réponse) :\n{{installCommand}}',
      skills:
        'Installe les compétences fournies avec la CLI à l’aide de `{{bin}} skills install`.',
      login:
        'Exécute `{{loginCommand}}` et donne-moi le lien de vérification et le code à approuver dans mon navigateur.',
      verify:
        'Termine par `{{bin}} whoami` et `{{bin}} --help` pour confirmer la connexion.',
    },
    platforms: { unix: 'macOS / Linux', windows: 'Windows (WSL)' },
    wslNote: 'Sous Windows, exécutez ces commandes dans WSL Ubuntu.',
    steps: {
      install: 'Installez la CLI',
      login: 'Connectez-vous dans votre navigateur',
      skills: 'Installez les compétences d’agent fournies',
      verify: 'Vérifiez votre session et listez les commandes',
    },
  },
  mcp: {
    title: 'Accès MCP',
    menu: 'MCP',
    description:
      'Ouvre les API métier de cette application aux clients IA externes via le protocole standard MCP. L’authentification du compte, les autorisations du rôle et les règles par ligne s’appliquent.',
    status: {
      enabled: 'Activé',
      disabled: 'Désactivé',
      readOnly: 'Lecture seule',
    },
    readOnlyAccess:
      'Vous disposez du droit « Voir les paramètres ». Pour modifier la configuration MCP, il vous faut « Gérer les paramètres ».',
    storeDisabled:
      'Le stockage de configuration est désactivé : ces paramètres proviennent de la configuration de déploiement et ne peuvent pas être modifiés ici.',
    loadFailed: 'Impossible de charger les paramètres d’accès MCP',
    enable: {
      title: 'Activer l’accès MCP',
      description:
        'Tant que l’accès est désactivé, le point de terminaison {{path}} répond 404. Vous pouvez choisir les modules ci-dessous avant de l’activer.',
    },
    readOnly: {
      title: 'Lecture seule',
      description:
        'Lorsque cette option est activée, les clients MCP peuvent uniquement lire les données, sans écrire ni modifier d’état.',
    },
    endpoint: {
      title: 'Point de terminaison MCP',
      description:
        'Connectez-vous avec une clé API. Les membres et les clés restreintes doivent disposer de l’autorisation métier « Utiliser MCP ».',
      copy: 'Copier le point de terminaison',
      copied: 'Point de terminaison copié',
      guide: 'Guide de configuration',
    },
    metaTools: 'Méta-outils intégrés :',
    excludedNote:
      'Les actions interdites en ligne de commande ne sont jamais proposées via MCP. Une action à haut risque n’est utilisable qu’avec une clé pour laquelle elle a été expressément sélectionnée.',
    modules: {
      title: 'Accès aux modules',
      description:
        'Choisissez les modules autorisés. Une action n’est disponible que si l’utilisateur et la clé API en ont tous deux l’autorisation.',
      open: 'Modules autorisés : {{open}} / {{total}}',
      readOnlyBanner:
        '« Lecture seule » est activé : le nombre d’actions de chaque module ci-dessous n’inclut pas les écritures.',
      search: 'Rechercher un module par nom ou ID…',
      clearSearch: 'Effacer la recherche',
      business: 'Modules métier',
      system: 'Modules système et d’administration',
      groupOpen: 'Autorisés : {{open}} / {{total}}',
      blocked: 'Bloqué',
      actionCount: 'Disponible(s) : {{count}}',
      viewActions: 'Afficher les actions',
      hideActions: 'Masquer les actions',
      noMatch: 'Aucun module ne correspond.',
      empty: 'Aucun module ne propose encore d’actions',
      emptyHint:
        'Les modules apparaissent ici dès qu’un plugin installé propose des actions.',
      read: 'LECTURE',
      write: 'ÉCRITURE',
    },
    securityHint:
      'Conseil de sécurité : pour limiter davantage un client externe (par exemple, consulter les tickets sans les modifier), créez-lui dans « Clés API » une clé restreinte aux autorisations minimales.',
    unsaved: {
      badge: 'Non enregistré',
      message:
        'Les paramètres d’accès MCP contiennent des modifications non enregistrées',
      reset: 'Réinitialiser',
      save: 'Enregistrer',
      saved: 'Enregistré ; la modification s’applique immédiatement.',
      conflict:
        'Quelqu’un d’autre a modifié la configuration entre-temps. Les derniers paramètres sont affichés ; refaites votre modification.',
    },
    dialog: {
      menuLabel: 'Utiliser dans un client MCP',
      title: 'Utiliser {{appName}} dans un client MCP',
      description:
        'Connectez cette application à un client IA externe avec votre clé API ; il n’accède qu’à ce que permettent votre rôle et la portée de la clé.',
      disabledTitle: 'L’accès MCP n’est pas activé',
      disabledDescription:
        'L’accès MCP n’est pas encore activé dans cette application. Une fois l’accès activé, les clients externes pourront se connecter via le point de terminaison standard Streamable HTTP.',
      later: 'Plus tard',
      enableNow: 'Activer l’accès MCP maintenant',
      enabled: 'Accès MCP activé',
      step1: 'Point de terminaison MCP',
      readOnlyBadge: 'Appels en lecture seule',
      step2: 'Préparez une clé API',
      step2Hint:
        'Créez une clé API restreinte avec « Utiliser MCP » et les seules actions nécessaires au client.',
      manageKeys: 'Gérer les clés API',
      step3: 'Configuration du client',
      copySnippet: 'Copier la configuration',
      snippetCopied: 'Configuration copiée',
      copyPrompt: 'Copier le prompt',
      promptCopied: 'Prompt copié',
      tools: 'Outils disponibles après la connexion :',
      tabs: {
        claudeCode: 'Claude Code',
        cursor: 'Cursor',
        codex: 'Codex',
        opencode: 'OpenCode',
        prompt: 'Prompt générique',
      },
      snippets: {
        claudeCodeCli:
          '# Option 1 : l’ajouter en ligne de commande (recommandé)',
        claudeCodeFile:
          '# Option 2 : l’écrire dans le fichier .mcp.json du projet',
        cursor:
          '// À écrire dans .cursor/mcp.json (projet) ou ~/.cursor/mcp.json (global)',
        keyEnv:
          '# Conservez la clé API dans la variable d’environnement {{env}}',
        codexCli: '# Option 1 : l’ajouter en ligne de commande',
        codexFile: '# Option 2 : l’écrire dans ~/.codex/config.toml',
        opencodeFile:
          '# À écrire dans opencode.json (projet) ou ~/.config/opencode/opencode.json (global)',
        prompt:
          'Ajoute cette application NocoBase comme serveur MCP dans ta configuration personnelle, au niveau utilisateur, afin de pouvoir utiliser ses outils :\n\n- Nom : {{name}}\n- Transport : Streamable HTTP (distant, sans état, sans OAuth)\n- URL : {{url}}\n- Authentification : chaque requête envoie l’en-tête "Authorization: Bearer {{key}}"\n\nÉtapes :\n1. Suis ta propre documentation pour ajouter un serveur MCP distant et écris la configuration ci-dessus dans ton fichier de configuration utilisateur, jamais dans un fichier d’un projet ou d’un dépôt partagé. Laisse {{key}} exactement tel quel.\n2. Indique-moi le chemin complet du fichier modifié et le champ qui contient l’en-tête, et rappelle-moi d’y remplacer {{key}} par ma propre clé API.\n3. Ne me demande jamais la clé API dans la conversation, et ne l’affiche ni ne la répète jamais.\n4. Attends que je te dise que je l’ai renseignée. Recharge ensuite la configuration si ton client en a besoin, connecte-toi et liste les outils du serveur pour vérifier que tout fonctionne : tu devrais voir list_modules, list_actions et invoke_action.',
      },
    },
  },
  cliSettings: {
    title: 'Accès CLI',
    menu: 'CLI',
    description:
      'Permet aux membres d’installer et d’utiliser la CLI de l’application depuis des agents de développement externes et des terminaux, avec authentification du compte, autorisations du rôle et règles par ligne.',
    status: {
      enabled: 'Activé',
      disabled: 'Désactivé',
      readOnly: 'Lecture seule',
    },
    readOnlyAccess:
      'Vous pouvez voir les paramètres d’accès CLI. Pour les modifier, il vous faut « Gérer les paramètres ».',
    storeDisabled:
      'Le stockage de configuration est désactivé : ces paramètres proviennent de la configuration de déploiement et ne peuvent pas être modifiés ici.',
    loadFailed: 'Impossible de charger les paramètres d’accès CLI',
    enable: {
      title: 'Activer l’accès CLI externe',
      description:
        'Tant qu’il est désactivé, l’installation externe de la CLI, la découverte du manifeste et les appels directs CLI sont refusés ; les environnements d’exécution hébergés et les agents en ligne ne sont pas affectés. Vous pouvez configurer le nom de la commande et les modules ci-dessous avant de l’activer.',
    },
    readOnly: {
      title: 'Lecture seule',
      description:
        'Lorsque cette option est activée, les clients CLI externes peuvent uniquement exécuter des commandes de lecture ; les commandes d’écriture sont masquées et refusées.',
    },
    brand: {
      binLabel: 'Nom de la commande CLI',
      binFormatError:
        'Utilisez de 2 à 32 lettres minuscules, chiffres ou tirets, en commençant par une lettre.',
      binReservedError:
        '« {{bin}} » est réservé afin d’éviter tout conflit avec des commandes système courantes. Choisissez un autre nom.',
      binNotEditable:
        'Cette application distribue sa CLI via un paquet npm externe ; le nom de la commande est donc fixé par ce paquet.',
      envPrefixHint:
        'Les variables d’environnement utilisent {{prefix}}_SERVER et {{prefix}}_API_KEY.',
      displayNameLabel: 'Nom d’affichage de la CLI',
      displayNameHint:
        'Affiché dans la fenêtre d’installation, l’aide et les compétences d’agent. Laissez vide pour utiliser « {{fallback}} ».',
      renameWarning:
        'Le changement du nom de commande de {{from}} à {{to}} s’applique aux nouvelles installations et aux mises à jour. Les utilisateurs existants peuvent exécuter « {{from}} update » pour passer à « {{to}} ».',
    },
    install: {
      title: 'Script d’installation',
      description:
        'Les membres doivent disposer de « Utiliser dans des agents externes » dans Opérations métier pour générer des jetons de téléchargement temporaires et se connecter.',
      notBuilt: 'Non généré',
      copy: 'Copier la commande',
      copied: 'Commande copiée',
      guide: 'Guide de configuration',
    },
    builtInCommands: 'Commandes intégrées :',
    excludedNote:
      'Les routes exclues du manifeste CLI ne sont jamais exposées ; les opérations à haut risque nécessitent des autorisations explicites.',
    modules: {
      title: 'Accès aux modules',
      description:
        'Choisissez les modules que les clients CLI externes peuvent découvrir et appeler. Une commande ne fonctionne que si l’appelant en a aussi l’autorisation.',
      open: 'Modules autorisés : {{open}} / {{total}}',
      readOnlyBanner:
        '« Lecture seule » est activé : le nombre de commandes de chaque module ci-dessous n’inclut pas les commandes d’écriture.',
      search: 'Rechercher des modules ou commandes…',
      clearSearch: 'Effacer la recherche',
      business: 'Modules métier',
      system: 'Modules système et d’administration',
      groupOpen: 'Autorisés : {{open}} / {{total}}',
      blocked: 'Bloqué',
      commandCount: 'Commandes : {{count}}',
      viewCommands: 'Afficher les commandes',
      hideCommands: 'Masquer les commandes',
      noMatch: 'Aucun module ni aucune commande ne correspond.',
      empty: 'Aucun module ne propose encore de commandes CLI',
      emptyHint:
        'Les modules apparaissent ici dès qu’un plugin installé propose des commandes CLI.',
      read: 'LECTURE',
      write: 'ÉCRITURE',
    },
    securityHint:
      'Conseil de sécurité : pour limiter davantage un script ou un agent externe (par exemple consulter des enregistrements sans les modifier), créez une clé API restreinte aux autorisations minimales dans « Clés API ».',
    unsaved: {
      badge: 'Non enregistré',
      message:
        'Les paramètres d’accès CLI contiennent des modifications non enregistrées',
      reset: 'Réinitialiser',
      save: 'Enregistrer',
      saved: 'Enregistré ; la modification s’applique immédiatement.',
      conflict:
        'Quelqu’un d’autre a modifié la configuration entre-temps. Les derniers paramètres sont affichés ; refaites votre modification.',
    },
  },
};

export default frFR;
