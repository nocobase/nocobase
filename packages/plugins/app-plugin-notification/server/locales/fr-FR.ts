import type { NotificationServerResource } from './en-US.js';

const frFR: NotificationServerResource = {
  errors: {
    invalidTemplate: 'Variable inconnue ou modèle non valide.',
    templateChanged: 'Le modèle a changé. Rechargez-le avant d’enregistrer.',
    logNotFound: 'Journal de notification introuvable.',
    kindNotFound: 'Modèle de notification introuvable.',
    channelNotFound:
      'Aucun canal de notification activé ne s’appelle « {{name}} ».',
    channelTestUnsupported:
      'Le canal « {{name}} » ne peut pas envoyer de message de test.',
    channelNoRecipient:
      'Le canal « {{name}} » n’a ni adresse ni appareil à votre nom.',
    deliveryNotFound: 'Envoi introuvable.',
    deliveryNotRetryable:
      'Cet envoi ne peut pas être relancé : seul un envoi en échec dont le canal n’a pas changé peut l’être.',
    retryReasonRequired: 'Indiquez le motif de la relance.',
    preferenceUnknown: 'Cette notification n’a pas ce canal.',
    preferenceRequired:
      'Cette notification est toujours envoyée sur ce canal ; elle ne peut pas être désactivée.',
    channelUnavailable:
      'Le canal « {{name}} » est désactivé ou n’a pas pu démarrer. Vérifiez ses paramètres et le journal du serveur.',
    deliveryChannelUnavailable:
      'Le canal de cet envoi est désactivé ou n’a pas pu démarrer : il ne peut pas être relancé pour le moment.',
    rateLimited:
      'Trop de requêtes. Réessayez dans {{retryAfterSeconds}} secondes.',
    settingsReadOnly:
      'La configuration de cette application ne peut pas être modifiée ici.',
    settingInvalid: '« {{field}} » n’est pas une valeur valide.',
    settingRequired: 'Renseignez « {{field}} ».',
    channelEntryTaken:
      'Un service d’envoi nommé « {{name}} » existe déjà. Choisissez un autre nom.',
    channelEntryInUse:
      '« {{entry}} » est encore utilisé par : {{users}}. Le canal ne peut donc pas être supprimé. Associez-les d’abord à un autre service d’envoi.',
    channelNameTaken: 'Un canal nommé « {{name}} » existe déjà.',
    channelNotDeletable:
      'Le canal « {{name}} » provient de config.yml ou du code de l’application : il peut seulement être désactivé.',
    smtpConfigLoadFailed:
      'Impossible de charger la configuration actuelle. Vous ne pouvez pas modifier le serveur de messagerie pour le moment. Consultez les journaux du serveur, corrigez la configuration et réessayez.',
    settingsChanged:
      'Les paramètres ont changé depuis leur ouverture. Les dernières valeurs sont chargées ; vérifiez-les puis enregistrez de nouveau.',
    settingsStoreDisabled:
      'L’enregistrement des paramètres ici est désactivé pour cette application.',
    settingsSecretsUnavailable:
      'Cette valeur ne peut pas être enregistrée ici, car l’application ne peut pas encore stocker de secrets. Définissez-la dans config.yml ou une variable d’environnement.',
    settingsLocked:
      'Cette valeur est définie par config.yml ou une variable d’environnement : elle ne peut pas être modifiée ici.',
    settingsRejected: 'Les paramètres n’ont pas pu être enregistrés.',
  },
  audit: {
    previewTemplate: 'Prévisualiser un modèle de notification',
    updateKindTemplate: 'Modifier le texte d’un modèle de notification',
    resetTemplate: 'Rétablir le texte intégré d’un modèle de notification',
  },
  test: {
    title: 'Notification de test',
    body: 'Ceci est une notification de test envoyée depuis Paramètres système › Notifications pour le canal « {{channel}} ».',
  },
  authorization: {
    section: 'Messages',
    title: 'Notifications',
    read: 'Consulter',
    manage: 'Gérer',
    configure: 'Configurer',
  },
  channelIssues: {
    unknownType:
      'Aucun plugin installé ne fournit ce type de canal. Installez le plugin qui le fournit ou corrigez le type.',
    startFailed:
      'Le canal n’a pas pu démarrer avec sa configuration. Vérifiez ses paramètres et le journal du serveur.',
    restartToStart:
      'Enregistré. Le canal démarre au prochain redémarrage de l’application.',
    restartToApply:
      'Les modifications enregistrées s’appliquent au prochain redémarrage de l’application.',
    restartToRemove:
      'Supprimé. Le canal disparaît au prochain redémarrage de l’application.',
  },
  settings: {
    usedByChannel: 'Canal de notification {{name}}',
    runtime: {
      groups: {
        delivery: 'Envoi',
        logs: 'Journal d’envoi',
        rateLimits: 'Limites de fréquence',
      },
      maxAttempts: 'Tentatives par envoi',
      attemptsUnit: 'tentatives',
      retryInterval: 'Délai entre tentatives',
      secondsUnit: 'secondes',
      jobs: 'File de tâches',
      retentionDays: 'Conserver les enregistrements pendant',
      retentionDaysHint:
        'Les notifications terminées plus anciennes sont supprimées automatiquement. Saisissez 0 pour les conserver indéfiniment.',
      daysUnit: 'jours',
      pruneBatchSize: 'Notifications supprimées par lot',
      pruneBatchSizeHint:
        'Diminuez cette valeur si le nettoyage ralentit la base de données.',
      rateLimits: {
        channelTest: 'Tests de canal',
        deliveryRetry: 'Nouvelles tentatives d’envoi',
        kindPreview: 'Aperçus de modèles',
        preferencesUpdate: 'Modifications des préférences',
      },
    },
  },
};

export default frFR;
