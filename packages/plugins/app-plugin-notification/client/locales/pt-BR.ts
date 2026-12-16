import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ptBR: LocaleResource<typeof enUS> = {
  templates: {
    inheritHint: 'Esvazie um campo para voltar ao texto integrado.',
    messageTitle: 'Título',
    messageBody: 'Corpo',
    save: 'Salvar',
    invalidTemplate: 'Modelo inválido ou variável desconhecida.',
    templateChanged: 'O modelo mudou. Recarregue antes de salvar.',
    title: 'Modelos de notificação',
    coverage:
      'Notificações que o sistema envia automaticamente e seu conteúdo. As enviadas diretamente por fluxos de trabalho ou código próprio não aparecem.',
    filters: 'Filtrar modelos',
    search: 'Pesquisar modelos',
    category: 'Categoria',
    channel: 'Canal',
    all: 'Todos',
    details: 'Detalhes do modelo',
    close: 'Fechar',
    providedBy: 'Fornecido por {{name}}',
    trigger: 'Quando é enviado',
    recipients: 'Quem recebe',
    businessRule: 'Condições de envio',
    languagePolicy: 'Idioma',
    combined:
      'Uma única mensagem contém todos os idiomas ({{languages}}). Todos os destinatários recebem o mesmo conteúdo.',
    singleLocale: 'Enviado somente em {{language}}.',
    status: 'Canais de envio',
    statusHelp:
      'O plugin declara a política de canais; aqui é somente leitura. "Configurado" só indica que o config.yml tem um canal ativo, não que a entrega dará certo.',
    configured: 'Configurado',
    unconfigured: 'Não configurado',
    enabled: 'Ativado',
    disabled: 'Desativado',
    variables: 'Variáveis',
    variablesHelp:
      'Marcadores substituídos por valores reais quando a notificação é enviada.',
    language: 'Idioma',
    synthetic: 'Usa dados fictícios e nunca envia.',
    preview: 'Pré-visualização',
    technical: 'Detalhes técnicos',
    templateId: 'ID do modelo',
    package: 'Pacote',
    channelTypes: {
      inApp: 'Mensagem no aplicativo',
      email: 'E-mail',
    },
    loading: 'Carregando…',
    failed: 'Não foi possível carregar os modelos.',
    forbidden: 'Você não tem permissão para ver os modelos de notificação.',
    notFound: 'Este modelo não existe mais.',
    retry: 'Tentar novamente',
    empty: 'Ainda não há modelos de notificação.',
    noResults: 'Nenhum modelo corresponde a estes filtros.',
    allCategories: 'Todas as categorias',
    allChannels: 'Todos os canais',
    builtIn: 'Usando o texto integrado',
    customized: 'Usando texto personalizado',
    discard: 'Descartar alterações',
    discardOnClose: 'Ao fechar, as alterações no texto serão perdidas.',
    discardOnChannel:
      'Ao trocar de canal, as alterações não salvas serão perdidas.',
    discardOnLanguage:
      'Ao trocar de idioma, as alterações não salvas serão perdidas.',
    discardTitle: 'Descartar alterações não salvas?',
    editForbidden: 'É preciso permissão de gestão para alterar este texto.',
    insertVariable: 'Inserir variável:',
    keepEditing: 'Continuar editando',
    kind: 'Tipo de notificação',
    noChannel: 'Sem canal',
    notEditable:
      'O texto deste tipo vem do código do plugin e não pode ser alterado aqui.',
    reload: 'Recarregar',
    restore: 'Restaurar texto integrado',
    restoreDescription:
      'O título e o corpo personalizados em {{language}} são removidos e o texto integrado volta a valer.',
    restoreTitle: 'Restaurar o texto integrado?',
    restored: 'Texto integrado restaurado.',
    saveFailed: 'Não foi possível salvar o texto.',
    saved: 'Texto salvo.',
    text: 'Texto',
    unknownVariables:
      'Variáveis desconhecidas {{variables}}. Corrija antes de salvar.',
    unsaved: 'Alterações não salvas',
  },
  logs: {
    deliveryOperations: 'Operações de entrega',
    recipeDescription:
      'Rastreie cada transferência de canal e cada tentativa do provedor.',
    redacted:
      'Corpos de mensagens, destinatários e tokens de arrendamento são editados.',
    providerAttempts: 'Tentativas do provedor',
    eyebrow: 'Notificações',
    title: 'Registros de notificação',
    description:
      'Rastreie a entrega da notificação e cada tentativa do provedor. Os corpos das mensagens, os destinatários e os tokens de arrendamento são editados.',
    refreshing: 'Refrescante…',
    refresh: 'Atualizar',
    deliveriesShown: 'Entregas mostradas',
    needAttention: 'Precisa de atenção',
    unavailable: 'Registros indisponíveis',
    recent: 'Notificações recentes',
    loading: 'Carregando histórico de entrega…',
    emptyTitle: 'Nenhuma entrega ainda',
    emptyDescription:
      'Os registros de entrega aparecerão aqui após o envio das notificações.',
    expand: 'Expandir notificação',
    collapse: 'Recolher notificação',
    noDeliveries: 'Nenhuma entrega registrada.',
    noAttempts: 'Nenhuma tentativa registrada.',
    columns: {
      source: 'Fonte',
      notificationId: 'ID de notificação',
      status: 'Status',
      deliveries: 'Entregas',
      created: 'Criado',
      channel: 'Canal',
      provider: 'Provedor',
      attempts: 'Tentativas',
      updated: 'Atualizado',
    },
  },
  status: {
    pending: 'pendente',
    processing: 'processamento',
    completed: 'concluído',
    partial: 'parcial',
    failed: 'falhou',
    unknown: 'desconhecido',
    preparing: 'preparando',
    submitting: 'enviando',
    retrying: 'tentando novamente',
    accepted: 'aceito',
  },
  errors: {
    requestFailed: 'Falha na solicitação de notificação.',
    inAppRecipientNotFound:
      'O destinatário da notificação no aplicativo não existe.',
  },
  common: {
    close: 'Close',
    cancel: 'Cancel',
  },
  nav: {
    notifications: 'Notificações',
    notificationsDescription:
      'Channels, notification kinds and the delivery log.',
    preferencesDescription: 'Choose how you receive each kind of notification.',
  },
  authorization: {
    section: 'Mensagens',
    title: 'Notificações',
    read: 'Visualizar',
    manage: 'Gerenciar',
  },
  settings: {
    title: 'Notificações',
    description:
      'The channels notifications go out on, the kinds the system sends, and every delivery. Channels are set in config.yml.',
    tabs: {
      channels: 'Channels',
      kinds: 'Notification kinds',
      deliveries: 'Delivery log',
    },
    loading: 'Loading…',
    retryLoad: 'Retry',
    errors: {
      unauthorized: 'Sua sessão expirou. Entre novamente para continuar.',
      network:
        'Não foi possível acessar o servidor. Verifique sua conexão e tente novamente.',
      forbidden: 'You do not have permission to view notification settings.',
      notFound: 'This item no longer exists.',
      failed: 'Could not load. Check your connection and retry.',
    },
    failedBadge: '{{count}} falhas',
    refresh: 'Atualizar',
  },
  channels: {
    builtin: 'Built in · no setup required',
    guideTitle: 'Como adicionar ou alterar um canal',
    promptTitle: 'Prompt para um agente de desenvolvimento',
    copied: 'Prompt copied.',
    manualCopy:
      'Não foi possível copiar. Selecione o texto e copie manualmente.',
    agentPrompt:
      'Configure o canal de notificação "{{type}}" nesta aplicação NocoBase. Primeiro confirme que o plugin que o fornece está registrado e então defina {{fields}} pela configuração da aplicação. Mapeie os segredos explicitamente do ambiente de implantação e mantenha credenciais fora do repositório. Depois liste os arquivos alterados e as variáveis de ambiente necessárias, e explique como reiniciar, como testar e quem recebe a mensagem de teste.',
    retryPrompt:
      'Review notification.retry in config.yml. Set maxAttempts (including the initial attempt) and intervalMs to the requested values. Explain the resulting number of retries and how to apply the configuration.',
    failureSummary: '{{count}} envios falharam nas últimas 24 horas.',
    guideTypes: {
      email: 'Email',
      'feishu-webhook': 'Feishu group',
      'dingtalk-webhook': 'DingTalk group',
      'web-push': 'Browser push',
      sms: 'SMS',
      retry: 'Novas tentativas',
    },
    title: 'Channels',
    failing:
      'Failed deliveries on {{channel}} in the last 24 hours: {{count}}.',
    showFailures: 'Ver envios com falha',
    empty:
      'No channels are configured. Add one under notification.channels in config.yml.',
    columns: {
      name: 'Channel',
      type: 'Type and configuration',
      contributor: 'Provided by',
      last24h: 'Last 24 hours',
    },
    reachesUsers: 'Reaches users',
    groupOnly: 'Group or address only',
    disabled: 'Disabled',
    failedCount: '{{count}} failed',
    acceptedCount: '{{count}} accepted',
    test: 'Test',
    fromConfig: 'From config.yml',
    fromDefault: 'Default',
    delivery: {
      title: 'Delivery',
      retry: 'Retries',
      noRetry: 'Nova tentativa: nenhuma após falha',
      retryValue:
        'Nova tentativa: até {{count}} tentativas após falha, a cada {{seconds}} s',
      retryHint: 'Set with notification.retry in config.yml.',
      jobs: 'Jobs',
      jobsHint: 'Deliveries run as background jobs on this configuration.',
    },
    howTo: 'Channel configuration guide',
    howToHint:
      'Adicione um canal em notification.channels no config.yml e reinicie a aplicação. Só aparecem os tipos de canal dos plugins instalados; mantenha segredos em variáveis de ambiente.',
    testTitle: 'Test {{channel}}',
    testToYou:
      'Sends a test notification to you only, on your own account or devices. It appears in the delivery log.',
    testToGroup:
      'Sends one test message to the group or address this channel is set up with. It appears in the delivery log.',
    testSend: 'Send test',
    testSent:
      'Teste aceito · registro {{id}}. As contagens das últimas 24 horas foram atualizadas.',
    testFailed: 'The test could not be sent.',
    acceptedLabel: '· aceitas',
    attention: 'Requer atenção',
    builtinBadge: 'Integrado',
    config: {
      audience: 'Destinatários',
      description:
        'De notification.channels.{{name}} em config.yml, somente leitura. As alterações valem após reiniciar.',
      disabled: 'Desativado (enabled: false)',
      enabled: 'Ativado',
      howToChange: 'Como alterar',
      name: 'Nome do canal',
      secretHint:
        'Segredos mostram apenas se estão definidos, nunca o conteúdo.',
      set: 'Definido',
      settings: 'Configurações',
      status: 'Status',
      type: 'Tipo',
      unset: 'Não definido',
    },
    configured: 'Canais configurados',
    configuredHint:
      'De notification.channels em config.yml; as alterações valem após reiniciar',
    copy: 'Copiar',
    emptyHint:
      'E-mail, bots de grupo, SMS e push do navegador são adicionados em notification.channels no config.yml e aparecem aqui após reiniciar.',
    emptyTitle: 'Ainda não há outros canais',
    howToAdd: 'Como adicionar um canal',
    noFailures: 'Sem falhas',
    pendingCount: 'Aguardando ou repetindo {{count}}',
    showDeliveries: 'Ver registro de envios',
    testDisabled: 'O canal está desativado no config.yml.',
    testSending: 'Enviando…',
    testToEmail:
      'Envia um e-mail de teste apenas para o endereço da sua conta. Ele aparece no registro de envios.',
    testToInbox:
      'Envia uma mensagem de teste para a sua própria caixa de entrada no app. Ela aparece no registro de envios.',
    testToPhone:
      'Envia um SMS de teste apenas para o seu número verificado. Ele aparece no registro de envios.',
    testUnsupported: 'Este tipo de canal não pode enviar um teste.',
    unknownCount: 'Resultado desconhecido {{count}}',
    viewConfig: 'Ver a configuração de {{channel}}',
    yamlCopied: 'Exemplo de configuração copiado.',
    yamlTitle: 'Exemplo de config.yml',
  },
  kinds: {
    policies: {
      sender: 'Selecionado pelo remetente',
      required: 'Sempre',
      on: 'On by default',
      off: 'Off by default',
    },
    adjustable: 'People can change: {{channels}}',
    notAdjustable: 'People cannot change it',
    sentDirectly: 'Sent directly to configured channels',
    sentLast7Days: 'Sent {{count}} in 7 days',
    policyTitle: 'Channel policy',
    personCanChange: 'each person can change it',
    adjustableShort: 'Cada pessoa pode alterar',
    notAdjustableShort: 'Não pode ser alterado',
    policyHint:
      'Sempre: não pode ser desligado. Ligado ou desligado por padrão: pode ser alterado em Configurações pessoais › Notificações. O plugin que registra cada tipo declara sua política de canais.',
    senderSelects:
      'O remetente escolhe os canais e envia direto aos configurados',
  },
  channelTypes: {
    'in-app': 'In-app messages',
    email: 'Email',
    'web-push': 'Browser push',
    sms: 'SMS',
    im: 'Group chat',
  },
  deliveries: {
    filters: 'Filter deliveries',
    outcome: 'Result',
    all: 'All',
    outcomes: {
      failed: 'Failed',
      retrying: 'Retrying',
      unknown: 'Result unknown',
      pending: 'Pending',
      accepted: 'Accepted',
    },
    channel: 'Channel',
    kind: 'Notification kind',
    time: 'Time',
    ranges: {
      '24h': 'Last 24 hours',
      '7d': 'Last 7 days',
      '30d': 'Last 30 days',
      all: 'All time',
    },
    search: 'Destinatário, ID da notificação ou da origem (exato)',
    columns: {
      time: 'Time',
      notification: 'Notification',
      channel: 'Channel',
      recipient: 'Recipient',
      result: 'Result',
      attempts: 'Tentativas',
    },
    directSend: 'Direct send',
    empty: 'No deliveries match these filters.',
    details: 'Delivery details',
    source: 'Source',
    idempotencyKey: 'Idempotency key',
    nextRun: 'Next attempt',
    lastError: 'Last error',
    unknownHint:
      'The provider did not confirm the result. It may have been delivered; retrying could send it twice.',
    attempts: 'Attempts',
    attempt: 'Attempt {{sequence}}',
    noAttempts: 'No attempts yet.',
    audits: 'Retry audit',
    retry: 'Retry',
    retryHint: 'Only failed deliveries can be retried.',
    retryTitle: 'Retry delivery',
    retryDescription:
      'Sends this delivery again on {{channel}}. The reason is kept in the retry audit.',
    reason: 'Reason',
    retryFailed: 'The delivery could not be retried.',
    allChannels: 'Todos os canais',
    allKinds: 'Todos os tipos',
    clearFilters: 'Limpar filtros',
    clearSearch: 'Limpar busca',
    copied: 'Copiado.',
    copy: 'Copiar {{value}}',
    deliveryId: 'ID do envio',
    notificationId: 'ID da notificação',
    emptyHint: 'Os envios aparecem aqui quando notificações são enviadas.',
    emptyTitle: 'Ainda não há envios',
    noResults: 'Nenhum envio corresponde a estes filtros.',
    reasonPlaceholder: 'Por exemplo: senha SMTP atualizada',
    recipientLabel: 'para',
    retried: 'O envio foi enviado novamente.',
    total: '{{count}} no total',
  },
  preferences: {
    title: 'Notificações',
    description:
      'Choose where you receive each kind of notification. Changes are saved automatically.',
    methods: {
      title: 'Como você recebe notificações',
      inApp: 'Ativado',
      inAppDetail: 'Sino da barra superior e caixa de entrada',
      noEmail: 'Sem endereço de e-mail',
      emailDetail: 'E-mail da conta',
    },
    tableTitle: 'Preferências de notificação',
    tableDescription: 'Cada chave é salva separadamente, sem afetar as outras.',
    notification: 'Notification',
    required: 'Always sent',
    requiredHint:
      'Os canais bloqueados como “Sempre enviado” são definidos pela política da notificação e não podem ser desativados.',
    notSent: 'Não enviado por este canal',
    empty: 'There are no notifications you can choose for yet.',
    emptyHint:
      'Aparecem aqui as notificações dos plugins instalados cujo canal você pode escolher. Notificações cujo canal é escolhido pelo remetente, como convites, não são listadas.',
    saveFailed: 'Your choice could not be saved.',
    errors: {
      unauthorized:
        'Sua sessão expirou. Entre novamente para ver suas configurações de notificação.',
      forbidden:
        'Você não tem permissão para ver suas configurações de notificação.',
      notFound:
        'Este aplicativo não oferece configurações pessoais de notificação.',
      network:
        'Não foi possível acessar o servidor. Verifique sua conexão e tente novamente.',
      failed:
        'Não foi possível carregar suas configurações de notificação. Tente novamente.',
    },
  },
  dataTable: {
    firstPage: 'Primeira página',
    lastPage: 'Última página',
    nextPage: 'Próxima página',
    previousPage: 'Página anterior',
    pageOf: 'Página {{page}} de {{pageCount}}',
    rowsPerPage: 'Linhas por página',
    selectedCount: '{{selected}} de {{total}} linha(s) selecionada(s).',
  },
  configForms: {
    section: {
      title: 'Canais de notificação',
      description:
        'Os canais por onde as notificações saem; a caixa de entrada do app é integrada',
      channels: 'Canais de notificação',
    },
    builtIn: {
      title: 'Canais integrados',
      description:
        'Sempre disponíveis. Não podem ser alterados nem removidos aqui.',
      protected: 'Integrado e protegido',
      plugin: 'Fornecido por um plugin e configurado na seção dele',
      view: 'Ver',
    },
    variants: {
      email: {
        title: 'E-mail',
        description: 'Envia por um remetente de e-mail do sistema',
        hint: 'Escolha um remetente em Remetentes de e-mail do sistema (mailers). Os remetentes são adicionados e alterados naquela seção; este canal só faz referência a um.',
      },
      smtp: {
        title: 'SMTP',
        description: 'Um servidor SMTP próprio',
        hint: 'Para um canal com servidor SMTP próprio. Quando várias funções enviam e-mail, prefira um canal de e-mail com remetente compartilhado.',
      },
      resend: {
        title: 'Resend',
        description: 'A API de e-mail da Resend',
        hint: 'Crie uma chave de API no painel da Resend e verifique o domínio do endereço do remetente.',
      },
      sms: {
        title: 'SMS',
        description: 'SMS da Alibaba Cloud ou da Tencent Cloud',
        hint: 'Escolha o serviço e preencha as credenciais em aliyun ou tencent. Cada tipo de notificação precisa de um modelo aprovado: defina templates.<kind>.templateId e templates.<kind>.params.<name> para os parâmetros.',
      },
      'feishu-webhook': {
        title: 'Webhook do Feishu',
        description: 'Um bot de grupo do Feishu',
        hint: 'Adicione um bot personalizado ao grupo do Feishu e cole a URL do webhook. Defina o segredo de assinatura se a verificação estiver ativa.',
      },
      'dingtalk-webhook': {
        title: 'Webhook do DingTalk',
        description: 'Um robô de grupo do DingTalk',
        hint: 'Adicione um robô personalizado ao grupo do DingTalk e cole a URL do webhook. Defina o segredo de assinatura se o robô assinar.',
      },
      'wecom-webhook': {
        title: 'Webhook do WeCom',
        description: 'Um robô de grupo do WeCom',
        hint: 'Adicione um robô de grupo no WeCom e cole a URL do webhook, que começa com https://qyapi.weixin.qq.com/.',
      },
    },
    fields: {
      enabled: {
        title: 'Ativado',
        description: 'As notificações são enviadas por este canal.',
      },
      mailer: {
        title: 'Remetente de e-mail',
        description:
          'A entrada de remetentes de e-mail do sistema que este canal usa.',
      },
      from: {
        title: 'De',
        description: 'Por exemplo, NocoBase <noreply@example.com>.',
      },
      replyTo: {
        title: 'Responder para',
      },
      host: {
        title: 'Host SMTP',
      },
      port: {
        title: 'Porta SMTP',
      },
      secure: {
        title: 'TLS direto',
        description:
          'Conecta com TLS desde o início, normalmente na porta 465.',
      },
      authUser: {
        title: 'Usuário',
      },
      authPass: {
        title: 'Senha',
        description:
          'Guardada criptografada. Ao editar, deixe vazio para manter a atual.',
      },
      apiKey: {
        title: 'Chave de API',
        description:
          'Guardada criptografada. Ao editar, deixe vazio para manter a atual.',
      },
      service: {
        title: 'Serviço de SMS',
        description:
          'aliyun ou tencent; preencha as credenciais correspondentes.',
      },
      signName: {
        title: 'Assinatura',
        description: 'A assinatura de SMS aprovada.',
      },
      templateId: {
        title: 'ID do modelo',
        description: 'O modelo aprovado para este tipo de notificação.',
      },
      templateParam: {
        title: 'Parâmetro do modelo',
        description:
          'Preenche um parâmetro do modelo com um valor da notificação.',
      },
      aliyunAccessKeyId: {
        title: 'AccessKey ID da Alibaba Cloud',
      },
      aliyunAccessKeySecret: {
        title: 'Segredo do AccessKey da Alibaba Cloud',
      },
      aliyunEndpoint: {
        title: 'Endpoint da Alibaba Cloud',
      },
      aliyunRegionId: {
        title: 'Região da Alibaba Cloud',
      },
      tencentSecretId: {
        title: 'SecretId da Tencent Cloud',
      },
      tencentSecretKey: {
        title: 'SecretKey da Tencent Cloud',
      },
      tencentSdkAppId: {
        title: 'SdkAppId de SMS',
        description: 'O ID do aplicativo de SMS no console da Tencent Cloud.',
      },
      tencentEndpoint: {
        title: 'Endpoint da Tencent Cloud',
      },
      tencentRegion: {
        title: 'Região da Tencent Cloud',
      },
      webhookUrl: {
        title: 'URL do webhook',
        description: 'Guardada criptografada, pois contém o token do bot.',
      },
      secret: {
        title: 'Segredo de assinatura',
        description: 'Só quando o bot verifica assinaturas.',
      },
    },
  },
};

export default ptBR;
