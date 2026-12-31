import type { NotificationServerResource } from './en-US.js';

const ptBR: NotificationServerResource = {
  errors: {
    invalidTemplate: 'Modelo inválido ou variável desconhecida.',
    templateChanged: 'O modelo mudou. Recarregue antes de salvar.',
    logNotFound: 'Registro de notificação não encontrado.',
    kindNotFound: 'Modelo de notificação não encontrado.',
    channelNotFound: 'Não há canal de notificação ativado chamado “{{name}}”.',
    channelTestUnsupported:
      'O canal “{{name}}” não pode enviar uma mensagem de teste.',
    channelNoRecipient:
      'O canal “{{name}}” não tem um endereço ou dispositivo seu.',
    deliveryNotFound: 'Envio não encontrado.',
    deliveryNotRetryable:
      'Este envio não pode ser repetido: só é possível repetir um envio com falha cujo canal não mudou.',
    retryReasonRequired: 'Informe o motivo da nova tentativa.',
    preferenceUnknown: 'Esta notificação não tem esse canal.',
    preferenceRequired:
      'Esta notificação é sempre enviada por este canal; não pode ser desativada.',
    channelUnavailable:
      'O canal “{{name}}” está desativado ou não pôde iniciar. Verifique as configurações e o log do servidor.',
    deliveryChannelUnavailable:
      'O canal deste envio está desativado ou não pôde ser iniciado, então ele não pode ser repetido agora.',
    rateLimited:
      'Muitas solicitações. Tente novamente em {{retryAfterSeconds}} segundos.',
    settingsReadOnly:
      'A configuração desta aplicação não pode ser alterada aqui.',
    settingInvalid: '“{{field}}” não é um valor válido.',
    settingRequired: 'Preencha “{{field}}”.',
    channelEntryTaken:
      'Já existe um serviço de envio chamado “{{name}}”. Escolha outro nome.',
    channelEntryInUse:
      '“{{entry}}” ainda é usado por {{users}}, então o canal não pode ser excluído. Primeiro mude-os para outro serviço de envio.',
    channelNameTaken: 'Já existe um canal chamado “{{name}}”.',
    channelNotDeletable:
      'O canal “{{name}}” vem do config.yml ou do código da aplicação, então só pode ser desativado.',
    smtpConfigLoadFailed:
      'Não foi possível carregar a configuração atual. Por enquanto, não é possível alterar o servidor de e-mail. Verifique os logs do servidor, corrija a configuração e tente novamente.',
    settingsChanged:
      'As configurações mudaram desde que você as abriu. Os valores mais recentes foram carregados; revise-os e salve novamente.',
    settingsStoreDisabled:
      'Salvar configurações aqui está desativado para esta aplicação.',
    settingsSecretsUnavailable:
      'Este valor não pode ser salvo aqui porque a aplicação ainda não pode armazenar segredos. Defina-o no config.yml ou em uma variável de ambiente.',
    settingsLocked:
      'Este valor é definido pelo config.yml ou por uma variável de ambiente, então não pode ser alterado aqui.',
    settingsRejected: 'Não foi possível salvar as configurações.',
  },
  audit: {
    previewTemplate: 'Visualizar um modelo de notificação',
    updateKindTemplate: 'Atualizar o texto de um modelo de notificação',
    resetTemplate: 'Restaurar o texto padrão de um modelo de notificação',
  },
  test: {
    title: 'Notificação de teste',
    body: 'Esta é uma notificação de teste de Configurações do sistema › Notificações para o canal “{{channel}}”.',
  },
  authorization: {
    section: 'Mensagens',
    title: 'Notificações',
    read: 'Ver',
    manage: 'Gerenciar',
    configure: 'Configurar',
  },
  channelIssues: {
    unknownType:
      'Nenhum plugin instalado fornece este tipo de canal. Instale o plugin que o fornece ou corrija o tipo.',
    startFailed:
      'O canal não pôde iniciar com sua configuração. Verifique as configurações e o log do servidor.',
    restartToStart:
      'Salvo. O canal será iniciado quando a aplicação for reiniciada.',
    restartToApply:
      'As alterações salvas entram em vigor quando a aplicação for reiniciada.',
    restartToRemove:
      'Excluído. O canal desaparecerá quando a aplicação for reiniciada.',
  },
  settings: {
    usedByChannel: 'Canal de notificação {{name}}',
    runtime: {
      groups: {
        delivery: 'Envio',
        logs: 'Registro de envios',
        rateLimits: 'Limites de frequência',
      },
      maxAttempts: 'Tentativas por envio',
      attemptsUnit: 'tentativas',
      retryInterval: 'Tempo entre tentativas',
      secondsUnit: 'segundos',
      jobs: 'Fila de tarefas',
      retentionDays: 'Manter registros por',
      retentionDaysHint:
        'Notificações concluídas mais antigas que isso são excluídas automaticamente. Digite 0 para mantê-las para sempre.',
      daysUnit: 'dias',
      pruneBatchSize: 'Notificações excluídas por lote',
      pruneBatchSizeHint:
        'Reduza este valor se a limpeza deixar o banco de dados lento.',
      rateLimits: {
        channelTest: 'Testes de canal',
        deliveryRetry: 'Novas tentativas de envio',
        kindPreview: 'Prévias de modelos',
        preferencesUpdate: 'Alterações de preferências',
      },
    },
  },
};

export default ptBR;
