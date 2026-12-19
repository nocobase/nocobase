import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  'push.deviceCount': 'Enregistrés : {{total}} · Activés : {{active}}',
  'push.active': 'Enabled',
  'push.paused': 'Paused',
  'push.pause': 'Pause',
  'push.resume': 'Resume',
  'push.title': 'Notifications poussées',
  'push.name': "Nom de l'appareil",
  'push.empty': 'Aucun appareil abonné',
  'push.unavailable':
    "Le push n'est pas configuré. Demandez à un administrateur de configurer VAPID et la clé secrète.",
  'push.current': 'Cet appareil',
  'push.more': 'Actions du périphérique',
  'push.remove': 'Supprimer',
  'push.removeTitle': 'Supprimer le périphérique « {{name}} » ?',
  'push.removeHint':
    'Cet appareil ne recevra plus de notifications push. Vous pouvez vous réabonner à partir de cet appareil.',
  'push.cancel': 'Annuler',
  'push.saved': "Paramètres de l'appareil enregistrés",
  'push.saving': "Sauvegarde des paramètres de l'appareil",
  'push.testSent': 'Le service push a accepté la notification de test.',
  'push.invalid':
    'Le navigateur a renvoyé des données d’abonnement non valides. Réessayez de vous abonner.',
  'push.endpoint':
    'Le serveur ne prend pas en charge le service push de ce navigateur.',
  'push.owned':
    'L’abonnement de ce navigateur appartient à un autre compte. Supprimez-le de ce compte avant de vous réabonner.',
  'push.browserFailed':
    'Le navigateur n’a pas pu créer l’abonnement push. Vérifiez les paramètres de notification et la connexion.',
  'push.expired':
    'L’abonnement a expiré ou a été supprimé. Réabonnez-vous depuis cet appareil.',
  'push.testPaused':
    'Réactivez le push sur cet appareil avant d’envoyer un test.',
  'push.testLimited': 'Attendez 30 secondes entre les notifications de test.',
  'push.testNetwork':
    'Le serveur n’a pas pu joindre le service push. Demandez à un administrateur de vérifier le réseau et le proxy Web Push.',
  'push.testGatewayAuth':
    'Le service push a refusé les identifiants du serveur. Demandez à un administrateur de vérifier la clé VAPID.',
  'push.testGatewayLimited':
    'Le service push limite les requêtes. Réessayez plus tard.',
  'push.testGateway':
    'Le service push n’a pas pu accepter la notification de test. Réessayez plus tard.',
  'push.deviceLimit':
    'Vous avez atteint le nombre maximal d’appareils. Retirez un appareil que vous n’utilisez plus, puis réessayez.',
  'push.failed':
    'Impossible de mettre à jour les notifications push. Veuillez réessayer.',
  'push.loadingFailed':
    'Impossible de charger les appareils. Veuillez réessayer.',
  'push.retry': 'Réessayer',
  'push.description':
    'Activez le push séparément sur chaque appareil qui doit le recevoir. Une fois activé, les rappels arrivent même lorsque l’application est fermée.',
  'push.subscribe': 'Activer le push sur cet appareil',
  'push.test': 'Envoyer un test',
  'push.emptyHint':
    'Activez cet appareil ci-dessus, ou ouvrez cette page sur un autre appareil pour l’y activer.',
  'push.nameHint': 'Sans nom, le navigateur et le système servent de nom.',
  'push.subscribed': 'Le push est activé sur cet appareil.',
  'push.removed': 'Appareil supprimé',
  'push.subscribedAt': 'Abonné le {{date}}',
  'push.emptyBlocked':
    'Une fois les notifications autorisées, vous pourrez activer le push sur cet appareil.',
  'push.recheck': 'Vérifier à nouveau',
  'push.blocked.unconfigured.title': 'Le push n’est pas configuré',
  'push.blocked.unconfigured.hint':
    'Demandez à un administrateur de configurer le canal de push navigateur (VAPID et clés) dans config.yml.',
  'push.blocked.unsupported.title':
    'Ce navigateur ne peut pas recevoir de push',
  'push.blocked.unsupported.hint':
    'Le push nécessite HTTPS et un navigateur compatible Web Push. Ouvrez cette page en HTTPS dans un navigateur récent.',
  'push.blocked.ios.title': 'Ajoutez d’abord l’application à l’écran d’accueil',
  'push.blocked.ios.hint':
    'Sur iPhone ou iPad (iOS 16.4 ou ultérieur), ouvrez le menu Partager de Safari, choisissez Sur l’écran d’accueil, puis ouvrez l’application depuis son icône et activez le push.',
  'push.blocked.denied.title': 'Ce navigateur bloque les notifications',
  'push.blocked.denied.hint':
    'Autorisez les notifications dans les paramètres du site de votre navigateur, puis rechargez la page. Sur iPhone ou iPad, ajoutez d’abord l’application à l’écran d’accueil et ouvrez-la depuis celui-ci.',
  'push.status.unavailable': 'Indisponible',
  'push.status.unavailableDetail':
    'Le push n’est pas configuré par un administrateur',
  'push.status.denied': 'Ce navigateur bloque les notifications',
  'push.status.unsupported': 'Ce navigateur ne gère pas le push',
  'push.status.otherDevices': 'Les autres appareils le reçoivent toujours',
  'push.status.active': 'Appareils activés : {{n}}',
  'push.status.none': 'Aucun appareil activé',
  'push.status.thisDevice': 'Y compris cet appareil',
  'push.status.notThisDevice': 'Pas activé sur cet appareil',
  'push.status.notOnThisBrowser': 'Pas sur ce navigateur',
  'channelType.title': 'Push navigateur',
  'channelType.testHint':
    'Envoie une notification de test aux navigateurs pour lesquels vous avez activé le push. Activez-le d’abord dans Paramètres personnels › Notifications.',
};

export default frFR;
