import type { WebPushServerResource } from './en-US.js';

const ptBR: WebPushServerResource = {
  testNotification: 'Notificação de teste',
  'issues.runtimeLink': 'Configurações de execução › Push do navegador',
  'issues.unconfigured':
    'Nenhuma chave privada VAPID definida, então nada é enviado. Gere uma em {{link}}, ou defina WEB_PUSH_PRIVATE_KEY e reinicie.',
  'summary.privateKey': 'Chave privada VAPID',
  'summary.contact': 'Contato',
  'summary.proxy': 'Proxy',
  'settings.title': 'Push do navegador',
  'issues.placeholderContact':
    'O contato de push ainda indica example.com. Em {{link}}, defina um endereço mailto: ou URL https:// que você acompanha.',
  'errors.expired.summary': 'A assinatura push deste navegador expirou',
  'errors.expired.action':
    'Peça ao destinatário que abra este aplicativo nesse navegador e ative novamente as notificações do navegador.',
  'errors.deviceOff.summary':
    'As notificações do navegador estão pausadas ou foram removidas neste dispositivo',
  'errors.deviceOff.action':
    'Peça ao destinatário que ative novamente as notificações do navegador nas configurações de notificação dele.',
  'errors.keyChanged.summary':
    'Este navegador foi inscrito antes da troca da chave push',
  'errors.keyChanged.action':
    'Peça ao destinatário que abra este aplicativo uma vez nesse navegador, o que renova a assinatura.',
  'errors.notConfigured.summary':
    'O push do navegador não tem chave privada VAPID',
  'errors.notConfigured.action':
    'Gere uma chave privada VAPID nas configurações de execução e peça aos destinatários que ativem as notificações do navegador.',
  'errors.authRejected.summary':
    'O serviço de push recusou a chave VAPID ou o contato',
  'errors.authRejected.action':
    'Verifique a chave privada VAPID e defina como contato um endereço mailto: ou uma URL https:// que você acompanhe.',
  'errors.rateLimited.summary':
    'O serviço de push limitou a frequência de envio',
  'errors.rateLimited.action':
    'Aguarde antes de tentar novamente e envie menos notificações ao mesmo dispositivo.',
  'errors.contentInvalid.summary':
    'O serviço de push não aceitou o conteúdo ou o link',
  'errors.contentInvalid.action':
    'Encurte a notificação e verifique se o link abre uma página deste aplicativo.',
  'errors.unreachable.summary': 'Não foi possível acessar o serviço de push',
  'errors.unreachable.action':
    'Verifique se o servidor consegue acessar por HTTPS o serviço de push do navegador. Se precisar de proxy, defina WEB_PUSH_PROXY_URL.',
  'errors.rejected.summary': 'O serviço de push não aceitou a notificação',
  'errors.rejected.action':
    'Tente mais tarde. Se continuar falhando, peça ao destinatário que desative e ative novamente as notificações do navegador.',
};

export default ptBR;
