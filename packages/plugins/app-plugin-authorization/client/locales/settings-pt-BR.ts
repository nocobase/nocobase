import type { LocaleResource } from '@nocobase/i18n';

import type settingsEnUS from './settings-en-US.js';

const settings: LocaleResource<typeof settingsEnUS> = {
  permissionManagement: 'Papéis e permissões',
  refresh: 'Atualizar',
  permissionManagementDescription:
    'Defina o que cada papel pode abrir e fazer e quais dados pode ver.',
  rolesDescription:
    'Escolha quais páginas cada papel pode acessar e quais ações pode realizar.',
  createRoleAction: 'Criar',
  deleteRole: 'Excluir papel',
  deleteRoleHint:
    'Excluir o papel “{{name}}”? Os membros perderão as permissões concedidas somente por este papel.',
  roleKeyHint:
    'O identificador do papel não pode ser alterado depois da criação.',
  editRole: 'Editar papel',
  dataRules: 'Regras de dados',
  chooseRecords: 'Selecionar registros específicos',
  recordsRequired: 'Selecione pelo menos um registro.',
  noRecords: 'Nenhum registro disponível',
  moreRecords: 'Carregar mais registros',
  wideDefault:
    'O acesso padrão de {{name}} inclui todos os registros. Um escopo mais restrito no papel não reduz esse acesso. Para limitá-lo, use uma regra de restrição.',
  wideRoleDefault:
    'O acesso padrão inclui todos os registros para esta ação. Um escopo mais restrito no papel não reduz esse acesso.',
  dataRulesDescription:
    'O acesso padrão, os escopos dos papéis e o compartilhamento se somam; depois, os registros restritos são excluídos. As ações continuam exigindo suas próprias permissões.',
  noDataRules: 'Nenhuma regra de dados está instalada nesta aplicação',
  listChanged: 'A lista mudou. Tente novamente.',
  defaultAccess: {
    title: 'Acesso padrão',
    scopeHint:
      'Quem pode realizar uma ação também acessa os registros escolhidos aqui para ela.',
    kindBusiness: 'operações de negócio',
    kindTable: 'tabela de dados',
    kindLabel: '{{title}} ({{kind}})',
    keyFromName: 'Gerado a partir do nome da regra. Você pode alterá-lo.',
    keyFromResource:
      'Gerado a partir do objeto de negócio. Você pode alterá-lo.',
    noResourcesShort: 'Nenhum objeto configurável disponível',
    scopeInvalid:
      'Escolha um escopo de dados válido ou complete as condições do filtro.',
    deleteChanged:
      'Esta regra mudou ou foi removida. A lista foi atualizada; revise-a antes de excluir.',
    filterDescription:
      'Aplique as condições à regra e salve-a para que passem a valer.',
    fieldLabels: {
      name: 'Nome',
      id: 'ID',
    },
    delete: 'Excluir',
    description:
      'Amplia os dados acessíveis a quem já tem permissão para a ação. Soma-se aos escopos dos papéis e respeita as regras de restrição.',
    new: 'Novo escopo padrão',
    edit: 'Detalhes do escopo padrão',
    resource: 'Objeto de negócio',
    chooseResource: 'Escolha um objeto de negócio',
    scopesAfterResource:
      'Escolha um objeto de negócio para definir o escopo de dados de cada ação.',
    action: 'Ação',
    scope: 'Escopo de dados',
    scopes: 'Ações e escopos de dados',
    none: 'Sem escopo padrão',
    all: 'Todos os registros',
    custom: 'Filtro personalizado',
    records: 'Registros selecionados ({{count}})',
    retained: 'Manter a configuração atual',
    search: 'Pesquisar objetos de negócio ou identificadores',
    noResources:
      'Todos os objetos de negócio disponíveis já têm uma regra padrão, ou não há objetos configuráveis registrados.',
    unsupported:
      'Esta regra contém configurações que os plugins atuais não reconhecem. Ela foi mantida e é exibida como somente leitura.',
    changed:
      'Esta regra mudou ou foi removida enquanto você a editava. Recarregue-a antes de salvar. Suas alterações não foram salvas.',
    duplicate:
      'Este identificador ou objeto de negócio já tem uma regra padrão. Use outro identificador ou edite a regra existente.',
    invalid:
      'A configuração não foi aceita. Verifique o objeto de negócio, a ação e o escopo de dados.',
    keyRequired:
      'Informe um identificador diferente de options, subjects ou records.',
    resourceRequired: 'Escolha um objeto de negócio.',
    reload: 'Recarregar regra',
    saved: 'Escopo padrão “{{name}}” salvo',
    deleted: 'Escopo padrão “{{name}}” excluído',
    deleteTitle: 'Excluir o escopo padrão “{{name}}”?',
    deleteHint:
      'O acesso padrão concedido por esta regra será removido. As permissões dos papéis e as outras regras continuam valendo. Esta ação não pode ser desfeita.',
    back: 'Voltar aos escopos padrão',
    open: 'Ver ou editar',
    emptyTitle: 'Nenhum acesso padrão ainda',
    emptyHint:
      'Adicione um para que todos com permissão de operação acessem os registros escolhidos.',
  },
  sharingRules: {
    title: 'Regras de compartilhamento',
    description:
      'Dê a pessoas específicas acesso a registros específicos, além do que seus papéis permitem. Uma regra de compartilhamento nunca compartilha todos os registros.',
    new: 'Nova regra de compartilhamento',
    edit: 'Regra de compartilhamento',
    search: 'Pesquisar regras, objetos ou pessoas',
    rule: 'Regra',
    sentenceHeader: 'Em uma frase',
    sentence: 'Compartilhar {{resource}} ({{scopes}}) com {{subjects}}',
    none: 'Não compartilhado',
    nobody: 'ninguém ainda',
    name: 'Nome da regra',
    namePlaceholder:
      'Por exemplo: “Gerentes de vendas veem os clientes da equipe”',
    scope: 'Registros compartilhados',
    scopeHint:
      'Escolha as ações que deseja compartilhar e, para cada uma, quais registros. Deixe sem compartilhar as que não precisar.',
    subjects: 'Compartilhado com',
    subjectsRequired: 'Escolha pelo menos uma pessoa, um papel ou um grupo.',
    reason: 'Motivo (opcional)',
    reasonPlaceholder: 'Por que essas pessoas precisam desses registros',
    noResources: 'Nenhum objeto de negócio pode ser compartilhado',
    saved: 'Regra de compartilhamento “{{name}}” salva',
    deleted: 'Regra de compartilhamento “{{name}}” excluída',
    deleteTitle: 'Excluir a regra de compartilhamento “{{name}}”?',
    deleteHint:
      'As pessoas incluídas perdem os registros que ela compartilhava, a menos que um papel ou outra regra ainda os conceda. Esta ação não pode ser desfeita.',
    changed:
      'Esta regra mudou ou foi removida enquanto você a editava. Recarregue-a antes de salvar. Suas alterações não foram salvas.',
    duplicate: 'Este identificador já está em uso. Use outro.',
    emptyTitle: 'Nenhuma regra de compartilhamento ainda',
    emptyHint:
      'Adicione uma para dar a pessoas específicas registros que suas funções não abrangem.',
  },
  restrictionRules: {
    title: 'Regras de restrição',
    description:
      'Defina o máximo que certas pessoas podem acessar, independentemente do que seus papéis e outras regras concedam.',
    new: 'Nova regra de restrição',
    edit: 'Regra de restrição',
    search: 'Pesquisar regras, objetos ou pessoas',
    rule: 'Regra',
    sentenceHeader: 'Em uma frase',
    sentence: 'Limite para {{subjects}}: {{scopes}} em {{resource}}',
    none: 'Sem limite',
    nobody: 'ninguém ainda',
    name: 'Nome da regra',
    namePlaceholder: 'Por exemplo: “Estagiários não veem contratos arquivados”',
    scope: 'O que continua permitido',
    scopeHint:
      'Escolha o que cada ação ainda pode acessar. Todo o resto é negado, mesmo que um papel ou outra regra permita.',
    subjects: 'Aplica-se a',
    subjectsRequired: 'Escolha pelo menos uma pessoa, um papel ou um grupo.',
    reason: 'Motivo (opcional)',
    reasonPlaceholder: 'Por que essas pessoas são limitadas',
    noResources: 'Nenhum objeto de negócio pode ser restringido',
    saved: 'Regra de restrição “{{name}}” salva',
    deleted: 'Regra de restrição “{{name}}” excluída',
    deleteTitle: 'Excluir a regra de restrição “{{name}}”?',
    deleteHint:
      'As pessoas incluídas voltam a acessar tudo o que seus papéis e outras regras concedem. Esta ação não pode ser desfeita.',
    changed:
      'Esta regra mudou ou foi removida enquanto você a editava. Recarregue-a antes de salvar. Suas alterações não foram salvas.',
    duplicate: 'Este identificador já está em uso. Use outro.',
    emptyTitle: 'Nenhuma regra de restrição ainda',
    emptyHint:
      'Adicione uma para limitar os registros que pessoas específicas podem acessar.',
  },
  permissionCheck: {
    key: {
      title: 'Chave de API',
      step: 'A chave',
      disabled:
        'Esta chave está desativada: todas as solicitações feitas com ela são recusadas.',
      expired:
        'Esta chave expirou: todas as solicitações feitas com ela são recusadas.',
      unbounded:
        'A chave pode fazer tudo o que os papéis do titular permitem, exceto acessar páginas.',
      bounded:
        'Ações que a chave permite: {{count}}. Ela só alcança o que os papéis do titular e as regras de dados também permitem.',
      personless:
        'Ela não age em nome de ninguém: o acesso padrão e as regras de compartilhamento que dependem de “eu” não lhe acrescentam registros. As regras de restrição continuam valendo.',
      objects: '{{business}}: limitada aos registros escolhidos ({{count}}).',
      stepUnbounded:
        'A chave não limita nada: quem decide são os papéis do titular.',
      stepMissing: 'A chave não inclui esta ação, por isso ela é recusada.',
      stepHumanOnly:
        'Somente uma pessoa pode realizar esta ação; nenhuma chave pode, não importa o que inclua.',
      stepSkipped:
        'Não verificado: a chave recusou a ação antes da leitura dos papéis e das regras de dados.',
      stepCovers: 'A chave inclui esta ação.',
      configured: 'Configurado para {{scope}}: {{records}}.',
      reached: 'Acessível agora: {{records}}.',
      recordsFailed:
        'Não foi possível verificar quais destes registros ela acessa agora. Tente novamente.',
      leftOut:
        'Excluídos pelos papéis e pelas regras de dados abaixo: {{records}}.',
      intersection:
        'Ela acessa os registros que a chave inclui e que os papéis e as regras de dados abaixo também permitem.',
      allRecords: 'todos os registros',
      noRecords: 'nenhum registro',
      roles: 'Papéis do titular da chave',
      unrestricted:
        'O titular da chave tem um papel irrestrito; mesmo assim, a chave só permite o que inclui.',
      noRoles: 'O titular da chave não tem nenhum papel.',
      ownSet: 'o conjunto de permissões próprio da chave',
      ownSetTitle: 'Conjunto de permissões próprio da chave',
      ownSetHint:
        'A chave recebe acesso por um conjunto de permissões criado com ela. Ele não é um papel e não aparece em Papéis.',
      stepRoleNone: 'Nenhum papel do titular da chave permite.',
      chosen: 'registros escolhidos ({{count}}): {{ids}}',
    },
    subjectKind: 'Quem',
    member: 'Um membro',
    title: 'Verificação de permissões',
    description:
      'Verifique o que um membro ou uma chave de API pode fazer e se a configuração de permissões está coerente.',
    user: 'Usuário',
    searchUser: 'Pesquisar usuários por nome ou e-mail',
    noUsers: 'Nenhum usuário encontrado',
    changeUser: 'Escolher outro usuário',
    pickUser: 'Escolha um usuário para ver suas permissões.',
    mode: 'O que verificar',
    all: 'Todas as permissões',
    one: 'Verificar uma página ou ação',
    roles: 'Papéis',
    noRoles: 'Este usuário não tem nenhum papel',
    unrestricted:
      'Este usuário tem um papel irrestrito: passa em todas as verificações.',
    withinScope: 'Dentro de um escopo de dados',
    scopeTitle: 'Registros acessíveis',
    scopeConditions: 'Condições:',
    fromRoles: 'de {{roles}}',
    object: 'Objeto',
    chooseObject: 'Escolha um objeto',
    action: 'Ação',
    chooseAction: 'Escolha uma ação',
    can: 'Pode realizar “{{action}}” em {{object}}',
    canWithin:
      'Pode realizar “{{action}}” em {{object}}, dentro de um escopo de dados',
    cannot: 'Não pode realizar “{{action}}” em {{object}}',
    stepRole: 'Papéis',
    stepRoleBy: 'Permitido por:',
    openRole: 'Abrir este papel',
    stepRoleNone: 'Nenhum papel deste usuário permite.',
    step: {
      defaultAccess: 'O acesso padrão acrescenta',
      sharingRules: 'As regras de compartilhamento acrescentam',
      restrictionRules: 'As regras de restrição limitam',
    },
    noRules: 'Nenhuma regra se aplica',
    notInstalled: 'Não instalado nesta aplicação.',
    view: 'O que ver',
    checkAccess: 'Verificar acesso',
    pickKey: 'Escolha uma chave para ver o que ela pode fazer.',
    summary: 'Permitido em cada aba',
    allowedCount: 'permitidos',
    overviewHint:
      'O que pode ser feito agora, conforme a decisão do servidor, na mesma disposição do editor de papéis. Somente leitura: altere em Papéis.',
    fromOther: 'Permitido',
    scopeOf: '{{action}}: dentro de um escopo de dados',
    why: 'Por quê?',
    openPage: 'Abrir a página',
    canOpen: 'Pode abrir “{{object}}”',
    cannotOpen: 'Não pode abrir “{{object}}”',
    stepUnrestricted: 'Um papel irrestrito permite tudo.',
    stepScope: 'Escopo de dados',
    pageNoScope:
      'Uma página abre ou não; os escopos de dados valem para as ações que ela usa.',
    switchNoScope:
      'Esta ação é permitida ou recusada por inteiro; não tem escopo de dados.',
    denial: {
      noGrant: 'Nenhum papel concede esta ação.',
      humanOnly:
        'Somente uma pessoa pode fazer isso; não é possível com uma chave de API.',
      noRecords:
        'Um papel concede esta ação, mas o escopo de dados dele não inclui nenhum registro.',
      keyDisabled: 'A chave está desativada.',
      keyExpired: 'A chave expirou.',
      keyScope: 'A chave não inclui esta ação.',
      unknown: 'Este objeto não declara mais esta ação.',
      other: 'Recusado. A visualização técnica de depuração mostra os motivos.',
    },
    layer: {
      role: 'Escopo do papel:',
      defaultAccess: 'Acesso padrão:',
      sharingRules: 'Regras de compartilhamento:',
      restrictionRules: 'Regras de restrição:',
      keyScope: 'Limite da chave de API:',
      none: 'nenhum',
    },
    consistency: {
      title: 'Páginas e ações',
      count: 'Para revisar: {{count}}',
      fine: 'Coerente',
      none: 'Todas as páginas que podem ser abertas mostram seus dados, e todas as ações permitidas estão em alguma página que pode ser aberta.',
      emptyPage:
        '“{{page}}” abre, mas “{{object}} · {{action}}” está desativada: a página aparece vazia ou responde com o erro 403.',
      unreachable:
        '“{{object}}” tem ações ativadas, mas nenhuma das páginas que o usam pode ser aberta ({{pages}}): elas só funcionam pela API.',
    },
    editor: {
      objectsHint:
        'Uma ação marcada está permitida agora. “Por quê?” mostra os papéis e as regras de dados por trás dela.',
      missingPage:
        'Não pode abrir {{pages}}: estas ações só funcionam em outras páginas ou pela API.',
      settingsVisible:
        'Páginas visíveis em Configurações do sistema: {{pages}}.',
      settingsNoneVisible: 'Não vê nenhuma página em Configurações do sistema.',
      pageOpens: 'Pode abrir esta página',
      pageClosed: 'Não pode abrir esta página',
      pageNotOpen: 'Há ações ativadas, mas a página não pode ser aberta.',
      pageMissingView:
        'A página abre, mas sem permissão para ver o conteúdo ela aparece vazia.',
    },
    lowLevel: {
      title: 'Visualização técnica de depuração',
      hint: 'As tabelas de dados subjacentes e as condições que a camada de banco de dados aplica, para a equipe técnica.',
      none: 'Nenhuma tabela de dados registrada',
      unrestricted: 'papel irrestrito',
      everything: 'todos os registros e campos',
    },
    health: {
      title: 'Integridade da configuração',
      issues: 'Para revisar: {{count}}',
      fine: 'A configuração está coerente: não há nada a corrigir.',
      storedGrants: 'Permissões salvas que não valem mais',
      storedGrantsHint:
        'Um papel ainda as armazena, mas aquilo a que se referem mudou ou não existe mais, por isso não concedem nada. Abra o papel para removê-las.',
      grants: 'concede {{object}} · {{action}}',
      writeGrant: 'tem uma permissão de escrita que não vale mais em {{field}}',
      hidden: 'Recursos que nenhuma aba lista',
      hiddenHint:
        'Têm ações registradas, mas nenhuma aba do editor de papéis os mostra, por isso não podem ser concedidos por lá.',
      untitled: 'Páginas identificadas pelo caminho',
      untitledHint:
        'A rota destas páginas não tem título, por isso o editor de papéis mostra o caminho. Dê à rota um título de navegação ou de trilha de navegação.',
      none: 'Nada encontrado',
      problems: {
        unknownAction: 'A aplicação não declara mais esta ação.',
        invalidPolicy:
          'As configurações salvas não servem mais para esta ação.',
        invalidWriteGrant:
          'Ela inclui um campo ou uma relação em que não se pode gravar.',
      },
    },
    grantProblems: {
      unknownAction: 'Ação desconhecida: {{action}}',
      unknownScope: 'Escopo de dados desconhecido: {{scope}}',
      invalidScope: 'Valor inválido para o escopo de dados {{scope}}',
      scopeNotOffered: 'O escopo de dados {{scope}} não oferece {{selection}}',
      duplicateScope: 'O escopo de dados {{scope}} foi definido duas vezes',
      invalidPolicy: 'As configurações salvas não são válidas',
      unregisteredType:
        'O escopo de dados {{scope}} se aplica ao tipo de recurso {{resourceType}}, que não está registrado',
      noRecordAccess:
        'O escopo de dados {{scope}} se aplica ao tipo de recurso {{resourceType}}, que não aceita escopos de dados',
      fieldNotWritable:
        '“{{field}}” não é um campo escalar gravável de “{{collection}}”',
      relationNotFound: '“{{collection}}” não tem a relação “{{relation}}”',
      relationTargetNotFound:
        'O destino “{{target}}” da relação “{{relation}}” não existe',
      throughNotSupported:
        'through exige uma relação belongsToMany, e “{{relation}}” não é desse tipo',
      throughNotFound:
        'A tabela intermediária “{{through}}” da relação “{{relation}}” não existe',
    },
    reasons: {
      granted: '{{source}} permite {{target}}.',
      unrestricted: 'O acesso irrestrito permite {{target}}.',
      noGrant: 'Nenhuma permissão autoriza {{target}}.',
      grantInvalid:
        '{{source}} concede {{target}}, mas a permissão não vale mais.',
      fieldNotAllowed:
        'Um ou mais campos de entrada, saída, filtro, ordenação ou agrupamento não são permitidos.',
      unknownField: '{{target}} solicita um campo que não está registrado.',
      noRecordAccess: 'Nenhum escopo de dados permite esta ação.',
      emptyRecordAccess: 'O escopo de dados não inclui nenhum registro.',
      databaseUnavailable:
        'As permissões de banco de dados estão instaladas sem conexão com um banco.',
      userRequired: 'O escopo de dados depende de um usuário conectado.',
    },
  },
  ruleSubjects: {
    appliesTo: 'Aplica-se a',
    preview: 'Pré-visualização',
    addSubject: 'Adicionar',
    removeSubject: 'Remover {{name}}',
    addSubjectTitle: 'Adicionar pessoas',
    addSubjectDescription: 'Escolha uma ou mais opções: {{types}}.',
    subjectType: 'Tipo',
    searchSubjects: 'Pesquisar',
    noSubjects: 'Nada encontrado',
    required: 'Obrigatório',
    coversEveryone:
      'Inclui todas as pessoas que podem entrar, inclusive as adicionadas depois.',
    coversEveryoneAndOthers:
      '“{{name}}” já inclui os demais desta lista, inclusive as pessoas adicionadas depois. Os demais continuam na regra e passam a valer por si só quando você remove “{{name}}”.',
    coversAny: 'Aplica-se a quem corresponder a pelo menos uma destas opções.',
  },
  unnamedPage: 'Página sem nome ({{path}})',
  keyConflict: 'Este identificador de papel já está em uso.',
  userPermissions: 'Usuários e contas',
  readUsers: 'Ver usuários',
  createUsers: 'Criar usuários',
  updateUsers: 'Editar usuários',
  assignRole: 'Atribuir papéis',
  identityConflict: 'Este e-mail ou nome de usuário já está em uso.',
  signInAgain: 'Entrar novamente',
  reload: 'Recarregar papel',
  roles: 'Papéis',
  roleSearch: 'Pesquisar papéis pelo nome',
  newRole: 'Novo papel',
  roleName: 'Nome do papel',
  key: 'Identificador',
  actions: 'Ações',
  actionsFor: 'Ações para {{name}}',
  clear: 'Limpar filtros',
  save: 'Salvar',
  cancel: 'Cancelar',
  saving: 'Salvando…',
  confirm: 'Confirmar',
  enable: 'Ativar',
  disable: 'Desativar',
  revokeSessions: 'Encerrar sessões',
  saved: '“{{name}}” salvo',
  // Read by role pages ejected before the New role dialog returned; keep until such copies are gone.
  required: 'Preencha este campo',
  protected: 'Protegido',
  protectedHint:
    'Este papel é protegido. Só são aceitas as alterações expressamente permitidas.',
  unsaved: 'Alterações não salvas',
  discardTitle: 'Descartar as alterações?',
  discardHint: 'As alterações não salvas serão perdidas.',
  keepEditing: 'Continuar editando',
  failed: 'Não foi possível concluir a solicitação. Tente novamente.',
  invalidRequest:
    'Alguns valores são inválidos. Verifique os dados ou os filtros e tente novamente.',
  retry: 'Tentar novamente',
  loading: 'Carregando',
  loadMore: 'Carregar mais ({{shown}} de {{total}})',
  loadingMore: 'Carregando…',
  denied: 'Você não tem acesso. Fale com um administrador.',
  missing: 'Este registro não existe ou foi excluído.',
  conflict:
    'A solicitação conflita com os dados atuais. Confira a versão mais recente do registro antes de tentar novamente.',
  sessionEnded: 'Sua sessão terminou. Entre novamente.',
  access: 'Acesso',
  menuPages: 'Páginas do menu',
  otherPages: 'Outras páginas',
  permissionReadOnlyHint: 'Estas permissões são somente leitura.',
  noRecordScope: 'Usar as regras padrão',
  permissionFilter: {
    limit: 'Até 20 condições',
    configure: 'Condições',
    title: 'Configurar filtro de registros',
    description:
      'Aplique as condições ao papel e salve-o para que passem a valer.',
    all: 'Atender a todas as condições',
    any: 'Atender a qualquer condição',
    field: 'Campo',
    operator: 'Operador',
    valueType: 'Tipo de valor',
    value: 'Valor',
    text: 'Texto',
    number: 'Número',
    boolean: 'Sim ou não',
    true: 'Sim',
    false: 'Não',
    add: 'Adicionar condição',
    remove: 'Remover',
    cancel: 'Cancelar',
    apply: 'Aplicar',
    invalid:
      'Escolha campos válidos e preencha todos os valores. Inclua pelo menos uma condição.',
    advanced:
      'Este filtro usa condições avançadas. Ele será mantido, a menos que você o reconfigure.',
    reconfigure: 'Reconfigurar',
    operators: {
      $eq: 'Igual a',
      $ne: 'Diferente de',
      $includes: 'Contém',
      $gt: 'Maior que',
      $gte: 'Maior ou igual a',
      $lt: 'Menor que',
      $lte: 'Menor ou igual a',
      $empty: 'Está vazio',
      $notEmpty: 'Não está vazio',
    },
  },
  copyOfRole: '{{name}} (cópia)',
  selectRole: 'Selecione um papel',
  duplicateRole: 'Duplicar como novo papel',
  rename: 'Renomear',
  renameTitle: 'Renomear papel',
  discardChanges: 'Descartar alterações',
  unrestrictedRole: 'Todas as permissões',
  openPage: 'Permitir acesso',
  escalation: {
    roles:
      'Quem pode criar ou alterar papéis pode dar qualquer permissão a qualquer papel, inclusive ao próprio. O servidor não limita isso às permissões que a pessoa já tem, então conceda somente a administradores de confiança.',
    users:
      'Atribuir um papel dá ao usuário tudo o que esse papel permite, inclusive papéis de administrador. Conceda somente a administradores de confiança.',
    deleteUsers:
      'Excluir usuários remove as contas para sempre: eles não poderão mais entrar, e isso não pode ser desfeito. Conceda somente a administradores de confiança.',
  },
  reviewAndSave: 'Revisar e salvar',
  unsavedRisky: 'Alterações não salvas (inclui permissões de alto risco)',
  review: {
    extensionRisky: 'Alto risco: {{count}}',
    title: 'Revisar alterações',
    description_zero:
      'Confira estas {{count}} alterações antes de salvar. Os membros não aparecem aqui: adicionar ou remover alguém vale na hora.',
    description_one:
      'Confira {{count}} alteração antes de salvar. Os membros não aparecem aqui: adicionar ou remover alguém vale na hora.',
    description_many:
      'Confira estas {{count}} alterações antes de salvar. Os membros não aparecem aqui: adicionar ou remover alguém vale na hora.',
    description_other:
      'Confira estas {{count}} alterações antes de salvar. Os membros não aparecem aqui: adicionar ou remover alguém vale na hora.',
    highRisk_one:
      '{{count}} alteração concede permissões de alto risco. Confirme que todas as pessoas com este papel devem tê-las.',
    highRisk_many:
      '{{count}} alterações concedem permissões de alto risco. Confirme que todas as pessoas com este papel devem tê-las.',
    highRisk_other:
      '{{count}} alterações concedem permissões de alto risco. Confirme que todas as pessoas com este papel devem tê-las.',
    role: 'Papel',
    lapsedRemoved: 'Permissão obsoleta removida: {{name}}',
    other: 'Os filtros de registros mudaram',
    tabs: {
      menus: 'Acesso às páginas',
      objects: 'Operações de negócio',
      settings: 'Configurações do sistema',
    },
    added: 'Permitido',
    removed: 'Removido',
    scope: 'Escopo alterado',
    ownerAction: '{{owner}}: {{action}}',
    scopeChange: 'De “{{before}}” para “{{after}}”',
    scopeSet: 'Escopo: {{scope}}',
    scopeFilter: 'Condições de “{{scope}}” alteradas',
    scopeOf: '{{name}}: {{change}}',
    back: 'Voltar à edição',
    confirm: 'Confirmar e salvar',
  },
  ruleHints: {
    inEffect:
      'Regras de dados em vigor: {{rules}}. Elas ampliam e limitam o que este papel pode ver.',
    defaults: 'Acesso padrão: {{count}}',
    sharing: 'Regras de compartilhamento: {{count}}',
    restrictions: 'Regras de restrição: {{count}}',
    wide: 'O acesso padrão abre todos os registros desta tabela a qualquer papel que possa vê-la. Considere limitá-lo em Regras de dados.',
  },
  // Read by role pages ejected before Members became a permission tab.
  roleSections: 'Seções do papel',
  sectionPermissions: 'Permissões',
  roleCreated: 'Papel “{{name}}” criado',
  roleRenamed: 'O papel agora se chama “{{name}}”',
  roleDuplicated: 'Papel duplicado como “{{name}}”',
  roleDeleted: 'Papel “{{name}}” excluído',
  members: {
    removeTitle: 'Remover {{name}} deste papel?',
    removeHint:
      'A pessoa perde na hora o que somente este papel permitia; as alterações de permissões não salvas não são afetadas.',
    checkPermissions: 'Verificar permissões',
    tab: 'Membros',
    empty: 'Ninguém tem este papel ainda',
    member: 'Membro',
    type: 'Tipo',
    add: 'Adicionar membros',
    addTitle: 'Adicionar membros',
    addDescription: 'Cada pessoa adicionada recebe este papel na hora.',
    search: 'Pesquisar por nome',
    noMatches: 'Nenhum resultado',
    alreadyMember: 'Já é membro',
    addOne: 'Adicionar',
    addMember: 'Adicionar {{name}}',
    added: 'Membro adicionado: {{name}}',
    remove: 'Remover',
    removeMember: 'Remover {{name}}',
    removed: 'Membro removido: {{name}}',
    keepOne: 'Este papel precisa manter pelo menos um membro.',
    onlyTypes: 'Este papel só pode ser atribuído a: {{types}}.',
    typeNotAllowed: 'Este papel não pode ser atribuído a: {{type}}.',
    immediate:
      'Adicionar e remover membros vale na hora e não afeta as alterações de permissões não salvas.',
  },
  keyPermissions: {
    missing: 'Você não tem: {{actions}}',
    quick: 'Configurações rápidas',
    template: 'Começar com um modelo…',
    readOnly: 'Somente leitura',
    everything: 'Tudo o que posso fazer',
    clear: 'Limpar',
    hiddenSummary:
      'Chaves de API não podem ter acesso a páginas nem às ações reservadas a pessoas (áreas: {{count}}), por isso essas permissões estão ocultas.',
    hiddenPagesOnly:
      'Chaves de API não podem ter acesso a páginas, por isso as permissões de página estão ocultas. As ações sensíveis e de alto risco nunca são selecionadas automaticamente: ative uma a uma as que a chave precisar.',
    hiddenShow: 'Mostrar ocultas',
    hiddenHide: 'Ocultar',
    hiddenPages: 'Todo o acesso às páginas',
    selectedRecords: 'Registros selecionados',
    recordsChosen: 'Registros escolhidos: {{count}}',
  },
  permissionEditor: {
    savedScope: 'Escopo salvo',
    menusTab: 'Acesso às páginas',
    objectsTab: 'Operações de negócio',
    settingsTab: 'Configurações do sistema',
    noMenus: 'Nenhuma página',
    openView: 'Ativar “{{action}}”',
    opensWith: 'Exibido com “{{action}}”',
    objects: 'Operações',
    search: 'Pesquisar objetos ou ações',
    clearSearch: 'Limpar pesquisa',
    noResults: 'Nenhum objeto ou ação encontrado',
    empty:
      'Esta aplicação ainda não declara ações. Ações como “Ver clientes” são declaradas quando um recurso de negócio é desenvolvido e aparecem aqui para serem ativadas com um escopo de dados.',
    objectColumn: 'Módulo',
    operationsColumn: 'Ações',
    otherGroup: 'Outros',
    selectObject: 'Todas as ações de {{object}}',
    selectGroup: 'Todas as ações em {{group}}',
    selectAll: 'Todas as ações',
    quickAllHint: 'Ativa ou desativa todas as ações configuráveis',
    sameAsViewShort: 'Igual a “Ver”',
    objectsHint:
      'Marcar uma página também marca as ações padrão que podem ser ativadas automaticamente. As alterações de permissões só valem depois de salvas. Clique em uma etiqueta para ajustar o escopo de dados; a etiqueta tracejada usa o escopo de “Ver” e muda com ele.',
    onlyEnabled: 'Mostrar somente ativadas',
    sameAsView: 'Igual a “Ver” ({{scope}})',
    sameAsObjectView: 'Igual a “Ver” de {{object}} ({{scope}})',
    needsView: 'Requer ver {{object}}',
    scopeFor: 'Escopo de dados de {{action}}',
    scopeForSlot: '{{action}}: {{scope}}',
    managed: 'Gerenciado pela aplicação',
    unrestrictedTitle: 'Todas as permissões (irrestrito)',
    unrestrictedDescription:
      'Este papel tem todas as permissões, inclusive as que forem adicionadas depois. Suas permissões são somente leitura.',
    confirmDisable_one:
      'Desativar {{actions}} também desativa {{dependents}}, que depende disso.',
    confirmDisable_many:
      'Desativar {{actions}} também desativa {{dependents}}, que dependem disso.',
    confirmDisable_other:
      'Desativar {{actions}} também desativa {{dependents}}, que dependem disso.',
    confirm: 'Desativar',
    confirmDisableTitle: 'Desativar estas ações também?',
    confirmRisky: '“{{action}}” é uma ação de alto risco.',
    confirmRiskyMany: 'Isso ativa {{count}} ações de alto risco: {{actions}}.',
    confirmRiskyTitle: 'Ativar uma ação de alto risco?',
    confirmRiskyAction: 'Ativar',
    dismiss: 'Dispensar',
    noticeScopeReset_one:
      '{{actions}} agora se limita ao escopo de “Ver” ({{view}}) e não será ampliada quando “Ver” for ampliado.',
    noticeScopeReset_many:
      '{{actions}} agora se limitam ao escopo de “Ver” ({{view}}) e não serão ampliadas quando “Ver” for ampliado.',
    noticeScopeReset_other:
      '{{actions}} agora se limitam ao escopo de “Ver” ({{view}}) e não serão ampliadas quando “Ver” for ampliado.',
    noticeAutoEnabled: 'O que ela exige também foi ativado: {{actions}}.',
    noticeStaysOff_one: '{{actions}} continua sem ativação.',
    noticeStaysOff_many: '{{actions}} continuam sem ativação.',
    noticeStaysOff_other: '{{actions}} continuam sem ativação.',
    noticeTurnOnFirst_one:
      'Ative primeiro {{actions}}: a ativação nunca é automática.',
    noticeTurnOnFirst_many:
      'Ative primeiro {{actions}}: a ativação nunca é automática.',
    noticeTurnOnFirst_other:
      'Ative primeiro {{actions}}: a ativação nunca é automática.',
    noticeManagedRequirement_one:
      'A aplicação gerencia {{actions}}; não é possível ativar aqui.',
    noticeManagedRequirement_many:
      'A aplicação gerencia {{actions}}; não é possível ativar aqui.',
    noticeManagedRequirement_other:
      'A aplicação gerencia {{actions}}; não é possível ativar aqui.',
    noticeManagedDependent_one:
      'Nada foi desativado: {{actions}}, sob gestão da aplicação, depende disso.',
    noticeManagedDependent_many:
      'Nada foi desativado: {{actions}}, sob gestão da aplicação, dependem disso.',
    noticeManagedDependent_other:
      'Nada foi desativado: {{actions}}, sob gestão da aplicação, dependem disso.',
    opensEmpty: 'Abre vazia',
    defaultsAdded: 'Também permitido, com o escopo padrão: {{actions}}.',
    adjustOperations: 'Ajustar ações',
    usedOn: 'Usado em: {{pages}}',
    notOnPage: 'Não é usado em nenhuma página',
    missingPage:
      'Este papel não pode abrir {{pages}}: estas ações só funcionam em outras páginas ou pela API.',
    sensitive: 'Sensível',
    highRisk: 'Alto risco',
    settingsPageColumn: 'Módulo',
    settingsEntryColumn: 'Abrir página',
    settingsActionsColumn: 'Ações',
    enterPage: 'Abrir página',
    searchSettings: 'Pesquisar páginas de configurações ou ações',
    settingsVisible:
      'Páginas que este papel vê em Configurações do sistema: {{pages}}.',
    settingsNoneVisible:
      'Este papel não vê nenhuma página em Configurações do sistema. Ative “Abrir página” para mostrar uma.',
    settingsPagesOpen: '{{visible}} / {{total}} páginas abertas',
    publicPage: 'Todos',
    searchPages: 'Pesquisar páginas',
    onlyChecked: 'Somente marcadas',
    noMatchingPages: 'Nenhuma página encontrada',
    toggleGroup: 'Mostrar ou ocultar {{group}}',
    usedOnLabel: 'Usado em',
    pageOpens: 'Este papel pode abrir esta página',
    pageClosed: 'Este papel não pode abrir esta página',
    humanOnly: 'Somente pessoas',
    lapsed: 'Obsoleta',
    quoted: '“{{text}}”',
    filterAll: 'Tudo',
    filterEnabled: 'Ativado',
    filterRisky: 'Alto risco ou sensível',
    filterWarnings: 'Avisos',
    searchTab: 'Pesquisar nesta aba',
    undo: 'Desfazer',
    showIds: 'Mostrar IDs das permissões',
    noSettingsPageEntry: 'Sem página própria',
    pageNotOpen: 'Há ações ativadas, mas este papel não pode abrir a página.',
    openPage: 'Abrir a página',
    pageMissingView:
      'A página abre, mas este papel não pode ver o conteúdo, por isso ela aparece vazia.',
    noPageNeeded: 'Não precisa de página',
    turnedOff: 'Desativado: {{actions}}.',
    turnedOffWith:
      'Desativado: {{actions}}, e o que depende disso: {{dependents}}.',
    lapsedHeading: 'Não mais disponíveis',
    lapsedHint:
      'Estas permissões citam ações que a aplicação não declara mais. Elas não têm efeito; remova-as para limpar o papel.',
    removeLapsed: 'Remover',
  },
};

export default settings;
