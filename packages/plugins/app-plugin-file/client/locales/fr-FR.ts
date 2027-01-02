import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  listFeedback: {
    clear: 'Effacer les filtres',
    loading: 'Chargement',
    refreshFailed:
      'Échec de l’actualisation ; affichage des données précédentes',
    retry: 'Réessayer',
    retrying: 'Nouvelle tentative…',
    signIn: 'Se connecter',
    forbidden: 'Accès refusé',
    unauthenticated: 'Session expirée',
  },
  pendingFeedback: {
    longWait:
      'Cela prend plus de temps que d’habitude. Vous pouvez continuer à patienter.',
    working: 'Traitement…',
  },
  status: { loading: 'Chargement', refreshing: 'Actualisation' },
  storage: {
    title: 'Stockage des fichiers',
    navDescription:
      'Où sont stockés les fichiers envoyés, et quelles fonctionnalités les stockent',
    description:
      'Gérez l’emplacement de stockage des fichiers et consultez les fonctionnalités qui utilisent chaque disque.',
    checkAction: 'Vérifier le stockage',
    configureAction: 'Configurer le stockage',
    separator: ', ',
    refresh: 'Actualiser',
    refreshErrors: {
      failed:
        'L’actualisation a échoué. Les dernières données chargées sont affichées.',
      forbidden:
        'Vous n’avez plus l’autorisation de consulter le stockage des fichiers. Les dernières données chargées sont affichées.',
      unauthenticated:
        'Votre session a expiré. Reconnectez-vous pour actualiser. Les dernières données chargées sont affichées.',
    },
    justNow: 'à l’instant',
    back: 'Retour au stockage des fichiers',
    tabs: { disks: 'Stockage', usages: 'Fonctionnalités' },
    hints: {
      title_one: '{{count}} avertissement',
      title_many: '{{count}} avertissements',
      title_other: '{{count}} avertissements',
      incomplete:
        'Le disque {{disk}} n’est pas entièrement configuré ({{problems}}) : sans conséquence tant qu’il n’est pas utilisé, il échoue lorsqu’il est choisi.',
    },
    columns: {
      name: 'Nom',
      type: 'Type et emplacement',
      visibility: 'Visibilité',
      maxFileSize: 'Taille max. de fichier',
      usages: 'Fonctionnalités',
      status: 'Statut',
      feature: 'Fonctionnalité',
      collection: 'Table de fichiers',
      disk: 'Stocké sur',
      download: 'Téléchargement',
      files: 'Fichiers',
      actions: 'Actions',
    },
    default: 'Par défaut',
    builtin: 'Intégré',
    builtinHelp:
      'Stockage intégré au système. Il est protégé et ne peut pas être supprimé.',
    usageCount_one: '{{count}} fonctionnalité',
    usageCount_many: '{{count}} fonctionnalités',
    usageCount_other: '{{count}} fonctionnalités',
    drivers: { custom: 'Pilote personnalisé' },
    location: {
      inApp: '{{path}} (dans le répertoire de l’application)',
      outsideApp: 'En dehors du répertoire de l’application',
      bucketMissing: 'bucket non défini',
      endpoint: 'point de terminaison {{host}}',
      domain: 'domaine {{host}}',
      unknown: 'Défini dans le code',
      notDescribed: 'Non décrit par son plugin',
    },
    visibility: {
      private: 'Privé',
      public: 'Public',
      privateLong: 'Privé : téléchargeable uniquement via l’application',
      publicLong: 'Public : toute personne disposant de l’URL peut télécharger',
      unknown: 'Déterminé par le pilote',
    },
    urls: {
      application: 'Servi par l’application (stream)',
      public: 'URL publique',
      signed: 'URL signée qui expire',
    },
    status: {
      ok: 'Lecture et écriture OK',
      failed: 'Échec de la vérification',
      incomplete: 'Configuration incomplète',
      unchecked: 'Non vérifié',
      checkedAgo: 'Vérifié {{time}}',
    },
    problems: {
      LOCATION_MISSING: 'location est vide',
      BUCKET_MISSING: 'bucket est vide',
      REGION_MISSING: 'region est vide',
      CREDENTIALS_MISSING: 'identifiants manquants',
      REGION_INVALID: 'region doit être de la forme oss-<region>',
      CREDENTIALS_INVALID:
        'les identifiants mélangent deux sources ou sont invalides',
      SETTINGS_INVALID: 'timeout ou domain est invalide',
      NOT_LOADED: 'non chargé par l’application',
      DRIVER_NOT_REGISTERED:
        'le plugin qui fournit ce type de stockage n’est pas installé ou activé',
    },
    sources: {
      code: 'Code',
      config: 'Configuration',
      default: 'Valeur par défaut',
      store: 'Page de paramètres',
    },
    settings: {
      driver: 'Type',
      location: 'Emplacement',
      visibility: 'Visibilité',
      maxFileSize: 'Taille max. de fichier',
      urls: 'Liens de téléchargement',
    },
    backToList: 'Stockage des fichiers',
    defaultSubtitle: 'Les nouveaux envois sont stockés ici par défaut.',
    notDefaultSubtitle:
      'Utilisé uniquement par les fonctionnalités qui le désignent.',
    notFound: 'Le disque {{disk}} n’est pas configuré.',
    configuration: 'Configuration de base',
    rowActions: 'Actions pour {{disk}}',
    viewDetails: 'Voir la configuration et le diagnostic',
    unavailableActions: 'Actions indisponibles',
    howToChange: 'Comment modifier',
    howToChangeIntro:
      'Définissez `drive.disks.{{disk}}` dans `config.yml`, puis redéployez l’application.',
    howToChangeNote:
      'Alibaba Cloud OSS (`oss`) et les pilotes personnalisés sont également pris en charge. Redéployez après la modification et relevez la limite de taille du corps des requêtes du proxy inverse au moins à la taille max. de fichier.',
    snippet: {
      copy: 'Copier',
      copied: 'Copié',
      copyFailed: 'Copie impossible',
      default:
        'les nouveaux envois sont stockés ici ; les fichiers existants ne sont pas déplacés',
      location: 'un répertoire, relatif au répertoire de l’application',
      endpoint: 'uniquement pour un service compatible S3',
      ossRegion: 'toujours de la forme oss-<region>',
      ossDomain: 'domaine HTTPS personnalisé, facultatif',
      custom: 'le pilote de ce disque est défini dans le code',
      maxFileSize: 'taille maximale d’un fichier, en Mo',
      s3Credentials:
        'à omettre pour utiliser la chaîne par défaut du SDK AWS, comme un rôle IAM',
      ossCredentials:
        'ou provider: aliyun-ecs-ram-role à la place des clés, jamais les deux',
    },
    check: {
      title: 'Vérification de lecture et d’écriture',
      run: 'Vérifier le disque',
      all: 'Vérifier tous les disques',
      announce: '{{disk}} : {{result}}',
      announceAll:
        'Tous les disques ont été vérifiés. OK : {{ok}}. En échec ou non exécutés : {{failed}}.',
      leftBehind:
        'Le fichier temporaire {{key}} est toujours sur le disque. Supprimez-le manuellement.',
      stepStatus: { passed: 'Réussi', failed: 'Échec', skipped: 'Ignoré' },
      running: 'Vérification…',
      failed: 'La vérification n’a pas pu être exécutée.',
      never:
        'Ce disque n’a pas été vérifié sur cette instance depuis son démarrage.',
      scope:
        'Seul un fichier temporaire du répertoire `nocobase-check/` du disque est écrit, lu et supprimé ; les fichiers métier ne sont pas touchés. Avec plusieurs instances, seule cette instance est vérifiée.',
      steps: {
        write: 'Écrire un fichier temporaire',
        read: 'Le relire et comparer',
        url: 'Créer un lien de téléchargement',
        delete: 'Supprimer le fichier temporaire',
        existing: 'Lire un fichier existant',
      },
      details: {
        bytes: '{{bytes}} octets identiques',
        APPLICATION: 'Servi via l’application',
        PUBLIC: 'URL publique créée',
        SIGNED: 'URL signée créée',
        deleted: 'Supprimé',
        skipped: 'Ignoré',
        existing: 'Les fichiers existants sont lisibles',
      },
      reasons: {
        CONFIG_INCOMPLETE: 'Configuration incomplète : {{detail}}',
        DISK_UNAVAILABLE: 'Le disque n’a pas pu être ouvert',
        WRITE_FAILED: 'Échec de l’écriture',
        READ_FAILED: 'Échec de la lecture',
        CONTENT_MISMATCH: 'Le contenu relu est différent',
        URL_FAILED: 'Aucun lien n’a pu être créé',
        DELETE_FAILED: 'Échec de la suppression',
        unknown: 'Échec',
        EXISTING_FILE_UNREADABLE:
          'Un fichier existant n’a pas pu être lu avec ces paramètres',
        EXISTING_FILES_UNKNOWN:
          'Les fichiers déjà présents sur ce disque n’ont pas pu être listés',
      },
    },
    usedBy: 'Fonctionnalités utilisant ce disque',
    noUsagesOnDisk:
      'Aucune fonctionnalité ne stocke de fichiers sur ce disque.',
    download: {
      authenticated: 'Connexion et autorisation',
      public: 'Lien public',
    },
    diskDefault: 'Par défaut ({{disk}})',
    diskConfig: '{{path}} → {{disk}}',
    diskConfigDefault: '{{path}} → Par défaut ({{disk}})',
    plugin: 'Plugin {{plugin}}',
    application: 'Application',
    filesValue_one: '{{files}} fichier ({{size}})',
    filesValue_many: '{{files}} fichiers ({{size}})',
    filesValue_other: '{{files}} fichiers ({{size}})',
    filesUnavailable: 'Impossible de compter',
    empty: {
      title: 'Aucune fonctionnalité ne stocke encore de fichiers',
      defaultDisk:
        'Les paramètres de stockage s’appliquent toujours : les tables de fichiers ajoutées plus tard stockent leurs fichiers sur {{disk}} par défaut.',
    },
    notes: {
      changeDefault:
        'Changer le disque par défaut affecte uniquement les nouveaux envois.',
      deleteRecords:
        'Supprimer un enregistrement ne supprime pas son fichier du disque.',
      publicLinks:
        'Un lien public peut être ouvert par toute personne qui le connaît, sans connexion. Les fichiers sensibles doivent être servis par les routes authentifiées propres au plugin.',
      noBrowser:
        'Il n’existe pas d’explorateur de fichiers global : les fichiers appartiennent à leurs fonctionnalités et se consultent selon les autorisations de chacune.',
      readOnly:
        'Les fonctionnalités sont déclarées par le code des plugins ou de l’application (table de fichiers, disque, mode de téléchargement). Cette liste est en lecture seule ; aucune table de fichiers ne peut être créée ici.',
    },
    loadFailed: 'Impossible de charger le stockage des fichiers',
    noDisks: {
      title: 'Aucun disque n’est configuré',
      description:
        'Ajoutez-en un sous `drive.disks` dans `config.yml`, puis redéployez.',
    },
    filesOnDisk: 'Sur {{disk}} : {{files}}',
    actions: {
      add: 'Ajouter un stockage',
      edit: 'Modifier',
      default: 'Définir par défaut',
      restore: 'Restaurer les paramètres du déploiement',
      delete: 'Supprimer',
    },
    readonly: {
      storeDisabled:
        'Le stockage ne peut pas être modifié ici, car l’enregistrement des paramètres pendant l’exécution est désactivé pour cette application. Modifiez plutôt `config.yml`, puis redéployez.',
      locked:
        'Le stockage ne peut pas être modifié ici, car le déploiement verrouille ces paramètres.',
      notWritable:
        'Le stockage ne peut pas être modifié ici, car le déploiement n’autorise pas l’enregistrement de ces paramètres.',
    },
    reasons: {
      builtin: 'Ce disque est intégré à l’application.',
      code: 'Ce disque est défini dans le code de l’application.',
      incomplete: 'Complétez d’abord ses paramètres dans le déploiement.',
      driver:
        'Le plugin qui fournit ce type de stockage n’est pas installé ou activé.',
      locked: 'Le déploiement verrouille ces paramètres.',
      storeDisabled:
        'L’enregistrement des paramètres pendant l’exécution est désactivé.',
      notWritable: 'Ces paramètres ne peuvent pas être enregistrés ici.',
      deployment:
        'Ce disque est défini par le déploiement. Retirez-le à cet endroit.',
      readonly: 'Ce disque ne peut pas être modifié ici.',
      default: 'C’est le disque par défaut. Choisissez-en d’abord un autre.',
      referenced:
        'Utilisé par les paramètres {{settings}}. Modifiez-les d’abord.',
      written: 'Une fonctionnalité stocke ses nouveaux fichiers sur ce disque.',
      hasFiles: 'Des fichiers sont encore stockés sur ce disque.',
      unknown: 'Les fichiers de ce disque n’ont pas pu être comptés.',
      notPrivate: 'Seul un disque privé peut être le disque par défaut.',
      notConfigured: 'Complétez d’abord ses paramètres.',
      checkFailed:
        'La dernière vérification a échoué. Vérifiez d’abord à nouveau le disque.',
      restorePublic:
        'C’est le disque par défaut et la restauration le rendrait public. Choisissez-en d’abord un autre.',
    },
    failures: {
      network:
        'Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.',
      conflict:
        'Une autre personne a modifié les paramètres. La dernière version est chargée : vérifiez-la, puis réessayez.',
      check: 'Non enregistré : le stockage n’a pas passé la vérification.',
      overlap:
        'Ce répertoire chevauche celui du disque {{disk}}. Choisissez un autre nom.',
      notDeletable: 'Le disque n’a pas été supprimé. {{reason}}',
      notFound: 'Ce disque n’existe plus.',
      notPrivate: 'Seul un disque privé peut être le disque par défaut.',
      readonly: 'Ce disque ne peut pas être modifié ici.',
      busy: 'Une autre modification est en cours d’enregistrement. Réessayez dans un instant.',
      unsealed:
        'Les identifiants ne peuvent pas être enregistrés, car cette application n’a pas de clé pour les chiffrer. Demandez à l’administrateur du serveur d’en définir une.',
      forbidden:
        'Vous n’avez pas l’autorisation de modifier le stockage des fichiers.',
      unauthenticated: 'Votre session a expiré. Reconnectez-vous.',
      failed: 'Une erreur s’est produite. Rien n’a été enregistré.',
    },
    form: {
      addTitle: 'Ajouter un stockage',
      editTitle: 'Modifier le stockage',
      addDescription:
        'Les paramètres sont vérifiés auprès du stockage avant d’être enregistrés.',
      type: 'Type de stockage',
      name: 'Nom',
      namePlaceholder: 'nom',
      nameHelp:
        'Lettres, chiffres, traits d’union et traits de soulignement, en commençant par une lettre. Le nom ne pourra plus être modifié.',
      advanced: 'Paramètres avancés',
      choose: 'Choisir',
      fixed: 'Non modifiable une fois le disque créé.',
      setByDeployment: 'Cette valeur est définie par le déploiement.',
      builtin:
        'Ce stockage est intégré : seule la taille maximale de fichier peut être modifiée.',
      defaultPrivate:
        'Le stockage par défaut doit être privé. Pour rendre celui-ci public, définissez d’abord un autre stockage par défaut.',
      addressChanged: 'L’adresse a changé. Saisissez à nouveau cette valeur.',
      secretSet: 'Défini. Laissez vide pour le conserver.',
      secretRemoved: 'Retiré à l’enregistrement',
      removeSecret: 'Retirer',
      removeSecretOf: 'Retirer {{field}}',
      keepSecret: 'Conserver',
      keepSecretOf: 'Conserver {{field}}',
      test: 'Tester la connexion',
      testOk: 'La connexion fonctionne.',
      testFailed: 'Le test de connexion a échoué.',
      close: 'Fermer',
      cancel: 'Annuler',
      add: 'Ajouter',
      save: 'Enregistrer',
      discardTitle: 'Abandonner les modifications non enregistrées ?',
      discardDescription:
        'Vos modifications n’ont pas été enregistrées et seront perdues.',
      discard: 'Abandonner les modifications',
      keepEditing: 'Continuer la modification',
      errors: {
        required: 'Saisissez une valeur.',
        name: 'Commencez par une lettre et utilisez uniquement des lettres, chiffres, traits d’union et traits de soulignement, 100 caractères au maximum.',
        nameTaken: 'Un disque portant ce nom existe déjà.',
        number: 'Saisissez un nombre.',
        min: 'Saisissez {{min}} ou plus.',
        max: 'Saisissez {{max}} ou moins.',
      },
    },
    confirm: {
      visibility: {
        public: {
          title: 'Rendre ce stockage public ?',
          description:
            'Modifier la visibilité ne met pas à jour automatiquement les autorisations des fichiers déjà présents dans ce stockage. Une fois celui-ci public, les anciens fichiers privés seront exposés et les nouveaux fichiers envoyés seront également publics.',
          confirm: 'Rendre public',
        },
        private: {
          title: 'Rendre ce stockage privé ?',
          description:
            'Modifier la visibilité ne met pas à jour automatiquement les autorisations des fichiers déjà présents dans ce stockage. Une fois celui-ci privé, les anciens liens directs publics ne fonctionneront plus.',
          confirm: 'Rendre privé',
        },
      },
      default: {
        title: 'Définir {{disk}} par défaut ?',
        description:
          'Les nouveaux envois qui suivent le disque par défaut iront sur {{disk}} au lieu de {{current}}. Les fichiers existants ne sont pas déplacés. Le disque est d’abord vérifié.',
      },
      restore: {
        title: 'Restaurer les paramètres du déploiement pour {{disk}} ?',
        description:
          'Les modifications enregistrées sur cette page sont abandonnées et les paramètres du déploiement s’appliquent de nouveau. Le disque est d’abord vérifié.',
      },
      delete: {
        title: 'Supprimer {{disk}} ?',
        description:
          'Seuls les paramètres sont supprimés. Le contenu du stockage lui-même est conservé.',
      },
    },
    saved: {
      added: 'Stockage {{disk}} ajouté',
      updated: 'Stockage {{disk}} mis à jour',
      default: '{{disk}} est maintenant le disque par défaut',
      restore: 'Paramètres du déploiement restaurés pour {{disk}}',
      delete: 'Stockage {{disk}} supprimé',
      later: 'Prend effet après le redémarrage de l’application.',
      shadowed: 'Le déploiement définit une autre valeur, qui reste appliquée.',
    },
  },
  'files.ooxmlLoadFailed':
    'Impossible de restituer ce fichier Office Open XML.',
  'files.ooxmlLoadTimedOut':
    "Le chargement de l'aperçu ne s'est pas terminé en {{minutes}} minutes.",
  'files.previewRequestFailed': "La demande d'aperçu a échoué ({{status}}).",
  uploadFailed: "L'envoi du fichier a échoué.",
  fileLimitReached: 'Le nombre maximum de fichiers a été atteint.',
  fileTooLarge: 'Le fichier dépasse la taille maximale.',
  fileTypeNotAllowed: "Le type de fichier n'est pas autorisé.",
  removalFailed: 'La suppression du fichier a échoué.',
  urlNotAllowed: "L'URL du fichier n'est pas autorisée.",
  downloadFailed: 'Le téléchargement du fichier a échoué.',
  invalidUrl: "L'URL du fichier est manquante ou n'est pas autorisée.",
  pdfPreviewFailed: "Impossible de charger l'aperçu PDF.",
  pdfPreviewMarkup:
    "L'URL du fichier renvoie du HTML ou du XML au lieu d'un PDF.",
  previewFailed: "Impossible de charger l'aperçu du fichier.",
  'files.empty': 'Aucun fichier.',
  'files.preview': 'Aperçu',
  'files.download': 'Télécharger',
  'files.remove': 'Supprimer',
  'files.chooseMany': 'Choisir les fichiers',
  'files.chooseOne': 'Choisir un fichier',
  'files.retry': 'Réessayer',
  'files.done': 'Terminé',
  'files.uploading': 'Envoi en cours',
  'files.failed': 'Échec',
  'files.pending': 'En attente',
  'files.previous': 'Fichier précédent',
  'files.next': 'Fichier suivant',
  'files.loadingPreview': "Chargement de l'aperçu...",
  'files.downloadFile': 'Télécharger le fichier',
  'files.previewUnavailable':
    "L'aperçu n'est pas disponible pour ce type de fichier.",
  'files.imageFailed':
    "Cette image n'a pas pu être affichée. Elle est peut-être corrompue ou dans un format non pris en charge.",
  'files.officeFailed': "Office Online n'a pas pu charger ce fichier.",
  'files.officeUrl':
    'Office Online nécessite une URL de fichier absolue accessible sur Internet.',
  'files.cancelFile': 'Annuler {{filename}}',
  'files.status.uploading': 'Envoi en cours',
  'files.status.pending': 'En attente',
  'files.status.error': 'Échec',
};

export default frFR;
