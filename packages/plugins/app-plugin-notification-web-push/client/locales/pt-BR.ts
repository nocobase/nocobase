import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ptBR: LocaleResource<typeof enUS> = {
  'push.deviceCount': 'Registrados: {{total}} · Ativos: {{active}}',
  'push.active': 'Ativo',
  'push.paused': 'Pausado',
  'push.pause': 'Pausar',
  'push.resume': 'Retomar',
  'push.title': 'Dispositivos com notificações push',
  'push.name': 'Nome do dispositivo',
  'push.empty': 'Nenhum dispositivo inscrito',
  'push.unavailable':
    'O push não está configurado. Peça a um administrador para configurar o VAPID e a chave de criptografia dos segredos.',
  'push.current': 'Este dispositivo',
  'push.more': 'Ações do dispositivo',
  'push.remove': 'Remover',
  'push.removeTitle': 'Remover o dispositivo “{{name}}”?',
  'push.removeHint':
    'Este dispositivo deixará de receber notificações push. Você pode se inscrever novamente nesse dispositivo.',
  'push.cancel': 'Cancelar',
  'push.saved': 'Configurações do dispositivo salvas',
  'push.saving': 'Salvando configurações do dispositivo',
  'push.testSent': 'O serviço push aceitou a notificação de teste',
  'push.invalid':
    'O navegador retornou dados de inscrição inválidos. Tente se inscrever novamente.',
  'push.endpoint':
    'O servidor não oferece suporte ao serviço push deste navegador.',
  'push.owned':
    'A inscrição deste navegador pertence a outra conta. Remova-a dessa conta antes de se inscrever novamente.',
  'push.browserFailed':
    'O navegador não conseguiu criar a inscrição push. Verifique as configurações de notificações e a conexão.',
  'push.expired':
    'A inscrição deste dispositivo expirou ou foi removida. Inscreva-se novamente no dispositivo.',
  'push.testPaused':
    'Reative o push para este dispositivo antes de enviar um teste.',
  'push.testLimited': 'Aguarde 30 segundos entre as notificações de teste.',
  'push.testNetwork':
    'O servidor não conseguiu acessar o serviço push. Peça a um administrador que verifique a rede e o proxy de Web Push.',
  'push.testGatewayAuth':
    'O serviço push rejeitou as credenciais do servidor. Peça a um administrador que confira a chave VAPID.',
  'push.testGatewayLimited':
    'O serviço push está limitando as solicitações. Tente novamente mais tarde.',
  'push.testGateway':
    'O serviço push não conseguiu aceitar a notificação de teste. Tente novamente mais tarde.',
  'push.deviceLimit':
    'Você atingiu o número máximo de dispositivos. Remova um dispositivo que não usa mais e tente novamente.',
  'push.failed':
    'Não foi possível atualizar as notificações push. Tente novamente.',
  'push.loadingFailed':
    'Não foi possível carregar os dispositivos. Tente novamente.',
  'push.retry': 'Tentar novamente',
  'push.description':
    'Ative o push separadamente em cada dispositivo que deve recebê-lo. Depois de ativado, as notificações chegam mesmo com o aplicativo fechado.',
  'push.subscribe': 'Ativar push neste dispositivo',
  'push.test': 'Enviar teste',
  'push.emptyHint':
    'Ative este dispositivo acima ou abra esta página em outro dispositivo para ativá-lo lá.',
  'push.nameHint':
    'Se o nome ficar vazio, são usados os nomes do navegador e do sistema.',
  'push.subscribed': 'O push está ativado neste dispositivo',
  'push.removed': 'Dispositivo removido',
  'push.subscribedAt': 'Inscrito em {{date}}',
  'push.emptyBlocked':
    'Depois de permitir as notificações, você poderá ativar o push neste dispositivo.',
  'push.recheck': 'Verificar de novo',
  'push.blocked.unconfigured.title': 'O push não está configurado',
  'push.blocked.unconfigured.hint':
    'Peça a um administrador para configurar o canal de push do navegador (VAPID e a chave de criptografia dos segredos) no config.yml.',
  'push.blocked.unsupported.title': 'Este navegador não pode receber push',
  'push.blocked.unsupported.hint':
    'O push precisa de HTTPS e de um navegador com suporte a Web Push. Abra esta página por HTTPS em um navegador atual.',
  'push.blocked.ios.title': 'Adicione o aplicativo à Tela de Início primeiro',
  'push.blocked.ios.hint':
    'No iPhone ou iPad (iOS 16.4 ou posterior), abra o menu Compartilhar do Safari, escolha Adicionar à Tela de Início e abra o aplicativo pelo ícone para ativar o push.',
  'push.blocked.denied.title': 'Este navegador bloqueia notificações',
  'push.blocked.denied.hint':
    'Permita notificações nas configurações do site do navegador e recarregue a página. No iPhone ou iPad, adicione o aplicativo à Tela de Início e abra-o por lá primeiro.',
  'push.status.unavailable': 'Indisponível',
  'push.status.unavailableDetail': 'Nenhum administrador configurou o push',
  'push.status.denied': 'Este navegador bloqueia notificações',
  'push.status.unsupported': 'Este navegador não suporta push',
  'push.status.otherDevices': 'Não afeta outros dispositivos com push ativado',
  'push.status.active': 'Dispositivos ativados: {{n}}',
  'push.status.none': 'Nenhum dispositivo ativado',
  'push.status.thisDevice': 'Incluindo este dispositivo',
  'push.status.notThisDevice': 'Desativado neste dispositivo',
  'push.status.notOnThisBrowser': 'Indisponível neste navegador',
  'channelType.title': 'Push do navegador',
  'channelType.testHint':
    'Envia uma notificação de teste para os navegadores em que você ativou o push. Ative primeiro em Configurações pessoais › Notificações.',
};

export default ptBR;
