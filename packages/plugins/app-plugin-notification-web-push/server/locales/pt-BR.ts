import type { WebPushServerResource } from './en-US.js';

const ptBR: WebPushServerResource = {
  testNotification: 'Notificação de teste',
  'issues.unconfigured':
    'Nenhuma chave privada VAPID está definida, então nada é enviado por push. Defina WEB_PUSH_PRIVATE_KEY (push.privateKey) com uma chave persistente e reinicie.',
  'issues.keyStore':
    'O armazenamento de segredos não está pronto, então as assinaturas do navegador não podem ser salvas nem lidas. Defina SECRETS_KEYS (secrets.keys) e reinicie.',
  'summary.privateKey': 'Chave privada VAPID',
  'summary.keyStore': 'Criptografia das assinaturas',
  'summary.contact': 'Contato',
  'summary.proxy': 'Proxy',
  'issues.placeholderContact':
    'O contato de push ainda é example.com. Defina WEB_PUSH_CONTACT (push.contact) com um endereço mailto: ou uma URL https:// que você acompanha.',
};

export default ptBR;
