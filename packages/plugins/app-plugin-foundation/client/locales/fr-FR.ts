import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  nav: {
    plugins: 'Plugins',
    pluginsDescription:
      'Les plugins utilisés par cette application, leurs versions et comment activer les autres.',
    edition: 'Édition et assistance',
    editionDescription:
      'Consultez l’édition utilisée et les fonctionnalités avancées des éditions commerciales, ou contactez-nous pour obtenir davantage d’assistance.',
  },
  editionSupport: {
    title: 'Édition et assistance',
    description:
      'Consultez l’édition utilisée et les fonctionnalités avancées des éditions commerciales, ou contactez-nous pour obtenir davantage d’assistance.',
    current: {
      title: 'Édition Community',
      description:
        'Gratuite, open source et prête pour la production. Le code et les données restent sur vos propres serveurs, y compris sur des réseaux isolés.',
    },
    upgrade: {
      title: 'Passer à une édition commerciale',
      description:
        'Licence perpétuelle à paiement unique, sans frais par utilisateur ni par application. Mettez à niveau cette application sur place en conservant votre code et vos données.',
      portal: 'Mettre à niveau sur Customer Portal',
      pricing: 'Comparer les éditions et les tarifs',
    },
    professional: {
      title: 'Édition Professionnelle',
      description:
        'Pour les équipes qui ont besoin d’approbations visuelles, de connexion d’entreprise et d’une assistance officielle.',
      includes: 'Tout ce qui est dans Community, plus',
      features: {
        approvals:
          'Approbations Pro : concepteur visuel, vote, transfert et délégation',
        lifecycle:
          'Branches conditionnelles du cycle de vie et sous-flux parent-enfant',
        sso: 'LDAP / Active Directory, ainsi que l’intégration avec Feishu, DingTalk et WeCom',
        databases: 'Autres bases de données : Dameng, KingbaseES et OceanBase',
        studio:
          'Workflows multi-rôles Studio, approbations de déploiement et connexion d’entreprise',
        support:
          'Un service de déploiement et une assistance privée par tickets (première réponse sous 12 heures)',
      },
    },
    enterprise: {
      title: 'Édition Entreprise',
      description:
        'Pour la collaboration multi-équipes, les systèmes critiques et les déploiements multi-clients.',
      includes: 'Tout ce qui est dans Professionnelle, plus',
      features: {
        orgChart:
          'Liens hiérarchiques et organigrammes, avec import Excel et journaux de modifications',
        audit:
          'Journaux d’audit avec comparaisons avant/après, exportation et durée de conservation',
        architecture:
          'Multi-portail, espace de travail multi-applications et architecture multi-locataire',
        cluster:
          'Cluster haute disponibilité (vérifications de disponibilité, Redis et RabbitMQ)',
        studio:
          'Plans qualité Studio, régression automatique de version et publications inter-environnements',
        priority:
          '3 jours de déploiement, formation et mise en œuvre, avec assistance prioritaire (réponse sous 4 heures)',
      },
    },
    contact: {
      title: 'Vous hésitez sur l’édition à choisir ?',
      description:
        'Indiquez-nous le système que vous construisez, le nombre d’utilisateurs et votre date de mise en ligne prévue. Pour les questions sur l’édition Community, posez-les sur le forum.',
      sales: 'Nous contacter',
      forum: 'Forum communautaire',
    },
  },
  access: {
    section: 'Système',
    settings: { plugins: 'Plugins' },
    actions: { read: 'Consulter' },
  },
  page: {
    title: 'Plugins',
    description:
      'Les plugins utilisés par cette application. Activer ou désactiver un plugin modifie le code de l’application et ne prend effet qu’après un redémarrage ; cette page donne donc les commandes à exécuter plutôt que des interrupteurs.',
    deployed:
      'Pour activer un plugin, enregistrez-le dans le projet source, puis redéployez l’application.',
    attention_one:
      '{{count}} plugin demande votre attention et apparaît en premier.',
    attention_other:
      '{{count}} plugins demandent votre attention et apparaissent en premier.',
    attention_many:
      '{{count}} plugins demandent votre attention et apparaissent en premier.',
    search: 'Rechercher par nom ou paquet',
    refresh: 'Actualiser',
    empty: 'Aucun plugin ne correspond',
    loadFailed: 'Impossible de charger les plugins',
    noPlugins: 'Aucun plugin',
    noPluginsHint:
      'Les plugins enregistrés dans cette application apparaissent ici.',
  },
  filters: {
    label: 'Afficher',
    all: 'Tous',
    enabled: 'Activés',
    disabled: 'Non activés',
    attention: 'À vérifier',
    reset: 'Réinitialiser',
  },
  source: {
    label: 'Origine',
    all: 'Toutes les origines',
    official: 'Officiel',
    custom: 'Personnalisé',
    'third-party': 'Tiers',
  },
  columns: {
    plugin: 'Plugin',
    version: 'Version',
    status: 'État',
    actions: 'Actions',
  },
  status: {
    enabled: 'Activé',
    skillsOnly: 'Activé · Skills uniquement',
    enabledAttention: 'Activé · À vérifier',
    disabled: 'Non activé',
    preinstalled: 'Non activé · Préinstallé',
    disabledAttention: 'Non activé · À vérifier',
    unknown: 'Indéterminé · Reconstruire',
    loading: 'Chargement',
    refreshing: 'Actualisation',
  },
  edition: {
    pro: 'Professionnelle',
    enterprise: 'Entreprise',
  },
  policy: {
    deprecated: 'Obsolète',
  },
  reasons: {
    partialData:
      'Activé en partie seulement : ses données et son API ne sont pas enregistrées, rien de ce qu’il fournit ne se charge. Exécutez la commande de réparation pour corriger.',
    partialPages:
      'Activé en partie seulement : ses pages ne sont pas enregistrées, elles n’apparaissent donc pas. Exécutez la commande de réparation pour corriger.',
    partialCli:
      'Activé en partie seulement : ses commandes pnpm nocobase manquent. Exécutez la commande de réparation pour corriger.',
    devDependency:
      'Activé, mais pas inclus au déploiement de l’application : il manquera dans l’application en production. Exécutez la commande de réparation pour corriger.',
    notDeclared:
      'Activé, mais le package.json de l’application ne le déclare pas. Exécutez la commande de réparation pour le déclarer de nouveau.',
    missingRequires_one:
      '« {{title}} » nécessite {{names}}, qui n’est pas activé.',
    missingRequires_other:
      '« {{title}} » nécessite {{names}}, qui ne sont pas activés.',
    missingRequires_many:
      '« {{title}} » nécessite {{names}}, qui ne sont pas activés.',
    other:
      'Pas entièrement mis en place dans cette application. Exécutez de nouveau la commande d’activation pour corriger.',
    requiresFirst_one:
      'À activer d’abord : {{names}} (la commande d’activation l’inclut)',
    requiresFirst_other:
      'À activer d’abord : {{names}} (la commande d’activation les inclut)',
    requiresFirst_many:
      'À activer d’abord : {{names}} (la commande d’activation les inclut)',
    unknown:
      'Cette application a été construite avant que la construction n’enregistre les plugins de ligne de commande qu’elle déclare : impossible de savoir ici si celui-ci est activé. Relancez pnpm build puis redéployez pour le voir.',
  },
  actions: {
    commands: 'Commandes',
    commandsFor: 'Commandes pour {{title}}',
    enable: 'Comment l’activer',
    enableFor: 'Comment activer {{title}}',
    close: 'Fermer',
    done: 'Terminé',
  },
  commands: {
    title: 'Commandes pour {{title}}',
    description:
      'Exécutez chaque commande séparément dans le répertoire du code de l’application, puis redémarrez-la ; pour l’application en production, recompilez et redéployez.',
    fixTitle: 'Réparer',
    fix: 'Le réenregistre partout où il doit l’être et corrige ce qui demande votre attention.',
    updateTitle: 'Mettre à jour',
    update: 'Le met à jour vers la dernière version.',
    disableTitle: 'Désactiver',
    unregister:
      'Le désactive et le conserve comme dépendance de développement ; ses données sont conservées.',
    blockedByDependents_one:
      'Impossible de le désactiver seul : {{names}} en dépend. Désactivez-les dans cet ordre : {{order}}.',
    blockedByDependents_other:
      'Impossible de le désactiver seul : {{names}} en dépendent. Désactivez-les dans cet ordre : {{order}}.',
    blockedByDependents_many:
      'Impossible de le désactiver seul : {{names}} en dépendent. Désactivez-les dans cet ordre : {{order}}.',
    blockedByCode_one:
      'Impossible de le désactiver pour l’instant : le code propre de l’application l’importe dans {{files}}. Supprimez d’abord cet import.',
    blockedByCode_other:
      'Impossible de le désactiver pour l’instant : le code propre de l’application l’importe dans {{files}}. Supprimez d’abord ces imports.',
    blockedByCode_many:
      'Impossible de le désactiver pour l’instant : le code propre de l’application l’importe dans {{files}}. Supprimez d’abord ces imports.',
    restoreDependency:
      'Sa déclaration manque dans le package.json de l’application. Exécutez la commande de réparation, ou rajoutez {{packageName}} aux dependencies, avant de le désactiver.',
    optionalDependents_one:
      '{{names}} l’utilise de façon facultative. Il continue de fonctionner sans lui, mais perd les fonctions qui en ont besoin.',
    optionalDependents_other:
      '{{names}} l’utilisent de façon facultative. Ils continuent de fonctionner sans lui, mais perdent les fonctions qui en ont besoin.',
    optionalDependents_many:
      '{{names}} l’utilisent de façon facultative. Ils continuent de fonctionner sans lui, mais perdent les fonctions qui en ont besoin.',
  },
  enable: {
    title: 'Activer {{title}}',
    description: 'À exécuter dans le répertoire du code de l’application :',
    requires_one:
      '{{title}} nécessite {{names}}, qui n’est pas encore activé non plus ; la commande l’active d’abord.',
    requires_other:
      '{{title}} nécessite {{names}}, qui ne sont pas encore activés non plus ; la commande les active d’abord.',
    requires_many:
      '{{title}} nécessite {{names}}, qui ne sont pas encore activés non plus ; la commande les active d’abord.',
    optional_one:
      '{{names}} est facultatif : {{title}} fonctionne sans lui et s’en sert pour davantage de fonctions une fois qu’il est activé. La commande le laisse de côté.',
    optional_other:
      '{{names}} sont facultatifs : {{title}} fonctionne sans eux et s’en sert pour davantage de fonctions une fois qu’ils sont activés. La commande les laisse de côté.',
    optional_many:
      '{{names}} sont facultatifs : {{title}} fonctionne sans eux et s’en sert pour davantage de fonctions une fois qu’ils sont activés. La commande les laisse de côté.',
    development:
      'Développement local : redémarrez pnpm dev après l’avoir exécutée, puis rechargez cette page pour le voir activé.',
    live: 'Application en production : validez la modification, exécutez pnpm build --tar, puis mettez à niveau avec l’installateur.',
    data: 'Son premier démarrage crée ses tables. Le désactiver ensuite avec plugin unregister conserve ses données.',
  },
  dialog: {
    copy: 'Copier',
    copied: 'Copié',
    copyLine: 'Copier {{line}}',
    copiedLine: '{{line}} copié',
    copyFailed: 'La copie a échoué ; sélectionnez la commande et copiez-la.',
    close: 'Compris',
  },
  listFeedback: {
    clear: 'Effacer les filtres',
    loading: 'Chargement des plugins',
    refreshFailed:
      'L’actualisation a échoué ; affichage des plugins chargés précédemment',
    retry: 'Réessayer',
    retrying: 'Nouvelle tentative…',
    signIn: 'Se connecter',
    forbidden: 'Vous n’avez pas l’autorisation de consulter les plugins',
    unauthenticated: 'Votre session a expiré ; reconnectez-vous',
  },
  pendingFeedback: {
    longWait:
      'Cela prend plus de temps que d’habitude. Vous pouvez continuer à patienter.',
    working: 'Traitement…',
  },
};

export default frFR;
