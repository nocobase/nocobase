import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ptBR: LocaleResource<typeof enUS> = {
  templates: {
    add: 'Adicionar modelo de notificação',
    addTitle: 'Adicionar um modelo de notificação',
    addHint:
      'Modelos de notificação são adicionados no código, pelo plugin dono do evento de negócio. Entregue este prompt a um agente de desenvolvimento para adicionar um.',
    agentPrompt:
      'Adicione um modelo de notificação a esta aplicação NocoBase. Leia primeiro a Skill {{skill}}, principalmente {{reference}}.\n\nNo service provider de servidor do plugin dono do evento de negócio, resolva {{service}} de {{module}} em {{boot}} e chame {{register}} com: um id estável como {{id}}; contributor (o nome do pacote) e contributorLabel; category, name, trigger, recipients e businessRule; languagePolicy; variables com suas descrições; políticas de canal como {{policies}}; {{defaults}} com o título e o corpo em cada idioma; e um sample sintético. Guarde o callback de liberação que {{register}} retorna e chame-o em {{shutdown}}.\n\nEscreva todo texto voltado a administradores como {{text}}, com o texto em inglês como defaultValue, e adicione as chaves aos arquivos de idioma do cliente do plugin para cada idioma que ele inclui.\n\nEnvie a partir do código de negócio por {{service}}: {{send}}, derivando idempotencyKey do evento de negócio para que um evento repetido envie só uma vez. Para um link ou código de uso único, declare {{directOnly}} e envie com {{sendDirect}}, para que nunca entre no registro de envios.\n\nAdicione um teste ao lado dos testes de servidor existentes do plugin que registre o modelo e notifique com ele, rode lint, typecheck e test do plugin e então liste os arquivos alterados e onde o modelo aparece: Configurações do sistema › Notificações › Modelos de notificação.',
    messageTitle: 'Título',
    messageBody: 'Corpo',
    save: 'Salvar',
    invalidTemplate: 'Modelo inválido ou variável desconhecida.',
    directOnly: 'Somente envio direto',
    directOnlyHint:
      'Enviado apenas de forma síncrona e direta, nunca registrado no registro de envios.',
    conflictTitle: 'Outra pessoa alterou este texto',
    conflictHint:
      'Nada foi salvo. Copie as alterações que quiser manter e depois carregue o texto mais recente.',
    loadLatest: 'Descartar minhas alterações e carregar a versão mais recente',
    title: 'Modelos de notificação',
    filters: 'Filtrar modelos',
    search: 'Pesquisar modelos de notificação',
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
    templateId: 'ID do modelo de notificação',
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
    empty: 'Ainda não há modelos de notificação',
    noResults: 'Nenhum modelo corresponde a estes filtros',
    allCategories: 'Todas as categorias',
    allChannels: 'Todos os canais',
    builtIn: 'Usando o texto padrão',
    customized: 'Usando texto personalizado',
    discard: 'Descartar alterações',
    discardOnClose: 'Ao fechar, as alterações no texto serão perdidas.',
    discardOnChannel:
      'Ao trocar de canal, as alterações não salvas serão perdidas.',
    discardOnLanguage:
      'Ao trocar de idioma, as alterações não salvas serão perdidas.',
    discardTitle: 'Descartar alterações não salvas?',
    editForbidden:
      'É preciso ter permissão de gerenciamento para alterar este texto.',
    insertVariable: 'Inserir variável',
    keepEditing: 'Continuar editando',
    kind: 'Modelo de notificação',
    noChannel: 'Nenhum canal configurado. Adicione ou ative um na aba Canais.',
    notEditable:
      'O texto deste modelo vem do código do plugin e não pode ser alterado aqui.',
    restore: 'Restaurar texto padrão',
    restoreDescription:
      'O título e o corpo personalizados em {{language}} são removidos e o texto padrão volta a valer.',
    restoreTitle: 'Restaurar o texto padrão?',
    restored: 'Texto padrão restaurado',
    saveFailed: 'Não foi possível salvar o texto.',
    saved: 'Texto salvo',
    text: 'Texto',
    unknownVariables:
      'Variáveis desconhecidas {{variables}}. Corrija antes de salvar.',
    unsaved: 'Alterações não salvas',
    emptyHint:
      'Os modelos aparecem aqui quando um plugin os registra no código.',
  },
  logs: {
    deliveryOperations: 'Operações de envio',
    recipeDescription:
      'Acompanhe cada envio a um canal e cada tentativa do provedor.',
    redacted:
      'O corpo das mensagens, os destinatários e os tokens internos de bloqueio ficam ocultos.',
    providerAttempts: 'Tentativas do provedor',
    eyebrow: 'Notificações',
    title: 'Registros de notificação',
    description:
      'Acompanhe o envio das notificações e cada tentativa do provedor. O corpo das mensagens, os destinatários e os tokens internos de bloqueio ficam ocultos.',
    refreshing: 'Atualizando…',
    refresh: 'Atualizar',
    deliveriesShown: 'Envios exibidos',
    needAttention: 'Requerem atenção',
    unavailable: 'Registros indisponíveis',
    recent: 'Notificações recentes',
    loading: 'Carregando o histórico de envios…',
    emptyTitle: 'Ainda não há envios',
    emptyDescription:
      'Os envios aparecerão aqui quando notificações forem enviadas.',
    expand: 'Expandir notificação',
    collapse: 'Recolher notificação',
    noDeliveries: 'Nenhum envio registrado',
    noAttempts: 'Nenhuma tentativa registrada',
    columns: {
      source: 'Origem',
      notificationId: 'ID da notificação',
      status: 'Status',
      deliveries: 'Envios',
      created: 'Criação',
      channel: 'Canal',
      provider: 'Provedor',
      attempts: 'Tentativas',
      updated: 'Atualização',
    },
  },
  status: {
    pending: 'pendente',
    processing: 'processando',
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
    requestFailed: 'Não foi possível concluir a solicitação de notificação.',
    inAppRecipientNotFound:
      'O destinatário da mensagem no aplicativo não existe.',
  },
  common: {
    close: 'Fechar',
    done: 'Concluir',
    cancel: 'Cancelar',
  },
  nav: {
    notifications: 'Notificações',
    notificationsDescription:
      'Canais, modelos de notificação, configurações de execução e registro de envios.',
    preferencesDescription: 'Escolha como receber cada tipo de notificação.',
  },
  authorization: {
    section: 'Mensagens',
    title: 'Notificações',
    read: 'Ver',
    manage: 'Gerenciar',
    configure: 'Configurar',
  },
  settings: {
    title: 'Notificações',
    tabs: {
      channels: 'Canais',
      kinds: 'Modelos de notificação',
      deliveries: 'Registro de envios',
      runtime: 'Configurações de execução',
    },
    loading: 'Carregando…',
    retryLoad: 'Tentar novamente',
    errors: {
      unauthorized: 'Sua sessão expirou. Entre novamente para continuar.',
      network:
        'Não foi possível acessar o servidor. Verifique sua conexão e tente novamente.',
      forbidden:
        'Você não tem permissão para ver as configurações de notificações.',
      notFound: 'Este item não existe mais.',
      failed:
        'Não foi possível carregar. Verifique sua conexão e tente novamente.',
    },
    refresh: 'Atualizar',
    form: {
      discardTitle: 'Descartar as alterações não salvas?',
      discardDescription:
        'Suas alterações não foram salvas. Se continuar, elas serão perdidas.',
      keepEditing: 'Continuar editando',
      discard: 'Descartar alterações',
      save: 'Salvar',
      unsaved: 'Alterações não salvas',
      choose: 'Escolher…',
      useDefault: 'Padrão',
      keepSecret: 'Inalterado',
      notSet: 'Não definido',
      generate: 'Gerar',
      advanced: 'Avançado',
      setByEnvironment: 'Definido pela variável de ambiente {{name}}',
      source: {
        config: 'Definido em config.yml',
        store: 'Salvo nesta página',
        default: 'Valor padrão',
        code: 'Definido pelo código da aplicação',
      },
      channelSource: {
        environment:
          'Seu serviço de envio é definido por variáveis de ambiente.',
        config: 'Este canal é definido em config.yml.',
        store: 'Este canal foi adicionado nesta página.',
        code: 'Este canal é definido pelo código da aplicação.',
      },
      errors: {
        required: 'Obrigatório.',
        range: 'Informe um valor de {{min}} a {{max}}.',
        whole: 'Informe um número inteiro.',
        rateLimit:
          'Informe ao menos 1 solicitação e um intervalo de 1 a 86400 segundos, em números inteiros.',
        name: 'Comece com uma letra e use apenas letras, dígitos, - ou _; nenhum outro canal pode ter esse nome.',
        invalid: 'Verifique este valor.',
        userNeedsPassword: 'Informe também a senha ao informar o usuário.',
        passwordNeedsUser: 'Informe também o usuário ao informar a senha.',
      },
    },
    change: {
      restart: 'Entra em vigor após reiniciar a aplicação.',
      shadowed:
        'Ainda não está em uso: a variável de ambiente {{name}} continua definindo o valor.',
      overridden:
        'Ainda não está em uso: a implantação continua definindo o valor.',
    },
    runtime: {
      requests: 'solicitações',
      requestsPer_one: 'vez a cada',
      requestsPer_many: 'vezes a cada',
      requestsPer_other: 'vezes a cada',
      window: 'intervalo',
      seconds_one: 'segundo',
      seconds_many: 'segundos',
      seconds_other: 'segundos',
      saved: 'Configurações de execução salvas',
      saveFailed: 'Não foi possível salvar as configurações.',
      readonly: {
        unavailable:
          'A configuração desta aplicação não pode ser alterada aqui.',
        storeDisabled:
          'Salvar configurações aqui está desativado para esta aplicação. Altere-as no config.yml e reinicie.',
        permission: 'Você pode ver estas configurações, mas não alterá-las.',
      },
      generated:
        'Uma nova chave foi preenchida. Depois de salvar, cada navegador precisa ativar o push novamente.',
      locked: 'Bloqueado pela implantação.',
      attempts_one: 'tentativa',
      attempts_many: 'tentativas',
      attempts_other: 'tentativas',
    },
  },
  channels: {
    guideTitle: 'Como adicionar ou alterar um canal',
    promptTitle: 'Prompt para um agente de desenvolvimento',
    copied: 'Prompt copiado',
    manualCopy:
      'Não foi possível copiar. Selecione o texto e copie manualmente.',
    agentPrompt:
      'Configure o canal de notificação “{{type}}” nesta aplicação NocoBase. Primeiro confirme que o plugin que o fornece está registrado e então defina {{fields}} pela configuração da aplicação. Mapeie os segredos explicitamente do ambiente de implantação e mantenha credenciais fora do repositório. Depois liste os arquivos alterados e as variáveis de ambiente necessárias, e explique como reiniciar, como testar e quem recebe a mensagem de teste.',
    retryPrompt:
      'Revise notification.retry no config.yml. Defina maxAttempts (incluindo a tentativa inicial) e intervalMs com os valores solicitados. Explique quantas novas tentativas resultam disso e como aplicar a configuração.',
    failureSummary_one: '{{count}} envio falhou nas últimas 24 horas.',
    failureSummary_many: '{{count}} envios falharam nas últimas 24 horas.',
    failureSummary_other: '{{count}} envios falharam nas últimas 24 horas.',
    guideTypes: {
      email: 'E-mail',
      'feishu-webhook': 'Bot de grupo do Feishu',
      'dingtalk-webhook': 'Bot de grupo do DingTalk',
      'wecom-webhook': 'Bot de grupo do WeCom',
      'web-push': 'Push do navegador',
      sms: 'SMS',
      retry: 'Novas tentativas',
    },
    title: 'Canais',
    failing:
      'Envios com falha por {{channel}} nas últimas 24 horas: {{count}}.',
    showFailures: 'Ver envios com falha',
    empty:
      'Nenhum canal configurado. Adicione um em notification.channels no config.yml.',
    columns: {
      name: 'Nome',
      type: 'Tipo',
      contributor: 'Fornecido por',
      last24h: 'Envios, últimas 24 horas',
      status: 'Status',
      actions: 'Ações',
    },
    failedCount: 'Com falha: {{count}}',
    acceptedCount: 'Aceitos: {{count}}',
    test: 'Testar',
    howTo: 'Guia de configuração de canais',
    howToHint:
      'Adicione um canal em notification.channels no config.yml e reinicie a aplicação. Só aparecem os tipos de canal dos plugins instalados; mantenha segredos em variáveis de ambiente.',
    testTitle: 'Testar {{channel}}',
    testToYou:
      'Envia uma notificação de teste somente para você, na sua conta ou nos seus dispositivos. Ela aparece no registro de envios.',
    testToGroup:
      'Envia uma mensagem de teste ao grupo ou endereço configurado neste canal. Ela aparece no registro de envios.',
    testSend: 'Enviar teste',
    testSent:
      'Teste aceito, registro {{id}}. As contagens das últimas 24 horas foram atualizadas.',
    testFailed: 'Não foi possível enviar o teste.',
    attention: 'Requer atenção',
    builtinBadge: 'Integrado',
    config: {
      enabled: 'Ativado',
      howToChange: 'Como alterar',
      name: 'Nome do canal',
      set: 'Definido',
      type: 'Tipo',
      unset: 'Não definido',
    },
    copy: 'Copiar',
    emptyHint:
      'Canais de e-mail, robô de grupo, SMS e push do navegador aparecem aqui depois de adicionados.',
    emptyTitle: 'Ainda não há canais',
    pendingCount: 'Aguardando ou tentando novamente: {{count}}',
    showDelivery: 'Ver detalhes do envio',
    testPending:
      'O teste ainda está sendo enviado. O resultado aparecerá nos detalhes do envio.',
    testRetrying:
      'A primeira tentativa falhou. O envio será repetido automaticamente.',
    showDeliveries: 'Ver registro de envios',
    testDisabled: 'O canal está desativado.',
    testSending: 'Enviando…',
    testToEmail:
      'Envia um e-mail de teste apenas para o endereço da sua conta. Ele aparece no registro de envios.',
    testToInbox:
      'Envia uma mensagem de teste para a sua própria caixa de entrada no aplicativo. Ela aparece no registro de envios.',
    testToPhone:
      'Envia um SMS de teste apenas para o seu número verificado. Ele aparece no registro de envios.',
    testUnsupported: 'Este tipo de canal não pode enviar um teste.',
    yamlCopied: 'Exemplo de configuração copiado',
    yamlTitle: 'Exemplo de config.yml',
    add: 'Adicionar canal',
    filters: 'Filtrar canais',
    search: 'Pesquisar canais',
    allTypes: 'Todos os tipos',
    allStatuses: 'Todos os status',
    health: {
      normal: 'Normal',
      attention: 'Requer atenção',
      disabled: 'Desativado',
    },
    total: '{{count}} no total',
    noMatches: 'Nenhum canal corresponde a estes filtros',
    actionsFor: 'Ações de {{name}}',
    edit: 'Editar',
    view: 'Ver',
    delete: 'Excluir',
    deleted: '{{name}} excluído',
    deleteFailed: 'Não foi possível excluir o canal.',
    deleteTitle: 'Excluir {{name}}?',
    restore: 'Restaurar os valores do config.yml',
    restoreTitle: 'Restaurar {{name}} para os valores do config.yml?',
    restoreDescription:
      'O que foi salvo nesta página é removido e os valores do config.yml passam a valer na hora.',
    restored: '{{name}} restaurado para os valores do config.yml',
    restoreFailed: 'Não foi possível restaurar os valores.',
    deleteBlocked:
      '“{{entry}}” ainda é usado por {{users}}. Mude-os para outro serviço de envio antes de excluir este canal.',
    deleteDescription:
      'As notificações deixam de ser enviadas por este canal imediatamente. O registro de envios é mantido.',
    form: {
      usedBy: 'Também usado por: {{users}}',
      addTitle: 'Adicionar canal',
      editTitle: 'Editar canal',
      viewTitle: 'Detalhes do canal',
      saved: '{{name}} salvo',
      saveFailed: 'Não foi possível salvar o canal.',
      readonly: {
        builtin: 'A caixa de entrada integrada não precisa de configuração.',
        config: 'Este canal é definido no config.yml, então é alterado lá.',
        code: 'Este canal é definido pelo código da aplicação.',
        permission: 'Você pode ver este canal, mas não alterá-lo.',
        storeDisabled:
          'Salvar configurações aqui está desativado para esta aplicação. Altere este canal no config.yml e reinicie.',
        locked:
          'A implantação bloqueia este canal, então ele não pode ser alterado aqui.',
      },
    },
  },
  kinds: {
    policies: {
      sender: 'Selecionado pelo remetente',
      required: 'Sempre',
      on: 'Ativado por padrão',
      off: 'Desativado por padrão',
    },
    adjustable: 'Cada pessoa pode alterar: {{channels}}',
    notAdjustable: 'As pessoas não podem alterar',
    sentDirectly: 'Enviado diretamente aos canais configurados',
    sentLast7Days: 'Envios em 7 dias: {{count}}',
    policyTitle: 'Política de canais',
    personCanChange: 'cada pessoa pode alterar',
    adjustableShort: 'Cada pessoa pode alterar',
    notAdjustableShort: 'Não pode ser alterado',
    senderSelects:
      'O remetente escolhe os canais e envia direto aos configurados',
  },
  channelTypes: {
    'in-app': 'Mensagens no aplicativo',
    email: 'E-mail',
    'web-push': 'Push do navegador',
    sms: 'SMS',
    im: 'Chat em grupo',
  },
  deliveries: {
    filters: 'Filtrar envios',
    outcome: 'Resultado',
    all: 'Todos',
    outcomes: {
      failed: 'Falhou',
      retrying: 'Tentando novamente',
      unknown: 'Resultado desconhecido',
      pending: 'Pendente',
      accepted: 'Aceito',
      skipped: 'Ignorado',
    },
    skipped: {
      search: 'ID da notificação, nome ou ID da origem (exato)',
      reasonsColumn: 'Motivos',
      back: 'Voltar aos detalhes do envio',
      deliveriesColumn: 'Envios',
      view: 'Ver destinatários ignorados',
      title: 'Destinatários ignorados',
      hint: 'Pessoas para quem esta notificação não foi enviada e o motivo.',
      empty: 'Ninguém foi ignorado nesta notificação.',
      limited: 'Mostrando os primeiros {{shown}} de {{total}}.',
      emptyTitle: 'Nenhuma notificação ignorada',
      noResults: 'Nenhuma notificação ignorada corresponde a estes filtros',
      nobody:
        'Ninguém recebeu esta notificação: todos os destinatários foram ignorados.',
      reasons: {
        preference: 'Desativado pelo destinatário',
        no_channel: 'Nenhum canal disponível',
        no_recipient: 'Sem endereço no canal',
      },
      reasonHints: {
        preference:
          'A pessoa desativou este canal nas configurações de notificação dela.',
        no_channel:
          'Nenhum canal deste tipo está configurado e ativado. Adicione ou ative um na aba Canais.',
        no_recipient:
          'A conta da pessoa não tem endereço nem dispositivo para este canal.',
      },
    },
    channel: 'Canal',
    kind: 'Modelo de notificação',
    time: 'Data',
    ranges: {
      '24h': 'Últimas 24 horas',
      '7d': 'Últimos 7 dias',
      '30d': 'Últimos 30 dias',
      all: 'Qualquer data',
    },
    search: 'Destinatário, ID da notificação, nome ou ID da origem (exato)',
    columns: {
      time: 'Data',
      notification: 'Notificação',
      channel: 'Canal',
      recipient: 'Destinatário',
      result: 'Resultado',
      attempts: 'Tentativas',
    },
    directSend: 'Envio direto',
    empty: 'Nenhum envio corresponde a estes filtros',
    details: 'Detalhes do envio',
    source: 'Origem',
    idempotencyKey: 'Chave de idempotência',
    nextRun: 'Próxima tentativa',
    lastError: 'Último erro',
    howToFix: 'Como corrigir',
    unknownHint:
      'O provedor não confirmou o resultado. A notificação pode ter sido entregue; tentar novamente pode enviá-la duas vezes.',
    attempts: 'Tentativas',
    attempt: 'Tentativa {{sequence}}',
    noAttempts: 'Ainda não há tentativas',
    audits: 'Registro de novas tentativas',
    retry: 'Tentar novamente',
    retryHint: 'Somente envios com falha podem ser repetidos.',
    retryTitle: 'Repetir envio',
    retryDescription:
      'Repete este envio por {{channel}}. O motivo fica guardado no registro de novas tentativas.',
    reason: 'Motivo',
    retryFailed: 'Não foi possível repetir o envio.',
    allChannels: 'Todos os canais',
    allKinds: 'Todos os modelos de notificação',
    clearFilters: 'Limpar filtros',
    clearSearch: 'Limpar pesquisa',
    copied: 'Copiado',
    copy: 'Copiar {{value}}',
    deliveryId: 'ID do envio',
    notificationId: 'ID da notificação',
    emptyHint: 'Os envios aparecem aqui quando notificações são enviadas.',
    emptyTitle: 'Ainda não há envios',
    noResults: 'Nenhum envio corresponde a estes filtros',
    reasonPlaceholder: 'Por exemplo: senha SMTP atualizada',
    recipientLabel: 'para',
    retried: 'Nova tentativa iniciada',
    total: '{{count}} no total',
    errors: {
      authentication: 'Falha na autenticação',
      channel: 'Canal indisponível',
      configuration: 'Configuração do canal inválida',
      content: 'O conteúdo da mensagem foi recusado',
      interrupted:
        'O processamento foi interrompido; o resultado do provedor é desconhecido',
      network: 'Erro de rede',
      provider: 'Provedor indisponível',
      providerTimeout: 'Tempo esgotado; o resultado do provedor é desconhecido',
      rateLimit: 'Limite de envios do provedor atingido',
      recipient: 'O destinatário foi recusado',
      storage: 'Erro de armazenamento',
      timeout: 'O tempo da solicitação esgotou',
      unknown: 'Falha no envio',
    },
    emptyInRange: 'Nenhum envio neste período',
    emptyInRangeHint: 'Escolha um período maior para ver envios anteriores.',
  },
  preferences: {
    title: 'Notificações',
    description:
      'Escolha onde receber cada tipo de notificação. As alterações são salvas automaticamente.',
    methods: {
      title: 'Como você recebe notificações',
      inApp: 'Ativado',
      inAppDetail: 'Sino da barra superior e caixa de entrada',
      noEmail: 'Sem endereço de e-mail',
      emailDetail: 'E-mail da conta',
    },
    tableTitle: 'Preferências de notificação',
    tableDescription: 'Cada chave é salva separadamente, sem afetar as outras.',
    notification: 'Notificação',
    required: 'Sempre enviado',
    requiredHint:
      'Os canais bloqueados como “Sempre enviado” são definidos pela política da notificação e não podem ser desativados.',
    notSent: 'Não enviado por este canal',
    empty: 'Ainda não há notificações que você possa configurar',
    emptyHint:
      'Aparecem aqui as notificações dos plugins instalados cujo canal você pode escolher. Notificações cujo canal é escolhido pelo remetente, como convites, não são listadas.',
    saveFailed: 'Não foi possível salvar sua escolha.',
    errors: {
      unauthorized:
        'Sua sessão expirou. Entre novamente para ver suas configurações de notificação.',
      forbidden:
        'Você não tem permissão para ver suas configurações de notificação.',
      notFound:
        'Esta aplicação não oferece configurações pessoais de notificação.',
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
    selectedCount: 'Linhas selecionadas: {{selected}} de {{total}}',
  },
};

export default ptBR;
