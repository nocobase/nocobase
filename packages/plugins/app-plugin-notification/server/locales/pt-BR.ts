import type { NotificationServerResource } from './en-US.js';

const ptBR: NotificationServerResource = {
  errors: {
    invalidTemplate: 'Modelo inválido ou variável desconhecida.',
    templateChanged: 'O modelo mudou. Recarregue antes de salvar.',
    logNotFound: 'Registro de notificação não encontrado.',
    kindNotFound: 'Tipo de notificação não encontrado.',
    channelNotFound: 'Não há canal de notificação ativado chamado "{{name}}".',
    channelTestUnsupported:
      'O canal "{{name}}" não pode enviar uma mensagem de teste.',
    channelNoRecipient:
      'O canal "{{name}}" não tem um endereço ou dispositivo seu.',
    deliveryNotFound: 'Entrega não encontrada.',
    deliveryNotRetryable:
      'Esta entrega não pode ser tentada novamente: só uma entrega com falha cujo canal não mudou pode.',
    retryReasonRequired: 'Informe o motivo da nova tentativa.',
    preferenceUnknown: 'Esta notificação não tem esse canal.',
    preferenceRequired:
      'Esta notificação é sempre enviada por este canal; não pode ser desativada.',
    channelUnavailable:
      'O canal "{{name}}" está desativado ou não pôde ser iniciado. Verifique a configuração dele em config.yml e o log do servidor.',
    deliveryChannelUnavailable:
      'O canal desta entrega está desativado ou não pôde ser iniciado, então ela não pode ser repetida agora.',
    rateLimited:
      'Muitas solicitações. Tente novamente em {{retryAfterSeconds}} segundos.',
  },
  audit: {
    updateKindTemplate: 'Atualizar o texto de um tipo de notificação',
  },
  test: {
    title: 'Notificação de teste',
    body: 'Este é um teste de Configurações › Notificações para o canal "{{channel}}".',
  },
  authorization: {
    section: 'Mensagens',
    title: 'Notificações',
    read: 'Visualizar',
    manage: 'Gerenciar',
  },
  channelIssues: {
    unknownType:
      'Nenhum plugin instalado fornece este tipo de canal. Instale o plugin que o fornece ou corrija o tipo no config.yml.',
    startFailed:
      'O canal não pôde iniciar com sua configuração. Verifique as configurações no config.yml e o log do servidor.',
  },
};

export default ptBR;
