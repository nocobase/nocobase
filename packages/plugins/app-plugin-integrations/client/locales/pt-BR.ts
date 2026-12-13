import type { IntegrationsResource } from './en-US.js';

const ptBR: IntegrationsResource = {
  navigation: {
    integrations: 'Integrações',
    integrationsDescription:
      'Third-party services the application connects to, and how each one is set up',
    connectIntegration: 'Connect an integration',
    integrationDetail: 'Integration',
  },
  page: {
    connectHint: 'Fill in its settings to connect it.',
    title: 'Integrations',
    description:
      'The third-party services this application connects to: whether each one works, how it is set up, and how to enable the ones not enabled yet.',
    loading: 'Loading integrations…',
    loadFailed: 'The integrations could not be loaded.',
    empty:
      'No integrations yet. Once a plugin that brings one, such as Mail, is installed in the application, it appears here.',
    otherGroup: 'Outras',
    purposeSeparator: ' · ',
    filter: 'Filter by purpose',
    filterAll: 'All',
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
    save: 'Save',
    remove: 'Delete',
    howToEnable: 'How to enable',
    addAnother: 'Add another',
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
    configured: 'Configured',
    notEnabled: 'Not enabled',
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
    saved: 'Saved.',
    savedConnected: 'Salva e conectada.',
    savedTestFailed: 'Salva, mas o teste de conexão falhou.',
    savedCapabilitiesMissing:
      'Salvo e conectado, mas faltam permissões para algumas funções.',
    saveBeforeTest: 'Há alterações não salvas. Salve para testá-las.',
    saveFailed: 'Não foi possível salvar a conexão.',
    enabledSaved: 'Ativada.',
    disabledSaved: 'Desativada.',
    enableFailed: 'Não foi possível ativar.',
    disableFailed: 'Não foi possível desativar.',
    forbidden: 'Você não tem permissão para alterar conexões.',
    invalidSettings: 'Algumas configurações não são válidas.',
    secretsNotConfigured:
      'O servidor não tem chaves secretas configuradas (SECRETS_KEYS), então as credenciais não podem ser salvas.',
    secretUnavailable:
      'As credenciais salvas não podem ser abertas com as chaves configuradas. Informe-as novamente.',
    name: 'Name',
    nameHint:
      'The key it is kept under in the configuration. It cannot be changed once saved: letters, digits, "_" and "-".',
    nameTaken: 'Another entry is already named "{{name}}".',
    nameInvalid:
      'Use letters, digits, "_" and "-", starting with a letter or digit.',
    environmentLocked:
      'Set by environment variables, which win over what is saved here: {{fields}}',
    notApplied:
      'This application does not apply what is saved here to its configuration yet: server/config.ts has to call attachIntegrationsConfig(config).',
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
    mail: 'Mail',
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
    tabFailures_many: '{{count}} falhas',
    pausedUntil: 'Pausada até',
    runs: 'Execuções',
    notFound: 'Esta conexão não existe mais.',
    unknownIntegration: 'This integration is not in the application.',
    entries: 'Entries',
    nothingSaved: 'Nothing is saved yet.',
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
    entryTitle: 'Delete {{name}}?',
    entryDescription:
      'Its settings and saved secrets are removed from the application configuration, and whatever uses it stops working. This cannot be undone.',
    entryDone: 'Deleted.',
    entryFailed: 'It could not be deleted.',
    title: 'Desconectar {{name}}?',
    description:
      'As credenciais salvas, as execuções e a caixa de webhooks são removidas, e a plataforma volta a aparecer como não conectada. Isso não pode ser desfeito.',
    done: 'Desconectado.',
    failed: 'Não foi possível desconectar.',
  },
  card: {
    entries: 'Connections',
    entriesCount_one: '{{count}}',
    entriesCount_other: '{{count}}',
    entriesCount_many: '{{count}}',
    connectionsCount_one: '{{count}} connection',
    connectionsCount_other: '{{count}} connections',
    connectionsCount_many: '{{count}} connections',
  },
  source: {
    page: 'Source: saved on this page',
    config: 'Source: configuration file',
    code: 'Source: application code',
    configReadOnly:
      "Written in the application's configuration file (config.yml), so it is read-only here. Change it in the file and restart the application.",
    codeReadOnly:
      "Declared in the application's code, so it is read-only here.",
  },
  disable: {
    title: 'Disable it?',
    confirm: 'Disable',
  },
  enable: {
    title: 'Enable {{title}}',
    description: 'Run in the application’s code directory:',
    promptDescription:
      "Enabling it takes code in the application. Hand this prompt to the development agent working in the application's code.",
    requires:
      '{{title}} depends on {{names}}, which is not enabled yet either; the command includes it.',
    development:
      'Local development: restart pnpm dev after running it, then refresh this page.',
    live: 'Live application: commit the change, run pnpm build --tar, and upgrade with the installer.',
    liveDeployed:
      'This application runs from a build: run it in the source project, build again and upgrade with the installer.',
    data: 'Its first start creates its tables. Disabling it later with plugin unregister keeps its data.',
    unknown:
      "This application was built before the build recorded which command-line plugins it registers, so how to enable this one can't be told here. Run pnpm build again and redeploy.",
    copy: 'Copy command',
    copied: 'Copied',
    copyFailed: 'Copying failed; select the command and copy it.',
    close: 'Got it',
  },
  prompt: {
    title: 'Prompt for the development agent',
    label: 'Prompt',
    copy: 'Copy prompt',
    copied: 'Prompt copied.',
    hint: 'Edit it if you like before copying it.',
  },
};

export default ptBR;
