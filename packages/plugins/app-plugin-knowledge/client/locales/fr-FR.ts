import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  fileUsage: 'Fichiers de la base de connaissances',
  indexing: {
    failedDocumentCount: 'Documents en échec : {{count}}',
    enabled: 'Activer l’indexation',
    enabledHint:
      'Désactivez pour utiliser uniquement la recherche textuelle. Les modifications prennent effet après enregistrement.',
    chooseInstance: 'Sélectionnez une instance d’index',
    documentProgress: 'Documents indexés',
    pendingDocuments: 'Documents en attente',
    failedDocuments: 'Documents en échec',
    preparedChunks: 'Fragments préparés',
    committedChunks: 'Fragments validés',
    agentPrompt:
      'Aide-moi à configurer l’index de la base de connaissances de cette application NocoBase 3.\n\nLis AGENTS.md et vérifie les types d’index (type) réellement disponibles. Deux bases vectorielles sont proposées : SQLite avec sqlite-vec (type sqlite-vec, fichier local) et PostgreSQL avec pgvector (type pgvector, extension vector requise). Explique les options et leurs prérequis dans ce déploiement, puis laisse-moi choisir avant de continuer.\n\nAprès mon choix, demande le chemin du fichier pour SQLite ou la connexion et l’état de l’extension vector pour PostgreSQL. N’affiche aucun mot de passe ni clé API.\n\nPrésente la configuration prévue et attends mon accord avant de l’écrire sous knowledge.indexing dans config.yaml. Conserve les autres paramètres. Si l’application utilise déjà config.yml, modifie ce fichier sans en créer un autre.\n\nValide la configuration sans risque et explique le redémarrage. Demande mon accord avant de redémarrer ou d’installer des dépendances. Guide-moi ensuite pour rouvrir les paramètres, activer l’index, choisir l’instance et un modèle d’embedding, puis enregistrer. Demande aussi mon accord avant tout appel payant ou reconstruction d’index.',
    databases: {
      sqlite: {
        name: 'Base vectorielle SQLite',
        description:
          'Utilise l’extension vectorielle sqlite-vec pour conserver l’index dans un fichier SQLite local du serveur applicatif. Aucun service de base de données séparé ; adapté à un déploiement sur un seul serveur.',
      },
      pgvector: {
        name: 'Base vectorielle PostgreSQL',
        description:
          'Utilise pgvector pour stocker et rechercher les vecteurs dans PostgreSQL. Nécessite une connexion et l’extension vector activée. Convient à un service PostgreSQL existant ou à un index partagé entre plusieurs serveurs.',
      },
    },
    setupTitle: 'Étapes de configuration',
    setup: {
      instance:
        'Ouvrez config.yaml et ajoutez une instance sous knowledge.indexing avec son nom, son type et le chemin du fichier local ou les informations de connexion.',
      restart:
        'Enregistrez le fichier et redémarrez l’application pour charger la configuration.',
      enable:
        'Rouvrez les paramètres d’indexation, activez l’index, choisissez la nouvelle instance et un modèle d’embedding, puis enregistrez.',
    },
    agentHandoff:
      'Si vous ne connaissez pas les fichiers de configuration, copiez la consigne ci-dessous pour un Agent de développement.',
    global: 'Tous les espaces de connaissances',
    back: 'Retour aux connaissances',
    configuration: 'Configuration de l’index',
    typeHint:
      'Les instances sont regroupées par type. Chaque type définit son formulaire et le besoin d’un modèle Embedding.',
    typeForm: 'Formulaire dynamique de ce type',
    openPage: 'Ouvrir la page de configuration',
    emptyTitle: 'Configurez d’abord une base de données vectorielle',
    emptyDescription:
      'L’index a besoin d’une base de données vectorielle pour stocker et rechercher les vecteurs des documents. Choisissez une option et ajoutez-la au fichier config.yaml de l’application :',
    agentTitle: 'Consigne de configuration',
    copyPrompt: 'Copier les instructions',
    promptCopied: 'Instructions copiées. Aucune opération exécutée.',
    promptCopyFallback:
      'Copie automatique indisponible. Le texte est sélectionné pour une copie manuelle.',
    promptLabel: 'Instructions pour votre Agent de développement',
    rebuildHint: 'Les modifications nécessitent une reconstruction',
    editHint: 'Modifiez la configuration pour enregistrer',
    confirmRetryEmbedding:
      'Réessayer uniquement les documents en échec de tous les espaces. Le travail terminé est conservé ; des frais Embedding sont possibles.',
    confirmRetry:
      'Réessayer uniquement les documents en échec de tous les espaces. Le travail terminé est conservé ; des ressources du service sont utilisées.',
    confirmResources:
      'Les index de tous les espaces seront reconstruits. Ce type n’appelle pas Embedding mais utilise du stockage et des ressources. L’index publié reste disponible jusqu’au remplacement.',
    deploymentPg:
      'Connexion, schéma et préfixe de table sont gérés dans la configuration du déploiement.',
    deploymentFile:
      'Le chemin du fichier d’index est géré dans la configuration du déploiement.',
    errors: {
      configurationChanged:
        'La configuration de l’index ou du modèle a changé. L’ancienne génération ne peut pas être relancée avec ces paramètres. Vérifiez-les et reconstruisez tous les espaces si nécessaire (des frais Embedding peuvent s’appliquer).',
      modelAuth:
        'Échec de l’authentification Embedding. Vérifiez la clé API, les droits et la région du point d’accès.',
      modelQuota:
        'Le quota ou le crédit Embedding est épuisé. Vérifiez le compte avant de réessayer.',
      modelRateLimit:
        'Le service Embedding limite les requêtes. Patientez avant de réessayer.',
      modelConfig:
        'Le modèle Embedding enregistré est indisponible, modifié ou non pris en charge. Vérifiez le service et le modèle.',
      modelInput:
        'L’entrée Embedding est trop longue. Vérifiez la taille des segments du document.',
      modelPolicy:
        'Le service Embedding a refusé l’entrée selon sa politique de contenu. Vérifiez le contenu concerné.',
      modelResponse:
        'Le service Embedding a renvoyé des vecteurs invalides. Vérifiez la compatibilité et les dimensions.',
      modelUnavailable:
        'Le service Embedding est inaccessible ou temporairement indisponible. Vérifiez le point d’accès et le réseau.',
      storageAuth:
        'Échec de l’authentification du stockage de l’index. Vérifiez l’utilisateur, le mot de passe et la connexion.',
      storagePermission:
        'Le stockage de l’index refuse l’opération ou est en lecture seule. Vérifiez les droits du schéma et des tables.',
      storageSchema:
        'La base, le schéma ou une table requise de l’index est indisponible. Vérifiez le déploiement et le schéma.',
      storageUnavailable:
        'Le stockage de l’index est inaccessible ou la connexion a été interrompue. Vérifiez l’adresse, le port et le réseau.',
      storageBusy:
        'Le stockage de l’index est occupé ou un conflit de transaction est survenu. Attendez la politique de reprise de l’hôte.',
      timeout:
        'Le délai d’indexation a expiré. Vérifiez le stockage et le service du modèle avant de réessayer.',
      vectorExtension:
        'L’extension PostgreSQL vector est absente. Demandez son installation à l’administrateur.',
      ownership:
        'Le propriétaire ou la structure de la cible ne correspond pas. Vérifiez la ressource ; ne supprimez pas de tables tierces.',
      dependencies:
        'Une instance, une extension ou la configuration jobs de l’hôte est indisponible. Vérifiez le déploiement et redémarrez si nécessaire.',
    },
    invalidValue: 'Vérifiez cette valeur.',
    title: 'Paramètres de l’index de connaissances',
    description:
      'Configurez l’indexation de recherche pour tous les espaces de connaissances.',
    progress: 'Progression de l’indexation',
    instance: 'Instance d’indexation',
    off: 'Désactivé — recherche textuelle uniquement',
    missingForm:
      'Le formulaire de cette instance est indisponible. Les options enregistrées sont conservées.',
    statusFailed: 'Impossible d’actualiser l’état de l’index.',
    loadFailed:
      'Impossible de charger les paramètres. Vérifiez vos droits et réessayez.',
    saveFailed:
      'La requête n’a pas été acceptée. Votre brouillon a été conservé.',
    conflict:
      'Les paramètres ont été modifiés ailleurs. Rechargez la dernière révision sans perdre votre brouillon, vérifiez-le puis enregistrez à nouveau.',
    saved: 'Demande acceptée. L’indexation se poursuit en arrière-plan.',
    workFailed:
      'Certaines tâches ont échoué. Vérifiez l’instance et le service de modèle, puis réessayez.',
    rebuild: 'Reconstruire tous les espaces',
    retry: 'Réessayer les tâches échouées',
    confirmTitle: 'Confirmer la modification globale',
    confirmRebuild:
      'Cela affecte tous les espaces et peut recalculer les vecteurs de tous les documents, générer des frais de modèle et nécessiter du stockage supplémentaire. L’index actuel reste disponible jusqu’à ce que le nouveau soit prêt.',
    confirmDisable:
      'Cela désactive la recherche par index dans tous les espaces. La recherche textuelle reste disponible. Le nettoyage s’exécute en arrière-plan.',
    discardTitle: 'Abandonner les modifications non enregistrées ?',
    discardDescription: 'Vos paramètres d’index non enregistrés seront perdus.',
    discard: 'Abandonner les modifications',
    confirm: 'Confirmer',
    documents:
      'Documents : {{done}} / {{total}} · En attente : {{pending}} · Échecs : {{failed}}',
    chunks: 'Fragments préparés : {{prepared}} · Validés : {{committed}}',
    availability: {
      disabled: 'Désactivé — recherche textuelle uniquement',
      unavailable: 'Index indisponible — recherche textuelle disponible',
      building: 'Construction de l’index',
      ready: 'Index prêt',
      degraded: 'Index dégradé — recherche textuelle disponible',
    },
    table: 'Nom de la table',
    modelService: 'Service de modèles',
    model: 'Modèle de plongement',
    chooseService: 'Choisir un service de modèles',
    chooseModel: 'Choisir ou saisir un nom de modèle',
    loadingModels: 'Chargement des modèles de plongement…',
    modelsUnavailable:
      'Les modèles de plongement sont indisponibles. Vérifiez le service et réessayez.',
  },
  access: {
    businessSection: 'Connaissance',
    settingsSection: 'Connaissance',
    settings: {
      indexing: {
        title: 'Indexation des connaissances',
        read: 'Lire',
        configure: 'Configurer',
        rebuild: 'Reconstruire',
      },
    },
    businesses: {
      knowledge: {
        title: 'Connaissance',
        description: 'Les documents de chaque espace de connaissances.',
        actions: {
          read: {
            title: 'Lire les connaissances',
            description:
              'Lire les connaissances du système et celles des espaces liés à la personne',
            related: 'Lire (liés)',
            allDescription:
              'Lire les connaissances de tous les espaces, y compris celles du système.',
            relatedLabel: 'Espaces qui me concernent',
            relatedHint:
              'L’application décide quels espaces se rapportent à qui',
            all: 'Lire (toutes)',
          },
          propose: {
            title: 'Proposer des connaissances',
            description:
              'Proposer une modification sur laquelle statue une personne autorisée à modifier ; c’est le maximum accordable aux agents',
            related: 'Proposer (liés)',
            allDescription:
              'Proposer des modifications à faire examiner dans tous les espaces.',
            relatedLabel: 'Espaces qui me concernent',
            relatedHint:
              'L’application décide quels espaces se rapportent à qui',
            all: 'Proposer (toutes)',
          },
          edit: {
            title: 'Modifier les connaissances',
            description:
              'Modifier, archiver, marquer comme vérifié et statuer sur les propositions ; les connaissances du système exigent « toutes »',
            related: 'Modifier (liés)',
            allDescription:
              'Modifier, archiver, vérifier et examiner les propositions dans tous les espaces, y compris celui du système.',
            relatedLabel: 'Espaces qui me concernent',
            relatedHint:
              'L’application décide quels espaces se rapportent à qui',
            all: 'Modifier (toutes)',
          },
          manage: {
            title: 'Gérer l’accès aux connaissances',
            description:
              'Choisir qui peut accéder à chaque dossier et article, en conservant toujours l’accès à l’ensemble ; les connaissances du système exigent « toutes »',
            related: 'Gérer l’accès (liés)',
            allDescription:
              'Gérer les accès aux dossiers et articles de tous les espaces, y compris celui du système.',
            relatedLabel: 'Espaces qui me concernent',
            relatedHint:
              'L’application décide quels espaces se rapportent à qui',
            all: 'Gérer l’accès (toutes)',
          },
        },
      },
    },
  },
  knowledge: {
    directory: {
      title: 'Connaissance',
      system: 'Connaissance du système',
      count_one: '{{count}} document',
      count_other: '{{count}} documents',
      archivedCount_one: '{{count}} document archivé',
      archivedCount_other: '{{count}} documents archivés',
      target: 'Créer dans {{title}}',
      chooseTarget:
        'Choisir un projet ou les connaissances du système où créer',
      expandAll: 'Tout développer',
      collapseAll: 'Tout réduire',
      retry: 'Réessayer',
      allProposals: 'Toutes les propositions',
      reviewPage: 'Page {{page}} sur {{pages}} · {{total}} au total',
      previous: 'Précédent',
      next: 'Suivant',
      empty: 'Aucun espace de connaissances accessible',
      emptyAccessHint:
        'Demandez à un administrateur l’accès aux connaissances d’un projet ou du système.',
      noAccess:
        'Ces connaissances ne sont pas disponibles ou vous n’y avez plus accès.',
      emptyHint:
        'Ouvrez cet espace pour créer un document, ou demandez à un éditeur d’en ajouter un.',
      createFailed:
        'Impossible de créer cet élément. Vérifiez l’emplacement et réessayez.',
      showResults: 'Afficher les meilleurs résultats pour « {{q}} »',
      topResults:
        'Sections les mieux classées de tous les projets et des connaissances du système.',
      welcome:
        'Développez un projet ou les connaissances partagées du système pour parcourir les documents. Sélectionnez un espace pour y créer un document, ou recherchez dans toutes les connaissances auxquelles vous avez accès.',
      count_many: '{{count}} documents',
      archivedCount_many: '{{count}} documents archivés',
    },
    title: 'Connaissance',
    someone: 'Quelqu’un',
    loading: 'Chargement',
    index: {
      states: {
        pending: 'En attente',
        done: 'Indexé',
        failed: 'Échec',
      },
      done: 'Indexé',
      pending: 'Indexation {{indexed}}/{{total}}',
      failed: 'Échec de l’indexation',
      failedHint:
        'Certaines sections n’ont pas pu être vectorisées malgré plusieurs tentatives.',
      reason: 'Raison : {{reason}}',
      retry: 'Indexer à nouveau',
      refreshFailed: 'Impossible d’actualiser l’état d’indexation',
      retryRefresh: 'Réessayer d’actualiser',
      queued: 'Remis en file d’attente pour l’indexation',
    },
    chunks: {
      open: 'Afficher les sections',
      title: 'Sections',
      description:
        'La version actuelle de « {{title}} » est découpée en {{count}} sections ; la recherche et les citations fonctionnent section par section. Choisissez-en une pour la retrouver dans le document.',
      lead: '(Avant le premier titre)',
      lines: 'Lignes {{start}}–{{end}}',
      chars_one: '{{count}} caractère',
      chars_other: '{{count}} caractères',
      empty: 'Ce document ne comporte pas encore de sections.',
      showing: 'Lignes {{start}}–{{end}} en surbrillance.',
      clear: 'Effacer la surbrillance',
      chars_many: '{{count}} caractères',
    },
    chunking: {
      title: 'Paramètres des sections',
      description:
        'Les articles et fichiers (leur texte extrait) de {{space}} sont découpés en sections selon leurs titres pour la recherche et les citations : Word conserve ses propres titres, chaque page PDF ou diapositive et chaque feuille de calcul compte comme un titre de niveau 2, et le texte sans titre est découpé selon sa longueur. Le découpage de cet espace peut différer de celui par défaut.',
      own: 'Définir pour cet espace',
      defaults:
        'Par défaut : titres jusqu’au niveau {{depth}}, {{target}} caractères visés, {{max}} au maximum.',
      depth: 'Découper aux titres',
      depths: {
        '1': 'Niveau 1 uniquement (#)',
        '2': 'Jusqu’au niveau 2 (##)',
        '3': 'Jusqu’au niveau 3 (###)',
      },
      depthHint:
        'Les titres de niveau inférieur restent dans leur section. Avec le niveau 1 uniquement, les fichiers ne sont pas découpés par page ou par feuille.',
      target: 'Longueur cible (caractères)',
      max: 'Limite (caractères)',
      sizesHint:
        'Une section dépassant la limite est découpée entre les paragraphes en morceaux proches de la longueur cible ; les blocs de code et les tableaux ne sont jamais coupés.',
      invalid:
        'Les longueurs doivent être comprises entre {{min}} et {{max}}, et la cible ne peut pas dépasser la limite.',
      effect:
        'L’enregistrement redécoupe les documents en arrière-plan et réindexe leurs sections si la recherche sémantique est activée.',
      rechunking: 'Nouveau découpage des documents en arrière-plan…',
      save: 'Enregistrer',
      saved: 'Paramètres des sections enregistrés',
    },
    loadFailed: 'Impossible de charger les connaissances',
    kinds: {
      folder: 'Dossier',
      article: 'Article',
      file: 'Fichier',
    },
    folder: {
      empty: 'Ce dossier est vide.',
    },
    new: {
      label: 'Nouveau',
      article: 'Nouvel article',
      folder: 'Nouveau dossier',
      childArticle: 'Nouvel article à l’intérieur',
      childFolder: 'Nouveau dossier à l’intérieur',
    },
    files: {
      upload: 'Importer des fichiers',
      uploadHere: 'Importer des fichiers ici',
      dropHint: 'Déposez des fichiers ici ou sur un dossier pour les importer.',
      uploaded_one:
        '{{count}} fichier importé ; son texte est en cours d’extraction.',
      uploaded_other:
        '{{count}} fichiers importés ; leur texte est en cours d’extraction.',
      download: 'Télécharger',
      fullscreen: 'Plein écran',
      close: 'Fermer',
      olderVersion: 'Version {{version}} (version antérieure)',
      textHint_one:
        'La recherche et les réponses de l’IA utilisent exactement ce texte · {{count}} ligne',
      textHint_other:
        'La recherche et les réponses de l’IA utilisent exactement ce texte · {{count}} lignes',
      textHint_many:
        'La recherche et les réponses de l’IA utilisent exactement ce texte · {{count}} lignes',
      copy: 'Copier',
      copied: 'Copié.',
      copyFailed:
        'La copie automatique est indisponible ici ; sélectionnez le texte et copiez-le vous-même.',
      version: 'Version {{version}}',
      statusHint: {
        parsing:
          'Le texte est en cours d’extraction ; la recherche trouvera le fichier une fois prêt.',
        ready:
          'Le texte est extrait ; la recherche et les agents peuvent le lire.',
        failed: 'Le texte n’a pas pu être extrait.',
        unsupported:
          'Le texte n’est pas extrait des fichiers de ce type ; il est stocké tel quel.',
      },
      replace: 'Remplacer',
      replaced: 'Remplacé : version {{version}}.',
      reparse: 'Extraire à nouveau',
      file: 'Fichier',
      propose: 'Proposer',
      proposeNew: 'Proposer un fichier',
      proposeNewHint:
        'Une personne autorisée à modifier ces connaissances décide ; en cas d’acceptation, le fichier est ajouté.',
      proposeReplace: 'Proposer un remplacement',
      proposeReplaceHint:
        'Une personne autorisée à modifier ces connaissances décide ; en cas d’acceptation, votre fichier devient la prochaine version de « {{title}} ».',
      proposeReasonHint:
        'Expliquez pourquoi il a sa place ici, à l’intention de la personne qui décide.',
      proposed: 'Proposé ; une personne autorisée à modifier décidera.',
      preview: 'Aperçu',
      text: 'Texte extrait',
      failed: 'Le texte n’a pas pu être extrait : {{reason}}',
      status: {
        parsing: 'Extraction du texte',
        ready: 'Texte extrait',
        failed: 'Échec de l’extraction',
        unsupported: 'Stocké uniquement',
      },
      noText: {
        parsing:
          'Le texte est en cours d’extraction ; il apparaîtra ici une fois prêt.',
        ready: 'Le fichier ne contient aucun texte.',
        failed: 'Le texte n’a pas pu être extrait.',
        unsupported:
          'Le texte n’est pas extrait des fichiers de ce type ; le fichier est stocké tel quel.',
      },
      uploaded_many:
        '{{count}} fichiers importés ; leur texte est en cours d’extraction.',
    },
    spaces: {
      actions: 'Actions de l’espace',
      access: 'Accès à l’espace',
      proposeOnly: 'Proposition uniquement',
      inherited: 'Hérité',
      inheritedHint: 'Hérité d’un autre espace ; en lecture seule ici.',
      default: 'Connaissance',
      readOnly: 'Lecture seule',
      empty: 'Aucun document pour l’instant.',
    },
    tree: {
      actions: 'Actions',
      expand: 'Développer',
      collapse: 'Réduire',
      label: 'Documents',
      newDoc: 'Nouveau document',
      archived: 'Afficher les éléments archivés',
      archivedBadge: 'Archivé',
      pending: '{{count}} en attente',
      back: 'Tous les documents',
      restricted:
        'Restreint : seules les personnes indiquées et les gestionnaires de l’espace peuvent y accéder',
    },
    doc: {
      permissions: 'Autorisations',
      restricted: 'Restreint · {{count}}',
      restrictedHint:
        'Seules les personnes indiquées et les gestionnaires de l’espace peuvent y accéder.',
      verifiedLabel: 'Vérifié',
      versionBy: 'v{{version}} · {{name}}',
      proposeChanges: 'Proposer des modifications',
      more: 'Plus d’actions',
      pending_one: '{{count}} en attente',
      pending_other: '{{count}} en attente',
      updatedAgo: 'Mis à jour {{time}}',
      updatedDetail: '{{name}} · v{{version}}',
      renameTitle: 'Renommer « {{title}} »',
      renamedToast: 'Renommé.',
      notFound:
        'Ce document n’existe plus ou vous n’êtes pas autorisé à le consulter.',
      notVerified: 'Pas encore vérifié',
      contents: 'Sommaire',
      edit: 'Modifier',
      rename: 'Renommer',
      properties: 'Propriétés et résumé',
      history: 'Historique',
      verify: 'Marquer comme vérifié',
      verifiedToast: 'Marqué comme vérifié.',
      archive: 'Archiver',
      archiveTitle: 'Archiver « {{title}} » ?',
      archiveDescription:
        'Il disparaît de l’arborescence et n’est plus visible par les agents. Vous pourrez le restaurer plus tard ; ses versions sont conservées.',
      archivedToast: 'Archivé.',
      restore: 'Restaurer',
      restoredToast: 'Restauré.',
      move: 'Déplacer',
      moveTitle: 'Déplacer « {{title}} »',
      moveTo: 'Déplacer vers',
      root: 'Niveau supérieur',
      movedToast: 'Déplacé.',
      archivedNotice: 'Ce document est archivé et en lecture seule.',
      oldVersion: 'Vous lisez la version {{version}}.',
      backToCurrent: 'Retour à la version actuelle',
      proposals: 'Propositions en attente',
      empty: 'Ce document est vide.',
      pending_many: '{{count}} en attente',
    },
    editor: {
      editing: 'Modification en cours',
      proposing: 'Proposition de modifications',
      properties: 'Propriétés',
      propertiesHint:
        'Informations que les agents et les liens lisent sur ce document.',
      nothingToPreview: 'Rien à prévisualiser pour l’instant.',
      reasonPlaceholder:
        'Expliquez pourquoi le modifier, à l’intention de la personne qui décide',
      submitProposal: 'Soumettre la proposition',
      proposed: 'Proposé ; une personne autorisée à modifier décidera.',
      title: 'Titre',
      slug: 'Slug',
      slugHint:
        'Lettres minuscules, chiffres et traits d’union ; c’est ainsi que les agents et les liens le désignent. S’il est vide, il est généré à partir du titre.',
      summary: 'Résumé',
      summaryHint: 'Une ligne que les agents lisent dans l’index.',
      content: 'Contenu',
      contentPlaceholder: 'Markdown',
      write: 'Écrire',
      preview: 'Aperçu',
      note: 'Note de modification',
      notePlaceholder: 'Ce qui a changé, pour l’historique (facultatif)',
      parent: 'Document parent',
      save: 'Enregistrer',
      saved: 'Enregistré en tant que version {{version}}.',
      unchanged: 'Aucune modification.',
      create: 'Créer',
      created: 'Document créé.',
      cancel: 'Annuler',
      conflict:
        'Quelqu’un a enregistré la version {{version}} pendant que vous modifiiez ce document. Copiez votre texte, rechargez et appliquez à nouveau votre modification.',
      reload: 'Recharger',
    },
    history: {
      by: 'par {{name}}',
      title: 'Historique',
      current: 'Actuelle',
      fromProposal: 'D’une proposition',
      compare: 'Comparer',
      with: 'avec',
      previous: 'la version précédente',
      noChanges: 'Aucune différence.',
      view: 'Afficher',
      unchangedLines: '{{count}} lignes inchangées',
      approvedBy: 'approuvé par {{name}}',
    },
    search: {
      description:
        'Rechercher dans les documents de cet espace et des espaces dont il hérite.',
      hint: 'Saisissez du texte pour rechercher dans les titres et le contenu.',
      emptyHint: 'Essayez d’autres mots, ou moins de mots.',
      all: 'Afficher tous les résultats pour « {{q}} »',
      resultsFor: 'Résultats pour « {{q}} »',
      placeholder: 'Rechercher des connaissances',
      label: 'Rechercher des connaissances',
      empty: 'Aucun résultat pour « {{q}} ».',
      results: 'Résultats',
      inherited: 'Hérité',
    },
    home: {
      emptyTitle: 'Aucun document dans {{space}} pour l’instant',
      emptyEdit:
        'Rédigez le premier article ou importez des fichiers pour commencer.',
      emptyPropose:
        'Proposez un fichier ; une personne autorisée à modifier décidera de son ajout.',
      emptyRead: 'Rien n’a encore été écrit ici.',
      count_one: '{{count}} document',
      count_other: '{{count}} documents',
      pending_one: 'En attente de révision ({{count}})',
      pending_other: 'En attente de révision ({{count}})',
      all: 'Tout voir',
      recent: 'Récemment mis à jour',
      updated: '{{time}} · {{name}}',
      unindexed: 'Indexation incomplète',
      unindexedFailed: '{{failed}} en échec · {{pending}} en attente',
      unindexedPending_one: '{{count}} section en attente',
      unindexedPending_other: '{{count}} sections en attente',
      unverified: 'Non vérifié récemment',
      verifiedAgo: 'Vérifié {{time}}',
      count_many: '{{count}} documents',
      pending_many: 'En attente de révision ({{count}})',
      unindexedPending_many: '{{count}} sections en attente',
    },
    diff: {
      changes_one: '{{count}} modification',
      changes_other: '{{count}} modifications',
      previous: 'Modification précédente',
      next: 'Modification suivante',
      layout: 'Affichage de la comparaison',
      inline: 'Dans le texte',
      split: 'Côte à côte',
      changes_many: '{{count}} modifications',
    },
    access: {
      you: {
        manage: 'Vous pouvez gérer',
        edit: 'Vous pouvez modifier',
        propose: 'Vous pouvez proposer',
        read: 'Vous pouvez lire',
        none: 'Aucun accès',
      },
      title: 'Accès à l’espace',
      description: 'Qui peut accéder à {{space}}.',
      yours: 'Votre accès',
      actions: {
        read: 'Lire les documents et y effectuer des recherches',
        propose:
          'Proposer des modifications sur lesquelles statue une personne autorisée à modifier',
        edit: 'Modifier, organiser et vérifier les documents',
        manage: 'Choisir qui peut accéder à chaque dossier et article',
      },
      allowed: 'Autorisé',
      notAllowed: 'Non autorisé',
      matrix: 'Par rôle',
      role: 'Rôle',
      columns: {
        read: 'Lire',
        propose: 'Proposer',
        edit: 'Modifier',
        manage: 'Gérer',
      },
      from: 'Source : {{source}}',
      source: {
        space: 'votre accès à {{space}}',
        manager: 'vous gérez {{space}}',
        entry: '{{subject}}, défini sur « {{title}} »',
      },
      restrictedAt:
        'Restreint à « {{title}} » : seules les personnes qui y sont indiquées et les gestionnaires de l’espace peuvent y accéder.',
      viewOnly: 'Seule une personne qui le gère peut choisir qui y accède.',
      mine: '(le vôtre)',
      howTitle: 'Comment fonctionne l’accès ici',
      agents:
        'Les agents agissant pour quelqu’un peuvent au plus lire et proposer ; ils ne modifient et ne décident jamais.',
      manage: 'Modifier dans Rôles',
    },
    permissions: {
      title: 'Autorisations de « {{title}} »',
      description: {
        folder:
          'Qui peut lire, proposer, modifier et gérer ce dossier et son contenu.',
        article: 'Qui peut lire, proposer, modifier et gérer cet article.',
        file: 'Qui peut lire, proposer, modifier et gérer ce fichier.',
      },
      modeLabel: 'Accès',
      modes: {
        inherit: 'Hériter du niveau supérieur',
        custom: 'Uniquement les personnes indiquées',
      },
      inheritHint:
        'Toute personne ayant accès au niveau supérieur y a aussi accès, et les personnes ajoutées ci-dessous ont au moins le niveau indiqué.',
      customHint:
        'Seules les personnes indiquées ci-dessous y ont accès, quel que soit le niveau supérieur. Son contenu suit la même règle, sauf s’il est lui-même restreint.',
      inherited: 'Hérité',
      fromSpace:
        'Toutes les personnes ayant accès à {{space}}, selon leurs rôles',
      fromDoc: 'De « {{title}} »',
      fromRestricted:
        'De « {{title}} », auquel seules les personnes indiquées ont accès',
      added: 'A également accès',
      listed: 'Personnes indiquées',
      add: 'Ajouter des personnes',
      addPlaceholder: 'Ajouter des personnes, des rôles…',
      noMatches: 'Aucune correspondance.',
      noneAdded: 'Personne en dehors des accès hérités.',
      noneListed:
        'Personne n’est indiqué : seuls les gestionnaires de l’espace y ont accès.',
      managers:
        'Les gestionnaires de l’espace gardent toujours l’accès. Les agents peuvent au plus lire et proposer, et uniquement là où eux-mêmes et la personne pour laquelle ils agissent ont accès.',
      levelOf: 'Autorisation de {{subject}}',
      levels: {
        read: 'Peut lire',
        propose: 'Peut proposer',
        edit: 'Peut modifier',
        manage: 'Peut gérer',
      },
      remove: 'Supprimer',
      removedSubject: 'Supprimé ({{id}})',
      save: 'Enregistrer',
      close: 'Fermer',
      saved: 'Autorisations enregistrées.',
      loadFailed: 'Impossible de charger les autorisations.',
    },
    searchTest: {
      title: 'Test de recherche',
      description:
        'Exécute une recherche avec vos autorisations et montre comment chaque résultat a été classé : sa pertinence, son rang par mots-clés et par sens, son score de reclassement et sa position dans le document.',
      keyword: 'Mots-clés',
      semantic: 'Sens',
      relevance: 'Pertinence {{score}}',
      rank: '{{name}} #{{rank}} · {{score}}',
      unranked: '{{name}} : introuvable',
      lines: 'Lignes {{start}}–{{end}}',
      notExplained:
        'Les détails du classement sont affichés uniquement aux personnes qui gèrent l’espace ou les paramètres de recherche.',
      query: 'Mots à rechercher',
      run: 'Rechercher',
      fused: 'Combiné {{score}}',
      provider: '{{name}} #{{rank}} · {{score}}',
      reranked: 'Reclassé {{score}}',
      notReranked: 'Non reclassé',
    },
    proposals: {
      listTitle: 'Propositions',
      statuses: {
        pending: 'En attente',
        accepted: 'Acceptée',
        rejected: 'Rejetée',
        withdrawn: 'Retirée',
      },
      none: {
        pending: 'Rien n’est en attente de révision.',
        accepted: 'Aucune proposition acceptée pour le moment.',
        rejected: 'Aucune proposition rejetée.',
      },
      about: 'À propos de « {{title}} »',
      clearAbout: 'Afficher toutes les propositions',
      onBehalf: '{{proposer}} au nom de {{person}}',
      overview: 'Aperçu',
      changes: 'Modifications',
      staleTitle: 'Le document a été modifié entre-temps',
      decision: 'Décision',
      commentLabel: 'Commentaire',
      pendingEntry: 'En attente de révision · {{count}}',
      kinds: {
        update: 'Modification',
        create: 'Nouveau document',
        verify: 'Toujours valable',
      },
      by: '{{proposer}} pour {{person}}',
      from: 'De {{source}}',
      reason: 'Raison',
      summary: 'Résumé',
      stale:
        'Le document a été modifié depuis la rédaction de cette proposition (v{{base}} → v{{current}}). Si vous l’acceptez, elle remplace entièrement la version actuelle.',
      diffProposed: 'Modification proposée (v{{base}} → proposition)',
      diffCurrent:
        'Par rapport à la version actuelle (v{{current}} → proposition)',
      newContent: 'Contenu proposé',
      newFile: 'Fichier proposé',
      replacementFile: 'Remplacement de la version {{base}}',
      fileNote: 'Son texte est extrait après acceptation.',
      verifyNote:
        'Le document ne change pas ; il est marqué comme vérifié à la date d’aujourd’hui.',
      accept: 'Accepter',
      acceptAnyway: 'Accepter quand même',
      reject: 'Rejeter',
      comment: 'Commentaire (facultatif)',
      accepted: 'Acceptée.',
      rejected: 'Rejetée.',
      decided: '{{outcome}} par {{name}}',
      open: 'Ouvrir',
      readOnly: 'Une personne autorisée à modifier ces connaissances décide.',
    },
    breadcrumb: 'Emplacement du document',
  },
  errors: {
    DOC_NOT_FOUND: 'Le document est introuvable.',
    VERSION_NOT_FOUND: 'La version est introuvable.',
    PROPOSAL_NOT_FOUND: 'La proposition est introuvable.',
    FILE_NOT_FOUND: 'Le fichier est introuvable.',
    SPACE_NOT_FOUND: 'L’espace est introuvable.',
    KNOWLEDGE_PROPOSAL_PENDING:
      'Votre proposition précédente pour ce document est toujours en attente ; elle doit d’abord être tranchée.',
    KNOWLEDGE_PROPOSAL_REJECTED:
      'Cette même modification a déjà été rejetée ; proposez autre chose.',
    EMPTY_CONTENT: 'Le contenu proposé est vide.',
    INVALID_REASON:
      'Indiquez pourquoi il faut le modifier (500 caractères au maximum).',
    KNOWLEDGE_VERSION_CONFLICT:
      'Quelqu’un a enregistré une version plus récente entre-temps ; rechargez et appliquez à nouveau votre modification.',
    KNOWLEDGE_SLUG_TAKEN:
      'Un autre document de cet espace utilise déjà ce slug.',
    KNOWLEDGE_HAS_CHILDREN: 'Archivez ou déplacez d’abord ses sous-documents.',
    KNOWLEDGE_ARCHIVED: 'Le document est archivé ; restaurez-le d’abord.',
    KNOWLEDGE_DEPTH_EXCEEDED:
      'Les documents peuvent être imbriqués sur quatre niveaux au maximum.',
    KNOWLEDGE_INVALID_MOVE:
      'Un document ne peut pas être déplacé sous lui-même ni sous l’un de ses sous-documents.',
    KNOWLEDGE_PROPOSAL_STALE:
      'Le document a changé depuis la rédaction de la proposition.',
    KNOWLEDGE_PROPOSAL_DECIDED: 'Cette proposition a déjà été tranchée.',
    INVALID_SLUG:
      'Le slug accepte les lettres minuscules, les chiffres et les traits d’union.',
    INVALID_TITLE: 'Un titre est requis (au maximum 200 caractères).',
    FILE_TOO_LARGE: 'Le fichier est trop volumineux.',
    FILES_UNAVAILABLE: 'Cette application ne stocke aucun fichier.',
    INVALID_FILE: 'Envoyez un fichier.',
    INVALID_PARENT: 'Rien ne peut être placé sous un fichier.',
    KNOWLEDGE_NOT_FAILED:
      'Seul un fichier dont l’extraction a échoué peut être extrait à nouveau.',
    INVALID_CONTENT: 'Le texte est trop long (200 000 caractères au maximum).',
    INVALID_SUMMARY: 'Le résumé est trop long (300 caractères au maximum).',
    INVALID_NOTE:
      'La note de modification est trop longue (500 caractères au maximum).',
    INVALID_COMMENT:
      'Le commentaire est trop long (1 000 caractères au maximum).',
    INVALID_CHUNKING:
      'Choisissez un niveau de titre de 1 à 3 et des longueurs de 200 à 8 000 caractères ; la longueur cible ne peut pas dépasser la limite.',
    UNSUPPORTED_CONTENT_TYPE:
      'Impossible de lire le fichier. Sélectionnez-le à nouveau et réessayez.',
    SEMANTIC_SEARCH_UNAVAILABLE:
      'La recherche sémantique n’est pas disponible. Vérifiez les paramètres de l’index.',
    INDEXING_DISABLED: 'L’indexation est désactivée.',
    INDEXING_UNAVAILABLE:
      'L’indexation n’est pas disponible. Vérifiez les paramètres de l’index.',
    INDEXING_JOBS_UNAVAILABLE:
      'Les tâches en arrière-plan ne sont pas disponibles : l’indexation est impossible.',
  },
  ui: {
    nav: {
      knowledge: 'Connaissance',
    },
  },
  common: {
    forbidden: 'Vous n’avez pas la permission de faire cela.',
    requestFailed: 'La demande a échoué. Veuillez réessayer.',
  },
};

export default frFR;
