import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ptBR: LocaleResource<typeof enUS> = {
  providerDescription:
    'Esta página usa um provedor fornecido pelo mesmo plugin cliente.',
  loadError: 'Não é possível carregar a rota do servidor.',
  clientExample: 'Exemplo de rota do cliente',
  title: 'Exemplo de rotas',
  pageDescription:
    'Ele foi carregado lentamente e lê uma resposta da rota do servidor do mesmo plugin.',
  loading: 'Carregando dados do servidor…',
  retry: 'Tentar a solicitação novamente',
  plugin: 'Plug-in',
  scope: 'Escopo',
  message: 'Mensagem',
  settingsTitle: 'Configurações do exemplo de rotas',
  settingsDescription:
    'Declarado pelo plugin de exemplo de rotas com defineSystemSettingsRoutes().',
  settingsBody:
    'Esta página de configurações vem de um plugin. Ela é declarada com defineSystemSettingsRoutes(), entra na categoria Sistema e fica em /settings.',
  workspaceTitle: 'Central de solicitações',
  workspaceSections: 'Seções da central de solicitações',
  workspaceGroup: 'Solicitações',
  workspaceInbox: 'Caixa de entrada',
  workspaceMine: 'Minhas',
  workspaceDone: 'Concluídas',
  workspaceListDescription:
    'Solicitações de exemplo desta caixa. Abra uma e a caixa continua selecionada na barra lateral.',
  workspaceRequest: 'Solicitação nº {{id}}',
  workspaceRequestTitle: 'Solicitação',
  workspaceRequestDescription:
    'Esta página de detalhes não tem item de menu próprio; ela mantém selecionada a caixa de onde foi aberta.',
  workspaceRequestMissing: 'Esta solicitação não existe.',
  workspaceNew: 'Nova solicitação',
  workspaceNewDescription:
    'A ação principal da barra lateral da central de solicitações abre esta página.',
};

export default ptBR;
