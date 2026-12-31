import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ptBR: LocaleResource<typeof enUS> = {
  openAgentSettings: 'Abrir configurações de agentes',
  actionEditor: {
    title: 'Ações do agente',
    scopeTitle: 'Escopo de permissões',
    hint: 'O agente só executa ações selecionadas que a pessoa que o iniciou também pode executar.',
    app: 'Ações de negócio',
    portals: 'Portais',
    settings: 'Configurações do sistema',
    optIn:
      'Sem acesso por padrão. A predefinição substitui a seleção por verificações somente leitura.',
    preset: 'Diagnóstico somente leitura',
    clear: 'Limpar seleção',
    all: 'Todas',
    granted: 'Permitidas',
    risk: 'Risco',
    search: 'Buscar ações',
    default: 'Padrão',
    empty: 'Nenhuma ação encontrada',
    scopes: {
      callerBusiness: {
        title: 'Seguir usuário atual (somente operações de negócio)',
        description:
          'Acompanha dinamicamente as permissões de negócio do usuário ativo (exclui configurações do sistema e ações de alto risco). Novos módulos de negócio funcionam automaticamente.',
      },
      custom: {
        title: 'Escopo personalizado',
        description:
          'Escolha exatamente as ações que este agente pode executar, sempre na interseção com as permissões do usuário ativo. Configurações do sistema são habilitadas aqui.',
      },
    },
    templates: {
      businessReadOnly: 'Operações de negócio somente leitura',
      opsReadOnly: 'Diagnóstico somente leitura (Configurações do sistema)',
    },
    hidden: 'Ações ocultas exclusivas para pessoas',
  },
  myConversations: 'Minhas conversas',
  fileUsage: 'Anexos do chat',
  skillFileUsage: 'Arquivos das habilidades',
  modelSuggestions: {
    design:
      'Raciocínio mais forte: propostas, arquitetura, investigações difíceis e revisão de alterações importantes; também implementação comum e alterações entre pacotes.',
    large:
      'Implementações maiores, alterações entre pacotes, refatoração e implementação comum; também propostas, revisão de código e pequenas alterações.',
    review:
      'Revisão de código e análise de falhas de CI; também propostas e investigações difíceis.',
    routine:
      'Implementação comum, pequenas correções, testes e textos; também análise de falhas de CI.',
    small:
      'Pequenas alterações, edições mecânicas e testes, baratos e rápidos; também análise de falhas de CI.',
    explanation:
      'Compreensão de requisitos, explicações e redação de propostas.',
  },
  goodAtTemplates: {
    fill: 'Preencher com modelo',
    design: 'Design e revisão',
    large: 'Implementação maior',
    review: 'Revisão de código e CI',
    routine: 'Implementação comum',
    small: 'Pequenas alterações',
    explanation: 'Explicações e propostas',
    undo: 'Desfazer',
  },
  actions: {
    back: 'Voltar',
    cancel: 'Cancelar',
    close: 'Fechar',
    done: 'Concluir',
    delete: 'Excluir',
    edit: 'Editar',
    save: 'Salvar',
  },
  common: {
    filters: 'Filtros',
    refresh: 'Atualizar',
    cancel: 'Cancelar',
    copy: 'Copiar',
    copied: 'Copiado',
    save: 'Salvar',
    close: 'Fechar',
    create: 'Criar',
    createNamed: 'Criar "{{name}}"',
    creating: 'Criando…',
    noOptions: 'Sem opções',
    forbidden: 'Você não tem permissão para fazer isso.',
    loading: 'Carregando',
    notFound: 'Já não existe.',
    requestFailed: 'A solicitação falhou. Tente novamente.',
    retry: 'Tentar novamente',
    secretKept: 'Definir — deixe em branco para mantê-lo',
  },
  status: { loading: 'Carregando' },
  unsavedChanges: {
    description: 'O que você digitou não foi enviado e será perdido.',
    discard: 'Descartar',
    keepEditing: 'Continue editando',
    title: 'Descartar alterações não salvas?',
  },
  errors: {
    boundRunnerIncompatible:
      'Este ambiente não pode executar o Agent selecionado. Troque de ambiente para continuar.',
    CONFLICT: 'Entretanto mudou. Recarregue e tente novamente.',
    REVISION_CONFLICT: 'Entretanto mudou. Recarregue e tente novamente.',
    FORBIDDEN: 'Você não tem permissão para fazer isso.',
    AGENT_NOT_FOUND: 'Já não existe.',
    RUN_NOT_FOUND: 'Já não existe.',
    SKILL_NOT_FOUND: 'Já não existe.',
    SKILL_VERSION_NOT_FOUND: 'Já não existe.',
    CONVERSATION_NOT_FOUND: 'Já não existe.',
    RUNNER_NOT_FOUND: 'Já não existe.',
    VARIABLE_NOT_FOUND: 'Já não existe.',
    MODEL_SERVICE_NOT_FOUND: 'Já não existe.',
    SCOPE_NOT_FOUND: 'Já não existe.',
    INVALID_INPUT: 'Alguns valores não são válidos.',
    SECRETS_KEY_MISSING:
      'Variáveis ​​não podem ser salvas ou mostradas: o servidor não possui chave secreta. Peça a um administrador para definir secrets.keys na configuração do aplicativo.',
    details: {
      AGENT_EXISTS: 'Este modelo já tem um agente.',
      AGENT_CHAT_LIMITED:
        'O agente padrão da equipe precisa estar disponível para todos.',
      AGENT_MANAGED: 'Esta ação não está disponível para este agente.',
      CHAT_AGENT_UNAVAILABLE: 'Este Chat Agent não está disponível.',
      EFFORT_UNSUPPORTED:
        'Este agente não aceita o nível de raciocínio escolhido. Escolha outro.',
      MODEL_KEY_REQUIRED:
        'Insira a chave de API novamente após alterar o provedor, o protocolo, o host ou a porta.',
      MODEL_UNAVAILABLE: 'Este modelo não está disponível.',
      NO_CHAT_AGENT: 'Não há nenhum Chat Agent que você possa usar.',
      SERVICE_UNAVAILABLE:
        'Este serviço de modelos não existe ou está desativado.',
      NO_CHAT_MODEL: 'Nenhum modelo de chat ativo está configurado.',
      SKILL_ARCHIVE_INVALID: 'Este arquivo não é um ZIP que possa ser lido.',
      SKILL_FILE_MISSING:
        'O arquivo ZIP não tem SKILL.md na raiz nem na única pasta superior.',
      SKILL_TOO_LARGE: 'A habilidade excede o tamanho total permitido.',
      SKILL_TOO_MANY_FILES: 'A habilidade tem arquivos demais.',
      tooLarge: 'Um arquivo da habilidade excede o tamanho permitido.',
    },
    AGENT_TEAM_DEFAULT:
      'Este agente é o Agent padrão da equipe. Escolha outro padrão acima primeiro.',
  },
  modelChecks: {
    timeout: 'o tempo de espera se esgotou',
    unreachable: 'não foi possível conectar ao provedor',
    httpStatus: 'o provedor respondeu HTTP {{status}}',
    noApiKey: 'o serviço não tem chave de API',
    baseUrlRequired: 'o provedor precisa de uma URL base',
    invalidModelList: 'a lista de modelos do provedor não é um JSON válido',
    badResponse: 'não foi possível ler a resposta do provedor',
    noVector: 'o modelo não retornou nenhum vetor',
    wrongDimensions:
      'o modelo retornou vetores de {{size}} dimensões, não de {{dimensions}}',
    providerUnavailable:
      'o provedor “{{provider}}” não está disponível: o plugin dele não está instalado ou ativado',
    kindUnsupported: '{{provider}} não oferece modelos deste tipo',
    unexpected: 'motivo desconhecido',
  },
  command: {
    copy: 'Copiar comando',
    copied: 'Copiado',
    copyFailed:
      'Não foi possível copiar. Selecione o comando e copie-o você mesmo.',
  },
  tools: {
    claude: 'Claude Code',
    codex: 'Codex',
    opencode: 'OpenCode',
    pi: 'Pi',
    antigravity: 'Antigravity CLI',
    'command-code': 'Command Code',
    trae: 'TRAE CLI',
    gemini: 'Gemini CLI',
    copilot: 'GitHub Copilot',
    cursor: 'Cursor',
    qwen: 'Qwen Code',
    kimi: 'Kimi CLI',
    codebuddy: 'CodeBuddy Code',
    qoder: 'Qoder CLI',
    goose: 'Goose',
    auggie: 'Auggie',
    droid: 'Factory Droid',
    kilo: 'Kilo Code',
    cline: 'Cline',
    amp: 'Amp',
    vibe: 'Mistral Vibe',
    dsh: 'DeepSeek Harness',
  },
  agents: {
    unavailableNow: 'Indisponível agora',
    title: 'Agentes',
    display: {
      search: 'Pesquisar modelos ou provedores',
      select: 'Selecione {{name}}',
      showDisabled: 'Mostrar desabilitados',
      hideDisabled: 'Ocultar desabilitados',
    },
    filterLabel: 'Mostrar Agents',
    filters: {
      all: 'Todos {{count}}',
      enabled: '{{count}} habilitado',
      unreported: 'Nenhum ambiente de execução {{count}}',
      disabled: 'Desabilitada',
      enabledOnly: 'Habilitada',
    },
    loadFailed: 'Não foi possível carregar os Agents',
    loadMore: 'Carregar mais',
    emptyTitle: 'Nenhum Agent ainda',
    noneEnabled: 'Nenhum agente ativado',
    noneEnabledHint:
      'Todos os agentes estão desativados. Mude o filtro de estado para vê-los.',
    columns: {
      agent: 'Agente',
      goodAt: 'Bom em',
      where: 'Onde funciona',
      effort: 'Nível de raciocínio',
      state: 'Status',
      chatRoles: 'Quem pode conversar',
    },
    where: {
      none: 'Sem ambiente de execução',
      team_one: 'Executor da equipe {{count}}',
      team_other: 'Executores da equipe {{count}}',
      personal_one: 'Executor pessoal {{count}} online',
      personal_other: 'Executores pessoais {{count}} online',
      both: 'Equipe {{team}} · Pessoal {{personal}}',
      names: '{{names}}',
      noneOnline: 'Nenhum ambiente de execução online agora',
      personalOnly: 'Somente ambientes de execução pessoais',
      lastReported: 'Último relatório {{when}}',
      team_many: 'Executores da equipe {{count}}',
      personal_many: 'Executores pessoais {{count}} online',
    },
    state: {
      enabled: 'Habilitado',
      disabled: 'Desabilitado',
      unreported: 'Sem ambiente de execução',
    },
    effort: {
      default: 'Padrão da ferramenta',
      off: 'Desligado',
      none: 'Desligado',
      minimal: 'Mínimo',
      low: 'Baixo',
      medium: 'Médio',
      high: 'Alto',
      xhigh: 'Extra alto',
      max: 'Máx.',
      ultra: 'Ultra',
    },
    enable: {
      reportedBy_one:
        'Ambientes online que o informaram ({{count}}): {{names}}.',
      reportedBy_other:
        'Ambientes online que o informaram ({{count}}): {{names}}.',
      noRunnerNow: 'Nenhum ambiente de execução que o tenha está online agora.',
      effortHint: 'O nível com que o agente executa o trabalho.',
      personalOnly:
        'Só ambientes pessoais o têm: ele só aceita trabalho iniciado pelos donos desses ambientes.',
      reportedBy_many:
        'Ambientes online que o informaram ({{count}}): {{names}}.',
    },
    edit: {
      title: 'Editar {{name}}',
      enabled: 'Habilitado',
      done: '{{name}} salvo',
      model: 'Modelo',
    },
    available: {
      open: 'Adicionar Agent',
      status: {
        available: 'Disponível',
        needsSetup: 'Precisa de configuração',
        versionTooOld: 'Versão muito antiga',
        failed: 'Detecção falhou',
      },
      setupUnknown:
        'Esta ferramenta precisa ser configurada, mas não sabemos o comando para isso.',
      upgradeAdvice:
        'Atualize a ferramenta e seu adaptador ACP no ambiente e atualize a detecção.',
      noDetail: 'A ferramenta não deu mais detalhes.',
      runners_one: '{{count}} ambiente de execução',
      runners_other: '{{count}} ambientes de execução',
      runners_many: '{{count}} ambientes de execução',
    },
    chatRoles: {
      label: 'Quem pode conversar',
      everyone: 'Todos os membros',
      roles: 'Funções específicas',
      placeholder: 'Escolher funções',
      hint: 'Os membros sem essas funções não veem o agente no painel de chat nem podem iniciar uma conversa com ele. A permissão de gerenciar agentes não altera esse acesso. Somente o usuário root pode conversar com todos os agentes.',
      required: 'Escolha pelo menos uma função.',
    },
    detail: {
      view: 'Visualizar',
      viewFor: 'Ver {{name}}',
      readOnly:
        'Você pode visualizar este agente. Somente quem gerencia agentes pode alterá-lo.',
      unsaved: 'Alterações não salvas',
      unsavedRisky:
        'Alterações não salvas, incluindo ações de alto risco ou do sistema',
      discard: 'Descartar alterações',
      tabs: {
        basic: 'Configurações básicas',
        permissions: 'Permissões de ação',
        settings: 'Configurações',
        actions: 'Ações de negócio',
        skills: 'Habilidades padrão',
        runs: 'Execuções',
      },
      actionsHint:
        'Todos os agentes têm as mesmas ações, declaradas pelos plugins do aplicativo. Um agente só age onde a pessoa que o acionou também pode agir: para permitir que alguém faça algo por meio de um agente, conceda isso à função dessa pessoa em',
      actionsRoles: 'Funções e permissões',
      actionsHumanOnly: 'Somente pessoas',
      actionsNone: 'Este agente não tem ações de negócio.',
      reachTitle: 'Prévia para uma pessoa',
      reachPick: 'Escolha uma pessoa',
      reachHint:
        'Escolha uma pessoa para ver quais destas ações ela poderia realizar por meio deste agente.',
      reachUnavailable: 'A prévia não está disponível.',
      reachAll: '{{name}} poderia fazer tudo isso por meio deste agente.',
      reachNone:
        'As funções de {{name}} não concedem nenhuma destas ações, então este agente não pode fazer nada por essa pessoa.',
      reachSome: 'Riscado: não concedido às funções de {{name}}. Conceda em',
      skillsHint:
        'Habilidades padrão da equipe usadas em cada execução de todos os agentes. Você pode alterá-las na página de habilidades.',
      skillsNone: 'A equipe ainda não tem habilidades padrão.',
      skillsUnavailable:
        'Você precisa de permissão de leitura para ver as habilidades.',
    },
    kinds: {
      all: 'Todos',
      chat: 'Chat Agent',
      coding: 'Coding Agent',
      filterLabel: 'Filtrar por tipo',
      badgeChat: 'Chat',
      badgeCoding: 'Coding',
      chatHint:
        'Responde perguntas, consulta dados e realiza operações de negócio conforme suas permissões. Não precisa de ambiente de execução.',
      codingHint:
        'Com uma ferramenta de programação, lê e grava arquivos do projeto e executa comandos e testes. Conecte antes um ambiente de execução.',
    },
    search: 'Buscar agentes',
    pageDescription:
      'Um Chat Agent se conecta pela chave de API de um provedor de modelos: responde perguntas, consulta dados e executa ações de negócio conforme as permissões do usuário. Um Coding Agent usa uma ferramenta de programação em um ambiente de execução: lê e escreve arquivos, executa comandos e testes no diretório do projeto.',
    goodAtHint:
      'Diga para que este agente serve e para que não serve: isso é lido ao escolher um agente.',
    unusable: {
      modelUnavailable:
        'O serviço de modelos “{{service}}” não tem {{model}} marcado como modelo de chat. Marque-o em Serviços de modelos.',
      serviceOff:
        'O serviço de modelos “{{service}}” está desativado. Ative-o em Serviços de modelos.',
      serviceNoKey:
        'O serviço de modelos “{{service}}” ainda não tem uma chave de API.',
      serviceGone:
        'O serviço de modelos foi excluído. Exclua este Agent ou adicione um com outro modelo.',
    },
    source: {
      label: 'Origem',
      gone: 'Serviço de modelos removido',
      serviceUnavailable: '{{service}} · indisponível',
      serviceOff: '{{service}} · desativado',
      serviceNoKey: '{{service}} · sem chave de API',
      modelUnavailable: '{{service}} · modelo não marcado como chat',
      coding: '{{tool}} · {{where}}',
      service: 'Provedor',
      tool: 'Ferramenta de programação',
      keySet: 'Chave de API definida',
      keyMissing: 'Sem chave de API',
      test: 'Testar conexão',
      testOk: 'A conexão funciona',
      testFailed: 'Falha na conexão: {{message}}',
      readOnly:
        'A origem não pode mudar: para usar outro modelo, adicione um novo agente.',
      runners: 'Ambientes de execução',
      chatSubtitle:
        'Usa a API de {{service}}; não precisa de ambiente de execução',
      codingSubtitle: 'Fornecido por {{tool}} em ambientes de execução',
    },
    effortModelDefault: 'Padrão do modelo',
    add: {
      title: 'Adicionar agente',
      type: 'Tipo',
      models: 'Modelos',
      search: 'Pesquisar entre {{count}} modelos para adicionar',
      clearSearch: 'Limpar pesquisa',
      noMatch: 'Nenhum modelo corresponde a “{{query}}”.',
      connected: 'Conectado',
      ready: 'Disponível',
      new: 'Novo',
      chosen: '{{count}} selecionado(s)',
      total_one: '{{count}} no total',
      total_other: '{{count}} no total',
      total_many: '{{count}} no total',
      addedCount_one: '{{count}} adicionados',
      addedCount_other: '{{count}} adicionados',
      addedCount_many: '{{count}} adicionados',
      allAdded: 'Todos adicionados',
      allAddedService: 'Todos os modelos deste serviço têm um agente ativado',
      allAddedTool: 'Todos os modelos desta ferramenta têm um agente ativado',
      addedAs: 'Adicionado como',
      addedTag: 'Adicionado',
      addedCountDisabled: '{{count}} adicionados ({{disabled}} desativados)',
      disabledTag: 'Desativado',
      existingAgent: 'Agente existente:',
      existingDisabled: ' (desativado)',
      willEnable: 'Será ativado:',
      keepSettings: ', mantendo as configurações',
      autoAdded: 'Adicionado automaticamente',
      lockedHint: 'Já adicionado; não pode ser removido aqui.',
      matches_one: '{{count}} resultado',
      matches_other: '{{count}} resultados',
      matches_many: '{{count}} resultados',
      fromService: 'Modelos deste serviço',
      fromTool:
        'Modelos desta ferramenta, conforme os ambientes de execução os detectam',
      testConnection: 'Testar conexão',
      connectionOk: 'A conexão funciona.',
      connectionFailed: 'Falha na conexão: {{message}}',
      editService: 'Editar em Serviços de modelos',
      viewRuntimes: 'Ver ambientes de execução',
      selectAll: 'Selecionar todos os que podem ser adicionados',
      selectNone: 'Limpar seleção',
      goodAt: 'Pontos fortes: {{text}}',
      tags: { webSearch: 'Pesquisa na web' },
      showMore: 'Mostrar mais {{count}}',
      orSearch: 'ou pesquise acima',
      notOfferedNow:
        'Nenhum ambiente de execução o oferece mais, então ficou como estava.',
      noMatchAsk:
        'Nenhum modelo corresponde a “{{query}}”. Para usar um modelo que não está na lista, peça a um administrador para adicioná-lo em Serviços de modelos.',
      noModels:
        'Nenhum modelo obtido: este provedor pode não listar seus modelos. Adicione-os pelo ID do modelo.',
      byId: {
        open: '+ Adicionar por ID do modelo',
        openHint:
          'Para um modelo que não está na lista: um novo, ou um em um proxy ou implantação privada',
        title: 'Adicionar por ID do modelo a {{title}}',
        placeholder: 'Por exemplo deepseek-r2-preview',
        add: 'Adicionar',
        hint: 'O ID do modelo na API do provedor, diferenciando maiúsculas e minúsculas. Marcado, entra nos modelos deste serviço ao adicionar.',
        empty: 'Informe um ID de modelo.',
        added: '{{title}} já tem este modelo, adicionado como {{agent}}.',
        listed: '{{title}} já tem este modelo; ele está marcado na lista.',
        done: '{{id}} selecionado para {{title}}. Ele será adicionado ao serviço quando você adicionar o agente.',
        tag: 'Adicionado por ID',
        remove: 'Remover',
        onSubmit: 'Entra nos modelos de {{title}} com um agente ao adicionar',
        off: 'Não é adicionado a este serviço se não for marcado',
        noMatch:
          'Nenhum modelo corresponde a “{{query}}”. Adicione-o pelo ID do modelo:',
        addTo: '+ Adicionar {{id}} a {{title}}',
        count: ' ({{n}} por ID)',
      },
      unavailable: { keyMissing: 'Sem chave de API', disabled: 'Desligado' },
      why: {
        keyMissing:
          'Falta a chave de API: conecte-o para adicionar os modelos abaixo.',
        disabled:
          'Este serviço está desativado: ative-o para adicionar os modelos abaixo.',
        signIn:
          'Esta ferramenta ainda não está conectada: entre para adicionar os modelos abaixo.',
        setup:
          'Esta ferramenta ainda não está configurada: configure-a para adicionar os modelos abaixo.',
        tooOld:
          'A versão desta ferramenta é antiga demais: atualize-a para adicionar os modelos abaixo.',
        failed:
          'Não foi possível verificar esta ferramenta: corrija o problema abaixo e verifique novamente.',
      },
      fix: {
        checkingOn: 'Detectando novamente em {{names}}…',
        detected: '{{title}} foi detectado novamente.',
        stillUnavailable: '{{title}} ainda não pode ser usado: {{reason}}.',
        askOwner:
          'Peça ao dono do ambiente de execução para detectar novamente.',
        keyPlaceholder: 'Cole a chave de API de {{title}}',
        saveKey: 'Salvar e conectar',
        connectFailed: 'Falha na conexão: {{message}}. Nada foi salvo.',
        enable: 'Ligar',
        runOnRuntime:
          'Execute isto no ambiente de execução e verifique novamente:',
        recheck: 'Verificar novamente',
      },
      fixed: {
        ready: '{{title}} agora está disponível.',
        connected:
          '{{title}} está conectado: {{count}} modelos de chat encontrados.',
        enabled: '{{title}} está ligado.',
      },
      askAdminFix: 'Peça a um administrador para corrigir isso.',
      addService: '+ Adicionar serviço de modelos',
      addServiceHint: 'Não é o modelo que você quer?',
      addRuntime: '+ Adicionar ambiente de execução',
      addRuntimeHint: 'Outra ferramenta de programação ou máquina?',
      firstStep: 'Comece aqui',
      askAdminService:
        'Ainda não há serviço de modelos que você possa usar. Peça a um administrador para adicionar um.',
      askAdminRuntime:
        'Ainda não há ambiente de execução que você possa usar. Peça a um administrador para adicionar um.',
      unreachable: {
        title: 'Não foi possível conectar a {{title}}',
        hint: 'O servidor do aplicativo não recebeu resposta, portanto a chave de API não foi verificada. Verifique a rede ou o proxy do servidor, ou a Base URL, e tente novamente. Nada foi salvo.',
        detail: 'Detalhes: {{message}}',
      },
      serviceForm: {
        addedById:
          'Serviço de modelos {{title}} adicionado por meio de {{id}}, marcado abaixo.',
        byIdLabel:
          'O provedor não lista seus modelos? Conecte com um ID de modelo',
        connectById: 'Conectar com este modelo',
        byIdHint:
          'O modelo recebe uma pergunta curta com esta chave; nada é salvo se ele não responder.',
        addedNoModels:
          'Serviço de modelos {{title}} adicionado. Nenhum modelo de chat encontrado. Adicione um por ID.',
        intro:
          'Ainda não há serviço de modelos. Um Chat Agent responde pela API de um serviço de modelos: escolha um provedor e cole a chave de API; os modelos de chat dele aparecem nesta lista assim que ele se conectar.',
        provider: 'Provedor',
        apiKey: 'Chave de API',
        keyPlaceholder: 'Cole a chave de API',
        baseUrl: 'Base URL',
        baseUrlHint:
          'Deixe vazio para usar {{url}}. Para um proxy ou uma implantação privada.',
        baseUrlRequired:
          'O endereço da API do provedor, começando com http:// ou https://.',
        customUrl: 'Base URL personalizada (proxy ou implantação privada)',
        connect: 'Conectar e buscar modelos',
        connecting: 'Conectando e buscando modelos…',
        savedAs:
          'O serviço será salvo como “{{title}}” e ativado. Você pode alterar o nome e outras configurações em Serviços de modelos.',
        failed: 'Falha na conexão: {{message}}. Nada foi salvo.',
        added:
          'Serviço de modelos {{title}} adicionado: {{count}} modelos de chat encontrados.',
      },
      runtime: {
        fixHint: 'Depois de corrigido, os modelos aparecem na lista.',
        joinedNoneFix:
          '{{name}} entrou · corrija {{needs}} para adicionar os modelos',
        signIn: 'Requer login',
        intro:
          'Ainda não há ambiente de execução. Um ambiente de execução é um computador ou servidor com ferramentas de programação instaladas, onde os Coding Agents leem e gravam arquivos e executam comandos.',
        chooseTitle: 'Ferramentas de programação e escopo de uso',
        slotsSummary: 'até {{slots}} ao mesmo tempo',
        moreTools: 'mais {{count}}…',
        change: 'Alterar',
        installTitle: 'Instalar naquela máquina',
        installLocked: 'Exibido quando o comando for gerado',
        installDone: 'Comando de instalação executado',
        orRun: 'Ou execute isto naquela máquina:',
        waitTitle: 'Aguardando a conexão',
        resultTitle: 'Resultado da conexão',
        waiting: 'Aguardando o ambiente de execução se conectar…',
        checking:
          '{{name}} está conectado; verificando as ferramentas de programação…',
        closeHint:
          'Você pode fechar esta janela: quando o ambiente de execução se conectar, ele aparecerá na página Ambientes de execução, e os modelos dele estarão nesta lista na próxima vez que você abri-la.',
        found_one:
          '{{name}} está conectado: {{count}} ferramenta de programação encontrada.',
        found_other:
          '{{name}} está conectado: {{count}} ferramentas de programação encontradas.',
        found_many:
          '{{name}} está conectado: {{count}} ferramentas de programação encontradas.',
        newTool_one: 'Nova ferramenta · {{count}} modelo',
        newTool_other: 'Nova ferramenta · {{count}} modelos',
        newTool_many: 'Nova ferramenta · {{count}} modelos',
        known: 'Já listado · ambientes de execução {{from}} → {{to}}',
        othersWork: 'Os outros ambientes de execução continuam funcionando',
        runOn: 'Execute isto em {{name}}:',
        readyHint: 'Os modelos deles já podem ser adicionados.',
        loginHint: 'Depois de fazer login, os modelos dela aparecem na lista.',
        goToModels: 'Escolher modelos →',
        later: 'Depois',
        noneFound:
          '{{name}} está conectado, mas nenhuma destas ferramentas foi encontrada: {{tools}}.',
        noneHint:
          'Naquela máquina, verifique se as ferramentas estão instaladas e rodam diretamente em um terminal (no PATH) e verifique novamente. Ou volte e escolha outras ferramentas.',
        chooseAgain: 'Escolher outras ferramentas',
        joined: '{{name}} entrou · {{ready}} podem ser adicionados',
        joinedSome:
          '{{name}} entrou · {{ready}} pode ser adicionado, {{needs}} precisa de atenção',
        joinedNone: '{{name}} entrou · faça login para adicionar os modelos',
      },
      defaults: {
        title: 'Adicionar com as configurações padrão',
        later: 'Altere depois nas configurações do agente',
        labels: {
          name: 'Nome',
          goodAt: 'Pontos fortes',
          effort: 'Nível de raciocínio',
          audience: 'Quem pode conversar',
          actionScope: 'Permissões de ação',
          webSearch: 'Pesquisa na web',
          permission: 'Permissões',
          where: 'Onde é executado',
          state: 'Status',
        },
        chat: {
          name: '“Serviço · Modelo”, como DeepSeek · DeepSeek V4 Pro',
          goodAt: 'A sugestão, ou vazio quando não houver',
          effort: 'Padrão do modelo',
          audience: 'Todos os membros',
          actionScope: 'Seguir usuário atual (somente operações de negócio)',
          webSearch: 'Ligada para modelos que podem pesquisar na web',
          state: 'Habilitado imediatamente',
        },
        coding: {
          name: '“Ferramenta · Modelo”, como Claude · Sonnet 5.5',
          goodAt: 'A sugestão, ou vazio quando não houver',
          permission: 'Editar código',
          effort: 'Padrão do modelo',
          where: 'Qualquer ambiente de execução disponível',
          audience: 'Todos os membros',
          actionScope: 'Seguir usuário atual (somente operações de negócio)',
          state: 'Habilitado imediatamente',
        },
      },
      hint: 'Marque modelos: cada um vira um agente.',
      hintNoService: 'Adicione primeiro um serviço de modelos',
      hintNoRuntime: 'Conecte primeiro um ambiente de execução',
      selected_one: '{{count}} selecionado',
      selected_other: '{{count}} selecionados',
      selected_many: '{{count}} selecionados',
      submit: 'Adicionar',
      submitCount_one: 'Adicionar {{count}}',
      submitCount_other: 'Adicionar {{count}}',
      submitCount_many: 'Adicionar {{count}}',
      done_one: '{{count}} agente adicionado.',
      done_other: '{{count}} agentes adicionados.',
      done_many: '{{count}} agentes adicionados.',
      goChat: 'Conversar agora',
      partial:
        '{{succeeded}} adicionado(s), {{failed}} não puderam ser adicionados.',
      selectedEnable: '{{count}} selecionados: ativar {{enable}} desativados',
      selectedMixed:
        '{{count}} selecionados: {{create}} novos, ativar {{enable}} desativados',
      submitEnable: 'Ativar {{count}}',
      submitMixed: 'Adicionar {{create}}, ativar {{enable}}',
      doneEnable_one: '{{count}} agente ativado.',
      doneEnable_other: '{{count}} agentes ativados.',
      doneEnable_many: '{{count}} agentes ativados.',
      doneMixed: '{{create}} adicionados e {{enable}} agentes ativados.',
      serviceManageRequired:
        'Adicionar um modelo que o serviço ainda não oferece exige permissão para gerenciar serviços de modelos.',
    },
    menu: {
      label: 'Ações',
      actionsFor: 'Ações para {{name}}',
      enable: 'Ativar',
      disable: 'Desativar',
      enabled: '{{name}} foi ativado',
      disabled: '{{name}} foi desativado',
      statusHint:
        'Você também pode ativar ou desativar este agente no menu da lista.',
    },
    settings: {
      name: 'Nome',
      capabilities: 'Recursos',
      webSearch: 'Pesquisa na web',
      webSearchHint: 'Pode pesquisar na web ao responder',
      webSearchUnsupported: 'Este modelo não pesquisa na web',
      sandbox: 'Sandbox',
      sandboxHint:
        'Sempre ativado: executa scripts e trata arquivos em um ambiente isolado, com as habilidades padrão.',
      permission: 'Permissões',
      permissions: {
        plan: 'Ler e planejar',
        acceptEdits: 'Editar código',
        bypass: 'Sem restrições',
      },
      permissionHints: {
        plan: '“Ler e planejar”: lê o código e planeja; não altera arquivos.',
        acceptEdits:
          '“Editar código”: altera arquivos no diretório de trabalho; comandos seguem a política local do ambiente.',
        bypass:
          '“Sem restrições”: executa qualquer comando sem perguntar, dentro da política local do ambiente.',
      },
      actionsNote:
        'As ações de negócio seguem as permissões de quem conversa em',
      rolesLink: 'Papéis e permissões',
      skillsNote: '; as habilidades são as',
      skillsLink: 'habilidades padrão globais',
      delete: 'Excluir',
      deleteTitle: 'Excluir {{name}}?',
      deleteDescription:
        'Esta ação não pode ser desfeita. Você pode adicionar o modelo novamente em Adicionar agente. Se quiser deixar de usá-lo temporariamente, desative-o.',
      deleted: '{{name}} excluído',
      nameRequired: 'Informe um nome.',
    },
    teamDefault: {
      label: 'Agente padrão da equipe',
      none: 'Nenhum (o primeiro Chat Agent disponível)',
      hint: 'Novas conversas usam este agente quando não há seleção atual ou lembrada nem agente padrão pessoal. Apenas um agente ativo com o qual todos os membros possam conversar pode ser o padrão da equipe.',
      saved: 'Agente padrão da equipe salvo',
      badge: 'Padrão da equipe',
      stale: 'Não atende mais aos requisitos',
      loadFailed: 'Não foi possível carregar o Agent padrão da equipe',
    },
    clearFilters: 'Limpar filtros',
    emptyDescription:
      'Adicione um Chat Agent a partir de um serviço de modelos, ou um Coding Agent a partir de uma ferramenta de código relatada por um ambiente de execução.',
    emptyReadOnly:
      'Nenhum agente foi adicionado ainda. Peça a um administrador para adicionar um.',
    noMatch: 'Nenhum agente corresponde à pesquisa ou aos filtros.',
  },
  agentSkills: {
    title: 'Habilidades',
    description:
      'Manuais que o Agent lê quando uma tarefa corresponde à sua descrição. Colocado em seu diretório de trabalho antes de cada execução.',
    manage: 'Gerenciar habilidades',
    placeholder: 'Selecionar habilidades',
    empty: 'Nenhuma habilidade ainda.',
    save: 'Salvar habilidades',
    descriptionOnline:
      'Manuais que o Agent lê quando uma tarefa corresponde à sua descrição, em uma sandbox somente leitura no servidor.',
  },
  brief: {
    preview: 'Pré-visualização do prompt completo',
    previewTitle: 'Pré-visualização do prompt completo',
    previewDescription:
      'Que série deste Agent seria enviada agora, sobre um assunto inventado. Nada está na fila.',
    scenario: 'Cenário',
    sample:
      'Sobre um assunto inventado: {{subject}}. Os valores marcados como [amostra] são compostos.',
    previewFailed: 'Não foi possível renderizar o prompt completo.',
    system: 'Solicitação do sistema',
    showAs: 'Mostrar como',
    rendered: 'Renderizado',
    raw: 'Cru',
    platform:
      'Regras da plataforma e tarefa · cerca de {{size}} caracteres (em inglês)',
    platformNote:
      'As regras da plataforma são enviadas em inglês; o Agent ainda responde no seu idioma.',
    agentPrompt: 'Solicitação do agente (escrita por você)',
    noAgentPrompt: 'Este Agent não possui prompt próprio.',
    firstMessage: 'Primeira mensagem',
    empty: 'Vazio',
    previewPlaceholders:
      'As notas entre colchetes sobre o ambiente de execução são preenchidas pelo ambiente de execução que o executa: seus diretórios de trabalho e os prompts de inicialização dos diretórios que ele acabou de preparar.',
    placeholders:
      'Os espaços reservados {{runner.…}} são preenchidos pelo ambiente de execução que o executa: seus diretórios de trabalho e os prompts de inicialização dos diretórios que ele acabou de preparar.',
    layers: {
      system: 'Regras',
      task: 'Tarefa',
      context: 'Contexto',
      agent: 'Solicitação do agente',
      turn: 'Primeiro turno',
    },
  },
  envVars: {
    title: 'Variáveis de ambiente',
    description:
      'Passado para a ferramenta de codificação em cada execução e mascarado nos registros de execução; os valores não são mostrados novamente após salvar. Qualquer pessoa que utilize um Agent compartilhado pode receber esses valores em seu próprio computador; marque segredos de alto risco como "Somente ambientes de execução da equipe".',
    add: 'Adicionar variável',
    addTitle: 'Adicionar variável de ambiente',
    editTitle: 'Substituir {{name}}',
    writeOnly:
      'O valor é armazenado criptografado e substitui o valor anterior.',
    name: 'Nome',
    nameHint: 'Letras maiúsculas, dígitos e sublinhados.',
    value: 'Valor',
    valueTooLong: 'O valor é maior que 8 KB.',
    keepValueHint: 'Deixe em branco para manter o valor atual.',
    teamRunnersOnly: 'Somente ambientes de execução de equipe',
    teamRunnersOnlyHint:
      'Sem ele, uma execução envia o valor para o ambiente de execução que o utiliza, incluindo o ambiente de execução pessoal de qualquer pessoa que possa usar o Agent. Com ele, apenas um ambiente de execução de equipe realiza execuções que obtenham essa variável.',
    teamRunnersOnlyBadge: 'Somente ambientes de execução de equipe',
    fromRunner: 'Extrair do ambiente de execução',
    fromRunnerHint:
      'Nenhum valor é mantido aqui: o ambiente de execução que realiza uma execução o fornece a partir de sua própria máquina, ali configurada com {{command}} ou passada com `--pass-env`. Um ambiente de execução que não fornece falha na execução antes de iniciar.',
    fromRunnerBadge: 'Do ambiente de execução',
    valueRequired:
      'Insira um valor ou continue extraindo-o do ambiente de execução.',
    empty: 'Sem variáveis ​​de ambiente.',
    scope: 'Escopo',
    updated: 'Atualizado',
    actionsHead: 'Ações',
    edit: 'Substituir valor',
    actions: 'Ações para {{name}}',
    accessLog: 'Registro de acesso',
    accessLogAll: 'Ver o log de acesso completo',
    accessLogOf: 'Log de acesso de {{name}}',
    accessLogDescription:
      'Quem visualizou, definiu ou excluiu as variáveis ​​e quando, e quais execuções as receberam.',
    delete: 'Excluir',
    deleteTitle: 'Excluir {{name}}?',
    deleteDescription: 'As execuções posteriores não recebem mais a variável.',
    deleteConfirm: 'Excluir',
    deleted: '{{name}} excluído.',
    saved: '{{name}} salvo.',
    updatedBy: '{{name}} · {{time}}',
    reveal: 'Revelar valores',
    revealTitle: 'Revelar os valores?',
    revealAudit:
      'A revelação fica registrada no log de acesso com seu nome e horário.',
    revealedTitle: 'Valores de variáveis',
    revealedNote: 'Esta revelação foi gravada. Feche-o quando terminar.',
    runner: 'Tempo de execução {{id}}',
    auditsEmpty: 'Nada registrado ainda.',
    auditAction: {
      reveal: 'revelado',
      set: 'definir',
      delete: 'excluído',
      deliver: 'recebido para uma execução',
    },
    nameProblems: {
      required: 'Digite um nome.',
      pattern:
        'Use apenas letras maiúsculas, dígitos e sublinhados, sem começar com dígito.',
      reserved: 'Este nome está reservado.',
      duplicate: 'Existe uma variável com este nome; edite-o.',
    },
  },
  scopeVariables: {
    title: 'Variáveis e segredos',
    description:
      'Dado a todos os Agents que trabalham aqui. Variáveis ​​mais específicas (de um diretório de trabalho e depois do Agent) prevalecem sobre elas.',
  },
  scopes: { workdir: 'Diretório de trabalho' },
  subjects: { conversation: 'Conversa', consultation: 'Consulta' },
  usage: {
    refreshFailed:
      'Não foi possível atualizar o uso. Os números abaixo são do último carregamento bem-sucedido.',
    legacyChat: {
      title: 'Conversas de Chat anteriores à atualização',
      description:
        'Registradas antes de as conversas de Chat Agent serem contadas com as execuções acima, por isso só podem ser lidas por data e modelo, sem agente, pessoa ou conversa.',
      turns: 'Turnos',
      origins: {
        panel: 'Painel de chat',
        scope: 'Assistente do aplicativo',
        entry: 'Outra entrada',
      },
    },
    export: {
      label: 'Exportar',
      csv: 'CSV',
      json: 'JSON',
      durationMs: 'Duração (ms)',
      reasoning: 'Raciocínio',
    },
    kpi: {
      label: 'Números principais',
      cost: 'Custo estimado',
      coverage: '{{priced}} de {{total}} execuções com preço',
      runs: 'Execuções e turnos',
      duration: 'Tempo de trabalho {{duration}}',
      tokens: 'Tokens',
      cacheHit: 'Taxa de acerto do cache {{rate}}',
      other: 'Outro uso de modelos',
      calls: 'Chamadas: {{count}}',
    },
    agentDeleted: 'Excluído',
    builtinChat: 'Chat sem agente',
    otherUse: {
      refreshFailed:
        'Não foi possível atualizar o outro uso de modelos. Os números abaixo são do último carregamento bem-sucedido.',
      sources: {
        knowledgeIndexing: 'Indexação da base de conhecimento',
        knowledgeSearch: 'Pesquisa na base de conhecimento',
        webSearch: 'Pesquisa na web',
      },
      unpricedNote:
        'Alguns desses modelos ainda não têm preço, então o custo aparece como “—”.',
      loadFailed: 'Não foi possível carregar o outro uso de modelos',
      title: 'Outro uso de modelo',
      description:
        'As chamadas de modelos que o próprio aplicativo faz fora dos agentes, como indexar e pesquisar a base de conhecimento.',
      purpose: 'Uso',
      source: 'Perguntado por',
      model: 'Modelo',
      calls: 'Chamadas',
      units: 'Itens',
      purposes: {
        embedding: 'Incorporações',
        rerank: 'Reclassificação',
        text: 'Geração de texto',
      },
    },
    title: 'Uso',
    description:
      'O que as conversas de Chat Agent e as execuções de Coding Agent usaram, e quanto custaram pelos preços atuais dos modelos.',
    loadFailed: 'Não foi possível carregar o uso',
    groupBy: 'Agrupar por',
    groupByValue: 'Agrupar por {{group}}',
    empty: 'Nenhum uso neste período',
    emptyHint: 'Escolha um período maior para ver o uso anterior.',
    noMatch: 'Nenhum uso deste período corresponde aos filtros.',
    total: 'Total',
    noGroup: 'Nenhum',
    unknown: 'Desconhecido',
    onlineTool: 'Chat Agent (serviço de modelos)',
    setPrices: 'Definir preços',
    chart: {
      title: 'Tendência diária',
      loadFailed: 'Não foi possível carregar o gráfico',
      metric: 'Mostrar',
      cost: 'Custo',
      tokens: 'Fichas',
      total: 'Total',
      other: 'Outros',
    },
    pricedNote:
      'O custo cobre {{priced}} de execuções {{total}}; esses modelos ainda não têm preço: {{models}}.',
    filters: {
      reset: 'Redefinir filtros',
      allTypes: 'Todos os tipos de agente',
      agentType: 'Tipo de agente',
      allGroups: 'Todos: {{group}}',
      agent: 'Agente',
      allAgents: 'Todos os Agents',
      person: 'Acordado por',
      allPeople: 'Todos',
      range: 'Período',
      presets: 'Alcances rápidos',
    },
    presets: {
      last7: 'Últimos 7 dias',
      last30: 'Últimos 30 dias',
      thisMonth: 'Este mês',
      lastMonth: 'Mês passado',
      last90: 'Últimos 90 dias',
    },
    groups: {
      agent: 'Agente',
      person: 'Acordado por',
      group: 'Grupo',
      subject: 'Assunto',
      day: 'Dia',
      model: 'Modelo',
      tool: 'Origem',
      type: 'Tipo de agente',
    },
    columns: {
      runs: 'Execuções',
      duration: 'Duração',
      input: 'Entrada',
      output: 'Saída',
      cacheRead: 'Leitura de cache',
      cacheWrite: 'Gravação em cache',
      cost: 'Custo estimado',
    },
    tabs: { usage: 'Uso', prices: 'Preços' },
  },
  defaultSkills: {
    title: 'Habilidades padrão',
    description:
      'Cada Agent que trabalha aqui também adquire essas habilidades.',
    save: 'Salvar habilidades',
    saved: 'Habilidades padrão salvas.',
  },
  runs: {
    title: 'Registro de execução',
    empty: 'Ainda não há execuções.',
    loadFailed: 'Não é possível carregar o log de execução',
    unknownAgent: 'Agente',
    attempt: 'tentativa {{attempt}} de {{max}}',
    viewTranscript: 'Ver transcrição',
    transcriptTitle: 'Transcrição da execução',
    viewAll: 'Ver todos {{count}}',
    allTitle: 'Todas as execuções ({{count}})',
    filters: {
      agent: 'Agente',
      status: 'Status',
      allAgents: 'Todos os Agents',
      allStatuses: 'Todos os status',
    },
    noMatch: 'Nenhuma execução corresponde a esses filtros.',
    cancel: 'Parar',
    stopping: 'Parando…',
    cancelTitle: 'Parar esta execução?',
    cancelDescription: '{{name}} será parado. O que já mudou fica.',
    cancelRequested: 'Parada solicitada',
    retry: 'Tentar novamente',
    retried: 'Execução enfileirada novamente',
    viewBrief: 'Ver prompt completo',
    briefTitle: 'Solicitação completa',
    briefDescription:
      'Instruções recebidas pelo agente na última vez que esta execução foi assumida.',
    briefOf: 'Tentativa {{attempt}}, reivindicada {{time}}',
    briefUnavailable:
      'Nenhum prompt completo está disponível para esta execução.',
    processDataCleared:
      'Os dados do processo de execução foram apagados sob a política de retenção.',
    briefFailed: 'Não foi possível carregar o prompt completo',
    workspaceReset: {
      button: 'Limpar diretório de trabalho',
      title: 'Limpar o diretório de trabalho?',
      description:
        'A próxima execução começa com uma nova verificação e recebe novamente os prompts de inicialização. As alterações que não foram enviadas por push serão perdidas nesse ambiente de execução. Um diretório usado no local nunca é excluído.',
      confirm: 'Limpar',
      done: 'A próxima execução começa com uma nova verificação.',
    },
    stateChanged: 'A execução mudou de estado. O log foi atualizado.',
    status: {
      queued: 'Na fila',
      dispatched: 'Despachado',
      running: 'Em execução',
      completed: 'Turno encerrado',
      failed: 'Falha',
      cancelled: 'Cancelado',
      cancelling: 'Parando',
    },
    trigger: {
      retry: 'Tentar novamente',
      message: 'Mensagem',
      consultation: 'Consulta',
    },
    activity: {
      queued: '{{name}} estava na fila',
      dispatched: '{{name}} está iniciando',
      running: '{{name}} começou a funcionar',
      completed: '{{name}} terminou seu turno',
      failed: '{{name}} falhou',
      cancelled: '{{name}} foi parado',
    },
    live: {
      working: '{{name}} está funcionando',
      workingFor: '{{name}} está funcionando · {{minutes}} min',
      queued: '{{name}} está na fila',
    },
  },
  transcript: {
    title: 'Transcrição da execução',
    notFound: 'Esta execução não existe.',
    waiting: 'Aguardando o início do Agent…',
    empty: 'Esta execução não registrou eventos.',
    fetchFailed: 'Não foi possível buscar novos eventos. Tentando novamente…',
    expand: 'Mostrar tudo',
    truncated:
      'Resumindo: o texto completo era demasiado longo para ser guardado.',
    summary_one: 'Criado evento {{created}} · {{count}}',
    summary_other: 'Criados eventos {{created}} · {{count}}',
    took: 'pegou {{duration}}',
    pendingInputs_one: 'Comentário {{count}} aguardando o Agent',
    pendingInputs_other: 'Comentários {{count}} aguardando o Agent',
    inputDelivered_one: 'Entregue ao agente',
    inputDelivered_other: '{{count}} entradas entregues ao agente',
    tokens: 'Entrada de tokens {{input}}, saída {{output}}',
    kinds: {
      text: 'Agente',
      thinking: 'Pensando',
      toolUse: 'Ferramenta',
      toolResult: 'Resultado',
      allowed: 'Permitido',
      denied: 'Negado',
      input: 'Entrada',
      checkout: 'Checkout',
      status: 'Status',
      error: 'Erro',
      usage: 'Uso',
    },
    summary_many: 'Criados eventos {{created}} · {{count}}',
    pendingInputs_many: 'Comentários {{count}} aguardando o agente',
    inputDelivered_many: '{{count}} entradas entregues ao agente',
    inputDelivered_zero: '{{count}} entradas entregues ao agente',
  },
  failures: {
    runnerUpgrade:
      'Interrompido para atualização da máquina de execução; a execução continuará.',
    runnerDiskFull: 'A máquina de execução ficou sem espaço em disco.',
    runnerOfflineBeforeStart:
      'O ambiente de execução ficou off-line antes de iniciar a execução.',
    runnerOffline: 'O ambiente de execução ficou offline.',
    leaseExpired: 'O ambiente de execução parou de relatar.',
    startTimeout: 'O ambiente de execução não iniciou a execução a tempo.',
    cancelled: 'Cancelado.',
    idleTimeout: 'O Agent parou de progredir.',
    setupFailed: 'A execução não pôde ser preparada.',
    cliUnavailable:
      'O ambiente de execução não pôde instalar a CLI do aplicativo.',
    workspaceBusy:
      'O diretório de trabalho está ocupado; esperando por outra tentativa.',
    checkoutFailed: 'A verificação do repositório falhou.',
    toolAuth:
      'A ferramenta de codificação não está conectada no ambiente de execução.',
    toolQuota: 'A ferramenta de codificação ficou sem cota.',
    sessionUnavailable:
      'Não foi possível retomar a sessão original da ferramenta de programação.',
    toolRateLimit: 'A ferramenta de codificação tinha taxa limitada.',
    toolNetwork:
      'A ferramenta de codificação não conseguiu acessar seu serviço.',
    toolProcess: 'A ferramenta de codificação foi encerrada inesperadamente.',
    contextOverflow: 'A conversa excede o limite de contexto do modelo.',
    delegatedQueueTimeout: 'Tempo limite da fila de delegação; retirado',
    queuedExpired: 'Nenhum ambiente de execução demorou a ser executado.',
    modelUnavailable: 'O modelo do Agent não está disponível.',
    stepLimit: 'O Agent chamou as ferramentas muitas vezes sem responder.',
    policyRefused:
      'Nenhuma política de ambiente de execução permite esse trabalho.',
    prepareNetwork:
      'O ambiente de execução não pôde alcançar o host do repositório durante a preparação da execução.',
    repoAccessUnavailable:
      'O acesso ao repositório está temporariamente indisponível.',
    repoAccessDenied:
      'A aplicação não emitirá credencial para um dos repositórios da execução.',
    unknown: 'A execução falhou.',
  },
  runtimes: {
    pathHint:
      'O runner encontra as ferramentas de programação pelo próprio PATH. Em um terminal onde which codex / which claude funcione, execute nocobase-runner service install de novo e reinicie o serviço (ou execute nocobase-runner start de novo) para que ele receba o PATH correto.',
    quota: {
      ceilingReached: 'Limite de uso atingido',
      ceilingLabel: 'Pausar em',
      ceilingInput: 'Pausar novos trabalhos de {{tool}} na porcentagem usada',
      ceilingSave: 'Aplicar',
      ceilingInvalid:
        'Insira uma porcentagem inteira de 1 a 100 ou deixe em branco.',
      ceilingPaused:
        'Uma janela atingiu o limite; novos trabalhos afetados aguardam a redefinição ou alteração do limite.',
      workspaceStatus: {
        active: 'O trabalho continua',
        ended: 'Finalizado · limpeza permitida',
        checks: 'Finalizado · cheques pendentes',
        inUse: 'Retido: em uso',
        changed: 'Retido: reutilizado',
        trackedChanges: 'Retido: arquivos não confirmados',
        unpushed: 'Retido: trabalho não empurrado',
        missingEvidence: 'Retido: verificação necessária',
        gitFailed: 'Retido: falha na verificação do Git',
        runNotFound: 'Retido: execução não encontrada',
        ownershipUnknown: 'Retido: proprietário não verificado',
        ambiguousSubject: 'Retido: tarefa ambígua',
        bindingUnavailable: 'Retido: ligação indisponível',
        subjectUnknown: 'Retido: tarefa desconhecida',
        unknown: 'Retido: não verificado',
      },
      usageLimit: 'Limite de uso',
      shortReset: 'redefine {{time}}',
      shortUnknown: 'redefinir desconhecido',
      automatic: 'Limpa sozinho na reinicialização.',
      since: 'desde {{time}}',
      marks_one: 'Marca de cota {{count}}',
      marks_other: 'Marcas de cota {{count}}',
      queueHint:
        'Um Agent na cota ainda pode ser selecionado. O trabalho ficará na fila com o prazo de espera existente.',
      partial: 'Executa em {{available}} · {{blocked}} na cota',
      workspaceSize: 'Tamanho do espaço de trabalho: {{value}}',
      providers_one: '{{count}} provedor com a cota esgotada',
      providers_other: '{{count}} provedores com a cota esgotada',
      models_one: '{{count}} modelo na cota',
      models_other: '{{count}} modelos na cota',
      models_many: '{{count}} modelos na cota',
      percent: '{{percent}}%',
      runColumns: {
        issue: 'Tarefa / conversa',
        agent: 'Agente',
        status: 'Status',
        started: 'Iniciado',
        duration: 'Duração',
      },
      filter: {
        all: 'Todos',
        active: 'Ativo',
        retained: 'Retido',
        ended: 'Terminado',
      },
      columns: {
        directory: 'Diretório/tarefa',
        type: 'Tipo',
        size: 'Tamanho',
        push: 'Estado de envio',
        status: 'Status',
        lastUsed: 'Usado pela última vez',
      },
      previous: 'Anterior',
      next: 'Próximo',
      working: 'Trabalhando',
      readOnly: 'Cópia somente leitura',
      clean: 'Limpar',
      unpushed: 'Não empurrado',
      overview: 'Visão geral',
      workspaces: 'Espaços de trabalho',
      runs: 'Execuções',
      title: 'Cota',
      reached: 'Cota atingida',
      unknown: 'Hora de reinicialização desconhecida',
      resets: 'Reinicia {{time}}',
      near: 'Perto do limite',
      clear: 'Limpar',
      clearMark: 'Limpar registros',
      confirmTitle: 'Limpar os registros de cota antigos de {{target}}?',
      confirm:
        'Limpe somente depois de confirmar que a cota foi restaurada. {{target}} volta a receber trabalho imediatamente, e a próxima execução informa novamente o uso real.',
      observed: 'Último {{time}} relatado',
      usedPercent: '{{percent}}% usado',
      noUsage: 'Ainda não há dados de cota',
      hint: 'Uma marca some sozinha no horário de reinicialização conhecido ou quando a ferramenta volta a informar cota disponível. Limpe-a manualmente somente depois de confirmar que a cota foi restaurada. Somente o proprietário e os administradores do ambiente de execução podem limpar as marcas.',
      marks_many: 'Marcas de cota {{count}}',
      providers_many: '{{count}} provedores com a cota esgotada',
      ceilingSaved: '{{tool}} pausará novas execuções em {{value}}% de uso',
      ceilingRemoved: '{{tool}} não pausa mais novas execuções pelo uso',
    },
    workspaces: {
      paused:
        'Novo trabalho é pausado até que o espaço em disco seja recuperado. As execuções existentes continuam.',
      working: 'Tipo: Diretório de trabalho',
      readOnly: 'Tipo: Cópia somente leitura',
      size: 'Tamanho: {{value}}',
      pushed: 'Estado de envio: limpo, sem trabalho não enviado',
      unpushed:
        'Estado push: trabalho não confirmado, não enviado ou não verificado',
      notApplicable: 'Estado push: Não aplicável',
      title: 'Diagnóstico do espaço de trabalho',
      low: 'Pouco espaço em disco',
      previousLow: 'Último relatório: pouco espaço em disco',
      notReported: 'Nenhum relatório de espaço de trabalho recebido ainda',
      diskUnknown: 'Não foi possível medir o espaço em disco',
      thresholdOff: 'Nenhum aviso de espaço livre mínimo configurado',
      free: 'Espaço livre: {{value}}',
      threshold: 'Espaço livre mínimo: {{value}}',
      reportedAt: 'Último relatado: {{time}}',
      stale:
        'São leituras anteriores; o espaço em disco atual não foi confirmado.',
      empty: 'Nenhum diretório de trabalho no último relatório',
      ended: 'Terminado',
      active: 'O trabalho continua',
      unknown: 'Não é possível confirmar se o trabalho terminou',
      oldRunner:
        'Este ambiente de execução não forneceu motivos de diagnóstico',
      noCleanup: 'O resultado da limpeza local não foi recebido',
      discardsUntracked: 'A limpeza descartará arquivos não rastreados',
      decision: {
        settled:
          'A obra terminou; verificações de limpeza locais são necessárias',
        active: 'O trabalho continua',
        runNotFound: 'Não é possível confirmar: execução não encontrada',
        ownershipUnknown:
          'Não é possível confirmar: a propriedade do ambiente de execução não pôde ser verificada',
        ambiguousSubject: 'Não é possível confirmar: chave de assunto ambígua',
        bindingUnavailable:
          'Não é possível confirmar: o aplicativo não possui vinculação ao espaço de trabalho',
        subjectUnknown:
          'Não é possível confirmar: o aplicativo não conseguiu resolver o assunto',
      },
      cleanup: {
        allowed: 'Terminou; limpeza permitida',
        inUse: 'Retido: diretório está em uso',
        changed: 'Retido: o diretório foi reutilizado',
        trackedChanges:
          'Retido: arquivos rastreados possuem alterações não confirmadas',
        unpushed:
          'Retido: commits não enviados ou objetos de commit locais insuficientes',
        missingEvidence: 'Retido: evidência de confirmação insuficiente',
        gitFailed: 'Retido: falha na verificação do Git',
      },
    },
    title: 'Ambientes de execução',
    description:
      'Os ambientes de execução que executam os Agents e as ferramentas de codificação relatadas por cada um.',
    add: 'Adicionar ambiente de execução',
    loadFailed: 'Não foi possível carregar os ambientes de execução',
    emptyTitle: 'Nenhum ambiente de execução conectado ainda',
    emptyDescription:
      'Depois que um ambiente de execução é conectado, os Agents ambientes de execução assumem o trabalho lá com suas ferramentas de codificação.',
    noneConnected: 'Nenhum ambiente de execução está conectado.',
    revokedList_one: '{{count}} ambiente de execução revogado',
    revokedList_other: '{{count}} ambientes de execução revogados',
    lastSeen: 'Visto pela última vez {{time}}',
    activity: {
      online: '{{active}}/{{slots}} on-line',
      busy: 'Ocupado {{active}}/{{slots}}',
      low_disk: 'Pouco espaço em disco {{active}}/{{slots}}',
      offline: 'Off-line · {{time}}',
      offlineNever: 'Off-line',
    },
    toolUsage: {
      short: 'Execuções {{used}}/{{limit}}',
      hint: 'No máximo {{limit}} execuções de {{tool}} ao mesmo tempo; {{used}} em andamento',
    },
    toolSlots: {
      label: 'Limites por ferramenta de codificação',
      hint: 'Quantas execuções de cada ferramenta de codificação são necessárias de uma só vez, como menos para uma ferramenta cuja assinatura permite menos sessões. Deixe um vazio para limitá-lo apenas pelas execuções simultâneas.',
      none: 'Nenhum',
      invalid: 'Insira números inteiros de 1 a 64 ou deixe-os em branco.',
      inputLabel: 'Execuções de {{tool}} de uma só vez',
      overTotal:
        'O limite de {{tools}} está acima do máximo de execuções simultâneas ({{slots}}): no máximo {{slots}} é executado de uma só vez.',
      noneChecked:
        'Verifique uma ferramenta de codificação acima para limitá-la.',
    },
    modelDetection: {
      failed: 'Falha ao detectar modelos',
      timedOut: 'Tempo limite excedido na detecção de modelos',
      commandFailed: 'Falha no comando para listar modelos',
      invalidResponse: 'Resposta da lista de modelos inválida',
    },
    toolTable: {
      tool: 'Ferramenta',
      enabled: 'Ligado',
      state: 'Status',
      limit: 'Imediatamente',
      active: 'Em execução',
    },
    policy: {
      title: 'Política local',
      description:
        'O que o proprietário do ambiente de execução permite, conforme relatado. É alterado na máquina, não aqui.',
      none: 'Nenhuma política local: aceita qualquer trabalho para o qual esteja registrado.',
      any: 'Qualquer',
      nothing: 'Nenhum',
      agents: 'Agentes',
      subjects: 'Assuntos',
      repos: 'Repositórios',
    },
    variables: {
      title: 'Variáveis desta máquina',
      description:
        'As variáveis ​​que ele fornece às execuções que as retiram do ambiente de execução, por nome; os valores ficam na máquina. Defina um lá com `nocobase-runner env set NAME` ou passe-o com `--pass-env NAME`.',
      none: 'Nenhum: uma execução que utiliza uma variável do ambiente de execução falha aqui antes de ser iniciada.',
      unknown:
        'Não relatado: seu runner é mais antigo que esse recurso. Atualize o ambiente de execução para vê-los.',
    },
    jobs: {
      allow: 'Permitir trabalhos de construção',
      hint: 'Builds e outras etapas configuradas por este aplicativo são executadas sem um modelo. Este ambiente de execução relata: {{kinds}}.',
      unsupported:
        'O ambiente de execução deste ambiente de execução não aceita jobs. Atualize o runner para ativar isso.',
    },
    noTools: 'Nenhuma ferramenta de codificação encontrada',
    actionsFor: 'Ações para {{name}}',
    columns: {
      name: 'Nome',
      status: 'Status',
      tools: 'Ferramentas',
      sharing: 'Compartilhamento',
      version: 'Executor',
      lastSeen: 'Visto pela última vez',
      slots: 'Máximo de execuções simultâneas',
    },
    detail: {
      general: 'Geral',
      tools: 'Ferramentas',
      toolsDescription:
        'As ferramentas de codificação relatadas. Trabalho para uma ferramenta que está desligada, ou cuja cota está esgotada, não é enviado aqui. Switches e limites são salvos em “Salvar”.',
      version: 'Executor {{version}}',
      runs: 'Execuções recentes',
      runsEmpty: 'Ainda não há execuções.',
      runsTotal: '{{count}} execuções',
      runsPagination: 'Paginação do histórico',
      runsPrevious: 'Anterior',
      runsNext: 'Próxima',
      runsPage: 'Página {{page}} de {{pageCount}}',
      runsFailed: 'Não foi possível carregar suas execuções.',
      readOnly: 'Somente seu proprietário pode alterá-lo.',
      owner: 'Proprietário {{name}}',
    },
    status: {
      updatePending: 'Executor aguardando atualização',
      pruning: 'Executor limpando loja compartilhada',
      online: 'On-line',
      offline: 'Off-line',
      revoked: 'Revogado',
      upgrade_required: 'Atualização necessária',
    },
    upgradeRequired: {
      title: 'Este ambiente de execução precisa de uma atualização',
      older:
        'Seu ambiente de execução {{version}} fala o protocolo do Agent {{protocol}}; esta aplicação precisa do protocolo {{required}}. Ele permanece conectado, mas não executa nada até ser atualizado.',
      newer:
        'Seu ambiente de execução {{version}} fala o protocolo do Agent {{protocol}}, mais recente que esta aplicação (protocolo {{required}}). Ele permanece conectado, mas não executa nada até executar um ambiente de execução que este aplicativo atende.',
      latest:
        'Esta aplicação atende ao ambiente de execução {{latest}}. Execute isto em seu host para atualizá-lo:',
      noLatest:
        'Instale um ambiente de execução que fale o protocolo {{required}} ou execute-o em seu host para atualizá-lo:',
      reinstall:
        'Seu ambiente de execução não diz como foi instalado. Instale-o novamente em seu host com o comando Adicionar ambiente de execução.',
    },
    tool: {
      checking: 'Aguardando detecção',
      failed: 'Falha na detecção',
      redetect: 'Detectar novamente',
      notProvided: 'Não fornecido',
      signedIn: 'Conectado',
      signedOut: 'Não conectado',
      notInstalled: 'Não instalado',
      off: 'Desligado',
      offHint:
        'Desligado: o trabalho desta ferramenta não é enviado para este ambiente de execução.',
      enableLabel: 'Execute {{tool}} em {{name}}',
      version: 'Versão {{version}}',
      redetectRequested:
        'Solicitado a {{name}} que detecte suas ferramentas de código novamente',
    },
    trust: {
      isolationHint:
        'Em ambientes de execução pessoais ou compartilhados, execute o runner em uma VM ou ambiente isolado: os Agents têm acesso total e o runner não é um sandbox.',
      label: 'Para quem trabalha',
      team: 'Equipe',
      teamHint:
        'Executa o trabalho iniciado por qualquer pessoa da equipe, com suas variáveis ​​e segredos. Para servidores compartilhados e VMs.',
      ownerOnly: 'Pessoal',
      ownerOnlyHint:
        'Executa apenas o trabalho que você inicia. O padrão para um ambiente de execução que você adiciona.',
      personalOnly:
        'Este ambiente de execução será pessoal: ele executa apenas o trabalho que você iniciar. Você pode compartilhá-lo com a equipe mais tarde.',
    },
    share: {
      title: 'Compartilhar {{name}} com a equipe?',
      description:
        'As execuções de outras pessoas serão executadas neste ambiente de execução, com suas variáveis e segredos, e poderão ler o que está nele. Compartilhe apenas se estiver tudo bem.',
      confirm: 'Compartilhe com a equipe',
    },
    edit: {
      button: 'Editar',
      title: 'Editar {{name}}',
      name: 'Nome',
      nameRequired: 'Digite um nome.',
      slotsHint: 'Quantas execuções o ambiente de execução leva de uma só vez.',
      slotsInvalid: 'Insira um número inteiro de 1 a 64.',
      saved: '{{name}} salvo',
    },
    upgrade: {
      show: 'Versão {{version}}: um ambiente de execução mais recente está disponível',
      available: 'Atualização disponível',
      badge: 'Atualizável',
      latest: 'Atual',
      installed: 'Versão {{version}}',
      title: 'Um ambiente de execução mais recente para {{name}}',
      description: '{{version}} instalado, esta aplicação atende {{latest}}.',
      hint: 'Ele se atualiza quando nenhum Agent está em execução. Para atualizá-lo agora, execute-o em seu host.',
    },
    revoke: {
      title: 'Revogar a credencial de {{name}}?',
      description:
        'Seu ambiente de execução para na próxima solicitação e suas execuções voltam para a fila. Para conectá-lo novamente, adicione o ambiente de execução novamente.',
      confirm: 'Revogar',
      done: 'Revogada a credencial de {{name}}',
    },
    delete: {
      title: 'Excluir {{name}}?',
      description:
        'O ambiente de execução revogado é removido da lista. Suas execuções passadas permanecem.',
      confirm: 'Excluir',
      done: '{{name}} excluído',
    },
    revokedList_many: '{{count}} ambientes de execução revogados',
    filters: {
      allSharing: 'Qualquer escopo de uso',
      allStatuses: 'Qualquer status',
      allTools: 'Qualquer ferramenta de código',
      clear: 'Limpar filtros',
      sharing: 'Escopo de uso',
      status: 'Status',
      tool: 'Ferramenta de código',
    },
    noMatch:
      'Nenhum ambiente de execução corresponde à pesquisa ou aos filtros.',
    search: 'Pesquisar por nome, máquina ou proprietário',
  },
  connect: {
    manual: 'Ou instale você mesmo',
    promptTitle: 'Deixe um Agent configurar',
    promptCopy: 'Copiar a instrução para o Agent',
    promptShow: 'Ver instrução',
    promptHide: 'Ocultar instrução',
    promptHint:
      'Copie esta instrução para um Agent (Claude Code, Codex e similares) na máquina de destino, e ele fará os passos abaixo por você. Ela contém uma credencial de uso único: entregue-a apenas a esse Agent.',
    windowsPowerShell:
      '1. Instale o WSL: execute no PowerShell e reinicie o Windows:',
    windowsUbuntu:
      '2. Abra o Ubuntu e execute o comando de Linux abaixo. Instale o Node.js e as ferramentas de programação dentro do WSL Ubuntu.',
    windowsNetwork:
      'Se o WSL não conseguir acessar a internet, ative a rede espelhada no WSL.',
    promptWindows:
      'PRIMEIRO, verifique se você está rodando dentro do WSL Ubuntu. Se NÃO estiver no WSL Ubuntu, PARE: não execute nenhum comando de instalação ou registro. Diga ao usuário para executar wsl --install no PowerShell, reiniciar o Windows, abrir o Agent dentro do WSL Ubuntu e executar esta instrução de novo. Continue com os passos abaixo SOMENTE dentro do WSL Ubuntu. Instale o Node.js e as ferramentas de programação dentro do WSL. Se o WSL não conseguir acessar a internet, ative a rede espelhada.\n\n',
    promptBody:
      'Configure esta máquina como ambiente de execução do NocoBase. Use uma VM ou um ambiente isolado: os Agents têm acesso total e o runner não é um sandbox.\n\nVerifique se há Node.js 24 ou mais recente e se estas ferramentas de programação estão instaladas e com login feito: {{tools}}. Use os métodos de instalação oficiais, não pacotes snap.\n\nExecute este comando de registro de uso único para instalar o runner e a CLI da aplicação, registrá-lo e instalar seu serviço em segundo plano:\n{{command}}\n\nResolva problemas comuns de configuração: garanta que o PATH do serviço contenha as ferramentas de programação (verifique which codex / which claude no terminal de instalação, execute nocobase-runner service install de novo e reinicie o serviço); configure o proxy necessário para downloads e para o serviço; resolva permissões de instalação global do npm com um prefixo do próprio usuário ou um gerenciador de versões do Node, sem sudo npm install.\n\nTermine com nocobase-runner status e confirme a conexão e as ferramentas de programação. Informe os passos de login ou de rede que ainda faltam para eu concluir. Trate a credencial de registro como segredo e não a inclua no seu relatório.',
    title: 'Adicionar ambiente de execução',
    description:
      'Execute o comando abaixo em um host que possua uma ferramenta de codificação instalada: um servidor, uma VM ou seu próprio dispositivo. Os agentes são executados lá com acesso total, como o usuário que executa o ambiente de execução, e podem ler e alterar qualquer coisa que o usuário possa, incluindo chaves SSH e outras credenciais. O ambiente de execução não é um limite de segurança: execute-o como um usuário dedicado, em um contêiner ou em uma VM.',
    createCredential: 'Gerar comando de instalação',
    advanced: 'Avançado: limites por ferramenta de codificação',
    run: 'Execute isso nesse host. Ele baixa o ambiente de execução (nocobase-runner) e a CLI deste aplicativo, registra o ambiente de execução e o inicia no login:',
    nodeRequired:
      'O host precisa do Node.js 24 ou mais recente (verifique com node --version). O comando para e diz como instalá-lo quando estiver faltando.',
    installed: 'Já tem o nocobase-runner instalado? Em vez disso, registre-o:',
    tokenOnce:
      'O comando carrega uma credencial única para um ambiente de execução "{{trust}}". Funciona uma vez, até {{time}}.',
    after:
      'Em segundos, o ambiente de execução aparece na lista, com cada ferramenta de codificação encontrada…',
    tokenTools: 'Ferramentas de codificação: {{tools}}.',
    tools: 'Ferramentas de codificação',
    toolsHint:
      'Este ambiente de execução oferece trabalho apenas para as ferramentas verificadas. Você pode alterá-lo na página Runtimes a qualquer momento.',
    toolsRequired: 'Escolha pelo menos uma ferramenta de codificação.',
    slots: 'Máximo de execuções simultâneas',
    slotsHint:
      'Quantas execuções o ambiente de execução leva de uma só vez. Você pode alterá-lo na página Runtimes a qualquer momento.',
    tokenSlots: 'Máximo de execuções simultâneas: {{slots}}.',
    tokenToolSlots: 'Por ferramenta de codificação: {{limits}}.',
    connected: '{{name}} está conectado.',
    done: 'Concluído',
    system: { macos: 'macOS', linux: 'Linux', windows: 'Windows' },
  },
  chat: {
    clamp: { more: 'Mostrar mais', less: 'Mostrar menos' },
    options: {
      title: 'Opções da conversa',
      summary: 'Opções da conversa: {{summary}}',
      effort: 'Nível de raciocínio',
      effortValue: 'Nível de raciocínio: {{level}}',
      providerDefault: 'Padrão do provedor',
      agentDefault: 'Padrão',
      defaultEffort: 'Padrão',
      runner: 'Ambiente de execução',
      runnerValue: 'Ambiente de execução: {{name}}',
      chooseRunner: 'Escolher um ambiente de execução',
      online: '{{n}} online',
      auto: 'Automático',
      autoHint: 'Conforme sua preferência',
      team: 'Equipe',
      personal: 'Pessoal',
      noOtherRunner: 'Nenhum outro ambiente de execução disponível',
      switchTitle: 'Mudar o ambiente de execução para {{name}}?',
      switchDescription:
        'Nada é interrompido agora. Sua próxima mensagem vincula esta conversa a {{name}} e inicia lá um novo contexto de ferramentas, sem o estado local de {{current}}.',
      switchConfirm: 'Mudar',
      cancel: 'Cancelar',
      pending:
        'Sua próxima mensagem muda para o ambiente de execução {{name}} (novo contexto)',
      pendingShort: 'A próxima mensagem muda para {{name}}',
      pendingUnavailable:
        '{{name}} não está mais disponível. Desfaça a mudança ou escolha outro ambiente de execução.',
      runnerUnavailable:
        '{{name}} não está disponível agora. Escolha outro ambiente de execução ou use Automático.',
      useAuto: 'Usar Automático',
      undo: 'Desfazer',
      efforts: {
        off: 'Desligado',
        minimal: 'Mínimo',
        low: 'Baixo',
        medium: 'Médio',
        high: 'Alto',
        xhigh: 'Muito alto',
        max: 'Máximo',
        ultra: 'Ultra',
      },
    },
    process: {
      separator: ' · ',
      plan: 'Plano {{done}}/{{total}}',
      inProgress: 'Em andamento…',
      thinking: 'Pensando…',
      failed_one: '{{count}} com falha',
      failed_other: '{{count}} com falha',
      failed_many: '{{count}} com falha',
      counts: {
        think_one: 'Pensou {{count}} vez',
        think_other: 'Pensou {{count}} vezes',
        think_many: 'Pensou {{count}} vezes',
        execute_one: '{{count}} comando executado',
        execute_other: '{{count}} comandos executados',
        execute_many: '{{count}} comandos executados',
        read_one: '{{count}} arquivo lido',
        read_other: '{{count}} arquivos lidos',
        read_many: '{{count}} arquivos lidos',
        skill_one: '{{count}} habilidade lida',
        skill_other: '{{count}} habilidades lidas',
        skill_many: '{{count}} habilidades lidas',
        edit_one: '{{count}} arquivo editado',
        edit_other: '{{count}} arquivos editados',
        edit_many: '{{count}} arquivos editados',
        search_one: '{{count}} pesquisa',
        search_other: '{{count}} pesquisas',
        search_many: '{{count}} pesquisas',
        fetch_one: '{{count}} página acessada',
        fetch_other: '{{count}} páginas acessadas',
        fetch_many: '{{count}} páginas acessadas',
        other_one: '{{count}} ferramenta usada',
        other_other: '{{count}} ferramentas usadas',
        other_many: '{{count}} ferramentas usadas',
      },
      kinds: {
        think: 'Pensar',
        execute: 'Executar',
        read: 'Ler',
        skill: 'Habilidade',
        edit: 'Editar',
        search: 'Pesquisar',
        fetch: 'Acessar',
        other: 'Ferramenta',
      },
      actions: {
        write: 'Gravar',
        create: 'Criar',
        delete: 'Excluir',
        move: 'Mover',
      },
      status: {
        running: 'Em execução',
        stopped: 'Parado',
        interrupted: 'Interrompido',
        noOutput: 'Sem saída',
        exitCode: 'Código de saída {{code}}',
      },
      meta: {
        lines_one: '{{count}} linha',
        lines_other: '{{count}} linhas',
        lines_many: '{{count}} linhas',
        results_one: '{{count}} resultado',
        results_other: '{{count}} resultados',
        results_many: '{{count}} resultados',
      },
      output: {
        full: 'Ver saída completa',
        hideFull: 'Ocultar saída completa',
        truncated: 'A saída excedeu 64 KB e foi truncada.',
        unavailable: 'Não foi possível ler a saída salva.',
        loading: 'Carregando a saída salva…',
        omitted: '… Linhas anteriores omitidas: {{count}}',
        tail: '{{total}} linhas · exibindo as últimas {{shown}}',
      },
      input: 'Entrada',
      result: 'Resultado',
      subAgent: {
        title: 'Subagente · {{task}}',
        untitled: 'Subagente',
        running: 'Trabalhando…',
        done: 'Concluído',
        failed: 'Falhou',
        interrupted: 'Interrompido',
        steps_one: '{{count}} etapa',
        steps_other: '{{count}} etapas',
        steps_many: '{{count}} etapas',
      },
      turn: {
        cancelled: 'Parado',
        failed: 'Falhou',
        seconds_one: 'Levou {{count}} segundo',
        seconds_other: 'Levou {{count}} segundos',
        seconds_many: 'Levou {{count}} segundos',
        minutes: 'Levou {{minutes}} min {{seconds}} s',
        input: 'Entrada {{count}}',
        cached: 'Cache {{count}}',
        output: 'Saída {{count}}',
      },
      phase: {
        waiting: 'Aguardando um ambiente de execução assumir a tarefa…',
        preparing: 'Preparando o espaço de trabalho…',
        starting: 'Iniciando o agente…',
        thinking: 'Pensando…',
      },
      stages: {
        waiting: 'Assumir a tarefa',
        preparing: 'Preparar espaço de trabalho',
        starting: 'Iniciar agente',
        thinking: 'Pensar',
      },
    },
    review: {
      waiting: 'Aguardando sua aprovação · {{action}}',
      actions: {
        execute: 'Executar um comando',
        edit: 'Alterar um arquivo',
        read: 'Ler um arquivo',
        other: 'Usar {{tool}}',
      },
      approved: 'Aprovado por você',
      denied: 'Negado por você',
      reason: 'Motivo: {{reason}}',
    },
    queue: {
      queued: 'Na fila · será processada após este turno',
      withdrawn: 'Retirada',
      unanswered: 'Sem resposta: o turno terminou antes',
      withdraw: 'Retirar',
      taken: 'O agente já recebeu a mensagem',
    },
    code: { copy: 'Copiar', copied: 'Copiado' },
    failure: {
      stepLimit:
        'Este turno foi pausado no limite de {{limit}} etapas. A conversa e os resultados das ferramentas foram mantidos.',
      detailsUnavailable:
        'Não foi possível ler os detalhes da falha do modelo.',
      detailsLoading: 'Carregando detalhes…',
      providerCode: 'Código de erro do provedor: {{code}}',
      providerStatus: 'Status HTTP do provedor: {{status}}',
      model: {
        quota:
          'A cota do serviço de modelos se esgotou. Verifique a cota ou o limite de gastos da conta.',
        rateLimit:
          'O serviço do modelo recebeu solicitações demais. Tente novamente mais tarde.',
        authentication:
          'A autenticação do serviço do modelo falhou. Peça a um administrador para verificar a configuração.',
        timeout: 'A solicitação expirou. Tente novamente.',
        contextOverflow:
          'A conversa excedeu o limite de contexto do modelo. Inicie uma nova conversa.',
        unavailable:
          'O serviço do modelo está temporariamente indisponível. Tente novamente mais tarde.',
      },
      failed: 'A resposta falhou',
      unknown: 'Resultado não confirmado',
      cancelled: 'Cancelada',
      paused: 'Pausado',
      continue: 'Continuar',
      check:
        'Algumas ações podem já ter sido concluídas. Verifique-as antes de enviar novamente.',
      disconnected:
        'A conexão foi interrompida e esta resposta pode ter terminado. Atualize o histórico para conferir antes de decidir se envia novamente.',
      unconfirmed:
        'Algumas ações podem já ter sido concluídas. Atualize o histórico para conferi-las antes de decidir se envia novamente.',
      resend: 'Reenviar',
      details: 'Ver detalhes',
      hideDetails: 'Ocultar detalhes',
      retry: 'Tentar novamente',
      log: 'Ver registro da execução',
      hideLog: 'Ocultar registro da execução',
      retryFailed:
        'Não foi possível iniciar a execução novamente. Atualize a conversa; ela pode já ter sido repetida.',
      sendAgain:
        'Uma nova tentativa pode não entregar sua mensagem ao agente novamente. Envie-a de novo para continuar ou confira o registro da execução.',
    },
    thinking: {
      levels: {
        'provider-default': 'Padrão',
        none: 'Desativado',
        minimal: 'Mínimo',
        low: 'Baixo',
        medium: 'Médio',
        high: 'Alto',
        xhigh: 'Muito alto',
      },
      adjusted:
        'Este modelo não aceita o nível de raciocínio "{{requested}}"; nesta resposta foi usado "{{used}}".',
      adjustedToDefault:
        'Este modelo não aceita o nível de raciocínio "{{requested}}"; nesta resposta foi usado o padrão do provedor.',
      warning:
        'O modelo pode não ter aplicado o nível de raciocínio "{{level}}" nesta resposta.',
      title: 'Nível de raciocínio',
      choose: 'Nível de raciocínio: {{level}}',
      useDefault: 'Usar o padrão do provedor',
    },
    fileInputFailures: {
      imageCapability:
        'A entrada de imagens não está configurada para este modelo. Mude para um modelo com suporte a imagens verificado.',
      unsupportedFormat:
        'A entrada para este formato de anexo não está configurada no modelo selecionado, e nenhum extrator de texto local o suporta. Use um formato de documento compatível ou um modelo com suporte a arquivos verificado.',
      formatMismatch:
        'O nome do arquivo anexado e o tipo de mídia indicam formatos de documento diferentes. Verifique o formato e envie o arquivo de novo.',
      invalidInline:
        'Os dados do arquivo anexado são inválidos ou grandes demais. Envie o arquivo de novo ou use um arquivo menor.',
      fileTooLarge:
        'Um anexo excede o limite de tamanho. Use um arquivo menor.',
      inputTooLarge:
        'Os anexos da conversa excedem o limite de entrada. Use arquivos menores ou inicie uma nova conversa.',
      documentTooLarge:
        'O anexo excede o limite de texto extraído. Use um arquivo menor.',
      contextTooLarge:
        'Os anexos da conversa excedem o limite de texto extraído. Use arquivos menores ou inicie uma nova conversa.',
      fileCount:
        'A conversa excede o limite de 100 arquivos de entrada. Inicie uma nova conversa.',
      nativeFileCount:
        'A conversa excede o limite configurado de arquivos nativos. Use menos anexos ou converta-os em um documento de texto compatível.',
      unreadable:
        'O anexo não contém texto legível. Documentos digitalizados precisam de OCR.',
      extractionFailed:
        'Não foi possível extrair o texto do anexo. Verifique se o documento é legível e envie-o de novo.',
      extractionTimeout:
        'A extração do texto do anexo excedeu o tempo limite. Use um arquivo menor ou tente de novo.',
      preparationFailed:
        'Não foi possível preparar o anexo. Verifique seu acesso e o formato do arquivo e tente de novo.',
    },
    untitled: 'Conversa sem título',
    renamed: 'Renomeado',
    archivedNamed: 'Arquivado “{{title}}”',
    unarchived: 'Conversa restaurada',
    undo: 'Desfazer',
    sendFailed: 'A mensagem não foi enviada. Tente novamente.',
    availability: {
      online: 'On-line',
      agentMissing: 'Excluído',
      agentArchived: 'Não habilitado',
      forbidden: 'Não disponível para você',
      noModel: 'Configure primeiro um modelo de chat',
      noRunner: 'Nenhum ambiente de execução online, não pode ser escolhido',
      othersPersonal:
        'Somente os ambientes de execução pessoais de outras pessoas o possuem',
      modelUnavailable: 'Modelo indisponível',
    },
    offline: {
      fallbackDone: 'Esta conversa agora usa outro Agent',
      restoreDone: 'Mudou de volta',
      newSession: 'O Agent inicia uma nova sessão e lê esta conversa.',
      agentMissing: '{{name}} não existe mais',
      agentArchived: '{{name}} não está habilitado',
      forbidden: 'Você não pode mais usar {{name}}',
      noModel: 'Configure primeiro um modelo de chat',
      noRunner: 'Não há ambiente de execução online para {{name}} agora',
      othersPersonal:
        '{{name}} está disponível apenas nos ambientes pessoais de outros usuários. Conecte seu próprio ambiente',
      modelUnavailable:
        'O modelo de {{name}} está indisponível. Entre em contato com um administrador',
      kept: 'Suas mensagens ficam guardadas e serão respondidas assim que for possível.',
      fallback: 'Usar outro Agent aqui',
      usingDefault:
        'Esta conversa usa temporariamente {{name}} no lugar de {{own}}.',
      restore: 'Voltar para {{own}}',
    },
    notice: {
      switchedToDefault:
        'Mudou para {{name}}, o padrão do sistema, até {{own}} retornar.',
      switchedToOnline:
        '{{own}} não tem nenhum ambiente de execução para você agora, então {{name}} responde até que {{own}} retorne.',
      onlineFallbackUnavailable:
        'O Chat Agent substituto não pode responder ({{reason}}). Esta conversa permanece com {{own}} enquanto espera por um runner.',
      switchedAgent:
        'Alterado para {{name}}, mantendo o histórico desta conversa.',
      switchedBack: 'De volta com {{name}}.',
      runFailed: 'O Agent parou antes de responder.',
      runFailedReason: 'O Agent parou antes de responder: {{reason}}',
      runCancelled: 'Cancelamento solicitado.',
    },
    consultation: {
      unavailableTitle: 'Agent consultado indisponível',
      snapshotTitle: '{{name}} solicitado no momento',
      title: 'Consultado {{name}}',
      question: 'Pergunta',
      answer: 'Resposta',
      steps: 'Etapas dele',
      usage: 'Usou {{input}} tokens de entrada e {{output}} de saída.',
      state: {
        running: 'Respondendo…',
        completed: 'Respondido',
        failed: 'Falhou',
        refused: 'Recusado',
      },
    },
    steps: {
      thinking: 'Pensando…',
      reading: 'Olhando para {{subject}}',
      working: 'Trabalhando em {{subject}}',
      count_one: '{{count}} etapa',
      count_other: '{{count}} etapas',
      count_many: '{{count}} etapas',
      title: 'Etapas',
      waiting: 'Aguardando um ambiente de execução assumir o trabalho…',
      starting: 'Iniciando…',
      started: 'O Agent está respondendo.',
      finished: 'O Agent terminou de responder.',
    },
    agents: {
      personalOnly: 'Somente ambientes de execução pessoais',
      hint: 'Lista os Agents habilitados e diz por que nenhum deles pode responder agora. As respostas são executadas em um ambiente de execução: a primeira resposta espera que alguém a responda, geralmente alguns segundos.',
      chooseFor: 'Escolha um Agent',
      empty: 'Nenhum Agent que você possa escolher',
      none: 'Nenhum Agent',
      unknown: 'Agent desconhecido',
      placeholder: 'Escolha um Agent',
      myDefault: 'Meu padrão',
      systemDefault: 'Padrão do sistema',
      models: 'Modelos',
      defaultModel: 'Modelo padrão',
      runnerAgents: 'Agentes',
      modelPlaceholder: 'Escolha um modelo',
      modelSwitch:
        'Modelo: {{name}} · {{service}}; escolher um modelo ou Agent',
      modelOnlySwitch: 'Modelo: {{name}} · {{service}}; escolher um modelo',
      modelLoadFailed: 'Não foi possível carregar o modelo da conversa',
      modelChangeFailed: 'Não foi possível confirmar a troca de modelo',
      modelHint: 'Escolha um modelo online para conversar.',
      mixedHint:
        'Escolha um modelo online ou um agente em um ambiente de execução para conversar.',
      search: 'Pesquisar modelos ou Agents',
      noResults: 'Nenhum modelo ou Agent correspondente',
      switch: 'Agent: {{name}}; escolher outro',
      withStatus: '{{name}}, {{status}}',
      chatWith: 'Conversar com',
      startWith: 'Iniciar uma nova conversa com',
      boundHint:
        'Uma conversa fica com o seu Agent; escolher outro inicia uma nova conversa.',
      noneToChat: 'Nenhum Agent com quem você possa conversar',
      field: 'Agente: {{name}}',
      personal: 'Somente ambientes de execução pessoais',
      temporary: 'Temporário',
      chatHint:
        'Lista os agentes ativos e explica por que um agente não pode responder agora. Os Chat Agents respondem por um serviço de modelos; os Coding Agents aguardam um ambiente de execução disponível.',
    },
    sharing: {
      related: 'Registros relacionados',
      title: 'Compartilhar instantâneo',
      description:
        'Os destinatários só veem o conteúdo até o momento em que você compartilha. Um turno não concluído fica de fora. Compartilhe novamente para atualizar o instantâneo.',
      sensitive:
        'Esta conversa pode conter informações sensíveis. Compartilhe apenas com quem deve vê-las.',
      asOf: 'Compartilhado em {{time}}',
      agentUnavailable: '{{name}} não está mais disponível.',
      recipient: 'Selecionar usuários do aplicativo',
      share: 'Compartilhar',
      update: 'Atualizar',
      revoke: 'Revogar',
      copy: 'Copiar link',
      copied: 'Link copiado',
      copyFailed: 'Não foi possível copiar o link',
      none: 'Nenhum destinatário ainda.',
      failed:
        'Não foi possível carregar ou atualizar o compartilhamento. Tente novamente.',
      failedRecipients:
        'Não foi possível compartilhar com: {{names}}. Esses usuários continuam selecionados para uma nova tentativa.',
      older: 'Carregar mensagens anteriores',
      empty: 'Não há turnos concluídos neste instantâneo.',
    },
    webSearch: {
      title: 'Pesquisa na web',
      queryCount: 'Consultas · {{count}}',
      expand: 'Expandir',
      collapse: 'Recolher',
      toggle: 'Pesquisar na web',
      unsupported:
        'Selecione um modelo compatível para habilitar a pesquisa na web.',
      searching: 'Pesquisando…',
      completed: 'Fontes obtidas',
      unverified: 'Pesquisa não verificada',
      unverifiedNotice:
        'O provedor retornou uma resposta sem evidências de pesquisa. Não foi possível verificar a execução da pesquisa, a atualidade nem as fontes.',
      partial: 'Algumas pesquisas falharam',
      failed: 'Pesquisa indisponível',
      cancelled: 'Pesquisa cancelada',
      interrupted: 'Pesquisa interrompida',
      timeout: 'A pesquisa excedeu o tempo limite.',
      unavailable: 'A pesquisa está temporariamente indisponível.',
      noEvidence: 'Nenhuma evidência verificada da web foi retornada.',
      sources: 'Fontes',
    },
    cancel: 'Cancelar',
    editMessage: 'Editar',
    copyMessage: 'Copiar',
    refreshReply: 'Gerar novamente',
    copyFailed: 'Não foi possível copiar a mensagem.',
    resend: {
      rejected: 'A mensagem não foi reenviada. Sua edição foi mantida.',
      unknown:
        'O resultado do reenvio é desconhecido. Atualize o histórico e aguarde antes de tentar novamente; a mensagem pode já ter sido aceita.',
      needsSync:
        'A mensagem foi aceita, mas o histórico não foi sincronizado. Atualize o histórico; não a envie novamente.',
    },
    contextFailed:
      'Não foi possível ler o contexto selecionado nem enviar a mensagem. Verifique a página atual e tente novamente.',
    approval: {
      denyReason: 'Motivo (opcional)',
      confirmDeny: 'Confirmar recusa',
      cancelDeny: 'Cancelar',
      request:
        'Esta ferramenta precisa da sua aprovação antes de ser executada.',
      approve: 'Aprovar',
      deny: 'Negar',
      denied: 'A execução da ferramenta foi negada.',
      failed:
        'A aprovação não foi confirmada. Atualize a mensagem salva antes de tentar novamente.',
    },
    feedback: {
      sending: 'Enviando…',
      waiting: 'Aguardando o Agent…',
      thinking: 'Pensando…',
      stopping: 'Interrupção solicitada. Aguardando o Agent terminar…',
    },
    historicalReadOnly:
      'Esta conversa do histórico é somente leitura. Inicie um novo chat para continuar.',
    connectionUnknown:
      'Conexão interrompida. O resultado é desconhecido. Atualize o histórico salvo antes de decidir enviar novamente.',
    allowAnother: 'Permitir outro envio (pode duplicar)',
    refreshHistory: 'Atualizar histórico',
    title: 'Chat com o Agent',
    ask: 'Perguntar ao agente',
    launcher: 'Abrir chat',
    closeLauncher: 'Fechar chat',
    close: 'Fechar',
    expand: 'Largura total',
    restoreSize: 'Voltar ao painel lateral',
    openPage: 'Abrir em tela cheia',
    openInPanel: 'Abrir no painel lateral',
    openInPanelSending: 'Abre no painel lateral quando a mensagem for enviada',
    openPageSending: 'Abre em tela cheia quando a mensagem for enviada',
    focusPageComposer: 'Ir para a caixa de mensagem',
    pageReadOnly: 'Esta conversa compartilhada é somente leitura',
    resizePanel: 'Redimensionar o painel',
    emptyDescriptionPage:
      'Pergunte qualquer coisa ou descreva o trabalho a organizar.',
    more: 'Mais',
    newConversation: 'Nova conversa',
    rename: 'Renomear',
    renameHint: '{{title}} (clique para renomear)',
    archive: 'Arquivar',
    unarchive: 'Desarquivar',
    you: 'Você',
    agentGone: 'Agent excluído',
    chatAgentGone:
      'O Agent desta conversa não está mais disponível: você pode lê-la, mas não continuá-la. Comece uma nova com outro Agent.',
    anyAgent: 'Agente',
    loadFailed: 'Não foi possível carregar a conversa',
    notFound: 'Não é possível abrir esta conversa',
    notFoundDescription:
      'Ela pode ter sido removida ou pertence a outra pessoa.',
    emptyTitle: 'O que {{name}} pode fazer por você?',
    emptyDescription:
      'Pergunte qualquer coisa ou descreva o trabalho a organizar. O que esta página mostra é enviado como contexto.',
    noAgent:
      'Você não tem acesso a nenhum agente para conversar. Peça a um administrador que habilite um ou conecte um ambiente de execução.',
    chooseAgent:
      'Escolha abaixo com quem conversar. Para começar sempre com um agente específico, defina-o como padrão no seu perfil.',
    messages: 'Mensagens',
    olderMessages: 'Mensagens anteriores',
    sources: { panel: 'Painel de chat' },
    reasoning: { title: 'Raciocínio', thinking: 'Pensando…' },
    reply: { writing: 'Escrevendo…', interrupted: 'A resposta parou aqui.' },
    pending: {
      sending: 'Enviando…',
      failed: 'Não enviada',
      retry: 'Enviar novamente',
      discard: 'Descartar',
      attachmentsGone:
        'Alguns arquivos não estão mais disponíveis: arquivos não enviados são mantidos por um dia. Copie o texto de que precisa, descarte esta mensagem e adicione os arquivos novamente.',
    },
    composer: {
      label: 'Mensagem para o Agent',
      placeholder: 'Pergunte ou descreva o trabalho a organizar…',
      hint: 'Enter para enviar, Shift+Enter para nova linha',
      runningHint: 'Em execução. Você pode interromper esta execução.',
      tooLong: 'No máximo {{max}} caracteres.',
      send: 'Enviar',
      stop: 'Parar',
      stopping: 'Parando…',
    },
    attachments: {
      attach: 'Anexar arquivos',
      label: 'Arquivos que a próxima mensagem leva',
      sent: 'Arquivos enviados com esta mensagem',
      images: 'Imagens',
      files: 'Arquivos',
      remove: 'Remover {{name}}',
      uploading: 'Enviando…',
      tooLarge: 'Maior que {{max}}',
      failed: 'Não foi possível enviar',
      tooMany: 'No máximo {{max}} arquivos por mensagem.',
      blocked:
        'Remova os arquivos que não puderam ser enviados para enviar a mensagem.',
      waiting:
        'A mensagem será enviada quando os arquivos terminarem de ser carregados…',
      drop: 'Solte os arquivos para anexá-los',
      preview: 'Pré-visualizar {{name}}',
      download: 'Baixar {{name}}',
      previous: 'Imagem anterior',
      next: 'Próxima imagem',
    },
    context: {
      label: 'Contexto que a próxima mensagem leva',
      sent: 'Contexto que esta mensagem levou',
      filter: 'Filtro: {{filter}}',
      selection: 'Texto selecionado: “{{text}}”',
      remove: 'Remover contexto: {{label}}',
      inspect: 'Mostrar contexto: {{label}}',
      preview: 'Contexto: {{label}}',
    },
    history: {
      title: 'Conversas',
      fold: 'Recolher a lista de conversas',
      unfold: 'Expandir a lista de conversas',
      search: 'Pesquisar conversas',
      show: 'Mostrar',
      active: 'Abertas',
      archived: 'Arquivadas',
      agent: 'Agente',
      allAgents: 'Todos os Agents',
      source: 'Iniciada em',
      allSources: 'Qualquer lugar',
      loadFailed: 'Não foi possível carregar as conversas',
      noMatch: 'Nenhuma conversa correspondente',
      noArchived: 'Nenhuma conversa arquivada',
      empty: 'Nenhuma conversa',
      more: 'Carregar mais',
      unread: 'Nova resposta',
      actions: 'Ações de {{title}}',
      waiting: 'Aguardando você',
      running: 'Em andamento',
      recent: 'Recentes',
      ownOnly:
        'Apenas suas conversas são listadas. As pessoas com quem você compartilha uma conversa só podem lê-la.',
    },
    list: {
      waiting_one: 'Precisam de mim {{count}}',
      waiting_other: 'Precisam de mim {{count}}',
      waiting_many: 'Precisam de mim {{count}}',
      active_one: 'Em andamento {{count}}',
      active_other: 'Em andamento {{count}}',
      active_many: 'Em andamento {{count}}',
      label: 'Conversas',
      archivedTitle: 'Arquivadas',
      back: 'Voltar às conversas',
      all: 'Todos',
      filters: 'Mostrar',
      today: 'Hoje',
      yesterday: 'Ontem',
      week: 'Esta semana',
      earlier: 'Anteriores',
      restore: 'Restaurar',
      offline: 'Ambiente de execução offline',
      needsMe: 'Precisa de mim',
      working: 'Em andamento',
      failed: 'Falhou',
      confirm: 'Pergunta para você',
    },
    loading: 'Carregando',
    retry: 'Tentar novamente',
    errors: {
      forbidden: 'Você não tem permissão para fazer isso.',
      notFound: 'Isso não existe mais.',
      requestFailed: 'A solicitação falhou. Tente novamente.',
    },
    transcript: {
      waiting: 'Aguardando o Agent iniciar…',
      empty: 'Esta execução não registrou eventos.',
      fetchFailed: 'Não foi possível buscar novos eventos. Tentando novamente…',
      expand: 'Mostrar tudo',
      truncated: 'Cortado: o texto completo era longo demais para ser mantido.',
      events: 'Transcrição da execução',
      inputDelivered: 'Entradas entregues ao agente: {{count}}',
      tokens: '{{input}} tokens de entrada, {{output}} de saída',
      kinds: {
        text: 'Agente',
        thinking: 'Raciocínio',
        toolUse: 'Ferramenta',
        toolResult: 'Resultado',
        allowed: 'Permitido',
        denied: 'Negado',
        input: 'Entrada',
        checkout: 'Checkout',
        status: 'Status',
        error: 'Erro',
        usage: 'Uso',
      },
    },
    backToList: 'Voltar à lista',
    backToConversation: 'Voltar à conversa',
    showDetails: 'Mostrar detalhes',
    hideDetails: 'Ocultar detalhes',
    detailsTitle: 'Detalhes da sessão',
    sessionDetails: 'Sessão',
    runtime: 'Ambiente de execução',
    agent: 'Agente',
    started: 'Iniciada',
    usageTitle: 'Uso',
    relatedWork: 'Trabalho relacionado',
    unlink: 'Remover associação',
    unlinkFailed: 'Não foi possível remover a associação.',
    expandPanel: 'Largura total',
    restorePanel: 'Restaurar painel',
    delete: 'Excluir',
    deleteDialog: {
      menu: 'Excluir',
      title: 'Excluir “{{title}}”?',
      description:
        'As mensagens, os arquivos e as associações serão excluídos permanentemente, e qualquer execução ativa será interrompida. Os registros relacionados serão mantidos. Esta ação é irreversível.',
      cancel: 'Cancelar',
      confirm: 'Excluir',
      done: '“{{title}}” excluída',
      body: 'As mensagens, os arquivos e as associações serão excluídos permanentemente, e qualquer execução ativa será interrompida. Os registros relacionados serão mantidos. Esta ação é irreversível.',
    },
    usage: {
      title: 'Uso',
      context: 'Contexto {{used}} / {{size}} tokens ({{percent}}%)',
      window: 'Janela de contexto',
      input: 'Entrada',
      cached: 'Em cache',
      output: 'Saída',
      cost: 'Custo',
    },
  },
  chatProfile: {
    loadFailed: 'Não foi possível carregar as configurações do seu Agent',
    defaultAgent: 'My Agent de chat padrão',
    systemDefault: 'Padrão do sistema',
    systemDefaultNamed: 'Padrão do sistema ({{name}})',
    noDefault: 'Nenhum padrão do sistema está definido.',
    saved: 'Agent de chat padrão salvo',
  },
  models: {
    title: 'Serviços de modelos',
    description:
      'Gerencie os modelos de chat, embedding e reclassificação e os serviços que os oferecem.',
  },
  defaultModel: {
    title: 'Modelo de bate-papo padrão',
    description:
      'Uma conversa que não indica modelo responde com ele: uma conversa nova começa com o Chat Agent dele, e os recursos de IA do aplicativo o usam.',
    none: 'Nenhum modelo de chat está ativado ainda. Adicione um serviço de modelo e ative um modelo de chat: o primeiro se torna o padrão.',
    saved: 'O modelo de chat padrão agora é {{model}}.',
  },
  services: {
    agents: {
      option:
        'Adicionar agentes para os modelos de chat recém-marcados ({{count}})',
      optionHint:
        'Cada modelo recebe seu próprio Chat Agent, que você pode alterar ou desativar depois na lista de agentes.',
      has: 'Tem um agente',
      hasOff: 'Tem um agente (desativado)',
      saved_one: '{{title}} salvo, {{count}} agente adicionado.',
      saved_other: '{{title}} salvo, {{count}} agentes adicionados.',
      saved_many: '{{title}} salvo, {{count}} agentes adicionados.',
      added_one: '{{count}} agente adicionado.',
      added_other: '{{count}} agentes adicionados.',
      added_many: '{{count}} agentes adicionados.',
      failed_one: 'Não foi possível adicionar {{count}} agente:',
      failed_other: 'Não foi possível adicionar {{count}} agentes:',
      failed_many: 'Não foi possível adicionar {{count}} agentes:',
      failedModel: '{{model}} ({{reason}})',
      retry: 'Tentar novamente',
      view: 'Ver',
      viewAgents: 'Ver agentes',
      existing: 'Já tinha um agente:',
      checking: 'Verificando quais já têm um agente…',
      checkFailed:
        'Não foi possível verificar quais já têm um agente; ao salvar, eles são ignorados.',
    },
    list: 'Serviços de modelos',
    columns: { name: 'Nome', provider: 'Tipo de provedor', status: 'Status' },
    loadFailed: 'Não foi possível carregar os serviços do modelo',
    empty: {
      title: 'Nenhum serviço de modelos ainda',
      description:
        'Depois de adicionar um serviço de modelos, os Chat Agents poderão responder por meio dele.',
      readOnly: 'Peça a um administrador para adicionar um serviço de modelos.',
    },
    add: {
      open: 'Adicionar serviço',
      title: 'Adicionar um serviço de modelo',
      provider: 'Tipo de provedor',
      created: '{{title}} adicionado.',
    },
    status: {
      on: 'Ativado',
      off: 'Desativado',
      noKey: 'Nenhuma chave API',
      noModels: 'Nenhum modelo ativado',
    },
    service: {
      edit: 'Editar {{title}}',
      defaultHost: 'Padrão do provedor',
      actions: 'Mais ações para {{title}}',
      turnOn: 'Ativar',
      turnOff: 'Desativar',
      turnedOn: '{{title}} está ativado.',
      turnedOff: '{{title}} está desativado.',
      name: 'Nome',
      enabled: 'Habilitado',
      enabledHint:
        'Os Chat Agents podem usar seus modelos somente enquanto ele estiver ativado.',
      saved: '{{title}} salvo.',
      delete: 'Excluir',
      deleteTitle: 'Excluir {{title}}?',
      deleteDescription:
        'Os agentes que usam seus modelos param de responder até receberem outro. O uso e os preços dos modelos são mantidos para os relatórios.',
      deleted: '{{title}} excluído.',
    },
    connection: {
      apiKey: 'Chave de API',
      keyPlaceholder: 'Cole a chave API',
      baseUrl: 'URL base',
      baseUrlHint: 'Vazio usa o padrão do provedor, {{url}}.',
      baseUrlRequired: 'O endereço do API do provedor.',
      baseUrlInvalid: 'A base URL começa com http:// ou https://.',
      test: 'Testar conexão',
      testing: 'Testando…',
      testOk: 'Conectado: {{model}} atendido.',
      testFailed: '{{model}} não respondeu: {{message}}',
      testNeedsModel: 'Verifique um modelo para testar a conexão.',
      openCodeHint:
        'OpenCode envia x-opencode-session com cada solicitação (um ID de sessão por conversa). Atende cada família de modelos através de seu próprio API: DeepSeek, GLM, Kimi e MiMo através de DeepSeek ou OpenAI-compatible, Claude, MiniMax e Qwen através de Anthropic, GPT e Grok através OpenAI. Adicione um serviço de cada tipo que você precisar, tudo com esta base URL.',
      baseUrlMissing: 'Informe o endereço da API do provedor.',
    },
    models: {
      title: 'Modelos',
      description:
        'Selecione os modelos que este serviço oferece e indique para que serve cada um. Os modelos de chat geram as respostas dos agentes, os de embeddings indexam texto para a pesquisa e os de reclassificação ordenam os resultados. Para os de embeddings, talvez seja preciso informar a dimensão dos vetores.',
      fetching: 'Buscando os modelos do provedor…',
      fetchFailed: 'O provedor não listou seus modelos: {{message}}',
      fetch: 'Buscar modelos',
      search: 'Pesquisar modelos',
      noMatch: 'Nenhum modelo corresponde.',
      empty:
        'Nenhum modelo ainda. Obtenha-os do provedor ou adicione um por seu ID.',
      add: 'Adicionar modelo',
      addPlaceholder: 'ID do modelo',
      kind: 'Para que serve {{model}}',
      kinds: {
        chat: 'Bate-papo',
        embedding: 'Incorporação',
        rerank: 'Reclassificar',
      },
      test: 'Teste {{model}}',
      testOk: 'Respondido como {{kind}}.',
      testFailed: 'Não respondeu: {{message}}',
      notKind: {
        chat: 'Este modelo não se parece com um modelo de chat',
        embedding: 'Este modelo não se parece com um modelo de incorporação',
        rerank: 'Este modelo não se parece com um modelo de reclassificação',
      },
      looksLike: '{{notKind}}: responde como {{kind}}.',
      kindNouns: {
        chat: 'um modelo de bate-papo',
        embedding: 'um modelo de incorporação',
        rerank: 'um modelo de reclassificação',
      },
      dimensions: 'Tamanho do vetor de {{model}}',
      dimensionsPlaceholder: 'Padrão',
      counts: {
        chat: 'Bate-papo {{count}}',
        embedding: 'Incorporação {{count}}',
        rerank: '{{count}} reclassificação',
      },
      dimensionsInvalid:
        'Informe um número inteiro de 1 a 8192 ou deixe vazio.',
    },
    filters: {
      allProviders: 'Qualquer provedor',
      allStatuses: 'Qualquer status',
      clear: 'Limpar filtros',
      provider: 'Provedor',
      status: 'Status',
    },
    noMatch: 'Nenhum serviço de modelos corresponde à pesquisa ou aos filtros.',
    search: 'Pesquisar por nome, host ou provedor',
  },
  prices: {
    kinds: { chat: 'Chat', embedding: 'Embedding', rerank: 'Reclassificação' },
    service: {
      disabled: 'Desativado',
      deleted: 'Excluído',
      priced: '{{priced}} de {{total}} com preço',
    },
    loadFailed: 'Não foi possível carregar os preços dos modelos',
    section: {
      noModels: 'Este serviço não tem modelo para precificar.',
      inactive: 'Serviços desativados ou excluídos',
      onlineHint:
        'Preços por serviço de modelos: modelos de chat para Chat Agents, modelos de embedding e reclassificação para a base de conhecimento.',
      title: 'Preços dos modelos',
      description:
        'Por milhão de tokens. Os relatórios calculam os custos a partir deles.',
      online: 'Serviços de modelos',
      noOnline:
        'Ainda não há modelo para precificar. Adicione primeiro um serviço de modelos e seus modelos.',
      runner: 'Coding Agents (ferramentas de programação)',
    },
    price: {
      reload: 'Carregar o preço mais recente',
      changed:
        'Outra pessoa salvou este preço enquanto você o editava. Carregue a versão dela e faça sua alteração novamente.',
      changedTitle: 'Este preço foi alterado',
      conflict:
        'Outra pessoa alterou os preços nesse meio-tempo. Os preços mais recentes estão exibidos; faça sua alteração novamente.',
      unpriceDescription:
        'O uso dele passará a custar “—” nos relatórios até receber um preço novamente.',
      unpriceTitle: 'Remover o preço de {{model}}?',
      unprice: 'Remover preço',
      dialogDescription: 'Em {{source}}, por milhão de tokens.',
      dialogTitle: 'Preço de {{model}}',
      modelRequired: 'Informe um modelo ou padrão.',
      required: 'Informe um preço.',
      notePlaceholder: 'De onde vem o preço ou por que mudou',
      note: 'Observação',
      currency: 'Moeda',
      edit: 'Editar o preço de {{model}}',
      cacheWrite: 'Gravação de cache / 1M',
      cacheRead: 'Leitura de cache / 1M',
      model: 'Modelo',
      state: 'Fonte de preço e ações',
      input: 'Entrada / 1M',
      output: 'Saída / 1M',
      saved: 'Preço de {{model}} salvo.',
      remove: 'Remova o preço de {{model}}',
      removed: 'Preço de {{model}} removido.',
      unpriced: 'Sem preço',
      unpricedHint:
        'Seu custo aparece “—” nos relatórios até que tenha um preço.',
      via: 'por {{pattern}}',
      viaHint:
        'Precificado pela regra {{pattern}}. Economizar aqui dá a este modelo seu próprio preço.',
      invalid: 'Os preços são números de 0 ou mais.',
      readOnly:
        'Somente quem administra os preços dos modelos pode alterá-los.',
    },
    tool: {
      description:
        'Qual o custo das execuções {{tool}}, precificado pelo modelo que cada execução relata.',
      subscription: 'Assinatura (não cobrada)',
      subscriptionTag: 'Assinatura',
      subscriptionHint:
        'Coberto por plano mensal: suas execuções aparecem sem custo nos relatórios.',
      subscribed: '{{tool}} é cobrado por assinatura.',
      unsubscribed: '{{tool}} é faturado pelos seus preços.',
      seen: 'Modelos vistos em execuções',
      noneSeen: 'Nenhuma versão do {{tool}} relatou um modelo ainda.',
      rules: 'Regras de preço ({{count}})',
      rulesHint:
        'Uma regra é um ID de modelo ou um padrão como claude-sonnet-4*; a partida mais específica vence.',
      ruleModel: 'Modelo ou padrão',
      addRule: 'Adicionar preço',
      ruleAdded: 'Preço de {{model}} adicionado.',
    },
  },
  skills: {
    attachments: 'Anexos',
    globalMount: 'Anexo global',
    globalMountDescription:
      'Salva imediatamente. Todas as execuções futuras recebem esta habilidade.',
    mountSaved: 'Configurações de anexo salvas.',
    mountRetry: 'Não foi possível carregar as configurações. Tentar novamente',
    unavailableTarget: 'Alvo indisponível',
    noAttachments: 'Não anexado em lugar nenhum.',
    title: 'Habilidades',
    description:
      'Gerencie as habilidades e defina as habilidades padrão de forma global, por projeto ou por diretório de trabalho.',
    new: 'Nova habilidade',
    newTitle: 'Nova habilidade',
    newDescription:
      'Escreva SKILL.md: seus nomes iniciais e descrevem a habilidade. Adicione arquivos agora ou mais tarde.',
    breadcrumb: 'Habilidade',
    loadFailed: 'Não foi possível carregar habilidades',
    backToList: 'Voltar às habilidades',
    emptyTitle: 'Nenhuma habilidade ainda',
    emptyDescription:
      'Depois de adicionar uma habilidade, os Agents leem seu SKILL.md sempre que uma tarefa exigir isso.',
    emptyReadOnly: 'Peça a um administrador para adicionar uma habilidade.',
    content: 'SKILL.md',
    contentHint:
      'O campo “name” do cabeçalho YAML (front matter) é o nome da pasta da habilidade: alterá-lo também renomeia a habilidade. O campo “description” informa aos agentes quando lê-la.',
    contentTooLarge: 'SKILL.md é maior que {{max}}.',
    emptyContent: 'Esta habilidade ainda não tem conteúdo.',
    created: 'Habilidade criada "{{name}}"',
    saved: 'Salvo como versão {{version}}.',
    saveVersion: 'Salvar nova versão',
    editing: 'Edição',
    note: 'Nota',
    notePlaceholder: 'O que mudou nesta versão (opcional)',
    deleted: 'Habilidade excluída "{{name}}".',
    edit: 'Editar',
    delete: 'Excluir habilidade',
    deleteTitle: 'Excluir habilidade "{{name}}"?',
    deleteDescription:
      'Todo Agent e todo lugar que usa essa habilidade como padrão a perde.',
    readOnly:
      'Somente o criador da habilidade e os administradores do espaço de trabalho podem alterar essa habilidade.',
    conflict:
      'Alguém acabou de mudar essa habilidade. A versão mais recente é carregada; tente novamente.',
    conflictTitle: 'Alguém acabou de mudar essa habilidade',
    conflictDraft:
      'Alguém salvou uma nova versão depois que você começou a editar, portanto suas alterações não foram salvas. Copie o que deseja manter, carregue a versão mais recente e edite novamente.',
    loadLatest: 'Carregar a versão mais recente',
    mountedAgents: 'Agents vinculados',
    noAgents: 'Ainda não vinculado a nenhum Agent.',
    defaults: 'Habilidade padrão de: {{places}}.',
    defaultsSeparator: ', ',
    files: 'Arquivos',
    usage: 'Arquivos {{files}}/{{maxFiles}} · {{size}}/{{maxSize}}',
    uploadTooLarge: '{{name}} é maior que {{max}}.',
    uploadInvalidName:
      '{{name}} não pode ser adicionado aqui; renomeie-o primeiro.',
    skillTooLarge: 'Uma habilidade possui no máximo {{max}} ao todo.',
    tooManyFiles: 'Uma habilidade contém no máximo arquivos {{max}}.',
    filesTooLarge: 'Maior que {{max}}: {{paths}}.',
    binaryFile: 'Arquivo binário, {{size}}. Não pode ser editado aqui.',
    executable: 'Executável',
    scriptBadge: 'Roteiro',
    compatibility: 'Compatibilidade: {{value}}',
    fileContent: 'Conteúdo de {{path}}',
    export: 'Exportar',
    exportVersion: 'Exportar versão {{version}} como zip',
    import: 'Importar',
    importVersion: 'Importar nova versão',
    imported: 'Habilidade importada "{{name}}".',
    importInvalid: 'O SKILL.md do arquivo não pode ser usado: {{problem}}',
    tree: {
      label: 'Arquivos de habilidade',
      newFile: 'Novo arquivo',
      newFolder: 'Nova pasta',
      upload: 'Carregar arquivos',
      actionsFor: 'Ações para {{name}}',
      rename: 'Renomear',
      delete: 'Excluir',
      download: 'Baixar',
      replace: 'Substituir',
      markExecutable: 'Marcar como executável',
      unmarkExecutable: 'Marcar como não executável',
      dropHint: 'Solte os arquivos em uma pasta para carregá-los lá.',
    },
    entry: {
      description: 'Os nomes são verificados nos arquivos já existentes.',
      folderHint:
        'Uma pasta vazia não é salva: adicione um arquivo a ela antes de salvar.',
      location: 'Localização',
      root: 'Pasta de habilidades (/)',
      name: 'Nome',
      renameTitle: 'Renomear "{{name}}"',
      conventional: {
        scripts: 'Código que os Agents podem executar.',
        references: 'Os Agents de documentação leem quando precisam.',
        assets: 'Modelos, imagens e outros recursos.',
      },
      problems: {
        required: 'Digite um nome.',
        invalid: 'Use um nome sem "/", diferente de "." e "..".',
        taken: 'Um arquivo ou pasta com este nome já existe.',
        reserved: 'SKILL.md é a habilidade em si; escolha outro nome.',
      },
      deleteFileTitle: 'Excluir arquivo "{{name}}"?',
      deleteFolderTitle: 'Excluir a pasta "{{name}}" e tudo que há nela?',
      deleteDescription: 'É retirado deste projecto; versões salvas mantêm-no.',
    },
    editor: {
      write: 'Escreva',
      preview: 'Visualização',
      nothingToPreview: 'Nada para visualizar ainda.',
      noPreview: 'Nenhuma prévia deste tipo de arquivo.',
    },
    frontMatter: {
      title: 'Corrija o assunto frontal de SKILL.md',
      reasons: {
        missing:
          'Inicie SKILL.md com título entre duas linhas "---", com nome e descrição.',
        yaml: 'O assunto inicial não é YAML válido.',
        notMapping:
          'O assunto inicial deve ser chaves e valores, como "nome: minha habilidade".',
        required: 'Adicione {{field}}.',
        empty: '{{field}} não deve estar vazio.',
        type: '{{field}} tem o tipo errado.',
        tooLong: '{{field}} é maior que {{max}} caracteres.',
        pattern:
          'o nome usa letras minúsculas, dígitos e hífens simples e não começa nem termina com hífen.',
        mismatch: 'nome deve ser o nome da pasta que contém SKILL.md.',
        taken: 'Outra habilidade tem este nome; escolha outro.',
      },
    },
    template: {
      description: 'O que esta habilidade faz e quando um Agent deve usá-la.',
      title: 'Nova habilidade',
      whenToUse: 'Quando usar',
      whenToUseHint: 'Descrever as tarefas que exigem esta habilidade.',
      steps: 'Etapas',
      stepsHint: '1. A primeira coisa a fazer.\n2. A próxima.',
      examples: 'Exemplos',
      examplesHint: 'Mostre uma entrada e a aparência de um bom resultado.',
    },
    columns: {
      name: 'Nome',
      description: 'Descrição',
      files: 'Arquivos',
      version: 'Versão',
      agents: 'Agentes',
      updated: 'Atualizado',
      global: 'Global',
    },
    shipped: {
      tag: 'Fornecida pelo aplicativo',
      available: 'Nova versão disponível',
      follows: 'Vem com {{app}} {{version}} e é atualizada com o aplicativo.',
      changed:
        'Vem com {{app}}. Foi alterada aqui e não é mais atualizada automaticamente.',
      offerTitle: '{{app}} {{version}} traz uma nova versão desta habilidade',
      offerDescription:
        'Esta habilidade foi alterada aqui e por isso não foi atualizada automaticamente. Compare as duas e depois atualize ou mantenha a sua.',
      offerRestored:
        'Esta habilidade voltou à versão fornecida por {{app}} e por isso será atualizada na próxima vez que {{app}} iniciar. Compare as duas para atualizar agora.',
      nameTaken:
        'Outra habilidade agora se chama {{name}}, o nome que esta atualização restaura. Renomeie ou exclua essa habilidade e atualize novamente, ou mantenha a sua versão.',
      compare: 'Comparar',
      keep: 'Manter minha versão',
      update: 'Atualizar para {{version}}',
      compareTitle: 'Versão atual → {{app}} {{version}}',
      compareDescription:
        'Linhas removidas em vermelho e linhas adicionadas em verde. A versão atual permanece no histórico.',
      updated: 'Atualizada para a versão de {{app}} {{version}}.',
      kept: 'Sua versão foi mantida. Quando {{app}} tiver uma mais recente, ela aparecerá aqui.',
      stale:
        'A habilidade ou sua nova versão mudou nesse meio-tempo. Compare novamente.',
      added: 'Adicionada com {{app}} {{version}}',
      updatedNote: 'Atualizada com {{app}} {{version}}',
      deleteHint:
        'Ela vem com {{app}} e atualizações futuras não a adicionam novamente.',
    },
    versions: {
      title: 'Versões',
      description:
        'Cada salvamento cria uma nova versão; os Agents sempre recebem a versão mais recente.',
      current: 'Atual',
      compare: 'Comparar',
      compareTitle: 'Versão {{version}} → versão {{current}}',
      compareDescription:
        'Linhas removidas desde então em vermelho, adicionadas em verde.',
      unchanged: 'inalterado',
      restore: 'Restaurar',
      restoreTitle: 'Restaurar versão {{version}}?',
      restoreDescription:
        'A versão é salva novamente como a mais recente. Os agentes a recebem na próxima execução. A versão atual continua no histórico.',
      restored: 'Versão {{version}} restaurada como versão {{current}}.',
      binaryFile: '[binário · {{size}} · {{hash}}]',
      executableFile: '[executável]',
      loadFailed: 'Não foi possível carregar as versões',
      compareFailed: 'Não foi possível carregar esta versão para comparar',
    },
    filters: {
      all: 'Todas as habilidades',
      global: 'Anexadas globalmente',
      notGlobal: 'Não anexadas globalmente',
      label: 'Anexo global',
      clear: 'Limpar filtros',
    },
    globalMounted: 'Global',
    newForbidden: 'Você não pode criar habilidades',
    newForbiddenHint:
      'Criar uma habilidade exige permissão para gerenciar habilidades. Peça a um administrador.',
    noMatch: 'Nenhuma habilidade corresponde à pesquisa ou aos filtros.',
    search: 'Pesquisar por nome ou descrição',
    globalLoadFailed:
      'Não foi possível carregar quais habilidades estão anexadas globalmente',
    globalUnknown: 'Desconhecido',
  },
  runWait: {
    capacity:
      'Slots usados aqui {{used}}/{{limit}}; {{detail}}; relatado gratuitamente em aplicativos {{reportedFree}}',
    reasons: {
      updatePending:
        'Runner aguardando atualização; novo trabalho está pausado',
      pruning:
        'Executor de limpeza de loja compartilhada; novo trabalho está pausado',
      toolNotInstalled:
        'Nenhum ambiente de execução conectado possui esta ferramenta instalada',
      incompatible:
        'Os ambientes de execução conectados não suportam esta carga de trabalho; atualização necessária',
      restricted:
        'Política do ambiente de execução, diretório ou restrições de variáveis',
      unknown: 'A elegibilidade da carga de trabalho não foi estabelecida',
      agentArchived: 'O Agent é arquivado',
      delayed: 'Programado para {{until}}',
      noRunnerOnline: 'Sem ambiente de execução online',
      runnersOffline: 'Seus ambientes de execução estão offline',
      toolQuota: 'Cota da ferramenta esgotada; redefinição: {{until}}',
      toolUnavailable:
        'Ferramenta não conectada, desativada ou modelo solicitado indisponível ({{tool}})',
      noSharedRunner:
        'Somente ambientes de execução pessoais de outras pessoas estão online',
      missingFeatures: 'Nenhum ambiente de execução suporta {{features}}',
      secretsNotAllowed:
        'Precisa de um ambiente de execução de equipe: {{variables}} é apenas para ambientes de execução de equipe',
      sameWorkActive:
        'Aguardando o fim da execução em andamento para a mesma tarefa',
      concurrencyFull: 'Simultaneidade completa ({{active}}/{{limit}})',
      runnersBusy: 'Os ambientes de execução compatíveis estão cheios',
      toolSlotsFull: 'Slots {{tool}} cheios ({{used}}/{{limit}})',
      setupRetrying: 'A preparação falhou; tentando novamente: {{detail}}',
      next: 'Próximo para um ambiente de execução gratuito',
    },
    unknown: 'Na fila ({{reason}})',
    quotaResetUnknown: 'desconhecida',
    unknownValue: '—',
  },
  access: {
    section: 'IA',
    businessSection: 'IA',
    businesses: {
      agents: {
        title: 'Agentes e habilidades',
        description: 'Os agentes da equipe e as habilidades que utilizam.',
        actions: {
          edit: {
            title: 'Agents de mudança e competências',
            description:
              'Altere as configurações, habilidades e variáveis de um Agent, arquive, restaure e exclua, e edite habilidades. Um Agent não recebe nenhuma capacidade além da do próprio editor',
            related: 'Gerenciar (próprios)',
            relatedDescription:
              'Aplica-se aos agentes que a pessoa possui e às habilidades que ela criou. Altere as configurações, habilidades e variáveis de um Agent, arquive, restaure e exclua, e edite habilidades. Um Agent não recebe nenhuma capacidade além da do próprio editor.',
            relatedLabel: 'Agentes que possuo e habilidades que criei',
            relatedHint:
              'Agentes dos quais sou proprietário e habilidades que criei',
            all: 'Gerenciar (todos)',
          },
        },
      },
      cli: {
        title: 'CLI da aplicação',
        description:
          'Instalar e usar a CLI da aplicação em agentes de programação externos.',
        actions: {
          use: {
            title: 'Usar em agentes externos',
            description:
              'Baixar a CLI da aplicação e entrar a partir de agentes de programação externos.',
            all: 'Usar em agentes externos',
          },
        },
      },
      mcpClient: {
        title: 'Clientes MCP',
        description: 'Conecte clientes de IA externos com uma chave de API.',
        actions: {
          use: {
            title: 'Usar MCP',
            description:
              'Conectar clientes de IA externos ao aplicativo pelo acesso MCP, dentro das permissões do usuário.',
            all: 'Usar MCP',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'Agentes',
        runners: 'Ambientes de execução',
        prices: 'Uso',
        services: 'Serviços de modelos',
        skills: 'Habilidades',
        mcp: 'Acesso MCP',
        cliAccess: 'Acesso CLI',
      },
    },
    mcpSettings: {
      read: 'Ver configurações',
      manage: 'Gerenciar configurações',
    },
    cliSettings: {
      read: 'Ver configurações',
      manage: 'Gerenciar configurações',
    },
    actions: { read: 'Visualizar', manage: 'Gerenciar' },
    keyScopes: {
      agents: {
        title: 'Agentes',
        description:
          'Ver agentes, habilidades e execuções, alterar agentes e habilidades e cancelar ou repetir execuções.',
      },
      runners: {
        title: 'Ambientes de execução',
        description:
          'Veja ambientes de execução e tokens de registro; gerenciar ambientes de execução.',
      },
      prices: {
        title: 'Uso',
        description:
          'Ver o uso de todas as execuções e consultar ou alterar os preços dos modelos usados para estimar os custos.',
      },
      services: {
        title: 'Serviços de modelos',
        description:
          'Veja os serviços de modelo e os modelos que eles oferecem, nunca suas chaves.',
      },
    },
  },
  me: {
    navigation: 'Agente',
    title: 'Agente',
    description:
      'Suas configurações de agente: o destino das novas conversas, os ambientes adicionados e o consumo das suas execuções.',
    refreshFailed:
      'Não foi possível atualizar. Exibindo o que foi carregado antes.',
    preferences: { title: 'Preferências' },
    defaultAgent: {
      title: 'Meu agente padrão',
      description: 'As novas conversas que você iniciar vão para este agente.',
      none: 'Ainda não há nenhum agente disponível para você. Peça a um administrador para adicionar um ou permitir que você converse com algum.',
    },
    effort: {
      title: 'Nível de raciocínio',
      description:
        'O nível de raciocínio nas conversas que você iniciar, a menos que escolha outro nível dentro da conversa. Se a ferramenta de programação não oferecer essa opção, o agente usará seu próprio padrão.',
      label: 'Meu nível de raciocínio',
      default: 'Padrão de cada agente',
      saved: 'Nível de raciocínio salvo',
    },
    runner: {
      label: 'Preferência de ambiente de execução',
      description:
        'Para quais ambientes de execução as execuções dos seus agentes de programação vão primeiro. Se estiverem ocupados, offline ou não puderem executá-la, o outro tipo assume. Vale para as execuções enfileiradas a partir de agora.',
      auto: 'Automático',
      personal: 'Primeiro meus ambientes',
      team: 'Primeiro os ambientes da equipe',
      saved: 'Preferência de ambiente de execução salva',
    },
    runtimes: {
      title: 'Ambientes de execução que adicionei',
      description:
        'Um ambiente pessoal executa apenas os seus trabalhos; um compartilhado com a equipe também executa os da equipe.',
      askAdmin:
        'Para adicionar um ambiente de execução, fale com um administrador.',
      add: 'Adicionar um ambiente de execução',
      shared: 'Compartilhado com a equipe',
      none: 'Você ainda não adicionou um ambiente de execução',
      noneHint:
        'Adicione um ambiente de execução para que os agentes trabalhem no seu próprio dispositivo.',
      loadFailed: 'Não foi possível carregar seus ambientes de execução',
      status: {
        online: 'Online',
        busy: 'Ocupado',
        low_disk: 'Pouco espaço em disco',
        offline: 'Offline',
        revoked: 'Revogado',
        upgrade_required: 'Atualização necessária',
        updatePending: 'Aguardando atualização',
        pruning: 'Limpando',
      },
    },
    usage: {
      title: 'Meu consumo',
      description: 'Consumo das suas execuções nos últimos 30 dias.',
      runs: 'Execuções',
      tokens: 'Fichas',
      cost: 'Custo estimado',
      agent: 'Agente',
      unknownAgent: 'Agente excluído',
      unpriced:
        'O custo estimado cobre {{priced}} de {{total}} execuções; as demais usaram modelos sem preço.',
      none: 'Você não tem execuções nos últimos 30 dias',
      noneHint:
        'O uso das suas execuções aparece aqui quando você trabalha com um agente.',
      loadFailed: 'Não foi possível carregar seu consumo',
    },
  },
  format: {
    accountWindow: 'Conta',
    days: '{{count}} d',
    hours: '{{count}} h',
    minutes: '{{count}} min',
    seconds: '{{count}} s',
    hoursMinutes: '{{hours}} h {{minutes}} min',
    minutesSeconds: '{{minutes}} min {{seconds}} s',
  },
  pagination: {
    previous: 'Anterior',
    next: 'Próxima',
    page: 'Página {{page}} de {{pages}}',
    total: '{{count}} no total',
  },
  cli: {
    menuLabel: 'Usar {{appName}} em um agente',
    dialogTitle: 'Usar {{appName}} em um agente',
    dialogDescription:
      'Instale a CLI {{bin}} para que seu agente de programação local (Claude Code, Codex, T3 Code etc.) acesse {{appName}} com as suas permissões.',
    readOnlyBadge: 'Somente operações de leitura',
    disabledTitle: 'O acesso CLI não está ativado',
    disabledDescription:
      'O acesso externo por CLI ainda não está ativado neste aplicativo. Depois de ativado, os membros poderão instalar a CLI e entrar por agentes de programação externos.',
    later: 'Mais tarde',
    enableNow: 'Ativar o acesso CLI agora',
    enabledToast: 'Acesso CLI ativado',
    usePermissionHint:
      'Sua função não inclui “Usar em agentes externos”, por isso nenhum token de download temporário é gerado aqui. Solicite essa permissão para entrar pelo navegador ou conecte-se com uma chave de API abaixo.',
    unavailableDescription:
      'Ainda não há um pacote distribuível da CLI {{bin}} nesta instância.',
    unavailableTitle: 'O pacote da CLI do aplicativo ainda não foi gerado',
    unavailableHint:
      'Execute o comando de build abaixo para gerar o pacote universal da CLI {{bin}} em storage/runners/dist (ou vincule-o localmente durante o desenvolvimento). Os builds de produção fazem isso automaticamente.',
    buildUniversalLabel: 'Gerar localmente um pacote distribuível da CLI',
    linkLocalLabel: 'Ou vincular a CLI localmente para desenvolvimento',
    prerequisites:
      'Requer Node.js 24 ou superior. O token de download temporário vale por 30 minutos (até {{maxDownloads}} downloads).',
    regenerateToken: 'Gerar novo token',
    mintingToken: 'Gerando o token de download temporário…',
    tokenError: 'Não foi possível gerar o token de download da CLI.',
    tabs: {
      agent: 'Prompt para o agente',
      manual: 'Configuração manual',
      apiKey: 'Modo chave de API',
    },
    agentTabHint:
      'Cole este prompt no Claude Code, Codex ou T3 Code para instalar a CLI, vincular as habilidades e entrar:',
    apiKeyTabHint:
      'Para servidores sem interface, pipelines de CI ou automação restrita, autentique-se com uma chave de API usando {{prefix}}_SERVER e {{prefix}}_API_KEY.',
    manageKeys: 'Gerenciar chaves de API',
    promptIntro:
      'Configure a CLI de {{appName}} (`{{bin}}`) nesta máquina para trabalhar com {{appName}} em {{serverUrl}}.',
    promptSteps: {
      checkNode:
        'Verifique se o Node.js 24 ou superior está instalado (no Windows, execute dentro do WSL).',
      install:
        'Instale a CLI com este token de download temporário (trate o token como segredo e não o repita na resposta):\n{{installCommand}}',
      skills:
        'Instale as habilidades incluídas na CLI com `{{bin}} skills install`.',
      login:
        'Execute `{{loginCommand}}` e me passe o link de verificação e o código para eu aprovar no navegador.',
      verify:
        'Termine com `{{bin}} whoami` e `{{bin}} --help` para confirmar a conexão.',
    },
    platforms: { unix: 'macOS / Linux', windows: 'Windows (WSL)' },
    wslNote: 'No Windows, execute estes comandos dentro do WSL Ubuntu.',
    steps: {
      install: 'Instale a CLI',
      login: 'Entre pelo navegador',
      skills: 'Instale as habilidades de agente incluídas',
      verify: 'Verifique a sessão e liste os comandos',
    },
  },
  mcp: {
    title: 'Acesso MCP',
    menu: 'MCP',
    description:
      'Disponibiliza as APIs de negócio deste aplicativo para clientes de IA externos pelo protocolo padrão MCP. A autenticação da conta, as permissões da função e as regras por linha continuam valendo.',
    status: {
      enabled: 'Ativado',
      disabled: 'Desativado',
      readOnly: 'Somente leitura',
    },
    readOnlyAccess:
      'Você tem a permissão “Ver configurações”. Para alterar a configuração do MCP, é preciso ter “Gerenciar configurações”.',
    storeDisabled:
      'O armazenamento de configurações está desativado; por isso, estas configurações vêm da implantação e não podem ser alteradas aqui.',
    loadFailed: 'Não foi possível carregar as configurações de acesso MCP',
    enable: {
      title: 'Ativar o acesso MCP',
      description:
        'Enquanto estiver desativado, o endpoint {{path}} responde com 404. Você pode escolher os módulos abaixo antes de ativar.',
    },
    readOnly: {
      title: 'Somente operações de leitura',
      description:
        'Quando ativado, os clientes MCP só podem ler dados; não podem gravar nem alterar estados.',
    },
    endpoint: {
      title: 'Endpoint MCP',
      description:
        'Conecte-se com uma chave de API. Membros e chaves restritas precisam da permissão de negócio “Usar MCP”.',
      copy: 'Copiar endpoint',
      copied: 'Endpoint copiado',
      guide: 'Guia de configuração',
    },
    metaTools: 'Metaferramentas integradas:',
    excludedNote:
      'As ações que não podem ser executadas pela linha de comando nunca são oferecidas pelo MCP. As de alto risco só funcionam com uma chave em que tenham sido selecionadas expressamente.',
    modules: {
      title: 'Acesso aos módulos',
      description:
        'Defina quais módulos estão abertos. Uma ação só fica disponível quando o usuário e a chave de API têm permissão.',
      open: 'Módulos abertos: {{open}} / {{total}}',
      readOnlyBanner:
        '“Somente operações de leitura” está ativado: o número de ações de cada módulo abaixo não inclui as de gravação.',
      search: 'Pesquisar módulos por nome ou ID…',
      clearSearch: 'Limpar pesquisa',
      business: 'Módulos de negócio',
      system: 'Módulos de sistema e administração',
      groupOpen: 'Abertos: {{open}} / {{total}}',
      blocked: 'Bloqueado',
      actionCount: 'Disponíveis: {{count}}',
      viewActions: 'Ver ações',
      hideActions: 'Ocultar ações',
      noMatch: 'Nenhum módulo corresponde.',
      empty: 'Nenhum módulo oferece ações ainda',
      emptyHint:
        'Os módulos aparecem aqui quando um plugin instalado oferece ações.',
      read: 'LEITURA',
      write: 'GRAVAÇÃO',
    },
    securityHint:
      'Dica de segurança: para restringir ainda mais um cliente externo (por exemplo, ver tickets, mas não alterá-los), emita para ele, em “Chaves de API”, uma chave restrita com o mínimo de permissões.',
    unsaved: {
      badge: 'Não salvo',
      message: 'As configurações de acesso MCP têm alterações não salvas',
      reset: 'Redefinir',
      save: 'Salvar',
      saved: 'Salvo; a alteração já está em vigor.',
      conflict:
        'Outra pessoa alterou as configurações enquanto isso. As configurações mais recentes estão sendo exibidas; faça sua alteração novamente.',
    },
    dialog: {
      menuLabel: 'Usar em um cliente MCP',
      title: 'Usar {{appName}} em um cliente MCP',
      description:
        'Conecte este aplicativo a um cliente de IA externo com sua chave de API; ele só acessa o que as permissões da sua função e o escopo da chave permitem.',
      disabledTitle: 'O acesso MCP não está ativado',
      disabledDescription:
        'O acesso MCP ainda não está ativado neste aplicativo. Depois de ativado, clientes externos poderão se conectar pelo endpoint padrão Streamable HTTP.',
      later: 'Mais tarde',
      enableNow: 'Ativar o acesso MCP agora',
      enabled: 'Acesso MCP ativado',
      step1: 'Endpoint MCP',
      readOnlyBadge: 'Somente operações de leitura',
      step2: 'Prepare uma chave de API',
      step2Hint:
        'Crie uma chave de API restrita com “Usar MCP” e apenas as ações necessárias para o cliente.',
      manageKeys: 'Gerenciar chaves de API',
      step3: 'Configuração do cliente',
      copySnippet: 'Copiar configuração',
      snippetCopied: 'Configuração copiada',
      copyPrompt: 'Copiar prompt',
      promptCopied: 'Prompt copiado',
      tools: 'Ferramentas disponíveis após a conexão:',
      tabs: {
        claudeCode: 'Claude Code',
        cursor: 'Cursor',
        codex: 'Codex',
        opencode: 'OpenCode',
        prompt: 'Prompt genérico',
      },
      snippets: {
        claudeCodeCli:
          '# Opção 1: adicionar pela linha de comando (recomendado)',
        claudeCodeFile: '# Opção 2: gravar no .mcp.json do projeto',
        cursor:
          '// Grave em .cursor/mcp.json (projeto) ou ~/.cursor/mcp.json (global)',
        keyEnv: '# Guarde a chave de API na variável de ambiente {{env}}',
        codexCli: '# Opção 1: adicionar pela linha de comando',
        codexFile: '# Opção 2: gravar em ~/.codex/config.toml',
        opencodeFile:
          '# Grave em opencode.json (projeto) ou ~/.config/opencode/opencode.json (global)',
        prompt:
          'Adicione este aplicativo NocoBase como servidor MCP à sua configuração pessoal, no nível do usuário, para poder usar as ferramentas dele:\n\n- Nome: {{name}}\n- Transporte: Streamable HTTP (remoto, sem estado e sem OAuth)\n- URL: {{url}}\n- Autenticação: cada solicitação envia o cabeçalho "Authorization: Bearer {{key}}"\n\nEtapas:\n1. Siga sua própria documentação para adicionar um servidor MCP remoto e grave a configuração acima no seu arquivo de configuração de usuário, nunca em um arquivo de um projeto ou repositório compartilhado. Mantenha {{key}} exatamente como está.\n2. Informe o caminho completo do arquivo alterado, o campo que contém o cabeçalho e que devo substituir {{key}} nesse campo pela minha própria chave de API.\n3. Nunca me peça a chave de API no chat e nunca a exiba nem repita.\n4. Espere eu avisar que já a preenchi. Depois, recarregue a configuração se o seu cliente precisar, conecte-se e liste as ferramentas do servidor para confirmar que funciona: você deve ver list_modules, list_actions e invoke_action.',
      },
    },
  },
  cliSettings: {
    title: 'Acesso CLI',
    menu: 'CLI',
    description:
      'Permite que os membros instalem e usem a CLI do aplicativo em agentes de programação externos e terminais, respeitando autenticação de conta, permissões de função e regras por linha.',
    status: {
      enabled: 'Ativado',
      disabled: 'Desativado',
      readOnly: 'Somente leitura',
    },
    readOnlyAccess:
      'Você pode ver as configurações de acesso CLI. Para fazer alterações, é preciso ter “Gerenciar configurações”.',
    storeDisabled:
      'O armazenamento de configurações está desativado; por isso, estas configurações vêm da implantação e não podem ser alteradas aqui.',
    loadFailed: 'Não foi possível carregar as configurações de acesso CLI',
    enable: {
      title: 'Ativar o acesso externo por CLI',
      description:
        'Enquanto estiver desativado, a instalação externa da CLI, a descoberta do manifesto e as chamadas diretas pela CLI são rejeitadas; ambientes de execução hospedados e agentes on-line não são afetados. Você pode definir o nome do comando e os módulos abaixo antes de ativar.',
    },
    readOnly: {
      title: 'Somente operações de leitura',
      description:
        'Quando ativado, os clientes CLI externos só podem executar comandos de leitura; comandos de gravação ficam ocultos e são rejeitados.',
    },
    brand: {
      binLabel: 'Nome do comando CLI',
      binFormatError:
        'Use de 2 a 32 letras minúsculas, dígitos ou hifens, começando com uma letra.',
      binReservedError:
        '“{{bin}}” é reservado para evitar conflito com comandos comuns do sistema. Escolha outro nome.',
      binNotEditable:
        'Este aplicativo distribui sua CLI por um pacote npm externo; portanto, o nome do comando é fixado pelo pacote.',
      envPrefixHint:
        'As variáveis de ambiente usam {{prefix}}_SERVER e {{prefix}}_API_KEY.',
      displayNameLabel: 'Nome de exibição da CLI',
      displayNameHint:
        'Exibido na caixa de instalação, nos textos de ajuda e nas habilidades de agentes. Deixe em branco para usar “{{fallback}}”.',
      renameWarning:
        'Alterar o nome do comando de {{from}} para {{to}} vale para novas instalações e atualizações. Quem já instalou pode executar “{{from}} update” para mudar para “{{to}}”.',
    },
    install: {
      title: 'Script de instalação',
      description:
        'Os membros precisam da permissão “Usar em agentes externos” em Operações de negócio para emitir tokens de download temporários e entrar.',
      notBuilt: 'Não gerado',
      copy: 'Copiar comando',
      copied: 'Comando copiado',
      guide: 'Guia de configuração',
    },
    builtInCommands: 'Comandos integrados:',
    excludedNote:
      'Rotas excluídas do manifesto da CLI nunca são expostas; operações de alto risco exigem permissões explícitas.',
    modules: {
      title: 'Acesso aos módulos',
      description:
        'Defina quais módulos os clientes CLI externos podem descobrir e chamar. Um comando só funciona se o usuário também tiver permissão.',
      open: 'Módulos abertos: {{open}} / {{total}}',
      readOnlyBanner:
        '“Somente operações de leitura” está ativado: a contagem de comandos de cada módulo abaixo não inclui comandos de gravação.',
      search: 'Pesquisar módulos ou comandos…',
      clearSearch: 'Limpar pesquisa',
      business: 'Módulos de negócio',
      system: 'Módulos de sistema e administração',
      groupOpen: 'Abertos: {{open}} / {{total}}',
      blocked: 'Bloqueado',
      commandCount: 'Comandos: {{count}}',
      viewCommands: 'Ver comandos',
      hideCommands: 'Ocultar comandos',
      noMatch: 'Nenhum módulo ou comando corresponde.',
      empty: 'Nenhum módulo oferece comandos CLI ainda',
      emptyHint:
        'Os módulos aparecem aqui quando um plugin instalado oferece comandos CLI.',
      read: 'LEITURA',
      write: 'GRAVAÇÃO',
    },
    securityHint:
      'Dica de segurança: para restringir ainda mais um script ou agente externo (por exemplo, ler registros sem modificá-los), emita uma chave de API restrita com o mínimo de permissões em “Chaves de API”.',
    unsaved: {
      badge: 'Não salvo',
      message: 'As configurações de acesso CLI têm alterações não salvas',
      reset: 'Redefinir',
      save: 'Salvar',
      saved: 'Salvo; a alteração já está em vigor.',
      conflict:
        'Outra pessoa alterou as configurações enquanto isso. As configurações mais recentes estão sendo exibidas; faça sua alteração novamente.',
    },
  },
};

export default ptBR;
