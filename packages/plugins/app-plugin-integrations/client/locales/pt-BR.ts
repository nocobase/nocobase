import type { IntegrationsResource } from './en-US.js';

const ptBR: IntegrationsResource = {
  navigation: {
    integrations: 'Integrações',
    integrationsDescription:
      'Third-party services the application connects to, and how each one is set up',
    connections: 'Conexões',
    connectionsDescription:
      'Credenciais, estado e execuções de cada conexão com uma plataforma externa',
    connectionDetail: 'Conexão',
    connectIntegration: 'Conectar uma plataforma',
  },
  page: {
    connectHint: 'Preencha as credenciais para conectar esta plataforma.',
    title: 'Conexões',
    description:
      'Cada conexão com uma plataforma externa: se funciona, o último erro e o que executou.',
    loading: 'Carregando conexões…',
    loadFailed: 'Não foi possível carregar as conexões.',
    empty:
      'Ainda não há plataformas para conectar. Quando um plugin de plataforma, como Slack ou GitHub, for registrado na aplicação, ele aparecerá aqui.',
    otherGroup: 'Outras',
    purposeSeparator: ' · ',
    integrationMissing: 'Plugin da plataforma não registrado',
  },
  actions: {
    connect: 'Conectar',
    retry: 'Tentar novamente',
    testConnection: 'Testar conexão',
    runs: 'Execuções',
    delete: 'Desconectar',
    cancel: 'Cancelar',
    close: 'Fechar',
    manage: 'Gerenciar',
    view: 'Ver',
    saveConnection: 'Salvar conexão',
  },
  columns: {
    name: 'Nome',
    account: 'Conta',
    integration: 'Plataforma',
    state: 'Estado',
    lastError: 'Último erro',
    checkedAt: 'Última verificação',
    actions: 'Ações',
  },
  state: {
    notConnected: 'Não conectada',
    disabled: 'Desativada',
    ok: 'Conectada',
    error: 'Erro',
    off: 'Não verificada',
    unchecked: 'Não verificada',
    failures: '{{count}} falhas seguidas',
    pausedUntil: 'Pausada até {{time}}',
  },
  test: {
    succeeded: 'A conexão funciona.',
    failed: 'O teste de conexão falhou.',
    skipped: 'Outra execução está em andamento; tente novamente em instantes.',
    capabilitiesMissing:
      'Conectado, mas faltam permissões para algumas funções.',
  },
  form: {
    setupSteps: 'Etapas de configuração',
    integration: 'Plataforma',
    enabled: 'Ativada',
    noForm:
      'O plugin desta plataforma não adiciona um formulário de configurações aqui, então só é possível alterar se está ativada.',
    saved: 'Conexão salva.',
    savedConnected: 'Salva e conectada.',
    savedTestFailed: 'Salva, mas o teste de conexão falhou.',
    savedCapabilitiesMissing:
      'Salvo e conectado, mas faltam permissões para algumas funções.',
    saveBeforeTest: 'Há alterações não salvas. Salve para testá-las.',
    saveFailed: 'Não foi possível salvar a conexão.',
    forbidden: 'Você não tem permissão para alterar conexões.',
    invalidSettings: 'Algumas configurações não são válidas.',
    secretsNotConfigured:
      'O servidor não tem chaves secretas configuradas (SECRETS_KEYS), então as credenciais não podem ser salvas.',
    secretUnavailable:
      'As credenciais salvas não podem ser abertas com as chaves configuradas. Informe-as novamente.',
  },
  secret: {
    cleared: 'Será removido',
    keepPlaceholder: 'Salvo. Deixe vazio para manter.',
    clear: 'Limpar',
    undoClear: 'Manter',
    required: 'Obrigatório.',
    generate: 'Gerar',
    generated:
      'Copie-o para a plataforma antes de salvar: depois de salvo, ele não é mais exibido.',
  },
  runs: {
    title: 'Execuções de {{name}}',
    description:
      'As sincronizações e coletas mais recentes, guardadas por 30 dias.',
    loadFailed: 'Não foi possível carregar as execuções.',
    empty: 'Nada foi executado ainda.',
    total: '{{total}} execuções',
    pageOf: 'Página {{page}} de {{pageCount}}',
    previousPage: 'Página anterior',
    nextPage: 'Próxima página',
    kind: 'Tipo',
    state: 'Estado',
    startedAt: 'Início',
    detail: 'Resultado',
    states: {
      running: 'Em execução',
      succeeded: 'Concluída',
      failed: 'Falhou',
      skipped: 'Ignorada',
    },
    kinds: {
      test: 'Teste',
      sync: 'Sincronização',
      pull: 'Busca',
      templates: 'Modelos',
      gateway: 'Conexão persistente',
    },
    counts: {
      read: 'Vínculos lidos: {{value}}',
      lost: 'Vínculos perdidos: {{value}}, não são mais acompanhados',
      templates: 'Modelos: {{value}}',
    },
    countsSeparator: ', ',
  },
  purposes: {
    messaging: 'Conversa',
    issues: 'Issues',
    pullRequests: 'Pull requests',
    code: 'Código',
    notifications: 'Notificações',
  },
  capabilities: {
    title: 'Funções',
    ok: 'Permissões completas',
    missing: 'Permissões ausentes: {{permissions}}',
    missingUnnamed: 'Falta às credenciais uma permissão necessária.',
    unverified: 'Não foi possível verificar',
    none: 'Nada está ativado.',
    missingTag: 'Faltam permissões',
    separator: ', ',
  },
  detail: {
    signedInAs: '{{label}}: {{account}}',
    connection: 'Conexão',
    failures: 'Falhas seguidas',
    tabFailures_one: '{{count}} falha',
    tabFailures_other: '{{count}} falhas',
    pausedUntil: 'Pausada até',
    runs: 'Execuções',
    notFound: 'Esta conexão não existe mais.',
    unknownIntegration: 'Nenhum plugin está ativado para esta plataforma.',
  },
  copyField: {
    copy: 'Copiar',
    copied: 'Copiado.',
    open: 'Abrir',
  },
  webhook: {
    title: 'Webhook',
    addressLater: 'O endereço aparece depois que a conexão é salva.',
    description:
      'O endereço para onde a plataforma envia seus eventos. Cada evento assinado é guardado e processado alguns segundos depois, com novas tentativas.',
    loadFailed: 'Não foi possível carregar o webhook.',
    address: 'Endereço do webhook',
    lastReceivedAt: 'Último recebimento',
    never: 'Nunca',
    pending: 'Aguardando',
    failed: 'Com falha',
    lastError: 'Última falha',
  },
  delete: {
    title: 'Desconectar {{name}}?',
    description:
      'As credenciais salvas, as execuções e a caixa de webhooks são removidas, e a plataforma volta a aparecer como não conectada. Isso não pode ser desfeito.',
    done: 'Desconectado.',
    failed: 'Não foi possível desconectar.',
  },
};

export default ptBR;
