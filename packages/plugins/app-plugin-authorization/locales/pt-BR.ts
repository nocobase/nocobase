import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ptBR: LocaleResource<typeof enUS> = {
  audit: {
    operations: {
      createPermissionSet: 'Criar um conjunto de permissões',
      assignPermissionSet: 'Atribuir um conjunto de permissões',
      unassignPermissionSet:
        'Remover a atribuição de um conjunto de permissões',
      updatePermissionSet: 'Editar um conjunto de permissões',
      deletePermissionSet: 'Excluir um conjunto de permissões',
    },
  },
  sections: {
    pages: 'Acesso às páginas',
    page: 'Páginas',
    business: 'Operações de negócio',
    administration: 'Sistema e ferramentas',
    other: 'Outros',
  },
  options: {
    roles: {
      title: 'Papéis e permissões',
      view: 'Ver',
      create: 'Criar',
      edit: 'Editar',
      delete: 'Excluir',
      assign: 'Atribuir membros',
      humanOnly:
        'Alterar um papel muda o que seus membros podem fazer; somente uma pessoa com sessão iniciada pode fazer isso.',
    },
    defaultAndSharing: 'Usar o escopo de dados padrão',
    actions: {
      assign: 'Gerenciar atribuições',
      configure: 'Configurar',
      read: 'Ler',
      create: 'Criar',
      update: 'Atualizar',
      delete: 'Excluir',
      access: 'Acessar',
    },
    settingsModules: {
      authorization: 'Autorização',
    },
    pages: {
      all: 'Todas as páginas',
      allDescription:
        'Permite acessar todas as páginas, inclusive as que forem adicionadas depois.',
    },
    settings: {
      'permission-sets': 'Conjuntos de permissões',
      'authentication-settings': 'Autenticação',
    },
    subjectTypes: {
      authenticated: 'Todos os usuários com sessão iniciada',
      authenticatedDescription:
        'Aplica-se a todos os usuários com uma sessão válida.',
      user: 'Usuários',
    },
    recordAccessPolicies: {
      allRecords: 'Todos os registros',
      recordsIOwn: 'Registros sob minha responsabilidade',
      recordsICreated: 'Registros que criei',
      customFilter: 'Filtro personalizado',
      customFilterHint:
        'Selecione registros com uma condição de filtro personalizada.',
    },
  },
};

export default ptBR;
