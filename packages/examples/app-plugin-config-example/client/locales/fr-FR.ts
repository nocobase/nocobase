import type { ConfigExampleResource } from './en-US.js';

const frFR: ConfigExampleResource = {
  navigation: {
    title: 'Exemple de configuration',
    description: 'Exemple de configuration serveur et client sans modèle',
  },
  access: {
    resourceTitle: 'Configuration exemple',
    resourceDescription:
      'Gérer les limites, le secret serveur et les fournisseurs nommés.',
    actions: {
      read: 'Lire la configuration exemple',
      manage: 'Gérer la configuration exemple',
    },
  },
  page: {
    title: 'Exemple de configuration',
    subtitle:
      'Démontre la configuration sans modèle, les mises à jour à chaud, les secrets scellés, les fournisseurs nommés et les hooks client.',
    loading: 'Chargement de la configuration...',
    loadError: 'Impossible de charger les paramètres.',
    refresh: 'Actualiser',
    storeBadge: 'Stockage : {{name}}',
    storeDisabledNotice:
      'Le stockage de configuration à chaud est désactivé ({{name}}). Modifiez config.yml ou les variables d’environnement.',
    tabs: {
      basic: 'Paramètres de base',
      providers: 'Fournisseurs nommés',
    },
  },
  server: {
    title: 'Configuration serveur',
    revision: 'Rév {{rev}}',
    timeoutLabel: 'Délai d’expiration de requête (ms)',
    restartRequired: 'Redémarrage requis',
    enabledLabel: 'Activer la fonctionnalité exemple',
    publicLive: 'Public, en direct',
    pageSizeLabel: 'Éléments par page (1 à 100)',
    apiSecretLabel: 'Secret API',
    serverSecret: 'Secret serveur',
    apiSecretRedacted: '[redacted] Saisir un nouveau secret pour le remplacer',
    apiSecretPlaceholder: 'Saisir le secret API',
    reset: 'Réinitialiser',
    defaultProviderLabel: 'Fournisseur par défaut',
    defaultProviderNone: 'Aucun (en mémoire)',
    save: 'Enregistrer les paramètres',
    saving: 'Enregistrement...',
    sourceBadge: 'Source : {{source}}',
  },
  client: {
    title: 'Configuration client',
    customFormatter: 'Format personnalisé',
    defaultFormatter: 'Format par défaut',
    publicSection: 'Valeurs publiques du serveur',
    clientSection: 'Valeurs de configuration client',
    queryLabel: 'Requête d’aperçu',
    previewButton: 'Aperçu',
    running: 'Exécution...',
    minLengthError: 'Saisissez au moins {{count}} caractère(s).',
    resultSummary:
      'Fournisseur : {{provider}}, correspondances {{total}}, affichés {{shown}}',
  },
  providers: {
    title: 'Fournisseurs nommés',
    activeCount: 'Actifs : {{count}}',
    empty: 'Aucun fournisseur configuré pour le moment.',
    secretBadge: 'Secret défini',
    delete: 'Supprimer',
    nameLabel: 'Nom du fournisseur',
    typeLabel: 'Type de fournisseur',
    prefixLabel: 'Préfixe de clé',
    endpointLabel: 'URL du point de terminaison',
    apiKeyLabel: 'Clé API (facultative)',
    enabledLabel: 'Activé',
    saveProvider: 'Enregistrer le fournisseur',
  },
  toasts: {
    saved: 'Paramètres enregistrés',
    savedDescription: 'Appliqué immédiatement ({{mode}}).',
    secretCleared: 'Secret API effacé',
    invalidPageSize:
      'Le nombre d’éléments par page doit être un entier entre 1 et 100.',
    missingProviderName: 'Saisissez d’abord un nom de fournisseur.',
    providerSaved: 'Fournisseur « {{name}} » enregistré',
    providerDeleted: 'Fournisseur « {{name}} » supprimé',
    saveFailed: 'Échec de l’enregistrement des paramètres.',
    clearFailed: 'Échec de l’effacement du secret.',
    providerSaveFailed:
      'Échec de l’enregistrement du fournisseur « {{name}} ».',
    providerDeleteFailed:
      'Échec de la suppression du fournisseur « {{name}} ».',
    previewFailed: 'Échec de l’aperçu.',
  },
};

export default frFR;
