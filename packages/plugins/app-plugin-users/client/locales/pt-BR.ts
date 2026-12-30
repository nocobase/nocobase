import auditLabels from '../../locales/pt-BR.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ptBR: LocaleResource<typeof enUS> = {
  ...auditLabels,
  // The shared list, form and overlay components (`components/`).
  recordAccess: {
    self: 'Minha conta',
    myDepartment: 'Meu departamento',
    nonProtected: 'Contas não protegidas (exceto executivos)',
  },
  actions: {
    close: 'Fechar',
    done: 'Concluir',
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
    sortDescending: 'Decr.',
    toggleColumns: 'Alternar colunas',
    view: 'Visualizar',
  },
  formFeedback: {
    required: 'Preencha este campo.',
    invalidValue: 'Confira este valor.',
    denied:
      'Você não pode enviar este formulário com seu acesso atual. Seus dados foram mantidos.',
    failed:
      'Não foi possível salvar. Seus dados foram mantidos. Tente novamente.',
    field: 'Este valor foi rejeitado. Verifique-o e tente novamente.',
    invalid: 'Verifique os campos destacados e tente novamente.',
    network:
      'Não foi possível conectar. Verifique sua conexão e tente novamente. Seus dados foram mantidos.',
  },
  listFeedback: {
    clear: 'Limpar filtros',
    loading: 'Carregando',
    refreshFailed: 'Falha ao atualizar; exibindo os dados anteriores',
    retry: 'Tentar novamente',
    retrying: 'Tentando novamente…',
    signIn: 'Entrar',
    forbidden: 'Acesso negado',
    unauthenticated: 'Sessão expirada',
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
  management: {
    noMatch: 'Nenhum usuário corresponde à busca ou aos filtros.',
    loadFailed: 'Não foi possível carregar os usuários',
    outcomeRetryRefused:
      'A nova tentativa do último salvamento foi recusada pelo motivo abaixo, então ainda não se sabe se o salvamento anterior foi concluído. Confira primeiro a lista de usuários. Se ele não estiver lá, escolha “Não foi salvo, continuar” para editar o formulário e salvar novamente.',
    assignRoleRequired:
      'Criar um usuário também define seus papéis, e você não tem permissão para atribuir papéis. Peça essa permissão a um administrador.',
    createdAt: 'Criado em',
    delete: 'Excluir',
    deleteHint:
      'A conta é removida e não poderá mais entrar. Esta ação não pode ser desfeita.',
    deleteTitle: 'Excluir o usuário "{{name}}"?',
    edit: 'Editar',
    hidePassword: 'Ocultar senha',
    moreRoles: '+{{count}}',
    newPassword: 'Nova senha',
    noRoleDefaultAccess:
      'Nenhum papel selecionado. Este usuário mantém o acesso que todo usuário conectado tem.',
    passwordHint: 'De {{min}} a {{max}} caracteres.',
    refresh: 'Atualizar',
    resetPassword: 'Redefinir senha',
    resetPasswordRetry:
      'A última tentativa não terminou. Confirme para enviar a mesma senha novamente.',
    resetPasswordHint:
      'Defina uma nova senha e compartilhe-a com o usuário de forma segura. A senha atual deixará de funcionar.',
    resetPasswordTitle: 'Redefinir a senha de "{{name}}"?',
    showPassword: 'Mostrar senha',
    errors: {
      roleScopeRequired:
        'Escolha um papel para cada escopo de papéis obrigatório.',
      invalidRoleScopeValue:
        'Um dos papéis selecionados não pode ser atribuído aqui. Atualize a página e escolha novamente.',
      roleScopeNotFound:
        'Um escopo de papéis não existe mais. Atualize a página e tente novamente.',
      deletionNotConfigured:
        'Este aplicativo não permite excluir usuários. Desative a conta em vez disso.',
      emailConflict: 'Este e-mail já é usado por outra conta.',
      invalidInvitation:
        'Um ou mais endereços não podem ser convidados. Verifique-os e tente novamente.',
      invitationClosed:
        'Este convite já foi aceito ou revogado. Atualize a lista.',
      invitationLinkForbidden:
        'Somente quem enviou o convite pode obter o link. Reenvie-o por e-mail em vez disso.',
      lastAssignment:
        'Esta é a última conta com um papel que sempre precisa de alguém. Atribua esse papel a outra conta primeiro.',
      precondition: 'Esta ação não é permitida no estado atual da conta.',
      protectedRole:
        'Este papel é protegido e não pode ser atribuído ou removido aqui.',
      selfDelete: 'Você não pode excluir a própria conta.',
      serviceAccountPassword:
        'Uma conta de serviço não tem senha; ela acessa apenas com chaves de API.',
      invalidUsername:
        'Este nome de usuário não atende às regras: 3–30 caracteres, apenas letras do alfabeto inglês, dígitos, sublinhados (_) e pontos (.).',
      usernameCharacters:
        'Um nome de usuário só pode conter letras do alfabeto inglês, dígitos, sublinhados (_) e pontos (.), sem espaços, hífens ou outros caracteres.',
      usernameLength: 'Um nome de usuário deve ter de 3 a 30 caracteres.',
      usernameConflict: 'Este nome de usuário já é usado por outra conta.',
    },
    actions: 'Ações',
    actionsFor: 'Ações para {{name}}',
    all: 'Todos os status',
    allRoles: 'Todos os papéis',
    assignedRoles: 'Papéis atribuídos',
    backToSource: 'Voltar à página anterior',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    conflict:
      'A solicitação entra em conflito com os dados atuais. Revise o registro mais recente antes de tentar novamente.',
    create: 'Criar',
    created: 'Usuário "{{name}}" criado',
    denied: 'Você não tem acesso. Entre em contato com um administrador.',
    disable: 'Desativar',
    disableHint:
      'Este usuário não poderá entrar e as sessões existentes serão encerradas.',
    disableTitle: 'Desativar o usuário "{{name}}"?',
    disabled: 'Desativado',
    discardHint: 'As alterações não salvas serão perdidas.',
    discardTitle: 'Descartar alterações?',
    keepEditing: 'Continuar editando',
    discardChanges: 'Descartar alterações',
    editUser: 'Editar usuário',
    userDetails: 'Detalhes do usuário',
    close: 'Fechar',
    email: 'E-mail',
    enable: 'Ativar',
    enableHint: 'Este usuário poderá entrar novamente.',
    enableTitle: 'Ativar o usuário "{{name}}"?',
    enabled: 'Ativado',
    failed: 'Não foi possível concluir a solicitação. Tente novamente.',
    identityConflict: 'Este e-mail ou nome de usuário já está em uso.',
    invalidEmail: 'Informe um e-mail válido',
    invalidRequest:
      'Alguns valores são inválidos. Verifique os dados ou filtros e tente novamente.',
    listChanged: 'A lista mudou. Tente novamente.',
    loading: 'Carregando',
    missing: 'Este registro não existe ou foi excluído.',
    name: 'Nome',
    newUser: 'Novo usuário',
    noAssignedRoles: 'Nenhum papel atribuído',
    noRoleAccess:
      'Este usuário ainda pode entrar e usar os recursos básicos da conta. Nenhum acesso de negócio é concedido por papéis.',
    noRolesFound: 'Nenhum papel encontrado.',
    password: 'Senha inicial',
    passwordPolicy: 'A senha não atende à política de senhas atual.',
    required: 'Preencha este campo',
    retry: 'Tentar novamente',
    revokeHint:
      'Esta conta será desconectada de todos os navegadores e dispositivos. O usuário precisará entrar novamente para continuar.',
    revokeRoleHint: 'O acesso concedido pelos papéis listados será removido.',
    revokeRoleTitle: 'Revogar papéis de "{{name}}"?',
    revokeSessions: 'Revogar sessões',
    revokeTitle: 'Revogar as sessões de "{{name}}"?',
    roleFilter: 'Filtrar por papel',
    roleFilterIncomplete:
      'Escolha um escopo de papéis e um papel, ou limpe os filtros.',
    save: 'Salvar',
    saved: '"{{name}}" salvo',
    saving: 'Salvando…',
    searchRoles: 'Buscar papéis',
    selectRoles: 'Selecionar papéis',
    sessionEnded: 'Sua sessão terminou. Entre novamente.',
    signInAgain: 'Entrar novamente',
    status: 'Status',
    total_one: '{{count}} usuário',
    total_other: '{{count}} usuários',
    userActionSaved: {
      resetPassword: 'Senha de "{{name}}" redefinida',
      delete: 'Usuário "{{name}}" excluído',
      disable: 'Usuário "{{name}}" desativado',
      enable: 'Usuário "{{name}}" ativado',
      revokeSessions: 'Sessões ativas de "{{name}}" revogadas',
    },
    userSearch: 'Buscar nomes, nomes de usuário ou e-mails',
    clearSearch: 'Limpar busca',
    outcomeUnresolved:
      'O resultado de um salvamento anterior deste formulário é desconhecido e o que foi digitado não está mais aqui. Verifique primeiro na lista de usuários se foi salvo. Se não estiver, escolha “Não foi salvo, continuar” para preencher o formulário novamente.',
    outcomeNotSaved: 'Não foi salvo, continuar',
    username: 'Nome de usuário',
    usernameHint:
      '3–30 caracteres: apenas letras do alfabeto inglês, dígitos, sublinhados (_) e pontos (.).',
    outcomeUnknown:
      'O resultado do último salvamento é desconhecido; o que você digitou foi mantido. Tente novamente para enviar o mesmo conteúdo ou confira na lista de usuários se foi salvo.',
    users: 'Usuários',
    usersDescription: 'Gerencie contas, acessos e sessões ativas.',
    total_many: '{{count}} de usuários',
  },
  invitations: {
    tooManyEmails: 'Convide no máximo {{max}} endereços de uma vez.',
    assignRoleRequired:
      'Novas contas precisam de um papel, e você não tem permissão para atribuir papéis. Peça essa permissão a um administrador.',
    actionFailed: 'Não foi possível atualizar o convite',
    actionsFor: 'Ações do convite para {{email}}',
    copyLink: 'Copiar link',
    copyManually:
      'Não foi possível copiar automaticamente. O link está selecionado; copie-o você mesmo.',
    done: 'Concluir',
    emails: 'Endereços de e-mail',
    emailsPlaceholder: 'Um por linha ou separados por vírgulas',
    emailsRequired: 'Informe pelo menos um endereço de e-mail.',
    expired: 'Expirado',
    expiredAt: 'Expirou em {{date}}',
    expiresAt: 'Expira em {{date}}',
    invalidEmails: 'Endereços de e-mail inválidos: {{emails}}',
    invite: 'Convidar usuários',
    inviteHint:
      'Cada endereço recebe um convite para criar uma conta. Endereços que já têm conta são ignorados.',
    inviteTitle: 'Convidar usuários',
    invitedBy: 'Convidado por {{name}}',
    inviting: 'Convidando…',
    loadingRoles: 'Carregando os papéis que o convite pode atribuir…',
    linkCopied: 'Link copiado',
    linkFor: 'Link de convite para {{email}}',
    linkHint: 'Este novo link substitui o anterior, que não funciona mais.',
    linkTitle: 'Link de convite para {{email}}',
    newLink: 'Copiar novo link',
    notSent:
      'Não foi possível enviar o e-mail de convite para {{email}}. Tente novamente mais tarde.',
    outcome: {
      emailSent: 'E-mail de convite enviado.',
      existingUser: 'Já tem uma conta; nenhum convite foi criado.',
      linkOnly:
        'Nenhum e-mail foi enviado. Copie o link e compartilhe com essa pessoa.',
    },
    pending: 'Pendente',
    resend: 'Reenviar e-mail',
    resent: 'Convite reenviado para {{email}}',
    results: 'Resultados do convite',
    resultsHint: 'O resultado de cada endereço:',
    revoke: 'Revogar',
    revokeHint:
      'O link deixará de funcionar. Você pode convidar este endereço novamente depois.',
    revokeTitle: 'Revogar o convite para {{email}}?',
    revoked: 'Convite para {{email}} revogado',
    send: 'Enviar convites',
    title: 'Convites ({{count}})',
  },
  page: {
    roles: 'Papéis',
    loading: 'Carregando',
  },
  notificationTemplates: {
    invitation: {
      contributor: 'Usuários',
      category: 'Contas',
      name: 'Convite de usuário',
      trigger:
        'Um administrador convida alguém, ou reenvia um convite, com e-mail selecionado.',
      recipients:
        'A pessoa convidada, no endereço de e-mail informado para ela.',
      businessRule:
        'Enviado sempre que um convite é criado ou reenviado com e-mail selecionado. Não há uma opção separada para desativá-lo.',
      languagePolicy:
        'Escrito em um único idioma, escolhido ao convidar: o idioma da interface de quem convida, a menos que outro seja escolhido. O reenvio mantém o mesmo idioma. Se esse idioma não tiver texto de e-mail, o e-mail usa o idioma padrão do aplicativo e o inglês.',
      channel: 'Remetente do e-mail de convite',
      variables: {
        app: 'Nome do aplicativo',
        inviter: 'Nome de quem enviou o convite',
        items: 'Papéis ou acessos concedidos pelo convite',
        date: 'Quando o convite expira, no idioma do e-mail e em UTC',
        url: 'Link para aceitar o convite; a pré-visualização usa um link fictício',
      },
    },
  },
  // The user scope picker (`user-scopes/`).
  userScopes: {
    loadNamesFailed:
      'Não foi possível carregar algumas das pessoas selecionadas.',
    types: {
      users: 'Usuários específicos',
      role: 'Usuários com um papel',
    },
    conditions: 'Pessoas selecionadas',
    conditionLabel: '{{position}}. {{title}}',
    empty:
      'Nenhuma pessoa selecionada ainda. Escolha usuários específicos ou adicione pessoas por papel, departamento etc.',
    addCondition: 'Adicionar pessoas',
    anyCondition:
      'Todas as pessoas abaixo são incluídas; as repetidas são contadas uma vez.',
    reorder: 'Reordenar {{label}}',
    remove: 'Remover {{label}}',
    unknownType:
      'A forma de seleção “{{type}}” não está disponível neste aplicativo. Remova-a ou instale o plugin que a fornece.',
    preview: 'Visualizar usuários',
    previewing: 'Visualizando…',
    previewResult: 'Resultado da visualização',
    subject: 'a pessoa em questão',
    previewFor: 'Visualizar para',
    previewForPlaceholder: 'Buscar pessoas por nome',
    trace: {
      title: 'Como foram encontrados',
      separator: ', ',
      more: 'e mais {{count}}',
      nobody: 'ninguém',
      withheld:
        'Você não tem permissão para ver as pessoas e os departamentos desta seleção.',
      passed: '{{step}} ({{people}})',
      noted: '{{step}} ({{note}})',
    },
    previewRefused:
      'Não foi possível resolver uma seleção. Corrija a seleção marcada e visualize novamente.',
    resolvedCount_one: '{{count}} usuário',
    resolvedCount_other: '{{count}} usuários',
    andMore_one: 'e mais {{count}}',
    andMore_other: 'e mais {{count}}',
    resolvedCount_many: '{{count}} de usuários',
    andMore_many: 'e mais {{count}}',
    searchUsers: 'Pesquisar usuários por nome',
    searchUsersFor: 'Pesquisar usuários para {{label}}',
    unavailableUser: 'Usuário indisponível',
    loading: 'Carregando…',
    searching: 'Pesquisando…',
    loadMore: 'Carregar mais ({{shown}} de {{total}})',
    noUsersFound: 'Nenhum usuário encontrado',
    loadUsersFailed: 'Não foi possível carregar os usuários.',
    searchRoles: 'Pesquisar papéis',
    searchRolesFor: 'Pesquisar papéis para {{label}}',
    roleScopeFor: 'Tipo de papel para {{label}}',
    multipleRoles: 'Vários papéis',
    noRolesFound: 'Nenhum papel encontrado',
    loadRolesFailed: 'Não foi possível carregar os papéis.',
    missingRole: 'Papel excluído: {{role}}',
    missingRoleScope: 'O tipo de papel “{{scope}}” não existe mais.',
    invalidCondition:
      'As configurações salvas desta seleção são inválidas. Redefina-a ou remova-a.',
    resetCondition: 'Redefinir seleção',
    errors: {
      incomplete: 'Complete esta seleção ou remova-a.',
      unavailable: 'Esta forma de seleção não está disponível aqui.',
      typeNotFound: 'Esta forma de seleção não está disponível no servidor.',
      subjectRequired:
        'Esta seleção depende da pessoa para quem é calculada, e ninguém foi escolhido.',
      referenceNotFound:
        'Algo a que esta seleção se refere não existe mais, como um papel excluído. Atualize-a ou remova-a.',
      invalidParams: 'Esta seleção está incompleta ou é inválida.',
      previewFailed:
        'Não foi possível visualizar os usuários. Tente novamente.',
      previewForbidden:
        'Para visualizar os usuários é preciso ter permissão para ver usuários.',
      previewForForbidden:
        'Visualizar para outra pessoa exige permissão para editar esse usuário.',
      previewSubjectMissing:
        'Este usuário não existe mais. Escolha outra pessoa.',
    },
  },
  accept: {
    passwordTooLong: 'A senha pode ter no máximo {{max}} caracteres.',
    signInFailed: 'Sua conta foi criada, mas não foi possível entrar.',
    summarySeparator: ', ',
    title: 'Aceitar o convite',
    language: 'Idioma',
    description: '{{inviter}} convidou você.',
    summary: 'Você também ingressará em: {{items}}',
    loading: 'Carregando o convite…',
    email: 'E-mail',
    name: 'Nome',
    username: 'Nome de usuário (opcional)',
    outcomeUnknown:
      'Não foi possível confirmar se sua conta foi criada. O que você digitou foi mantido. Tente novamente para enviar os mesmos dados; isso nunca cria uma segunda conta.',
    usernameHint:
      'Você pode usar este nome de usuário para entrar. 3–30 caracteres: apenas letras do alfabeto inglês, dígitos, sublinhados (_) e pontos (.).',
    password: 'Senha',
    nameRequired: 'Digite seu nome.',
    passwordTooShort: 'A senha precisa ter pelo menos {{min}} caracteres.',
    submit: 'Criar conta e ingressar',
    join: 'Aceitar convite',
    submitting: 'Ingressando…',
    signedIn:
      'Você está conectado como {{name}}. Saia para aceitar este convite com uma nova conta.',
    signOut: 'Sair',
    signOutFailed: 'Não foi possível sair.',
    existingAccount:
      'Este endereço já possui uma conta. Entre com ela para continuar.',
    alreadyHaveAccount: 'Já tem uma conta? Entre',
    goToLogin: 'Ir para a tela de entrada',
    signOutAndSignIn: 'Sair e ir para a tela de entrada',
    verifyEmail:
      'Sua conta foi criada. Um e-mail de verificação foi enviado para {{email}}. Abra o link contido nele e depois entre.',
    resendVerification: 'Reenviar e-mail de verificação',
    verificationResent:
      'O e-mail de verificação foi enviado novamente para {{email}}. Abra o link contido nele e depois entre.',
    accountCreated: 'Sua conta foi criada. Entre para continuar.',
    errors: {
      notFound: 'Este link de convite não é válido.',
      expired: 'Este convite expirou. Peça um novo.',
      accepted: 'Este convite já foi aceito.',
      revoked: 'Este convite foi revogado.',
      password: 'A senha não atende aos requisitos.',
      usernameConflict:
        'Este nome já é usado como nome de usuário ou e-mail. Escolha outro.',
      accountConflict: 'Uma conta com este endereço não pode ser criada.',
      failed: 'Algo deu errado. Tente novamente.',
    },
  },
};

export default ptBR;
