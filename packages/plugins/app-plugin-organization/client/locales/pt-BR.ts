import { accessLabels } from '../../shared/access-labels.js';
import type { OrganizationClientResource } from './en-US.js';

const ptBR: OrganizationClientResource = {
  recordAccess: accessLabels['pt-BR'],
  permissions: {
    organization: 'Organização',
    actions: {
      read: 'Ver departamentos e membros',
      manage: 'Gerenciar departamentos e membros',
    },
  },
  navigation: {
    organization: 'Organização',
    departments: 'Departamentos',
    members: 'Membros',
  },
  actions: {
    loading: 'Carregando',
    close: 'Fechar',
    cancel: 'Cancelar',
    retry: 'Tentar novamente',
    create: 'Criar',
    save: 'Salvar',
    delete: 'Excluir',
    rename: 'Renomear',
    createRoot: 'Criar departamento raiz',
    createChild: 'Adicionar subdepartamento',
  },
  tree: {
    check: 'Selecionar {{name}}',
    title: 'Departamentos',
    expand: 'Expandir {{name}}',
    collapse: 'Recolher {{name}}',
    dropHint: 'Solte para mover {{name}} para {{target}}.',
    dragHint: 'Arraste um departamento sobre outro para movê-lo para lá.',
  },
  departments: {
    title: 'Departamentos',
    description:
      'Monte a árvore de departamentos. As pessoas entram nos departamentos pela página Membros.',
    search: 'Pesquisar departamentos',
    empty: {
      title: 'Comece a montar sua organização',
      description:
        'Crie o departamento raiz. Depois você poderá adicionar subdepartamentos, organizar membros e definir responsáveis.',
      readOnly:
        'A organização ainda não foi configurada. Peça a um administrador que gerencia a organização para criá-la.',
    },
    createChild: 'Adicionar subdepartamento',
    createChildDescription: 'O novo departamento fica dentro de {{parent}}.',
    rename: 'Renomear departamento',
    deleteTitle: 'Excluir {{name}}?',
    deleteDescription: 'O departamento será excluído permanentemente.',
  },
  setup: {
    label: 'Configuração da organização',
    members:
      'A organização ainda não foi configurada. Crie departamentos para organizar os membros.',
    action: 'Ir para Departamentos',
  },
  details: {
    title: 'Detalhes do departamento',
    memberCount:
      '{{direct}} neste departamento · {{total}} incluindo subdepartamentos',
    separator: ', ',
    viewMembers: 'Ver membros',
    viewMembersOf: 'Ver membros de {{name}}',
  },
  fields: {
    name: 'Nome',
    parent: 'Departamento superior',
    head: 'Responsável pelo departamento',
    members: 'Membros',
    children: 'Subdepartamentos',
  },
  delete: {
    blocked: {
      ROOT_DEPARTMENT_LOCKED:
        'O departamento raiz representa toda a organização e não pode ser excluído.',
      HAS_CHILDREN:
        'Este departamento tem subdepartamentos. Mova-os ou exclua-os antes de excluí-lo.',
      HAS_MEMBERS:
        'Este departamento tem membros. Remova-os na página Membros antes de excluí-lo.',
      HAS_DELETED_ACCOUNTS:
        'Este departamento ainda tem atribuições deixadas por contas excluídas, por isso não pode ser excluído.',
    },
  },
  move: {
    blocked: {
      ROOT_DEPARTMENT_LOCKED: 'O departamento raiz não pode ser movido.',
      INVALID_PARENT:
        'Um departamento não pode ser movido para dentro de si mesmo nem de um de seus subdepartamentos.',
      DEPARTMENT_NAME_TAKEN:
        'O destino já tem um subdepartamento com este nome.',
      SAME_PARENT: 'O departamento já está aí.',
    },
  },
  toasts: {
    created: '{{name}} criado',
    renamed: 'Renomeado para {{name}}',
    moved: '{{name}} movido para {{parent}}',
    deleted: '{{name}} excluído',
    added: '{{added}} adicionado a {{department}}',
    addedSkipped:
      '{{added}} adicionado a {{department}}; {{skipped}} já fazia parte',
    departmentsSaved: 'Departamentos de {{name}} salvos',
    transferred:
      'Departamento principal de {{count}} pessoas alterado; {{skipped}} ignoradas',
    versioned: '{{title}} · versão {{version}} da organização',
  },
  search: {
    noDepartments: 'Nenhum departamento encontrado.',
    empty: 'Nenhum departamento ou pessoa encontrado.',
    departments: 'Departamentos',
    people: 'Pessoas',
    noDepartment: 'Sem departamento',
  },
  members: {
    title: 'Membros',
    description:
      'Veja todas as pessoas, escolha os departamentos de cada uma, o departamento principal e os responsáveis, e adicione pessoas a um departamento.',
    search: 'Pesquisar departamentos, nomes ou usuários',
    personTitle: '{{name}} na organização',
    clearPerson: 'Limpar',
    refreshing:
      'Atualizando a lista após salvar. Você poderá selecionar e alterar departamentos quando terminar.',
    refreshFailed:
      'Não foi possível recarregar os departamentos salvos. Tente novamente antes de alterá-los.',
    add: 'Adicionar membros',
    addTitle: 'Adicionar membros a “{{name}}”',
    addDescription:
      'Escolha as pessoas a adicionar a {{name}}. Quem já faz parte será ignorado.',
    searchPeople: 'Pesquisar por nome, nome de usuário ou e-mail',
    people: 'Pessoas',
    chosen: 'Pessoas selecionadas',
    unchoose: 'Remover {{name}} da seleção',
    noPeople: 'Nenhuma pessoa encontrada.',
    alreadyMember: 'Já está neste departamento',
    addSubmit: 'Adicionar ({{count}})',
    empty: {
      title: 'Nenhum membro',
      description: 'Ainda não há ninguém aqui.',
      readOnly: 'Ninguém faz parte deste departamento.',
    },
    includeDescendants: 'Incluir subdepartamentos',
    headBadge: 'Responsável',
    total: 'Total: {{count}}',
    allPeople: 'Todas as pessoas',
    unassigned: 'Sem departamento',
    tabs: {
      all: 'Todas',
      own: 'Somente este departamento',
    },
    scope: 'Mostrar',
    searchTitle: 'Pesquisar “{{q}}”',
    picked: '{{count}} selecionadas',
    clearPicked: 'Limpar',
    pick: 'Selecionar {{name}}',
    pickPage: 'Selecionar todos nesta página',
    moreHint:
      'Mostrando as primeiras {{count}} de {{total}} pessoas. Pesquise para refinar a lista.',
    joinsMain: '{{name}}: entra como departamento principal',
    joinsOther: '{{name}}: entra como outro departamento; o principal não muda',
  },
  columns: {
    name: 'Nome',
    username: 'Nome de usuário',
    actions: 'Ações',
    mainDepartment: 'Departamento principal',
    otherDepartments: 'Outros departamentos',
  },
  pagination: {
    previous: 'Página anterior',
    next: 'Próxima página',
    page: '{{page}} / {{pages}}',
  },
  errors: {
    generic: 'Algo deu errado. Tente novamente.',
    AUTHORIZATION_DENIED: 'Você não tem permissão para fazer isso.',
    DEPARTMENT_NOT_FOUND:
      'O departamento não existe mais. Atualize para ver os departamentos atualizados.',
    ROOT_DEPARTMENT_EXISTS: 'A organização já tem um departamento raiz.',
    ROOT_DEPARTMENT_LOCKED:
      'O departamento raiz não pode ser movido nem excluído.',
    DEPARTMENT_NAME_TAKEN:
      'Outro departamento com o mesmo departamento superior já tem este nome.',
    INVALID_PARENT:
      'Um departamento não pode ser movido para dentro de si mesmo nem de um de seus subdepartamentos.',
    INVALID_DEPARTMENT_NAME: 'Digite um nome de 1 a 100 caracteres.',
    DEPARTMENT_NOT_EMPTY:
      'Remova os membros e os subdepartamentos antes de excluir este departamento.',
    HEAD_POSITION_MISSING: 'Este departamento não pode ter responsável.',
    MEMBER_POSITION_MISSING:
      'Não é possível adicionar pessoas a este departamento.',
    NOT_A_MEMBER: 'Esta pessoa não está mais no departamento.',
    USER_NOT_FOUND:
      'Uma das contas escolhidas não existe mais ou não pode entrar em departamentos.',
    ORGANIZATION_BUSY:
      'Outra pessoa está alterando a organização. Tente novamente em instantes.',
    PRIMARY_REQUIRED: 'Escolha exatamente um departamento principal.',
    VALIDATION_FAILED: 'A alteração viola uma regra da organização:',
  },
  changes: {
    after: 'Depois de salvar:',
    chooseDepartment: 'Escolha um departamento…',
    noDepartmentMatches: 'Nenhum departamento corresponde',
    edit: 'Alterar departamentos',
    editFor: 'Alterar os departamentos de {{name}}',
    editTitle: 'Departamentos de {{name}}',
    editAccount: 'Conta: {{account}}',
    editDescription:
      'Uma pessoa pode pertencer a vários departamentos, e um deles deve ser o principal. Remover um departamento não exclui a conta da pessoa.',
    departmentRow: 'Departamento {{index}}',
    head: 'Responsável',
    main: 'Departamento principal',
    remove: 'Remover',
    removeRow: 'Remover o departamento {{index}}',
    addRow: 'Adicionar departamento',
    noRows:
      'Sem departamentos. Ao salvar, a pessoa sai de todos os departamentos.',
    missingDepartment: 'Uma linha ainda não tem departamento.',
    missingMain:
      'Ainda não há departamento principal: escolha um na coluna Departamento principal.',
    nothing: 'Nada foi alterado ainda.',
    batchTitle: 'Alterar departamentos em lote',
    batchDescription:
      'Mude o departamento principal das {{count}} pessoas selecionadas para um mesmo departamento.',
    newMain: 'Novo departamento principal',
    previousMain: 'Departamento principal anterior',
    previous: {
      end: 'Remover',
      keep: 'Manter como outro departamento',
    },
  },
  business: {
    departments: 'Departamentos',
    allDepartments: 'Todos os departamentos',
    search: 'Pesquisar departamentos',
    expand: 'Expandir {{name}}',
    collapse: 'Recolher {{name}}',
    expandAll: 'Expandir tudo',
    collapseAll: 'Recolher tudo',
    includeDescendants: 'Incluir subdepartamentos',
    clear: 'Limpar',
    clearSelection: 'Limpar seleção',
    selectedCount: 'Selecionados: {{n}}',
    loading: 'Carregando departamentos…',
    empty: 'Nenhum departamento disponível',
    noMatches: 'Nenhum departamento corresponde',
    failed: 'Não foi possível carregar os departamentos.',
    busy: 'A organização está mudando. Tente novamente.',
    forbidden: 'Você não tem acesso a estes departamentos.',
    signedOut: 'Entre novamente para carregar os departamentos.',
    retry: 'Tentar novamente',
    loadMore: 'Carregar mais ({{shown}} de {{total}})',
    placeholder: 'Selecione um departamento',
    placeholderMultiple: 'Selecione departamentos',
    primary: 'Principal',
    revoked: 'Revogado',
    unavailable: 'Departamento indisponível',
  },
};

export default ptBR;
