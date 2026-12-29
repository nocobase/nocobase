import type { UserSyncClientLocale } from './en-US.js';

const ptBR: UserSyncClientLocale = {
  title: 'Sincronização de usuários',
  description: 'Sincronize usuários e departamentos de diretórios externos.',
  tabs: {
    sources: 'Origens',
    records: 'Histórico',
  },
  permission: {
    title: 'Sincronização de usuários',
    manage: 'Gerenciar a sincronização de usuários',
    manageDescription:
      'Pode criar e vincular contas e alterar todos os departamentos.',
  },
  sources: {
    add: 'Adicionar origem',
    start: 'Iniciar sincronização',
    writingElsewhere:
      '"{{name}}" está sendo gravada. Você poderá iniciar quando terminar.',
    usersOff: 'Ative "Sincronizar usuários" nas configurações para iniciar.',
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
    identityChanged:
      'O atributo do ID externo foi alterado. Restaure-o ou adicione uma origem com um novo método de acesso.',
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
    saveOnly: 'Somente salvar',
    saveAndStart: 'Salvar e sincronizar',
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
  ignored: {
    title: 'Sempre ignorados',
    hint: 'São pulados sem perguntar em toda sincronização desta origem. Depois de restaurados, são revisados de novo na próxima.',
    setBy: 'Definido por',
    by: '{{name}}, {{time}}',
    restore: 'Restaurar',
    restoreOne: 'Restaurar "{{name}}"',
    restored: '"{{name}}" restaurado',
  },
  step: {
    label: 'Etapas da sincronização',
    of: 'Etapa {{step}} de {{total}}',
    completed: 'Concluída',
    read: 'Ler dados',
    users: 'Revisar usuários',
    usersNone: 'Revisar usuários (nenhum)',
    preview: 'Prévia das alterações',
    done: 'Concluído',
  },
  sync: {
    title: 'Sincronização atual',
    description:
      'Origem: {{name}} ({{type}}, {{scope}}). Nada muda até você confirmar.',
    descriptionConfirmed: 'Origem: {{name}} ({{type}}, {{scope}}).',
    blocked: 'Não é possível iniciar a sincronização',
    reading: 'Lendo "{{name}}"',
    readHint:
      'A próxima etapa abre sozinha. Sair desta página cancela a sincronização.',
    longRead: 'Há muitos dados. Mantenha esta página aberta.',
    disconnected: 'Não foi possível carregar o progresso. Tentando de novo.',
    readFailed: 'Não foi possível ler "{{name}}"',
    readFailedHint: 'Nada foi alterado.',
    readStopped: 'A leitura parou. Inicie a sincronização novamente.',
    openSettings: 'Abrir configurações da origem',
    backToList: 'Voltar à Sincronização de usuários',
    partialRead:
      'Alguns itens não puderam ser lidos, por isso os usuários ausentes não são verificados desta vez',
    partialItems: 'Não lidos: {{items}}',
    partialItemsMore: 'Não lidos: {{items}} e outros',
    next: 'Avançar',
    back: 'Voltar',
    confirm: 'Confirmar e gravar',
    confirmNoWrite: 'Confirmar',
    submitting: 'Enviando',
    configBusy:
      'Outras configurações estão sendo salvas. Clique em "Confirmar e gravar" novamente.',
    write: 'Gravar alterações',
    writeHint: 'Você pode sair desta página. A gravação continua.',
    writing: 'Gravando as alterações de "{{name}}"',
    cancel: 'Cancelar sincronização',
    continue: 'Continuar sincronização',
    cancelTitle: 'Cancelar esta sincronização?',
    cancelDescription: 'Nada foi alterado. Suas escolhas não serão mantidas.',
    cancelled: 'Sincronização cancelada. Nada foi alterado.',
    superseded:
      '{{name}} iniciou uma nova sincronização, por isso esta não é mais válida',
    supersededUnknown: 'Esta sincronização não é mais válida',
    sourceChanged:
      'A origem mudou, por isso esta sincronização não é mais válida',
    sourceDeleted:
      'A origem foi excluída, por isso esta sincronização não é mais válida',
    nothingChanged: 'Nada foi alterado. Inicie a sincronização novamente.',
    interruptedTitle: 'A gravação de "{{name}}" foi interrompida',
    interruptedDescription:
      'Usuários gravados: {{value}}. Eles são mantidos e não são criados duas vezes. Se necessário, inicie outra sincronização na lista de origens.',
    toastFinished: 'Sincronização de "{{name}}" concluída',
    toastErrors: 'Sincronização de "{{name}}" concluída com erros',
    viewDetails: 'Ver detalhes',
  },
  review: {
    description:
      'Usuários duplicados: {{value}}. Escolha o que fazer com cada um; por padrão, são ignorados desta vez.',
    bulkHint: '"Vincular em lote" só se aplica a contas com o mesmo e-mail.',
    namesHint:
      'Verifique os usuários com nomes diferentes antes de vincular em lote.',
    source: 'Dados da origem',
    existing: 'Dados existentes',
    reason: 'Motivo',
    action: 'Ação',
    noName: 'Sem nome na origem',
    noNameReason: 'A origem não tem um nome que confirme que é a mesma pessoa',
    nameDiffers: 'Os nomes são diferentes. Verifique se é a mesma pessoa.',
    shared: 'Vários usuários da origem correspondem a esta conta',
    disabled: 'Desativada',
    match: {
      username: 'Mesmo nome de usuário',
      email: 'Mesmo e-mail',
      both: 'Mesmo nome de usuário e e-mail',
      split:
        'O nome de usuário e o e-mail correspondem a duas contas diferentes',
    },
    blocked: {
      deleted: 'Uma conta excluída não pode ser vinculada',
      service: 'Uma conta de serviço não pode ser vinculada',
      unrestricted:
        'Uma conta de administrador do sistema não pode ser vinculada',
      linkedOther: 'Já vinculada a outro usuário desta origem',
    },
    filter: {
      label: 'Filtrar duplicados',
      all: 'Todos os duplicados',
      manual: 'Requer escolha manual',
      chosen: 'Ação escolhida',
    },
    linkInBulk: 'Vincular em lote',
    linkedInBulk: 'Usuários definidos para vincular: {{value}}',
    ignoreAll: 'Sempre ignorar todos',
    ignoredAll: 'Usuários definidos para sempre ignorar: {{value}}',
  },
  action: {
    of: 'Ação para "{{name}}"',
    link: 'Vincular a uma conta existente',
    linkBy: {
      username: 'Vincular por nome de usuário',
      email: 'Vincular por e-mail',
      both: 'Vincular por nome de usuário e e-mail',
    },
    linkTaken: 'Já escolhida para outro usuário',
    linkDisabled:
      'Continua desativada. Ative-a para permitir o acesso e a atualização.',
    linkKept: 'O nome e o e-mail continuam sendo atualizados por "{{name}}"',
    linkTakenOver:
      'O nome e o e-mail passarão a ser atualizados por "{{name}}"',
    create: 'Criar conta',
    createWithoutUsername:
      'O nome de usuário já está em uso, por isso a nova conta ficará sem ele',
    createWithoutEmail:
      'O e-mail já está em uso, por isso a nova conta recebe um provisório que não recebe mensagens',
    createWithoutBoth:
      'O nome de usuário e o e-mail já estão em uso. O nome de usuário fica vazio e o e-mail é provisório.',
    ignoreOnce: 'Ignorar desta vez',
    ignoreOnceNote:
      'Não é gravado agora. A próxima sincronização pergunta de novo.',
    ignoreAlways: 'Sempre ignorar',
    ignoreAlwaysNote: 'As próximas sincronizações pulam sem perguntar',
  },
  preview: {
    willWrite: 'Itens a gravar: {{value}} ({{summary}}).',
    willSkip: 'Itens que não serão gravados: {{value}} ({{summary}}).',
    onlyAlways: 'Nada a gravar. Confirme para salvar o que é sempre ignorado.',
    nothing: 'Nada a gravar. Confirme para concluir esta sincronização.',
    outdated: 'A prévia foi atualizada em outra aba. Revise-a novamente.',
  },
  done: {
    finished: 'Sincronização concluída',
    withErrors: 'Sincronização concluída. Itens com erros: {{value}}',
    upToDate: 'Tudo está atualizado',
    onlyReminders: 'Nada a gravar. Avisos: {{value}}',
    written: 'As alterações de "{{name}}" foram gravadas.',
    same: 'Este sistema corresponde a "{{name}}".',
    nothingWritten: 'Nada foi gravado.',
    savedAlways: 'Nada foi gravado. O que é sempre ignorado foi salvo.',
    errorsHint:
      'Estes itens não foram gravados. Resolva-os conforme as observações e sincronize novamente.',
    ignoredHint:
      'Ignorados desta vez. A próxima sincronização pergunta de novo.',
    remindersHint:
      'Não alterados por esta sincronização. Verifique se devem ser desativados, ativados ou excluídos.',
    more: 'Mais itens em "Ver detalhes": {{value}}',
  },
  records: {
    columns: {
      time: 'Data',
      source: 'Origem',
      result: 'Situação',
      outcome: 'Resultado',
      actor: 'Feita por',
    },
    moreOf: 'Ações da sincronização de {{time}}',
    allSources: 'Todas as origens',
    unknownSource: 'Origem desconhecida',
    allResults: 'Todas as situações',
    deleted: 'Excluída',
    unchanged: 'Sem alterações',
    nothingWritten: 'Nada foi gravado',
    incomplete: 'A gravação não terminou',
    incompleteHint:
      'O que foi gravado é mantido, e a próxima sincronização não o cria duas vezes.',
    emptyTitle: 'Nenhuma sincronização ainda',
    emptyDescription: 'As sincronizações iniciadas em "Origens" aparecem aqui.',
    noMatch: 'Nenhuma sincronização correspondente',
    noMatchHint: 'Tente outra origem ou situação.',
  },
  record: {
    title: 'Detalhes da sincronização',
    finished: 'Concluída em',
    read: 'Lidos',
    usersRead: 'Usuários: {{value}}',
    departmentsRead: 'Departamentos: {{value}}',
    gone: 'Esta sincronização não existe mais.',
    failed: 'Não foi possível carregar a sincronização.',
  },
  item: {
    name: 'Nome',
    outcome: 'Resultado',
    expected: 'Resultado previsto',
    notes: 'Observações',
    users: 'Usuários',
    total: 'Total: {{count}}',
    search: 'Buscar nomes, nomes de usuário ou e-mails',
    empty: 'Sem alterações',
    noMatch: 'Nenhuma correspondência',
    noMatchHint: 'Tente outra palavra-chave ou filtro.',
  },
  outcome: {
    all: 'Todos os resultados',
    create: 'Criado',
    link: 'Vinculado',
    update: 'Atualizado',
    error: 'Erro',
    ignore: 'Ignorado',
    reminder: 'Aviso',
    count: '{{outcome}} {{value}}',
    option: '{{outcome}} ({{value}})',
    separator: ', ',
  },
  change: {
    account: 'Vinculado à conta "{{to}}"',
    name: 'Nome: {{from}} → {{to}}',
    email: 'E-mail: {{from}} → {{to}}',
    none: 'vazio',
    placeholder: 'provisório',
  },
  note: {
    PERMISSION_SET_MISSING:
      'O conjunto de permissões para novas contas não existe. Altere-o em Autenticação.',
    CHANGED_SINCE_REVIEW:
      'Mudou depois da revisão. A próxima sincronização o processa novamente.',
    WRITE_FAILED: 'Falha ao gravar. Sincronize novamente.',
    IGNORED_ONCE:
      'Ignorado desta vez. A próxima sincronização pergunta de novo.',
    IGNORED_ALWAYS: 'Sempre ignorado. Restaure-o nas configurações da origem.',
    CREATE_DISABLED:
      '"Criar contas para novos usuários" está desativado nesta origem',
    SOURCE_DISABLED:
      'Desativado na origem, mas ainda pode acessar este sistema',
    SOURCE_MISSING: 'Não encontrado na origem. Mantido neste sistema.',
    LOCAL_DISABLED: 'Desativado neste sistema. Não atualizado.',
    LOCAL_DELETED: 'Excluído neste sistema. Não é criado novamente.',
    LINKED_AUTO: {
      both: 'Vinculado automaticamente: mesmo nome de usuário e e-mail',
      email: 'Vinculado automaticamente: mesmo e-mail',
      username: 'Vinculado automaticamente: mesmo nome de usuário',
    },
    LINKED_DISABLED:
      'Esta conta está desativada. Ative-a para permitir o acesso e a atualização do perfil.',
    PROFILE_KEPT:
      'O nome e o e-mail continuam sendo atualizados por "{{sourceName}}"',
    PROFILE_TAKEN:
      'O nome e o e-mail agora são atualizados por "{{sourceName}}"',
    USERNAME_EMPTY: {
      taken: 'Nome de usuário vazio: já está em uso',
      shared: 'Nome de usuário vazio: igual ao de outro novo usuário',
      invalid: 'Nome de usuário vazio: não atende às regras',
    },
    EMAIL_MISSING: 'A origem não tem e-mail. Um provisório é usado.',
    EMAIL_TAKEN: 'O e-mail já está em uso. Um provisório é usado.',
    EMAIL_SHARED:
      'Mesmo e-mail de "{{names}}" na origem. Um provisório é usado.',
    EMAIL_KEPT: 'O novo e-mail é usado por outra conta. O atual é mantido.',
  },
  errors: {
    failed: 'Algo deu errado. Tente novamente.',
    denied:
      'Você não tem permissão para gerenciar a sincronização de usuários.',
    invalid:
      'Algumas configurações não são válidas. Verifique-as e tente novamente.',
    tooLarge:
      'A solicitação é maior do que o servidor permite. Peça a um administrador para aumentar o limite ou reduza o escopo.',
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
