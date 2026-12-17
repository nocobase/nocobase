import type { NotificationServerResource } from './en-US.js';

const frFR: NotificationServerResource = {
  errors: {
    invalidTemplate: 'Modèle incorrect ou variable inconnue.',
    templateChanged: 'Le modèle a changé. Rechargez-le.',
    logNotFound: 'Journal de notification introuvable.',
    kindNotFound: 'Modèle de notification introuvable.',
    channelNotFound:
      'Aucun canal de notification activé ne s’appelle « {{name}} ».',
    channelTestUnsupported:
      'Le canal « {{name}} » ne peut pas envoyer de message de test.',
    channelNoRecipient:
      'Le canal « {{name}} » n’a ni adresse ni appareil pour vous.',
    deliveryNotFound: 'Envoi introuvable.',
    deliveryNotRetryable:
      'Cet envoi ne peut pas être relancé : seul un envoi en échec dont le canal n’a pas changé peut l’être.',
    retryReasonRequired: 'Indiquez la raison de la relance.',
    preferenceUnknown: 'Cette notification n’a pas ce canal.',
    preferenceRequired:
      'Cette notification est toujours envoyée sur ce canal ; elle ne peut pas être désactivée.',
    channelUnavailable:
      'Le canal « {{name}} » est désactivé ou n’a pas pu démarrer. Vérifiez ses paramètres et le journal du serveur.',
    deliveryChannelUnavailable:
      "Le canal de cette livraison est désactivé ou n'a pas pu démarrer : elle ne peut pas être relancée pour le moment.",
    rateLimited:
      'Trop de requêtes. Réessayez dans {{retryAfterSeconds}} secondes.',
    settingsReadOnly:
      'La configuration de cette application ne peut pas être modifiée ici.',
    settingInvalid: '« {{field}} » n’est pas une valeur valide.',
    settingRequired: 'Renseignez « {{field}} ».',
    channelNameTaken: 'Un canal nommé « {{name}} » existe déjà.',
    channelNotDeletable:
      'Le canal « {{name}} » provient de config.yml ou du code de l’application : il peut seulement être désactivé.',
    settingsChanged:
      'Les paramètres ont changé depuis leur ouverture. Les dernières valeurs sont chargées ; vérifiez-les puis enregistrez de nouveau.',
    settingsStoreDisabled:
      'L’enregistrement des paramètres ici est désactivé pour cette application.',
    settingsSecretsUnavailable:
      'Cette valeur ne peut pas être enregistrée ici, car l’application ne peut pas encore stocker de secrets. Définissez-la dans config.yml ou une variable d’environnement.',
    settingsLocked:
      'Cette valeur est définie par config.yml ou une variable d’environnement : elle ne peut pas être modifiée ici.',
    settingsRejected: 'Les paramètres n’ont pas pu être enregistrés.',
  },
  audit: {
    updateKindTemplate: 'Modifier le texte d’un modèle de notification',
  },
  test: {
    title: 'Notification de test',
    body: 'Ceci est un test envoyé depuis Paramètres › Notifications pour le canal « {{channel}} ».',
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
    runtime: {
      groups: {
        delivery: 'Envoi',
        rateLimits: 'Limites de fréquence',
      },
      maxAttempts: 'Tentatives par envoi',
      maxAttemptsEffect:
        'Y compris la première. 1 signifie qu’un envoi échoué n’est pas retenté.',
      attemptsUnit: 'tentatives',
      retryInterval: 'Délai entre tentatives',
      retryIntervalEffect:
        'Le temps qu’un envoi échoué attend avant d’être retenté.',
      secondsUnit: 'secondes',
      jobs: 'File de tâches',
      jobsEffect:
        'La configuration de tâches en arrière-plan qui exécute les envois. Vide utilise celle par défaut.',
      rateLimitsEffect:
        'À quelle fréquence une personne peut faire chacune de ces actions ; au-delà, elle doit patienter.',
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
