import type { WebPushServerResource } from './en-US.js';

const frFR: WebPushServerResource = {
  testNotification: 'Notification de test',
  'issues.runtimeLink': 'Paramètres d’exécution › Push navigateur',
  'issues.unconfigured':
    'Aucune clé privée VAPID n’est définie : rien n’est envoyé. Générez-en une dans {{link}}, ou définissez WEB_PUSH_PRIVATE_KEY puis redémarrez.',
  'summary.privateKey': 'Clé privée VAPID',
  'summary.contact': 'Contact',
  'summary.proxy': 'Proxy',
  'settings.title': 'Push navigateur',
  'issues.placeholderContact':
    'Le contact push indique encore example.com. Dans {{link}}, indiquez une adresse mailto: ou une URL https:// que vous consultez.',
};

export default frFR;
