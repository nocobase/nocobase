import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ptBR: LocaleResource<typeof enUS> = {
  nav: {
    plugins: 'Plugins',
    pluginsDescription:
      'Os plugins que este aplicativo usa, suas versões e como ativar os demais.',
  },
  access: {
    section: 'Sistema',
    settings: { plugins: 'Plugins' },
    actions: { read: 'Visualizar' },
  },
  page: {
    title: 'Plugins',
    description:
      'Os plugins que este aplicativo usa. Ativar ou desativar um deles altera o código do aplicativo e só vale depois de reiniciá-lo, por isso esta página mostra os comandos a executar em vez de chaves.',
    deployed:
      'Para ativar um plugin, registre-o no projeto de origem e implante o aplicativo novamente.',
    attention_one: '{{count}} plugin precisa de atenção e aparece primeiro.',
    attention_other:
      '{{count}} plugins precisam de atenção e aparecem primeiro.',
    attention_many:
      '{{count}} plugins precisam de atenção e aparecem primeiro.',
    search: 'Pesquisar por nome ou pacote',
    refresh: 'Atualizar',
    refreshing: 'Atualizando…',
    empty: 'Nenhum plugin corresponde.',
  },
  filters: {
    label: 'Mostrar',
    all: 'Todos {{count}}',
    enabled: 'Ativados {{count}}',
    disabled: 'Não ativados {{count}}',
    attention: 'Precisam de atenção {{count}}',
  },
  columns: {
    plugin: 'Plugin',
    version: 'Versão',
    status: 'Status',
    actions: 'Ações',
  },
  groups: {
    enabled: 'Ativados {{count}}',
    disabled: 'Não ativados {{count}}',
  },
  status: {
    enabled: 'Ativado',
    skillsOnly: 'Ativado · Apenas Skills',
    enabledAttention: 'Ativado · Precisa de atenção',
    disabled: 'Não ativado',
    preinstalled: 'Não ativado · Pré-instalado',
    disabledAttention: 'Não ativado · Precisa de atenção',
    unknown: 'Não é possível saber · Recompilar',
    loading: 'Carregando',
    refreshing: 'Atualizando',
  },
  edition: {
    pro: 'Profissional',
    enterprise: 'Empresarial',
  },
  policy: {
    deprecated: 'Obsoleto',
  },
  reasons: {
    partialData:
      'Ativado só em parte: os dados e a API dele não estão registrados, então nada do que ele oferece carrega. Execute o comando de reparo para corrigir.',
    partialPages:
      'Ativado só em parte: as páginas dele não estão registradas, então não aparecem. Execute o comando de reparo para corrigir.',
    partialCli:
      'Ativado só em parte: faltam os comandos pnpm nocobase dele. Execute o comando de reparo para corrigir.',
    devDependency:
      'Está ativado, mas não é incluído na implantação do aplicativo, então o aplicativo em produção ficará sem ele. Execute o comando de reparo para corrigir.',
    notDeclared:
      'Está ativado, mas o package.json do aplicativo não o declara. Execute o comando de reparo para declará-lo novamente.',
    missingRequires_one:
      '“{{title}}” precisa de {{names}}, que não está ativado.',
    missingRequires_other:
      '“{{title}}” precisa de {{names}}, que não estão ativados.',
    missingRequires_many:
      '“{{title}}” precisa de {{names}}, que não estão ativados.',
    other:
      'Não está configurado por completo neste aplicativo. Execute o comando de ativação novamente para corrigir.',
    requiresFirst_one:
      'Ative antes: {{names}} (o comando de ativação já o inclui)',
    requiresFirst_other:
      'Ative antes: {{names}} (o comando de ativação já os inclui)',
    requiresFirst_many:
      'Ative antes: {{names}} (o comando de ativação já os inclui)',
    unknown:
      'Este aplicativo foi compilado antes de a compilação registrar quais plugins de linha de comando ele registra, então não é possível saber aqui se este está ativado. Execute pnpm build novamente e implante o aplicativo outra vez para vê-lo.',
  },
  actions: {
    commands: 'Comandos',
    commandsFor: 'Comandos de {{title}}',
    enable: 'Como ativar',
    enableFor: 'Como ativar {{title}}',
    close: 'Fechar',
  },
  commands: {
    referencesUnknown:
      'Esta implantação foi gerada antes de registrar quais plugins o próprio código da aplicação importa, então isso não pode ser verificado aqui. Se plugin unregister recusar no projeto de código-fonte, ele indica os arquivos a alterar primeiro.',
    title: 'Comandos de {{title}}',
    description:
      'Execute cada comando separadamente no diretório do código do aplicativo e depois reinicie-o; para o aplicativo em produção, compile e implante novamente.',
    fixTitle: 'Reparar',
    fix: 'Registra-o novamente em todos os lugares onde deve estar, corrigindo o que precisa de atenção.',
    updateTitle: 'Atualizar',
    update: 'Atualiza-o para a versão mais recente.',
    disableTitle: 'Desativar',
    unregister:
      'Desativa-o e o mantém como dependência de desenvolvimento; os dados dele são mantidos.',
    noDependents:
      'Nenhum plugin ativado depende dele, então ele pode ser desativado sozinho.',
    blockedByDependents_one:
      'Não pode ser desativado sozinho: {{names}} depende dele. Desative-os nesta ordem: {{order}}.',
    blockedByDependents_other:
      'Não pode ser desativado sozinho: {{names}} dependem dele. Desative-os nesta ordem: {{order}}.',
    blockedByDependents_many:
      'Não pode ser desativado sozinho: {{names}} dependem dele. Desative-os nesta ordem: {{order}}.',
    blockedByCode_one:
      'Ainda não pode ser desativado: o próprio código do aplicativo o importa em {{files}}. Remova essa importação primeiro.',
    blockedByCode_other:
      'Ainda não pode ser desativado: o próprio código do aplicativo o importa em {{files}}. Remova essas importações primeiro.',
    blockedByCode_many:
      'Ainda não pode ser desativado: o próprio código do aplicativo o importa em {{files}}. Remova essas importações primeiro.',
    restoreDependency:
      'A declaração dele está faltando no package.json do aplicativo. Execute o comando de reparo ou adicione {{packageName}} de volta a dependencies antes de desativá-lo.',
    optionalDependents_one:
      '{{names}} o usa de forma opcional. Continua funcionando sem ele, mas perde os recursos que precisam dele.',
    optionalDependents_other:
      '{{names}} o usam de forma opcional. Continuam funcionando sem ele, mas perdem os recursos que precisam dele.',
    optionalDependents_many:
      '{{names}} o usam de forma opcional. Continuam funcionando sem ele, mas perdem os recursos que precisam dele.',
  },
  enable: {
    title: 'Ativar {{title}}',
    description: 'Execute no diretório do código do aplicativo:',
    requires_one:
      '{{title}} precisa de {{names}}, que também ainda não está ativado; o comando o ativa primeiro.',
    requires_other:
      '{{title}} precisa de {{names}}, que também ainda não estão ativados; o comando os ativa primeiro.',
    requires_many:
      '{{title}} precisa de {{names}}, que também ainda não estão ativados; o comando os ativa primeiro.',
    optional_one:
      '{{names}} é opcional: {{title}} funciona sem ele e o usa para mais recursos depois que ele é ativado. O comando o deixa de fora.',
    optional_other:
      '{{names}} são opcionais: {{title}} funciona sem eles e os usa para mais recursos depois que eles são ativados. O comando os deixa de fora.',
    optional_many:
      '{{names}} são opcionais: {{title}} funciona sem eles e os usa para mais recursos depois que eles são ativados. O comando os deixa de fora.',
    development:
      'Desenvolvimento local: reinicie o pnpm dev depois de executar e recarregue esta página para vê-lo ativado.',
    live: 'Aplicativo em produção: faça commit da alteração, execute pnpm build --tar e atualize com o instalador.',
    data: 'A primeira inicialização cria as tabelas dele. Se depois for desativado com plugin unregister, os dados são mantidos.',
  },
  dialog: {
    copy: 'Copiar',
    copied: 'Copiado',
    copyLine: 'Copiar {{line}}',
    copiedLine: '{{line}} copiado',
    copyFailed: 'Não foi possível copiar; selecione o comando e copie-o.',
    close: 'Entendi',
  },
  listFeedback: {
    clear: 'Limpar filtros',
    loading: 'Carregando plugins',
    refreshFailed: 'Falha ao atualizar; mostrando os plugins carregados antes',
    retry: 'Tentar novamente',
    retrying: 'Tentando novamente…',
    signIn: 'Entrar',
    empty: 'Nenhum plugin',
    noResults: 'Nenhum plugin corresponde',
    forbidden: 'Você não tem permissão para visualizar plugins',
    unauthenticated: 'Sua sessão expirou; entre novamente',
    failed: 'Não foi possível carregar os plugins',
  },
  pendingFeedback: {
    longWait:
      'Isto está demorando mais que o normal. Você pode continuar esperando.',
    working: 'Processando…',
  },
};

export default ptBR;
