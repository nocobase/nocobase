import type { ConfigClientResource } from './en-US.js';

const ptBR: ConfigClientResource = {
  access: {
    section: 'Sistema',
    settings: { application: 'Configuração do aplicativo' },
    actions: { read: 'Visualizar', update: 'Alterar' },
  },
  common: { close: 'Fechar', loading: 'Carregando' },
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
  groups: {
    all: 'Todas as configurações',
    general: 'Básico e aparência',
    apiLogging: 'API e logs',
    authMessages: 'Contas e mensagens',
    cluster: 'Cluster e concorrência',
    other: 'Outros',
    bootstrap: 'Infraestrutura de inicialização',
    descriptions: {
      general: 'Endereço público, idioma padrão, marca e navegação',
      apiLogging: 'Limites de requisição, tempos limite e níveis de log',
      authMessages:
        'Métodos de login, sessões, remetentes e canais de notificação',
      cluster:
        'Backends de jobs, bloqueios e sincronização de configuração entre instâncias',
      other: 'Configurações de outros plugins, exibidas pelo caminho',
      bootstrap:
        'Carregadas na inicialização; altere-as no config.yml ou em variáveis de ambiente',
      bootstrapCollapsed:
        'Banco de dados, chaves, portas e outras configurações carregadas na inicialização; clique para exibir',
    },
    count_one: '{{count}} item',
    count_other: '{{count}} itens',
    count_many: '{{count}} itens',
    bootstrapReadOnly: 'Somente leitura',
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
  catalog: {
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
