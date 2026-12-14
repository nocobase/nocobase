import type { ConfigClientResource } from './en-US.js';

const ptBR: ConfigClientResource = {
  access: {
    section: 'Sistema',
    settings: { application: 'Configuração do aplicativo' },
    actions: { read: 'Visualizar', update: 'Alterar' },
  },
  common: { close: 'Fechar', loading: 'Carregando' },
  workspace: {
    toolbar: 'Pesquisar e filtrar configurações',
    entryDiscard:
      'O que você inseriu neste formulário não foi salvo e será perdido.',
    summary:
      'Gerencie as configurações de execução, veja a origem de cada valor e mantenha as instâncias sincronizadas.',
    help: 'Como os valores se combinam',
    toggle: 'Mostrar ou ocultar a lista de seções',
    title: 'Seções',
    description:
      'Escolha uma seção de configuração para ver suas configurações.',
    categories: 'Categorias',
    collapseAll: 'Recolher tudo',
    expandAll: 'Expandir tudo',
    status: 'Filtrar por estado',
    clearSearch: 'Limpar pesquisa',
    results:
      'Seções com correspondências: {{count}}. Escolha uma à esquerda para rolar até ela; os filtros permanecem.',
    copy: 'Copiar comando',
    copied: 'Comando copiado',
    copyFailed: 'Não foi possível copiar o comando',
    inherited: 'Não definido · usa {{value}}',
    notSet: 'Não definido',
    changesOpen: 'Ver alterações',
    changesTitle: 'Alterações não salvas',
    jump: 'Ir para a configuração',
    undo: 'Desfazer esta alteração',
    leaveTitle: 'Descartar alterações não salvas?',
    leaveDescription:
      'As alterações de configurações ainda não salvas serão perdidas.',
    stay: 'Continuar editando',
    discard: 'Descartar e sair',
    entriesNote:
      'As entradas são verificadas e salvas em seu próprio diálogo, separadas da barra de salvamento.',
    sync: 'Sincronização',
    heartbeat: 'Pulsação',
    nodesTitle: 'Instâncias',
    nodesDescription:
      'A revisão do armazenamento que cada instância executa, o que aguarda reinício e as impressões das camadas de arquivo e de ambiente.',
    readWrite: 'Editável online',
    readOnly: 'Somente leitura',
    pendingBadge: 'Aguarda reinício',
    unsavedBadge: 'Alterações não salvas: {{count}}',
    hitsBadge: 'Correspondências: {{count}}',
  },
  nav: {
    title: 'Configuração do aplicativo',
    description:
      'Configurações em tempo de execução, a origem de cada valor e a sincronização de instâncias',
  },
  page: {
    title: 'Configuração do aplicativo',
    precedence:
      'Os valores são combinados nesta ordem: variáveis de ambiente > alterações online (store) > arquivo de configuração (config.yml) > padrões internos. Segredos nunca são exibidos.',
    storeBadge: '{{store}} · rev #{{revision}}',
    noStoreBadge: 'store: none',
    refreshFailed:
      'Não foi possível atualizar. A configuração exibida foi carregada antes.',
    refresh: 'Atualizar',
    loadFailed: 'Não foi possível carregar a configuração.',
    retry: 'Tentar novamente',
    tabs: { items: 'Configurações', nodes: 'Sincronização de instâncias' },
    single: 'única',
    pending: {
      title_one:
        '{{count}} configuração foi salva e entra em vigor após uma reinicialização',
      title_other:
        '{{count}} configurações foram salvas e entram em vigor após uma reinicialização',
      title_many:
        '{{count}} configurações foram salvas e entram em vigor após uma reinicialização',
      all: ' (incluindo configurações que exigem reiniciar todas as instâncias)',
      paths: 'Aguardando: {{paths}}',
      showOnly: 'Mostrar somente estas',
      restart: 'Reiniciar para aplicar',
    },
    noStore: {
      title:
        'Somente leitura: o armazenamento de configuração em tempo de execução está desativado',
      description:
        'Para alterar configurações aqui e manter as instâncias sincronizadas, defina config.store.type: database no config.yml ou APP_CONFIG_STORE=database.',
    },
    readOnly: {
      title: 'Você pode visualizar a configuração, mas não alterá-la',
      description:
        'Alterar configurações e reiniciar instâncias exige a permissão “Configuração do aplicativo · Alterar”.',
    },
    storeErrors: 'Alguns valores armazenados não puderam ser usados: {{paths}}',
  },
  filters: {
    search: 'Pesquisar por nome, caminho, descrição ou variável de ambiente…',
    clear: 'Limpar',
    all: 'Todas',
    editable: 'Editáveis',
    customized: 'Personalizadas',
    pendingRestart: 'Aguardando reinicialização',
    lockedByEnv: 'Ambiente',
    empty: 'Nenhuma configuração corresponde a estes filtros.',
    reset: 'Redefinir filtros',
  },
  item: {
    source: {
      store: 'Alterado online',
      deployment: '{{name}}',
      defaults: 'Padrão',
      runtime: 'Tempo de execução',
      env: 'Ambiente',
    },
    pendingRestart: 'Aguardando reinicialização',
    needsRestart: 'Requer reinicialização',
    needsRestartAll: 'Requer reiniciar todas as instâncias',
    encrypted: 'Criptografado',
    unsaved: 'Não salvo',
    on: 'Ligado',
    off: 'Desligado',
    empty: '(vazio)',
    secretPlaceholder:
      'Armazenado criptografado · deixe em branco para manter, digite para substituir',
    arrayPlaceholder: 'Array JSON, como ["a", "b"]',
    invalidArray: 'Informe um array JSON.',
    undo: 'Desfazer',
    reset: 'Restaurar padrão',
    clearSecret: 'Limpar',
    willReset: 'Será restaurado para {{value}}',
    builtIn: 'padrão interno',
    running: 'Em execução',
    afterRestart: 'após reiniciar',
    shadowed: 'O valor armazenado {{value}} é substituído por {{variable}}',
    defaultValue: 'Padrão: {{value}} ({{source}})',
    shadowedRunning: 'Em uso: {{value}} de {{variable}}',
    stale: {
      title: 'Esta alteração não pode mais ser salva:',
      missing: 'a configuração não está mais na lista.',
      action: 'a configuração não aceita mais esta alteração.',
      secret: 'mudou se a configuração é secreta.',
      type: 'o tipo da configuração mudou.',
      permission: 'você não pode mais alterar configurações.',
      undo: 'Desfazer alteração inválida',
    },
    secretNote: 'Armazenado criptografado e nunca exibido',
    details: 'Origem e CLI',
    hideDetails: 'Ocultar',
    readonly: {
      bootstrap: 'Carregado na inicialização',
      shadowedByEnv: 'Definido por uma variável de ambiente',
      shadowedByEnvNamed: 'Definido por {{variable}}',
      locked: 'Bloqueado pela implantação',
      noPermission: 'Somente visualização',
      storeDisabled: 'Armazenamento desativado',
      notWritable: 'Não pode ser alterado online',
      variantKey: 'Seleciona uma variante',
      unknownPath: 'Não pode ser alterado online',
      default: 'Somente leitura',
    },
    provenance: {
      path: 'Caminho',
      apply: 'Entra em vigor',
      base: 'Valor sem o armazenamento',
      variable: 'Variável de ambiente',
      none: 'Nenhuma',
      cli: 'Comando CLI equivalente',
      applyValues: {
        live: 'live (aplica imediatamente)',
        restart: 'restart (após esta instância reiniciar)',
        'restart-all': 'restart-all (após todas as instâncias reiniciarem)',
      },
    },
  },
  draft: {
    count_one: '{{count}} alteração não salva',
    count_other: '{{count}} alterações não salvas',
    count_many: '{{count}} alterações não salvas',
    note: 'As alterações são verificadas com uma simulação antes de serem salvas juntas.',
    stale:
      'Desfaça as alterações em configurações que não são mais oferecidas como antes: {{paths}}',
    discard: 'Descartar',
    discardStale: 'Desfazer alterações inválidas',
    review: 'Verificar e salvar ({{count}})',
    checking: 'Verificando…',
  },
  save: {
    title: 'Revisar as alterações',
    description:
      'Com base na revisão #{{revision}} do armazenamento; {{count}} alteração(ões) será(ão) salva(s).',
    effect: {
      now: 'Tudo entra em vigor imediatamente; não é preciso reiniciar.',
      restart:
        'Algumas alterações entram em vigor após as instâncias reiniciarem.',
      restartAll:
        'Algumas alterações só entram em vigor após todas as instâncias reiniciarem.',
      shadowed:
        'Uma variável de ambiente substitui algumas alterações, então o valor em execução permanece.',
    },
    verdict: {
      now: 'Imediatamente',
      restart: 'Após reiniciar',
      restartAll: 'Após todas as instâncias reiniciarem',
      shadowed: 'Substituído pelo ambiente',
    },
    set: 'Alterar',
    unset: 'Restaurar',
    secretChanged: 'novo segredo',
    audit:
      'O log de auditoria registra os caminhos, a revisão e quem salvou, nunca os valores secretos.',
    stale:
      'As alterações ou a revisão do armazenamento mudaram após a verificação. Verifique novamente antes de salvar.',
    blocked:
      'Algumas alterações não podem mais ser salvas como estão. Volte e desfaça primeiro as alterações inválidas.',
    recheck: 'Verificar novamente',
    back: 'Voltar à edição',
    confirm: 'Salvar',
    saving: 'Salvando…',
    savedNow: 'Revisão #{{revision}} salva; as alterações estão em vigor.',
    savedRestart:
      'Revisão #{{revision}} salva; algumas alterações entram em vigor após uma reinicialização.',
    savedShadowed:
      'Revisão #{{revision}} salva; uma variável de ambiente mantém o valor em execução.',
    unchanged: 'Nada foi alterado.',
    conflict:
      'Outra pessoa salvou a configuração primeiro (agora na revisão #{{revision}}). Atualize para ver as alterações dela; suas alterações não salvas são mantidas.',
    conflictRefresh: 'Atualizar',
    invalid: 'As alterações foram recusadas:',
    failed: 'Não foi possível salvar as alterações.',
  },
  restart: {
    title: 'Reiniciar instâncias para aplicar as configurações pendentes',
    description:
      'Solicita à implantação que reinicie as instâncias do aplicativo.',
    remote:
      'O valor após a reinicialização é conhecido apenas pelas outras instâncias.',
    allWarning:
      'Esta reinicialização aplica uma configuração que exige reiniciar todas as instâncias, então todas serão reiniciadas.',
    nothing: 'Nenhuma configuração está aguardando reinicialização.',
    scope: 'Quais instâncias',
    scopes: {
      auto: 'Automático (recomendado)',
      autoDescription:
        'Todas as instâncias de uma vez quando uma configuração exige; caso contrário, uma por vez.',
      rolling: 'Uma por vez (gradual)',
      rollingDescription:
        'Reinicia as instâncias uma após a outra para manter o aplicativo disponível.',
      all: 'Todas de uma vez',
      allDescription:
        'Reinicia todas as instâncias juntas, para configurações que todas devem compartilhar.',
    },
    cancel: 'Cancelar',
    confirm: 'Reiniciar',
    restarting: 'Solicitando…',
    requested: 'Reinicialização solicitada ({{scope}}).',
    unavailable:
      'Esta implantação não pode reiniciar instâncias a partir daqui.',
    unavailableHint:
      'Reinicie manualmente cada instância do aplicativo, por exemplo pelo seu gerenciador de processos.',
    notNeeded: 'Nenhuma configuração está aguardando reinicialização.',
    failed: 'Não foi possível solicitar a reinicialização.',
  },
  nodes: {
    online: 'Instâncias online',
    applied: 'No armazenamento mais recente',
    pending: 'Aguardando reinicialização',
    notifier: 'Notificador',
    shared: 'compartilhado',
    local: 'somente este processo',
    unknown: 'desconhecido',
    restart: 'Reiniciar instâncias pendentes',
    unavailableTitle: 'Sem status de sincronização de instâncias neste modo',
    unavailable:
      'O status das instâncias requer um armazenamento de configuração que rastreie instâncias, como APP_CONFIG_STORE=database. Cada configuração aqui é resolvida a partir do config.yml e do ambiente desta instância.',
    loadFailed: 'Não foi possível carregar o status das instâncias.',
    warnings: {
      localNotifier:
        'As instâncias não são notificadas das alterações imediatamente',
      diverged:
        'As instâncias estão sendo executadas com configurações de implantação diferentes',
      deploymentDiverged:
        'Algumas instâncias leem um config.yml ou uma camada de implantação diferente. Verifique os arquivos com que cada instância é implantada.',
      envDiverged:
        'Algumas instâncias estão sendo executadas com variáveis de ambiente diferentes. Verifique o ambiente de cada instância.',
    },
    columns: {
      node: 'Instância',
      state: 'Estado de sincronização',
      revision: 'Revisão do armazenamento',
      pending: 'Aguardando reinicialização',
      layers: 'Implantação / ambiente',
      times: 'Última sincronização / heartbeat',
    },
    state: {
      synced: 'Sincronizada',
      lagging: 'Atrasada',
      pending: 'Aguardando reinicialização',
      error_one: 'Erro de carregamento',
      error_zero: 'Erros de carregamento ({{count}})',
      error_other: 'Erros de carregamento ({{count}})',
      error_many: 'Erros de carregamento ({{count}})',
      offline: 'Offline',
    },
    none: 'Nenhuma',
  },
  categories: {
    app: 'Aplicativo e aparência',
    business: 'Negócio e integrações',
    security: 'Contas e segurança',
    runtime: 'API e cluster',
    extensions: 'Extensões',
    bootstrap: 'Infraestrutura de inicialização',
  },
  sections: {
    client: {
      title: 'Interface e aparência',
      description:
        'Marca, logotipos, esquema de cores, tema e layout da navegação',
    },
    app: {
      title: 'Aplicativo',
      description: 'Origem pública, caminho base e identidade do aplicativo',
    },
    i18n: {
      title: 'Idiomas',
      description: 'Idioma padrão da interface para novos visitantes',
    },
    spa: {
      title: 'Aplicativo de página única',
      description: 'De onde o aplicativo do navegador é servido',
    },
    mail: {
      title: 'Caixas de correio',
      description:
        'Provedores de e-mail para caixas pessoais e de equipe, e sincronização',
    },
    drive: {
      title: 'Armazenamento de arquivos',
      description: 'Discos de armazenamento e disco padrão para envios',
    },
    mailers: {
      title: 'Remetentes do sistema',
      description:
        'Remetentes de redefinição de senha, convites e outros e-mails do sistema',
    },
    notification: {
      title: 'Canais de notificação',
      description:
        'Canais de e-mail, SMS e webhook pelos quais as notificações são enviadas',
    },
    agents: {
      title: 'Agentes de IA',
      description: 'Execuções, conversas e executores de agentes',
    },
    push: {
      title: 'Push do navegador',
      description: 'Contato e chaves das notificações push do navegador',
    },
    auth: {
      title: 'Autenticação',
      description: 'Métodos de login, cadastro e redefinição de senha',
    },
    session: {
      title: 'Sessões',
      description: 'Armazenamentos, duração e cookies de sessão',
    },
    users: {
      title: 'Usuários',
      description: 'O primeiro administrador e os padrões de usuário',
    },
    authorization: {
      title: 'Autorização',
      description: 'Padrões de papéis e controle de acesso',
    },
    sso: {
      title: 'Login único',
      description: 'O provedor de identidade dos aplicativos conectados',
    },
    platform: {
      title: 'Login da plataforma',
      description: 'Login pelo aplicativo principal',
    },
    api: {
      title: 'API e limites',
      description: 'Tamanho do corpo, tempos limite e limites de /api',
    },
    logging: {
      title: 'Logs',
      description: 'Nível de log, arquivos e saída do console',
    },
    audit: {
      title: 'Log de auditoria',
      description: 'Quais eventos são registrados',
    },
    jobs: {
      title: 'Tarefas em segundo plano',
      description: 'Backends de tarefas e o padrão',
    },
    caching: { title: 'Cache', description: 'Provedores de cache e o padrão' },
    concurrency: {
      title: 'Bloqueios',
      description: 'Backends de bloqueio; o padrão pode ser trocado online',
    },
    queue: { title: 'Filas', description: 'Backends de filas e o padrão' },
    messageBroker: {
      title: 'Intermediário de mensagens',
      description: 'Backends pelos quais as instâncias trocam mensagens',
    },
    scheduler: {
      title: 'Agendador',
      description: 'Tarefas agendadas e seu backend de tarefas',
    },
    realtime: {
      title: 'Tempo real',
      description: 'Conexões em tempo real com o navegador',
    },
    backup: {
      title: 'Backup',
      description: 'Armazenamento, conexões e ferramentas de backup',
    },
    database: {
      title: 'Banco de dados',
      description: 'Conexões de banco de dados, carregadas na inicialização',
    },
    server: {
      title: 'Servidor',
      description: 'Host, porta e saída de inicialização',
    },
    secrets: {
      title: 'Chaves de segredos',
      description: 'Chaves mestras dos valores criptografados',
    },
    config: {
      title: 'Armazenamento de configuração',
      description:
        'Onde as alterações online são salvas e como as instâncias sincronizam',
    },
    snowflake: {
      title: 'Geração de IDs',
      description: 'Worker e época do Snowflake',
    },
  },
  entryGroups: {
    mailProviders: 'Provedores de e-mail',
    notificationChannels: 'Canais',
    driveDisks: 'Discos',
    sessionStores: 'Armazenamentos de sessão',
    concurrencyBackends: 'Backends de bloqueio',
    jobsBackends: 'Backends de tarefas',
    queueBackends: 'Backends de filas',
    messageBrokerBackends: 'Backends do intermediário',
    cachingProviders: 'Provedores de cache',
    databaseConnections: 'Conexões',
  },
  variants: { email: 'E-mail', sms: 'SMS', fs: 'Disco local' },
  sectionNav: {
    label: 'Seções de configuração',
    all: 'Todas as seções',
    sections: 'Seções: {{count}}',
    select: 'Seção',
    unsaved: 'Alterações não salvas',
    status: {
      editable: 'Tem configurações que você pode alterar',
      pending: 'Aguardando reinício',
      readOnly: 'Somente leitura',
    },
  },
  clientPanel: {
    shorthand:
      'O config.yml define {{path}} como um único valor; veja-o na lista abaixo e altere-o no config.yml.',
    preview: {
      label: 'Pré-visualização ao vivo',
      unsaved: 'Inclui alterações não salvas',
      settings: 'Configurações do sistema',
      inHeader: 'Configurações',
    },
    brand: {
      title: 'Marca',
      appTitle: 'Título do aplicativo',
      favicon: 'Ícone da aba do navegador',
      imagePlaceholder: '/logo.svg ou https://…',
      watermark: 'Mostrar a marca d’água da marca',
      watermarkDescription:
        'Um gráfico suave da marca atrás do topo de cada página. Sem definição, aparece a menos que o aplicativo tenha logo próprio.',
      logos: {
        light: 'Logo (modo claro)',
        dark: 'Logo (modo escuro)',
        mark: 'Símbolo do logo (modo claro)',
        markDark: 'Símbolo do logo (modo escuro)',
      },
    },
    appearance: {
      title: 'Esquema de cores e tema',
      scheme: 'Esquema de cores',
      schemes: {
        system: {
          title: 'Seguir o sistema',
          description: 'Claro ou escuro conforme o dispositivo',
        },
        light: {
          title: 'Claro',
          description: 'Páginas claras e de alto contraste',
        },
        dark: {
          title: 'Escuro',
          description: 'Páginas escuras com menos brilho',
        },
      },
      theme: 'Tema',
      themes: {
        default: {
          title: 'Padrão',
          description: 'Espaçamento padrão',
        },
        compact: {
          title: 'Compacto',
          description: 'Espaçamento mais denso, mais na tela',
        },
      },
    },
    layout: {
      title: 'Navegação e layout',
      sidebar: 'Estilo da barra lateral',
      sidebars: {
        sidebar: {
          title: 'Junto à borda',
          description: 'A barra lateral clássica ao lado da página',
        },
        floating: {
          title: 'Flutuante',
          description: 'Um cartão flutuante com cantos arredondados',
        },
        inset: {
          title: 'Embutida',
          description:
            'A página como um cartão elevado ao lado da barra lateral',
        },
      },
      entry: 'Acesso às configurações do sistema',
      entries: {
        sidebar: {
          title: 'Barra lateral, canto inferior esquerdo',
          description: 'Abaixo da navegação da barra lateral',
        },
        header: {
          title: 'Cabeçalho, ao lado do avatar',
          description:
            'Um botão de configurações no cabeçalho, ao lado do avatar',
        },
        none: {
          title: 'Oculto',
          description: 'Abre só pelo endereço',
        },
      },
      footer: 'Rodapé da barra lateral',
      footerDescription:
        'Um título, subtítulo e link no fim da barra lateral; deixe o título vazio para o rodapé padrão.',
      footerTitle: 'Título',
      footerSubtitle: 'Subtítulo',
      footerHref: 'Link',
    },
    more: 'Mais configurações',
  },
  panel: {
    open: 'Abrir {{section}}',
    editable: 'Editável online',
    readOnly: 'Somente leitura',
    empty: 'Esta seção não tem configurações.',
  },
  entries: {
    count: 'Entradas: {{count}}',
    add: 'Adicionar',
    readOnly: 'Somente leitura',
    readOnlyFile: 'Somente leitura · config.yml',
    empty: 'Nenhuma entrada.',
    emptyWritable: 'Nenhuma entrada ainda. Adicione uma para usá-la.',
    noReferences:
      'Ainda não há {{group}}. Adicione uma na seção correspondente primeiro e depois escolha-a aqui.',
    currentDefault: 'Padrão atual',
    protected: 'Integrado, protegido',
    removing: 'Removido após reiniciar',
    removingNote:
      'Esta entrada foi removida do armazenamento e desaparece quando as instâncias reiniciarem.',
    view: 'Ver',
    edit: 'Editar',
    remove: 'Excluir',
    restore: 'Restaurar padrão',
    unknownVariant: 'Tipo desconhecido',
    missing: 'Esta entrada não está mais na lista.',
    locks: {
      unknownVariant: {
        title: 'Este tipo não pode ser editado aqui',
        description:
          'O tipo desta entrada vem de um plugin ou do config.yml, então aqui ela só pode ser vista.',
      },
      protected: {
        title: 'Integrado e protegido',
        description:
          'O aplicativo depende desta entrada, então ela não pode ser alterada ou excluída online.',
      },
      notWritable: {
        title: 'Gerenciado no config.yml',
        description:
          'Estas entradas pertencem à implantação. Altere-as no config.yml ou em variáveis de ambiente e reinicie.',
      },
      bootstrap: {
        title: 'Carregado na inicialização',
        description:
          'O aplicativo as lê antes do armazenamento de configuração. Altere-as no config.yml ou em variáveis de ambiente e reinicie.',
      },
      locked: {
        title: 'Bloqueado pela implantação',
        description:
          'A implantação bloqueia este grupo, então ele não pode ser alterado online.',
      },
      noPermission: {
        title: 'Somente visualização',
        description:
          'Alterar entradas requer a permissão “Configuração do aplicativo · Alterar”.',
      },
      storeDisabled: {
        title: 'O armazenamento de configuração está desligado',
        description:
          'Ative o armazenamento com config.store.type: database para alterar entradas online.',
      },
    },
    conflict:
      'Outra pessoa salvou a configuração antes. Feche esta janela, atualize e tente novamente.',
    removeTitle: 'Excluir {{name}}',
    restoreTitle: 'Restaurar {{name}} para o padrão',
    removeNote:
      'A entrada é excluída do armazenamento e desaparece quando as instâncias reiniciarem.',
    restoreNote:
      'As alterações online são removidas; após reiniciar, a entrada volta a usar o valor de {{source}}.',
    addTitle: 'Adicionar a {{group}}',
    editTitle: 'Editar {{name}}',
    writesTo: 'Salvo como uma entrada em {{path}} após um teste.',
    sealed: {
      title: 'As chaves de segredos não estão definidas',
      description:
        'Este tipo guarda segredos, que precisam de secrets.keys no config.yml (ou SECRETS_KEYS). Tipos e configurações sem um novo segredo ainda podem ser salvos.',
    },
    variant: 'Tipo',
    replaceNote: 'Mudar o tipo substitui a entrada inteira.',
    advanced: 'Opções avançadas ({{count}})',
    dryRunNote:
      'Verificado com um teste e salvo na revisão #{{revision}} do armazenamento.',
    save: 'Verificar e salvar',
    name: 'Nome',
    nameHint:
      'Letras, dígitos, - e _, começando com uma letra. O nome não pode ser alterado depois.',
    nameErrors: {
      required: 'Informe um nome.',
      pattern: 'Use letras, dígitos, - e _, começando com uma letra.',
      reserved: 'Este nome é reservado.',
      exists: 'Já existe uma entrada com este nome.',
    },
    errors: {
      required: 'Obrigatório.',
      number: 'Informe um número.',
      json: 'Informe um JSON válido.',
      sealed:
        'Não pode ser salvo até que as chaves de segredos sejam definidas.',
    },
    secretKeep: 'Armazenado criptografado · deixe em branco para manter',
    shadowed:
      'Em uso: o valor de {{variable}}. Ao salvar, o valor mostrado aqui é mantido.',
    mapPlaceholder: 'Objeto JSON, como {"name": {...}}',
  },
  catalog: {
    mailersDefault: {
      title: 'Remetente padrão',
      description:
        'O remetente usado pelos e-mails do sistema quando nenhum é indicado.',
    },
    driveDefault: {
      title: 'Disco padrão',
      description: 'O disco onde os novos envios são armazenados.',
    },
    publicOrigin: {
      title: 'Origem pública',
      description:
        'O endereço pelo qual os usuários acessam o aplicativo, usado em callbacks OAuth, convites e links compartilhados.',
    },
    defaultLocale: {
      title: 'Idioma padrão',
      description:
        'O idioma usado quando o navegador não tem uma preferência salva.',
    },
    appTitle: {
      title: 'Nome do aplicativo',
      description: 'Exibido na aba do navegador e na página de login.',
    },
    defaultColorScheme: {
      title: 'Esquema de cores padrão',
      description: 'Esquema de cores usado antes de o usuário escolher um.',
    },
    defaultTheme: {
      title: 'Tema padrão',
      description: 'Tema predefinido usado antes de o usuário escolher um.',
    },
    appLogoLight: {
      title: 'Logotipo (modo claro)',
      description:
        'Logotipo completo da barra lateral no modo claro: caminho a partir da raiz (/assets/...), URL HTTP(S) ou imagem embutida.',
    },
    appLogoDark: {
      title: 'Logotipo (modo escuro)',
      description:
        'Logotipo completo no modo escuro; usa o logotipo claro quando não definido.',
    },
    appLogoMark: {
      title: 'Marca do logotipo (modo claro)',
      description:
        'Marca quadrada para a barra lateral recolhida, página de login e links compartilhados.',
    },
    appLogoMarkDark: {
      title: 'Marca do logotipo (modo escuro)',
      description:
        'Marca quadrada no modo escuro; recorre à marca clara, logotipo escuro ou logotipo claro.',
    },
    appFavicon: {
      title: 'Ícone da aba do navegador',
      description:
        'Caminho a partir da raiz (/assets/...), URL HTTP(S) ou imagem embutida para o ícone da aba.',
    },
    appWatermark: {
      title: 'Marca d’água de fundo',
      description:
        'Exibe a geometria do NocoBase atrás do conteúdo; fica desativada por padrão ao definir um logotipo próprio.',
    },
    systemSettingsEntry: {
      title: 'Acesso às configurações do sistema',
      description:
        'De onde as configurações do sistema são abertas: a barra lateral, o cabeçalho ou nenhum lugar.',
    },
    personalSettingsOpenMode: {
      title: 'Modo de abertura das configurações pessoais',
      description:
        'Abrir as configurações pessoais pelo menu da conta como página ou caixa de diálogo.',
    },
    sidebarFooterTitle: {
      title: 'Título do rodapé da barra lateral',
      description:
        'Título personalizado exibido na parte inferior da barra lateral no lugar do slogan do NocoBase.',
    },
    sidebarFooterSubtitle: {
      title: 'Subtítulo do rodapé da barra lateral',
      description:
        'Linha secundária abaixo do título personalizado do rodapé; exige um título.',
    },
    sidebarFooterHref: {
      title: 'Link do rodapé da barra lateral',
      description:
        'URL HTTP(S) aberta a partir do título personalizado do rodapé; exige um título.',
    },
    settingsMenuStyle: {
      title: 'Estilo do menu de configurações',
      description: 'Como os menus de configurações agrupam suas categorias.',
    },
    sidebarVariant: {
      title: 'Estilo da barra lateral',
      description: 'Junto à borda, como cartão flutuante ou embutida.',
    },
    apiBodyLimit: {
      title: 'Limite do corpo da API',
      description: 'O maior corpo de requisição que uma rota /api aceita.',
    },
    apiTimeout: {
      title: 'Tempo limite da API',
      description:
        'Quanto tempo uma requisição sem streaming pode levar antes de responder 503.',
    },
    apiRateLimitMax: {
      title: 'Limite de taxa por cliente',
      description:
        'Requisições permitidas de um endereço de cliente em cada janela.',
    },
    loggingLevel: {
      title: 'Nível de log',
      description:
        'O nível mais baixo gravado nos logs; as alterações se aplicam sem reiniciar.',
    },
    loggingPretty: {
      title: 'Logs de console legíveis',
      description: 'Saída de terminal legível em vez de JSON.',
    },
    auditEnabled: {
      title: 'Log de auditoria',
      description: 'Se os eventos de auditoria são registrados.',
    },
    emailAndPassword: {
      title: 'Login com e-mail e senha',
      description:
        'Permite que os membros entrem com nome de usuário ou e-mail e uma senha.',
    },
    passwordReset: {
      title: 'Redefinição de senha por autoatendimento',
      description: 'Requer a origem pública e um remetente de e-mail.',
    },
    concurrencyDefault: {
      title: 'Backend de concorrência',
      description: 'O backend de bloqueio que o aplicativo usa por padrão.',
    },
    jobsDefault: {
      title: 'Backend de jobs',
      description:
        'Onde os jobs agendados e em segundo plano são executados; várias instâncias exigem redis.',
    },
    queueDefault: {
      title: 'Backend de fila',
      description: 'A fila que o trabalho em segundo plano usa por padrão.',
    },
    configPollInterval: {
      title: 'Intervalo de verificação da configuração (ms)',
      description:
        'Com que frequência cada instância verifica o armazenamento quando uma notificação não chega.',
    },
    serverPort: {
      title: 'Porta do servidor',
      description: 'A porta em que o servidor HTTP escuta.',
    },
    databaseDialect: {
      title: 'Dialeto do banco de dados principal',
      description: 'O tipo de banco de dados da conexão principal.',
    },
  },
};

export default ptBR;
