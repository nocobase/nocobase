import type { WebPushServerResource } from './en-US.js';

const ptBR: WebPushServerResource = {
  testNotification: 'Notificação de teste',
  'issues.unconfigured':
    'Nenhuma chave privada VAPID está definida, então nada é enviado por push. Defina WEB_PUSH_PRIVATE_KEY (push.privateKey) com uma chave persistente e reinicie.',
  'issues.placeholderContact':
    'O contato de push ainda é example.com. Defina WEB_PUSH_CONTACT (push.contact) com um endereço mailto: ou uma URL https:// que você acompanha.',
};

export default ptBR;
