import type { WebPushServerResource } from './en-US.js';

const ptBR: WebPushServerResource = {
  testNotification: 'Notificação de teste',
  'issues.unconfigured':
    'Nenhuma chave privada VAPID definida, então nada é enviado. Gere uma em Configurações de execução › Push do navegador, ou defina WEB_PUSH_PRIVATE_KEY, e reinicie.',
  'summary.privateKey': 'Chave privada VAPID',
  'summary.contact': 'Contato',
  'summary.proxy': 'Proxy',
  'settings.title': 'Push do navegador',
  'settings.privateKeyEffect':
    'Uma chave P-256 persistente. Alterá-la faz cada navegador ativar o push novamente.',
  'settings.contactEffect':
    'Um endereço mailto: ou URL https:// que os serviços de push podem usar para falar com você.',
  'issues.placeholderContact':
    'O contato de push ainda indica example.com. Em Configurações de execução › Push do navegador, defina um endereço mailto: ou URL https:// que você acompanha.',
};

export default ptBR;
