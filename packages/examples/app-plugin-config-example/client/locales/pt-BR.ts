import type { ConfigExampleResource } from './en-US.js';

const ptBR: ConfigExampleResource = {
  navigation: {
    title: 'Exemplo de configuração',
    description: 'Exemplo de configuração de servidor e cliente sem modelos',
  },
  access: {
    resourceTitle: 'Configuração de exemplo',
    resourceDescription:
      'Gerenciar limites de exemplo, segredo do servidor e provedores nomeados.',
    actions: {
      read: 'Ler configuração de exemplo',
      manage: 'Gerenciar configuração de exemplo',
    },
  },
  page: {
    title: 'Exemplo de configuração',
    subtitle:
      'Demonstra configuração de plugin sem modelos, atualizações ao vivo, segredos selados, provedores nomeados e hooks de cliente.',
    loading: 'Carregando configuração...',
    loadError: 'Não foi possível carregar as configurações.',
    refresh: 'Atualizar',
    storeBadge: 'Armazenamento: {{name}}',
    storeDisabledNotice:
      'O armazenamento de configuração em tempo de execução está desativado ({{name}}). Edite config.yml ou as variáveis de ambiente.',
    tabs: {
      basic: 'Configurações básicas',
      providers: 'Provedores nomeados',
    },
  },
  server: {
    title: 'Configuração do servidor',
    revision: 'Rev {{rev}}',
    timeoutLabel: 'Tempo limite da solicitação (ms)',
    restartRequired: 'Requer reinicialização',
    enabledLabel: 'Ativar recurso de exemplo',
    publicLive: 'Público, ao vivo',
    pageSizeLabel: 'Itens por página (1 a 100)',
    apiSecretLabel: 'Segredo da API',
    serverSecret: 'Segredo do servidor',
    apiSecretRedacted: '[redacted] Digite um novo segredo para rotacionar',
    apiSecretPlaceholder: 'Digite o segredo da API',
    reset: 'Redefinir',
    defaultProviderLabel: 'Provedor padrão',
    defaultProviderNone: 'Nenhum (em memória)',
    save: 'Salvar configurações',
    saving: 'Salvando...',
    sourceBadge: 'Origem: {{source}}',
  },
  client: {
    title: 'Configuração do cliente',
    customFormatter: 'Formatador personalizado',
    defaultFormatter: 'Formatador padrão',
    publicSection: 'Valores públicos do servidor',
    clientSection: 'Valores de configuração do cliente',
    queryLabel: 'Consulta de visualização',
    previewButton: 'Visualizar',
    running: 'Executando...',
    minLengthError: 'Digite pelo menos {{count}} caractere(s).',
    resultSummary:
      'Provedor: {{provider}}, encontrados {{total}}, exibidos {{shown}}',
  },
  providers: {
    title: 'Provedores nomeados',
    activeCount: 'Ativos: {{count}}',
    empty: 'Nenhum provedor configurado ainda.',
    secretBadge: 'Segredo definido',
    delete: 'Excluir',
    nameLabel: 'Nome do provedor',
    typeLabel: 'Tipo de provedor',
    prefixLabel: 'Prefixo da chave',
    endpointLabel: 'URL do endpoint',
    apiKeyLabel: 'Chave da API (opcional)',
    enabledLabel: 'Ativado',
    saveProvider: 'Salvar provedor',
  },
  toasts: {
    saved: 'Configurações salvas',
    savedDescription: 'Aplicado imediatamente ({{mode}}).',
    secretCleared: 'Segredo da API removido',
    invalidPageSize: 'Itens por página deve ser um inteiro entre 1 e 100.',
    missingProviderName: 'Informe primeiro o nome do provedor.',
    providerSaved: 'Provedor "{{name}}" salvo',
    providerDeleted: 'Provedor "{{name}}" excluído',
    saveFailed: 'Falha ao salvar as configurações.',
    clearFailed: 'Falha ao limpar o segredo.',
    providerSaveFailed: 'Falha ao salvar o provedor "{{name}}".',
    providerDeleteFailed: 'Falha ao excluir o provedor "{{name}}".',
    previewFailed: 'Falha ao executar a visualização.',
  },
};

export default ptBR;
