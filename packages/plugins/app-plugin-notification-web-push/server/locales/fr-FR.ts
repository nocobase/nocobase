import type { WebPushServerResource } from './en-US.js';

const frFR: WebPushServerResource = {
  testNotification: 'Notification de test',
  'issues.runtimeLink': 'Paramètres d’exécution › Push navigateur',
  'issues.unconfigured':
    'Aucune clé privée VAPID n’est définie : rien n’est envoyé. Générez-en une dans {{link}}, ou définissez WEB_PUSH_PRIVATE_KEY puis redémarrez.',
  'summary.privateKey': 'Clé privée VAPID',
  'summary.contact': 'Contact',
  'summary.proxy': 'Proxy',
  'settings.title': 'Push navigateur',
  'issues.placeholderContact':
    'Le contact push indique encore example.com. Dans {{link}}, indiquez une adresse mailto: ou une URL https:// que vous consultez.',
  'errors.expired.summary': 'L’abonnement push de ce navigateur a expiré',
  'errors.expired.action':
    'Demandez au destinataire d’ouvrir cette application dans ce navigateur et de réactiver les notifications du navigateur.',
  'errors.deviceOff.summary':
    'Les notifications du navigateur sont en pause ou supprimées sur cet appareil',
  'errors.deviceOff.action':
    'Demandez au destinataire de réactiver les notifications du navigateur dans ses paramètres de notification.',
  'errors.keyChanged.summary':
    'Ce navigateur s’est abonné avant le changement de la clé push',
  'errors.keyChanged.action':
    'Demandez au destinataire d’ouvrir une fois cette application dans ce navigateur, ce qui renouvelle l’abonnement.',
  'errors.notConfigured.summary':
    'Aucune clé privée VAPID n’est définie pour le push du navigateur',
  'errors.notConfigured.action':
    'Générez une clé privée VAPID dans les paramètres d’exécution, puis demandez aux destinataires d’activer les notifications du navigateur.',
  'errors.authRejected.summary':
    'Le service push a refusé la clé VAPID ou le contact',
  'errors.authRejected.action':
    'Vérifiez la clé privée VAPID, et indiquez comme contact une adresse mailto: ou une URL https:// que vous surveillez.',
  'errors.rateLimited.summary': 'Le service push a limité la fréquence d’envoi',
  'errors.rateLimited.action':
    'Patientez avant de réessayer, et envoyez moins de notifications au même appareil.',
  'errors.contentInvalid.summary':
    'Le service push n’a pas accepté le contenu ou le lien',
  'errors.contentInvalid.action':
    'Raccourcissez la notification et vérifiez que son lien ouvre une page de cette application.',
  'errors.unreachable.summary': 'Le service push est injoignable',
  'errors.unreachable.action':
    'Vérifiez que le serveur peut joindre en HTTPS le service push du navigateur. S’il faut un proxy, définissez WEB_PUSH_PROXY_URL.',
  'errors.rejected.summary': 'Le service push n’a pas accepté la notification',
  'errors.rejected.action':
    'Réessayez plus tard. Si l’échec persiste, demandez au destinataire de désactiver puis de réactiver les notifications du navigateur.',
};

export default frFR;
