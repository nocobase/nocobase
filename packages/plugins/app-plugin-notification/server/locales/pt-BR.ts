import type { NotificationServerResource } from './en-US.js';

const ptBR: NotificationServerResource = {
  errors: {
    invalidTemplate: 'Modelo inválido ou variável desconhecida.',
    templateChanged: 'O modelo mudou. Recarregue antes de salvar.',
    logNotFound: 'Registro de notificação não encontrado.',
    kindNotFound: 'Modelo de notificação não encontrado.',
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
      'O canal "{{name}}" está desativado ou não pôde iniciar. Verifique as configurações e o log do servidor.',
    deliveryChannelUnavailable:
      'O canal desta entrega está desativado ou não pôde ser iniciado, então ela não pode ser repetida agora.',
    rateLimited:
      'Muitas solicitações. Tente novamente em {{retryAfterSeconds}} segundos.',
    settingsReadOnly:
      'A configuração deste aplicativo não pode ser alterada aqui.',
    settingInvalid: '"{{field}}" não é um valor válido.',
    settingRequired: 'Preencha "{{field}}".',
    channelNameTaken: 'Já existe um canal chamado "{{name}}".',
    channelNotDeletable:
      'O canal "{{name}}" vem do config.yml ou do código do aplicativo, então só pode ser desativado.',
    settingsChanged:
      'As configurações mudaram desde que você as abriu. Os valores mais recentes foram carregados; revise-os e salve novamente.',
    settingsStoreDisabled:
      'Salvar configurações aqui está desativado para este aplicativo.',
    settingsSecretsUnavailable:
      'Este valor não pode ser salvo aqui porque o aplicativo ainda não pode armazenar segredos. Defina-o no config.yml ou em uma variável de ambiente.',
    settingsLocked:
      'Este valor é definido pelo config.yml ou por uma variável de ambiente, então não pode ser alterado aqui.',
    settingsRejected: 'Não foi possível salvar as configurações.',
  },
  audit: {
    updateKindTemplate: 'Atualizar o texto de um modelo de notificação',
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
    configure: 'Configurar',
  },
  channelIssues: {
    unknownType:
      'Nenhum plugin instalado fornece este tipo de canal. Instale o plugin que o fornece ou corrija o tipo.',
    startFailed:
      'O canal não pôde iniciar com sua configuração. Verifique as configurações e o log do servidor.',
    restartToStart: 'Salvo. O canal começa quando o aplicativo for reiniciado.',
    restartToApply:
      'As alterações salvas entram em vigor quando o aplicativo for reiniciado.',
    restartToRemove:
      'Excluído. O canal some quando o aplicativo for reiniciado.',
  },
  settings: {
    runtime: {
      groups: {
        delivery: 'Entrega',
        rateLimits: 'Limites de frequência',
      },
      maxAttempts: 'Tentativas por entrega',
      maxAttemptsEffect:
        'Incluindo a primeira. 1 significa que uma entrega com falha não é tentada novamente.',
      attemptsUnit: 'tentativas',
      retryInterval: 'Tempo entre tentativas',
      retryIntervalEffect:
        'Quanto tempo uma entrega com falha espera antes de ser tentada de novo.',
      secondsUnit: 'segundos',
      jobs: 'Fila de tarefas',
      jobsEffect:
        'A configuração de tarefas em segundo plano em que as entregas rodam. Vazio usa a padrão.',
      rateLimitsEffect:
        'Com que frequência uma pessoa pode fazer cada uma destas ações; acima disso, ela precisa esperar.',
      rateLimits: {
        channelTest: 'Testes de canal',
        deliveryRetry: 'Novas tentativas de entrega',
        kindPreview: 'Prévias de modelos',
        preferencesUpdate: 'Alterações de preferências',
      },
    },
  },
};

export default ptBR;
