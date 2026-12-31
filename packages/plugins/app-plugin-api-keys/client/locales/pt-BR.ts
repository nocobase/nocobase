import type { LocaleResource } from '@nocobase/i18n';

import auditLabels from '../../locales/pt-BR.js';
import type enUS from './en-US.js';

const resource: LocaleResource<typeof enUS> = {
  ...auditLabels,
  reminderTemplates: {
    expiry: 'Chave de API perto de expirar',
    idle: 'Chave de API inativa',
    expiring: 'Uma chave está prestes a expirar.',
    disabling: 'Uma chave inativa será desativada em breve.',
    owner: 'O proprietário da chave.',
    rule: 'O proprietário sempre recebe um lembrete no aplicativo.',
    language: 'Usa o idioma preferido do proprietário.',
    name: 'Nome da chave',
    date: 'Data de expiração',
    disable: 'Data de desativação',
  },
  navigation: {
    personal: 'Chaves de API pessoais',
    system: 'Chaves de API',
  },
  permissions: {
    apiKeys: 'Chaves de API',
    personalApiKeys: 'Chaves de API pessoais',
    read: 'Ver chaves',
    readDescription:
      'Ver as chaves do sistema, as dos membros e as regras de chaves',
    manage: 'Gerenciar chaves',
    manageDescription:
      'Gerenciar as chaves do sistema, revogar as dos membros e editar as regras',
    create: 'Criar chaves pessoais',
    createDescription:
      'Permitir que membros criem suas próprias chaves de API pessoais',
  },
  templates: {
    readOnly: 'Somente leitura',
  },
  common: {
    sameAsMe: 'Igual a mim',
    custom: 'Personalizado',
    never: 'Nunca expira',
    neverUsed: 'Nunca usada',
    expired: 'Expirada',
    disabled: 'Desativada',
    daysLeft_one: 'Falta {{count}} dia',
    daysLeft_many: 'Faltam {{count}} dias',
    daysLeft_other: 'Faltam {{count}} dias',
    expiresSoon_one: 'Expira em {{count}} dia',
    expiresSoon_many: 'Expira em {{count}} dias',
    expiresSoon_other: 'Expira em {{count}} dias',
    createdOn: 'Criada em {{date}}',
    permissionsCount_one: '{{count}} permissão',
    permissionsCount_many: '{{count}} permissões',
    permissionsCount_other: '{{count}} permissões',
    objectsCount_one: 'em {{count}} objeto',
    objectsCount_many: 'em {{count}} objetos',
    objectsCount_other: 'em {{count}} objetos',
    recordsLimited_one: '{{count}} registro selecionado',
    recordsLimited_many: '{{count}} registros selecionados',
    recordsLimited_other: '{{count}} registros selecionados',
    cancel: 'Cancelar',
    done: 'Concluir',
    copy: 'Copiar',
    copied: 'Copiado',
    copyFailed:
      'Não foi possível copiar. Selecione o texto e copie-o manualmente.',
    loadFailed: 'Não foi possível carregar. Tente novamente.',
    retry: 'Tentar novamente',
    notFound: 'Esta chave não existe ou não é sua.',
    signedOut: 'Sessão expirada',
    signedOutHint: 'Entre novamente para ver estas chaves.',
    forbidden: 'Acesso negado',
    forbiddenHint:
      'Você não tem permissão para ver estas chaves. Fale com um administrador.',
  },
  personal: {
    title: 'Chaves de API pessoais',
    description:
      'Uma chave pessoal age em seu nome e nunca tem mais permissões do que você. Ela deixa de funcionar quando você sai da equipe ou sua conta é desativada. Para integrações de longa duração, use uma chave do sistema.',
    myKeys: 'Chaves pessoais',
    count_one: '{{count}} chave',
    count_many: '{{count}} chaves',
    count_other: '{{count}} chaves',
    newKey: 'Nova chave pessoal',
    empty: 'Você ainda não tem chaves de API',
    emptyCannotCreate: 'Seu papel não permite criá-las.',
    cannotCreate:
      'Seu papel não permite criar chaves. Você ainda pode ver e revogar as que já tem.',
    columns: {
      name: 'Nome',
      scope: 'O que pode fazer',
      expiry: 'Validade',
      lastUsed: 'Último uso',
    },
    rotate: 'Rotacionar',
    revoke: 'Revogar',
    open: 'Abrir',
    reminderSameAsMe:
      '“{{name}}” — Quem tiver esta chave poderá chamar a API com todas as suas permissões atuais e futuras, mas não poderá usá-la para entrar na sua conta ou gerenciá-la. Revogue-a se não precisar mais dela.',
    reminderIdle:
      '“{{name}}” não é usada há {{days}} dias. Revogue-a se ela não for mais necessária.',
    revokeTitle: 'Revogar “{{name}}”?',
    revokeDescription:
      'Tudo o que usa esta chave deixa de funcionar na hora. Esta ação não pode ser desfeita.',
    revoked: 'Chave revogada',
    revokeFailed: 'Não foi possível revogar a chave.',
    rotateTitle: 'Rotacionar “{{name}}”?',
    rotateDescription:
      'O valor anterior deixa de funcionar na hora. O nome e as permissões são mantidos. A validade recomeça do zero e pode ficar menor devido ao limite atual.',
    rotateFailed: 'Não foi possível rotacionar a chave.',
    rotated: 'Novo valor de “{{name}}”',
    emptyHint:
      'Crie uma para chamar a API em seu nome a partir de um script ou ferramenta.',
  },
  system: {
    title: 'Chaves de API',
    refresh: 'Atualizar',
    description:
      'Gerencie as chaves do sistema, as dos membros e as regras de chaves. Para suas próprias chamadas, use as chaves de API pessoais.',
    descriptionWithLink:
      'Gerencie as chaves do sistema, as dos membros e as regras de chaves. Para suas próprias chamadas, use {{link}}.',
    tabs: {
      system: 'Chaves do sistema',
    },
    personalKeys: 'Chaves de API pessoais',
    more: 'Mais ações',
    memberReview: 'Revisar chaves dos membros',
    keyRules: 'Regras de chaves',
    newKey: 'Nova chave do sistema',
    search: 'Pesquisar chaves',
    clearSearch: 'Limpar pesquisa',
    empty: 'Ainda não há chaves do sistema',
    columns: {
      status: 'Status',
    },
    ownedBy: 'Responsável: {{name}}',
    noOwner: 'Sem responsável',
    managedTag: 'Gerenciada · {{title}}',
    statusEnabled: 'Ativada',
    enable: 'Ativar',
    disable: 'Desativar',
    enabled: 'Chave ativada',
    disabled: 'Chave desativada',
    delete: 'Excluir',
    deleted: 'Chave excluída',
    failed: 'Não foi possível salvar a alteração.',
    disableTitle: 'Desativar “{{name}}”?',
    disableDescription:
      'As chamadas com esta chave falham na hora, até que ela seja ativada novamente. As permissões e o histórico de alterações são mantidos.',
    disableManaged:
      'As chamadas com esta chave falham na hora, e {{title}} recebe o aviso de que ela foi desativada.',
    deleteTitle: 'Excluir “{{name}}”?',
    deleteDescription:
      'A chave, sua conta de serviço e suas permissões são removidas. Tudo o que a usa deixa de funcionar. Esta ação não pode ser desfeita.',
    deleteManaged:
      'A chave, sua conta de serviço e suas permissões são removidas, e {{title}} recebe um aviso. Esta ação não pode ser desfeita.',
    create: {
      title: 'Nova chave do sistema',
      breadcrumb: 'Nova chave do sistema',
      namePlaceholder: 'Por exemplo: sincronização com o ERP',
      descriptionPlaceholder: 'Opcional: o que a usa e por quê',
      owner: 'Responsável',
      ownerHint:
        'Recebe o lembrete de expiração e os avisos sobre a chave. A chave não age em nome dessa pessoa e continua funcionando se ela sair.',
      expiryHint:
        'Rotacione-a antes que expire; a rotação mantém a identidade e as permissões.',
      dataRules:
        'Ela pode acessar todos os registros ou somente os selecionados: uma chave do sistema não é um membro, então “meus” e outros registros relativos a uma pessoa não se aplicam. As regras de restrição continuam valendo para ela.',
    },
    created: {
      title: 'Chave do sistema criada',
      identity: 'Sua própria conta de serviço',
    },
    detail: {
      breadcrumb: 'Chave do sistema',
      edit: 'Editar',
      check: 'Verificação de permissões',
      permissions: 'Permissões',
      activity: 'Histórico de alterações',
      save: 'Salvar',
      saved: 'Permissões salvas',
      discard: 'Descartar alterações',
      saveHint:
        'As alterações valem assim que você salva. No histórico de alterações, você vê as permissões de antes e de depois.',
      managed:
        'Gerenciada por {{title}}: as permissões e a rotação são alteradas lá. Aqui você pode vê-la, desativá-la ou excluí-la.',
      rotateDescription:
        'A chave recebe um novo valor e o anterior deixa de funcionar na hora. A identidade, o nome, as permissões e o histórico de alterações são mantidos.',
    },
    activity: {
      create: 'Criação',
      update: 'Edição',
      permissions: 'Alteração de permissões',
      rotate: 'Rotação',
      disable: 'Desativação',
      enable: 'Ativação',
      delete: 'Exclusão',
      adopt: 'Importação',
      system: 'Sistema',
      before: 'Antes',
      after: 'Depois',
      nothing: 'Nada',
      showAll: 'Mostrar todas as alterações',
      collapse: 'Recolher',
      more: 'mais {{count}}',
      summary: '{{before}} antes · {{after}} depois',
      addedCount: '+{{count}} adicionadas',
      removedCount: '−{{count}} removidas',
      changedCount: '~{{count}} alteradas',
      expiryDays_one: 'Expira em {{count}} dia',
      expiryDays_many: 'Expira em {{count}} dias',
      expiryDays_other: 'Expira em {{count}} dias',
      expiryNever: 'Nunca expira',
      initialPermissions: 'Permissões iniciais',
      nameChanged: 'Nome: {{before}} → {{after}}',
      descriptionChanged: 'Descrição: {{before}} → {{after}}',
      ownerAssigned: 'Responsável atribuído',
      ownerRemoved: 'Responsável removido',
      ownerReassigned: 'Responsável alterado',
      rotatedPrefix: 'Novo prefixo da chave:',
      disabledIdle:
        'Desativada automaticamente após {{days}} dias de inatividade',
    },
    emptyHint:
      'Crie uma para que uma integração chame a API sem a conta de uma pessoa.',
  },
  members: {
    hint: 'Veja o resumo de permissões e o último uso das chaves pessoais de todos os membros. Quem tem permissão de gerenciamento pode revogá-las. Os segredos não são exibidos e as permissões não podem ser alteradas.',
    inheritsMember: 'Herda as permissões do membro',
    search: 'Pesquisar chaves ou membros',
    filter: 'Mostrar',
    filters: {
      all: 'Todas',
      sameAsMember: 'Herda as permissões do membro',
      idle: 'Sem uso há {{count}} dias',
    },
    reset: 'Redefinir',
    columns: {
      member: 'Membro',
    },
    empty: 'Ainda não há chaves de membros',
    previous: 'Anterior',
    next: 'Próxima',
    revokeTitle: 'Revogar “{{name}}” de {{member}}?',
    revokeDescription:
      'Tudo o que usa esta chave deixa de funcionar na hora, e {{member}} não poderá recuperá-la. Esta ação não pode ser desfeita.',
    revoked: 'Chave revogada',
    emptyHint:
      'As chaves pessoais criadas pelos membros aparecem aqui para revisão.',
  },
  rules: {
    newKeysOnly:
      'As regras valem somente para chaves criadas ou rotacionadas a partir de agora; as existentes mantêm a validade.',
    whoMay: 'Ir para Papéis e permissões',
    sameAsMe: {
      title: 'Permissões das chaves pessoais',
      description:
        'Quando ativado, os membros podem criar chaves pessoais com a opção “Igual a mim”. Quem tiver uma dessas chaves poderá chamar a API com todas as permissões do titular, mas não poderá usá-la para entrar na conta ou gerenciá-la. Quando desativado, é preciso escolher as permissões de cada nova chave pessoal.',
      allow:
        'Permitir que os membros criem chaves com todas as suas permissões',
    },
    maxDays: {
      title: 'Validade máxima das chaves pessoais',
      description:
        'Chaves pessoais com permissões escolhidas não podem ter validade maior que esse prazo.',
    },
    defaultDays: {
      title: 'Validade padrão de uma nova chave pessoal',
      description:
        'A validade que já vem preenchida quando um membro cria uma chave.',
    },
    idle: {
      title: 'Desativar chaves sem uso há',
      description:
        'Vale para chaves pessoais e do sistema criadas ou rotacionadas a partir de agora; as anteriores mantêm a regra que tinham. O responsável é avisado uma semana antes.',
      off: 'Desativado',
    },
    noLimit: 'Sem limite',
    readOnly:
      'Somente quem gerencia as chaves do sistema pode alterar as regras.',
    saved: 'Regras salvas',
    restored: 'Regra restaurada',
    failed: 'Não foi possível salvar as regras.',
    allowed: 'permitido',
    notAllowed: 'não permitido',
    sourceLabel: 'Origem:',
    source: {
      default: 'Padrão',
      config: 'config.yml',
      environment: 'Variável de ambiente',
      store: 'Salvo aqui',
      code: 'Código da aplicação',
    },
    reason: {
      environment: 'Altere {{name}} para mudar esta regra.',
      locked: 'Bloqueada pela implantação (config.locked).',
      notWritable: 'Definida pela implantação; altere-a no config.yml.',
    },
    restoreConfig: 'Restaurar o valor do config.yml ({{value}})',
    restoreDefault: 'Restaurar o padrão ({{value}})',
    storeDisabled:
      'Esta aplicação não salva configurações enquanto está em execução (config.store.type: none). Altere as regras no config.yml ou nas variáveis de ambiente API_KEYS_* e reinicie.',
    shadowed:
      'Salvo, mas uma variável de ambiente mantém o valor em uso: {{names}}.',
    errors: {
      conflict:
        'Outra pessoa alterou as configurações primeiro. As regras mais recentes foram carregadas; confira e salve novamente.',
      conflictPending:
        'Outra pessoa alterou as configurações primeiro e este servidor ainda não carregou a alteração. Suas alterações foram mantidas; salve novamente em instantes.',
      readOnly:
        'Esta aplicação não pode salvar as regras enquanto está em execução.',
      locked: 'A implantação bloqueia uma regra que você alterou.',
      invalid:
        'Uma regra está fora do intervalo. Confira os valores e salve novamente.',
      forbidden: 'Você não pode alterar as regras.',
      failed: 'Não foi possível salvar as regras.',
    },
    leave: {
      title: 'Descartar alterações não salvas?',
      description: 'Suas alterações nas regras de chaves não foram salvas.',
      keep: 'Continuar editando',
      discard: 'Descartar alterações',
    },
  },
  check: {
    systemKey: 'Chave do sistema',
    personalKey: 'Chave pessoal',
    systemIdentity: 'Chave do sistema',
    search: 'Pesquisar',
    change: 'Trocar',
    none: 'Nada encontrado',
    loadMore: 'Carregar mais ({{shown}} de {{total}})',
    loading: 'Carregando…',
  },
  create: {
    title: 'Nova chave pessoal',
    breadcrumb: 'Nova chave pessoal',
    name: 'Nome',
    namePlaceholder: 'Por exemplo: sincronização de relatórios',
    description: 'Descrição',
    descriptionPlaceholder: 'Opcional: qual máquina ou pipeline a usa',
    scope: 'Permissões',
    custom: 'Personalizado (recomendado)',
    customHint:
      'Escolha entre suas permissões atuais; elas não podem ser alteradas depois da criação. Selecione manualmente as ações sensíveis e de alto risco.',
    sameAsMe: 'Igual a mim',
    highRisk: 'Alto risco',
    sameAsMeHint:
      'Pela API, a chave pode fazer tudo o que seus papéis permitem, e as permissões dela acompanham as mudanças dos seus papéis.',
    sameAsMeKeeps:
      'Inclui todas as ações da API que seus papéis permitem, inclusive as sensíveis e as de alto risco, e segue todas as suas regras de dados.',
    sameAsMeNever:
      'Não inclui acesso às páginas nem a aprovação de códigos de dispositivo no navegador.',
    sameAsMeOff:
      'Desativado pelo administrador: é preciso escolher as permissões de cada chave pessoal. Se precisar desta opção, fale com o administrador.',
    sameAsMeOffManager:
      'Desativado: é preciso escolher as permissões de cada chave pessoal. Para ativar, vá para Configurações do sistema → Chaves de API → Regras de chaves e ative “Permitir que os membros criem chaves com todas as suas permissões”.',
    goToKeyRules: 'Ir para Regras de chaves',
    sameAsMeWarning:
      'Quem tiver esta chave poderá chamar a API com todas as suas permissões atuais e futuras, mas não poderá usá-la para entrar na sua conta ou gerenciá-la. Use-a apenas em scripts confiáveis no seu próprio dispositivo.',
    expiry: 'Expira em',
    days_one: '{{count}} dia',
    days_many: '{{count}} dias',
    days_other: '{{count}} dias',
    never: 'Nunca expira',
    neverDiscouraged: 'Uma chave que nunca expira não é recomendada.',
    maxDays_one: 'O administrador permite no máximo {{count}} dia.',
    maxDays_many: 'O administrador permite no máximo {{count}} dias.',
    maxDays_other: 'O administrador permite no máximo {{count}} dias.',
    template: 'Começar com um modelo…',
    quick: 'Configurações rápidas',
    everything: 'Tudo o que posso fazer',
    readOnly: 'Somente leitura',
    clear: 'Limpar',
    dataRules:
      'Os registros que a chave vê também dependem das regras de dados (acesso padrão, compartilhamento e restrição), exatamente como no seu caso.',
    records: 'Registros:',
    allRecords: 'Todos',
    selectedRecords_one: '{{count}} selecionado',
    selectedRecords_many: '{{count}} selecionados',
    selectedRecords_other: '{{count}} selecionados',
    noneSelected: 'Nada selecionado ainda',
    pickRecords: 'Limitar a alguns registros',
    moreRecords: 'Mostrar mais',
    searchRecords: 'Pesquisar',
    noRecords: 'Não há registros que você possa escolher',
    useAll: 'Todos os registros',
    nothingSelected: 'Escolha pelo menos uma permissão.',
    pickRequired: 'Escolha os registros de {{name}}.',
    submit: 'Criar chave',
    submitting: 'Criando…',
    failed: 'Não foi possível criar a chave.',
    errors: {
      API_KEY_CREATION_FORBIDDEN: 'Seu papel não permite criar chaves.',
      SAME_AS_ME_DISABLED:
        'Chaves com as mesmas permissões que você estão desativadas. Escolha o que a chave pode fazer.',
      KEY_SCOPE_EXCEEDS_YOURS:
        'A chave poderia fazer mais do que você pode agora. Recarregue a página e escolha novamente.',
      KEY_ACTION_HUMAN_ONLY:
        'Uma destas ações só pode ser realizada por uma pessoa.',
      EXPIRY_REQUIRED: 'Escolha quando a chave expira.',
      INVALID_EXPIRY: 'Escolha uma validade permitida pelo administrador.',
      NAME_REQUIRED: 'Informe um nome.',
      INVALID_NAME: 'O nome da chave pode ter no máximo 100 caracteres.',
      EMPTY_SCOPE: 'Escolha pelo menos uma permissão.',
      SYSTEM_KEY_SCOPE:
        'Uma chave do sistema não age como nenhum membro: dê a ela acesso a todos os registros ou aos selecionados, não a registros relativos a uma pessoa.',
      INVALID_OWNER: 'Escolha um membro ativo como responsável.',
      SYSTEM_KEY_MANAGED:
        'Esta chave é gerenciada em outro lugar: altere as permissões e rotacione-a por lá.',
    },
  },
  created: {
    title: 'Chave criada',
    onceOnly:
      'A chave só é exibida desta vez. Copie-a agora: depois de sair daqui, não será possível vê-la novamente, somente rotacioná-la.',
    secret: 'Chave',
    name: 'Nome',
    identity: 'Age como',
    you: 'Você ({{name}})',
    expires: 'Validade',
    example: 'Experimente',
    done: 'Já salvei a chave',
  },
  detail: {
    breadcrumb: 'Chave',
    key: 'Chave',
    expires: 'Validade',
    lastUsed: 'Último uso',
    description: 'Descrição',
    what: 'O que pode fazer',
    sameAsMe:
      'Esta chave pode realizar todas as ações da API que seus papéis permitem, inclusive as sensíveis, as de alto risco e as que você receber depois, com as mesmas regras de dados que você. Ela não inclui acesso às páginas nem a aprovação de códigos de dispositivo no navegador.',
    lapsed_one:
      '{{count}} permissão não funciona mais: você não a tem mais, então a chave também a perdeu. Ela volta quando você a recuperar.',
    lapsed_many:
      '{{count}} permissões não funcionam mais: você não as tem mais, então a chave também as perdeu. Elas voltam quando você as recuperar.',
    lapsed_other:
      '{{count}} permissões não funcionam mais: você não as tem mais, então a chave também as perdeu. Elas voltam quando você as recuperar.',
    fixed:
      'As permissões de uma chave pessoal não podem ser alteradas. Para dar mais permissões, crie uma nova chave e revogue esta.',
    records: 'Registros: {{records}}',
  },
};

export default resource;
