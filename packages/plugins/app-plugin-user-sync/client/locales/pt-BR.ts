import type { UserSyncClientLocale } from './en-US.js';

const ptBR: UserSyncClientLocale = {
  title: 'Sincronização de usuários',
  description: 'Sincronize usuários e departamentos de diretórios externos.',
  permission: {
    title: 'Sincronização de usuários',
    manage: 'Gerenciar a sincronização de usuários',
    manageDescription:
      'Pode criar e vincular contas e alterar todos os departamentos.',
  },
  sources: {
    add: 'Adicionar origem',
    list: 'Origens de sincronização',
    total: 'Total: {{count}}',
    columns: {
      name: 'Origem',
      type: 'Tipo de origem',
      mode: 'Modo de conexão',
      scope: 'Conteúdo',
      result: 'Resultado',
      lastRun: 'Última sincronização',
    },
    never: 'Nunca sincronizado',
    syncing: 'Sincronizando',
    writing:
      'Esta origem está sendo sincronizada. Tente novamente ao terminar.',
    moreOf: 'Ações de {{name}}',
    readOnly:
      'Este aplicativo não pode salvar configurações, então não é possível adicionar, editar ou excluir origens aqui.',
    readOnlyShort: 'Este aplicativo não pode salvar configurações.',
    emptyTitle: 'Ainda não há origens',
    emptyDescription:
      'Adicione uma origem para sincronizar seus usuários e departamentos.',
  },
  empty: {
    title: 'Nenhuma origem disponível',
    description:
      'Ative primeiro um plugin compatível com a sincronização de usuários, como o plugin LDAP.',
    plugins: 'Ir para plugins',
    docs: 'Ver documentação',
  },
  mode: {
    authenticator: 'Vincular método de acesso existente',
    authenticatorHint:
      'Usa as configurações de conexão da Autenticação. Os usuários sincronizados podem entrar com este método.',
    standalone: 'Independente',
    standaloneHint:
      'Usa configurações de conexão próprias. Só sincroniza usuários e departamentos, sem método de acesso.',
    recommended: 'Recomendado',
    linkedTo: 'Método de acesso - {{name}}',
  },
  scope: {
    both: 'Usuários e departamentos',
    users: 'Somente usuários',
    departments: 'Somente departamentos',
  },
  result: {
    success: 'Concluída',
    partial: 'Parcialmente concluída',
    failed: 'Falhou',
  },
  problem: {
    of: 'Problemas de {{name}}',
    pluginDisabled: 'O plugin desta origem não está ativado',
    authenticatorMissing: 'O método de acesso foi removido',
    parentMissing:
      'O departamento superior foi excluído. Escolha outro nas configurações.',
    departmentPluginOff:
      'O plugin de departamentos não está ativado. Você pode desligar "Sincronizar departamentos" nas configurações.',
    departmentPluginOffOnly: 'O plugin de departamentos não está ativado',
  },
  form: {
    addTitle: 'Adicionar origem de sincronização',
    editTitle: 'Editar origem de sincronização',
    connection: 'Origem e conexão',
    scope: 'Escopo',
    name: 'Nome da origem',
    type: 'Tipo de origem',
    typeFixed: 'O tipo de origem não pode ser alterado depois de adicionada.',
    mode: 'Modo de conexão',
    authenticator: 'Método de acesso',
    choose: 'Escolha',
    chooseAuthenticator: 'Escolha um método de acesso',
    disabledOption: '{{label}} (desativado)',
    manageAuthenticator: 'Gerenciar conexão em Autenticação',
    goToAuth: 'Ir para Autenticação',
    noAuthenticator:
      'Nenhum método de acesso disponível. Adicione um em Autenticação e volte aqui.',
    identityLocked:
      'Dados já foram gravados, então isto não pode ser alterado.',
    secretKept: 'Já definido. Deixe vazio para manter.',
    secretDefault:
      'O método de acesso tem um valor que não pode ser exibido. Digite-o aqui.',
    onePerLine: 'Um por linha.',
    connectionFormFailed: 'Não foi possível carregar o formulário de conexão.',
    users: 'Sincronizar usuários',
    linkByUsername: 'Vincular por nome de usuário',
    linkByUsernameHint:
      'Vincula contas existentes automaticamente quando o nome de usuário e o nome coincidem; caso contrário, você confirma antes de sincronizar.',
    linkByEmail: 'Vincular por e-mail',
    linkByEmailHint:
      'Vincula contas existentes automaticamente quando o e-mail e o nome coincidem; caso contrário, você confirma antes de sincronizar.',
    createAccounts: 'Criar contas para novos usuários',
    createAccountsHint:
      'Quando desligado, só as contas existentes são atualizadas.',
    createAccountsLocked:
      'Fica ligado enquanto as duas formas de vínculo estiverem desligadas.',
    departments: 'Sincronizar departamentos',
    departmentsUnavailable:
      'Não é possível sincronizar departamentos porque o plugin de departamentos não está ativado.',
    parent: 'Departamento superior',
    parentHint:
      'Sem departamento superior, os departamentos sincronizados ficam no nível mais alto.',
    createDepartment: 'Criar um departamento',
    createDepartmentHint:
      'Quando ligado, a primeira sincronização cria este departamento sob o superior e coloca nele os departamentos da origem.',
    createDepartmentNeedsParent: 'Escolha primeiro um departamento superior.',
    departmentName: 'Nome do departamento',
    save: 'Salvar',
    saving: 'Salvando',
    saved: '"{{name}}" salva',
    added: '"{{name}}" adicionada',
    loadFailed: 'Não foi possível carregar as configurações.',
    pluginDisabled:
      'O plugin desta origem não está ativado, então as configurações não podem ser vistas nem alteradas. Elas voltam a valer quando ele for ativado.',
  },
  test: {
    action: 'Testar conexão',
    running: 'Testando',
    succeeded: 'Conexão bem-sucedida',
  },
  parent: {
    title: 'Escolha um departamento superior',
    choose: 'Escolha um departamento superior',
    clear: 'Limpar o departamento superior',
    missing: 'Departamento excluído',
    search: 'Pesquisar departamentos',
    noMatch: 'Nenhum departamento encontrado',
    empty: 'Ainda não há departamentos',
    failed: 'Não foi possível carregar os departamentos.',
    expand: 'Expandir {{name}}',
    collapse: 'Recolher {{name}}',
    syncedBySource: 'É sincronizado por esta origem e não pode ser o superior.',
  },
  validation: {
    required: 'Preencha "{{label}}".',
    nothingToSync:
      'Ligue "Sincronizar usuários" ou "Sincronizar departamentos".',
  },
  delete: {
    title: 'Excluir "{{name}}"?',
    description:
      'Só as configurações e os vínculos são excluídos. Usuários, departamentos e histórico são mantidos.',
    done: '"{{name}}" excluída',
  },
  errors: {
    failed: 'Algo deu errado. Tente novamente.',
    denied:
      'Você não tem permissão para gerenciar a sincronização de usuários.',
    invalid:
      'Algumas configurações não são válidas. Verifique-as e tente novamente.',
  },
  actions: {
    close: 'Fechar',
    done: 'Concluir',
  },
  common: {
    actions: 'Ações',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    delete: 'Excluir',
    discard: 'Descartar',
    discardConfirm: 'Descartar as alterações não salvas?',
    discardHint: 'As alterações não salvas serão perdidas.',
    edit: 'Editar',
    loading: 'Carregando',
    refresh: 'Atualizar',
    view: 'Ver',
  },
  dataTable: {
    filters: 'Filtros',
    filtersApplied: 'Filtros ({{count}})',
    firstPage: 'Ir para a primeira página',
    hideColumn: 'Ocultar',
    lastPage: 'Ir para a última página',
    nextPage: 'Ir para a próxima página',
    pageOf: 'Página {{page}} de {{pageCount}}',
    previousPage: 'Ir para a página anterior',
    rowsPerPage: 'Linhas por página',
    selectPage: 'Selecionar tudo nesta página',
    selectedCount: '{{selected}} de {{total}} linha(s) selecionada(s).',
    sort: 'Ordenar',
    sortAscending: 'Cresc.',
    sortBy: 'Ordenar por',
    sortDefault: 'Ordem padrão',
    sortDescending: 'Decr.',
  },
  listFeedback: {
    clear: 'Limpar filtros',
    forbidden: 'Acesso negado',
    unauthenticated: 'Sessão expirada',
    listChanged: 'A lista mudou. Tente novamente.',
    loading: 'Carregando',
    refreshFailed: 'Falha ao atualizar; exibindo os dados anteriores',
    retry: 'Tentar novamente',
    retrying: 'Tentando novamente…',
    signIn: 'Entrar',
  },
  pendingFeedback: {
    longWait:
      'Está demorando mais que o normal. Você pode continuar aguardando.',
    working: 'Processando…',
  },
  routeOverlay: {
    close: 'Fechar',
  },
  status: {
    loading: 'Carregando',
    refreshing: 'Atualizando',
  },
};

export default ptBR;
