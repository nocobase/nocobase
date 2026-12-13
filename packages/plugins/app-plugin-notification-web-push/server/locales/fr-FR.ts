import type { WebPushServerResource } from './en-US.js';

const frFR: WebPushServerResource = {
  testNotification: 'Notification de test',
  'issues.unconfigured':
    'Aucune clé privée VAPID n’est définie : aucun push n’est envoyé. Définissez WEB_PUSH_PRIVATE_KEY (push.privateKey) avec une clé persistante, puis redémarrez.',
  'issues.keyStore':
    'Le magasin de secrets n’est pas prêt : les abonnements des navigateurs ne peuvent être ni enregistrés ni lus. Définissez SECRETS_KEYS (secrets.keys), puis redémarrez.',
  'summary.privateKey': 'Clé privée VAPID',
  'summary.keyStore': 'Chiffrement des abonnements',
  'summary.contact': 'Contact',
  'summary.proxy': 'Proxy',
  'issues.placeholderContact':
    'Le contact push désigne encore example.com. Définissez WEB_PUSH_CONTACT (push.contact) avec une adresse mailto: ou une URL https:// que vous consultez.',
};

export default frFR;
