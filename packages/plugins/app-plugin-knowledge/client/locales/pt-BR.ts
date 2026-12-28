import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ptBR: LocaleResource<typeof enUS> = {
  fileUsage: 'Arquivos da base de conhecimento',
  indexing: {
    failedDocumentCount: 'Documentos com falha: {{count}}',
    enabled: 'Ativar indexação',
    enabledHint:
      'Desative para usar apenas busca textual. As alterações entram em vigor após salvar.',
    chooseInstance: 'Selecione uma instância de índice',
    documentProgress: 'Documentos indexados',
    pendingDocuments: 'Documentos pendentes',
    failedDocuments: 'Documentos com falha',
    preparedChunks: 'Fragmentos preparados',
    committedChunks: 'Fragmentos confirmados',
    agentPrompt:
      'Ajude-me a configurar o índice da base de conhecimento deste aplicativo NocoBase 3.\n\nLeia AGENTS.md e verifique os tipos de índice (type) realmente disponíveis. Há dois bancos vetoriais: SQLite com sqlite-vec (type sqlite-vec, arquivo local) e PostgreSQL com pgvector (type pgvector, extensão vector necessária). Explique as opções e seus requisitos neste ambiente e deixe-me escolher antes de continuar.\n\nApós a escolha, peça o caminho do arquivo para SQLite ou a conexão e o estado da extensão vector para PostgreSQL. Não mostre senhas nem chaves de API.\n\nMostre a configuração proposta e obtenha minha confirmação antes de escrevê-la em knowledge.indexing no config.yaml. Preserve as outras configurações. Se o aplicativo já usa config.yml, edite esse arquivo sem criar outro.\n\nValide a configuração com segurança e explique como reiniciar. Peça autorização antes de reiniciar ou instalar dependências. Depois, oriente-me a reabrir os ajustes, ativar o índice, escolher a instância e um modelo de embedding e salvar. Chamadas a modelos pagos e reconstruções também precisam da minha confirmação.',
    databases: {
      sqlite: {
        name: 'Banco vetorial SQLite',
        description:
          'Usa a extensão vetorial sqlite-vec para guardar o índice em um arquivo SQLite local no servidor do aplicativo. Dispensa um serviço de banco separado; adequado para um único servidor.',
      },
      pgvector: {
        name: 'Banco vetorial PostgreSQL',
        description:
          'Usa pgvector para armazenar e buscar vetores no PostgreSQL. Requer conexão com o banco e a extensão vector habilitada. Adequado para um PostgreSQL existente ou índice compartilhado entre servidores.',
      },
    },
    setupTitle: 'Etapas de configuração',
    setup: {
      instance:
        'Abra config.yaml e adicione uma instância em knowledge.indexing com nome, tipo e caminho do arquivo local ou dados de conexão.',
      restart:
        'Salve o arquivo e reinicie o aplicativo para carregar a configuração.',
      enable:
        'Reabra as configurações do índice, ative-o, escolha a nova instância e um modelo de embedding e salve.',
    },
    agentHandoff:
      'Se você não conhece os arquivos de configuração, copie o prompt abaixo para um Agent de desenvolvimento.',
    global: 'Todos os espaços de conhecimento',
    back: 'Voltar ao conhecimento',
    configuration: 'Configuração do índice',
    typeHint:
      'As instâncias são agrupadas por type. Cada tipo define seu formulário e se precisa de modelo Embedding.',
    typeForm: 'Formulário dinâmico deste tipo',
    openPage: 'Abrir página de configurações',
    emptyTitle: 'Configure primeiro um banco de dados vetorial',
    emptyDescription:
      'O índice precisa de um banco de dados vetorial para armazenar e buscar vetores dos documentos. Escolha uma opção e adicione-a ao config.yaml do aplicativo:',
    agentTitle: 'Prompt de configuração',
    copyPrompt: 'Copiar instruções',
    promptCopied: 'Instruções copiadas. Nenhuma operação foi executada.',
    promptCopyFallback:
      'Cópia automática indisponível. O texto foi selecionado para cópia manual.',
    promptLabel: 'Instruções para seu Agent de desenvolvimento',
    rebuildHint: 'As alterações exigem reconstrução',
    editHint: 'Altere a configuração para salvar',
    confirmRetryEmbedding:
      'Reprocessar apenas documentos com falha de todos os espaços. O trabalho concluído é preservado; pode haver cobrança Embedding.',
    confirmRetry:
      'Reprocessar apenas documentos com falha de todos os espaços. O trabalho concluído é preservado, mas recursos do serviço são usados.',
    confirmResources:
      'Os índices de todos os espaços serão reconstruídos. Este tipo não chama Embedding, mas usa armazenamento e recursos. O índice publicado continua disponível até a substituição.',
    deploymentPg:
      'Conexão, Schema e prefixo de tabela são gerenciados na configuração da implantação.',
    deploymentFile:
      'O caminho do arquivo de índice é gerenciado na configuração da implantação.',
    errors: {
      configurationChanged:
        'As configurações do índice ou do modelo mudaram. A geração antiga não pode ser repetida com as novas configurações. Confira-as e reconstrua todos os espaços se necessário (pode haver custos de Embedding).',
      modelAuth:
        'Falha na autenticação de Embedding. Confira a chave de API, as permissões e a região do endpoint.',
      modelQuota:
        'A cota ou o saldo de Embedding acabou. Confira a conta antes de tentar novamente.',
      modelRateLimit:
        'O serviço de Embedding está limitando solicitações. Aguarde antes de tentar novamente.',
      modelConfig:
        'O modelo de Embedding salvo está indisponível, mudou ou não é compatível. Confira o serviço e o modelo.',
      modelInput:
        'A entrada de Embedding é muito longa. Confira o tamanho dos fragmentos do documento.',
      modelPolicy:
        'O serviço de Embedding rejeitou a entrada pela política de conteúdo. Confira o conteúdo afetado.',
      modelResponse:
        'O serviço de Embedding retornou vetores inválidos. Confira a compatibilidade e as dimensões.',
      modelUnavailable:
        'Não foi possível acessar o serviço de Embedding ou ele está temporariamente indisponível. Confira o endpoint e a rede.',
      storageAuth:
        'Falha na autenticação do armazenamento do índice. Confira usuário, senha e conexão do banco.',
      storagePermission:
        'O armazenamento do índice negou a operação ou está somente para leitura. Confira as permissões do esquema e das tabelas.',
      storageSchema:
        'O banco, esquema ou uma tabela necessária do índice está indisponível. Confira a implantação e o esquema.',
      storageUnavailable:
        'Não foi possível acessar o armazenamento do índice ou a conexão caiu. Confira endereço, porta e rede.',
      storageBusy:
        'O armazenamento do índice está ocupado ou houve conflito de transação. Aguarde a política de novas tentativas do host.',
      timeout:
        'A operação de indexação excedeu o tempo limite. Confira o armazenamento e o serviço do modelo antes de tentar novamente.',
      vectorExtension:
        'A extensão vector do PostgreSQL não está instalada. Solicite a instalação ao administrador.',
      ownership:
        'A propriedade ou estrutura do destino do índice não corresponde. Confira o recurso; não exclua tabelas de terceiros.',
      dependencies:
        'Uma instância, extensão ou configuração de jobs do host está indisponível. Confira a implantação e reinicie se necessário.',
    },
    invalidValue: 'Verifique este valor.',
    title: 'Configurações do índice de conhecimento',
    description:
      'Configure a indexação de busca para todos os espaços de conhecimento.',
    progress: 'Progresso da indexação',
    instance: 'Instância de indexação',
    off: 'Desativado — somente busca de texto',
    missingForm:
      'O formulário desta instância não está disponível. As opções salvas são preservadas.',
    statusFailed: 'Não foi possível atualizar o status do índice.',
    loadFailed:
      'Não foi possível carregar as configurações. Verifique suas permissões e tente novamente.',
    saveFailed: 'A solicitação não foi aceita. Seu rascunho foi mantido.',
    conflict:
      'As configurações foram alteradas em outra sessão. Recarregue a revisão mais recente sem descartar o rascunho, revise e salve novamente.',
    saved: 'Solicitação aceita. A indexação continua em segundo plano.',
    workFailed:
      'Algumas tarefas falharam. Verifique a instância e o serviço de modelo e tente novamente.',
    rebuild: 'Reconstruir todos os espaços',
    retry: 'Repetir tarefas com falha',
    confirmTitle: 'Confirmar alteração global do índice',
    confirmRebuild:
      'Isso afeta todos os espaços e pode recalcular os vetores de todos os documentos, gerar custos de modelo e exigir armazenamento adicional. O índice atual fica disponível até que o novo esteja pronto.',
    confirmDisable:
      'Isso desativa a busca por índice em todos os espaços. A busca de texto continua disponível. A limpeza ocorre em segundo plano.',
    discardTitle: 'Descartar alterações não salvas?',
    discardDescription: 'As configurações de índice não salvas serão perdidas.',
    discard: 'Descartar alterações',
    confirm: 'Confirmar',
    documents:
      'Documentos: {{done}} / {{total}} · Pendentes: {{pending}} · Falhas: {{failed}}',
    chunks: 'Fragmentos preparados: {{prepared}} · Confirmados: {{committed}}',
    availability: {
      disabled: 'Desativado — somente busca de texto',
      unavailable: 'Índice indisponível — busca de texto disponível',
      building: 'Construindo índice',
      ready: 'Índice pronto',
      degraded: 'Índice degradado — busca de texto disponível',
    },
    table: 'Nome da tabela',
    modelService: 'Serviço de modelos',
    model: 'Modelo de embeddings',
    chooseService: 'Escolher um serviço de modelos',
    chooseModel: 'Selecione ou digite o nome do modelo',
    loadingModels: 'Carregando modelos de embeddings…',
    modelsUnavailable:
      'Os modelos de embeddings estão indisponíveis. Verifique o serviço e tente novamente.',
  },
  access: {
    businessSection: 'Conhecimento',
    settingsSection: 'Conhecimento',
    settings: {
      indexing: {
        title: 'Indexação do conhecimento',
        read: 'Ler',
        configure: 'Configurar',
        rebuild: 'Reconstruir',
      },
    },
    businesses: {
      knowledge: {
        title: 'Conhecimento',
        description: 'Os documentos de cada espaço de conhecimento.',
        actions: {
          read: {
            title: 'Ler conhecimento',
            description:
              'Ler o conhecimento do sistema e o dos espaços relacionados à pessoa',
            related: 'Ler (relacionados)',
            allDescription:
              'Ler o conhecimento de todos os espaços, inclusive o do sistema.',
            relatedLabel: 'Espaços relacionados a mim',
            relatedHint:
              'A aplicação decide quais espaços dizem respeito a quem',
            all: 'Ler (todos)',
          },
          propose: {
            title: 'Propor conhecimento',
            description:
              'Propor uma alteração para alguém com permissão de edição decidir; é o máximo que pode ser concedido a agentes',
            related: 'Propor (relacionados)',
            allDescription:
              'Propor alterações em todos os espaços para revisão por um editor.',
            relatedLabel: 'Espaços relacionados a mim',
            relatedHint:
              'A aplicação decide quais espaços dizem respeito a quem',
            all: 'Propor (todos)',
          },
          edit: {
            title: 'Editar conhecimento',
            description:
              'Editar, arquivar, marcar como verificado e decidir propostas; o conhecimento do sistema exige “todos”',
            related: 'Editar (relacionados)',
            allDescription:
              'Editar, arquivar, verificar e analisar propostas em todos os espaços, inclusive o do sistema.',
            relatedLabel: 'Espaços relacionados a mim',
            relatedHint:
              'A aplicação decide quais espaços dizem respeito a quem',
            all: 'Editar (todos)',
          },
          manage: {
            title: 'Gerenciar o acesso ao conhecimento',
            description:
              'Alterar quem pode acessar cada pasta e artigo, mantendo sempre o acesso a tudo; o conhecimento do sistema exige “todos”',
            related: 'Gerenciar acesso (relacionados)',
            allDescription:
              'Gerenciar o acesso a pastas e artigos de todos os espaços, inclusive o do sistema.',
            relatedLabel: 'Espaços relacionados a mim',
            relatedHint:
              'A aplicação decide quais espaços dizem respeito a quem',
            all: 'Gerenciar acesso (todos)',
          },
        },
      },
    },
  },
  knowledge: {
    directory: {
      title: 'Conhecimento',
      system: 'Conhecimento do sistema',
      count_one: '{{count}} documento',
      count_other: '{{count}} documentos',
      archivedCount_one: '{{count}} documento arquivado',
      archivedCount_other: '{{count}} documentos arquivados',
      target: 'Criar em {{title}}',
      chooseTarget:
        'Escolha um projeto ou o conhecimento do sistema onde criar',
      expandAll: 'Expandir tudo',
      collapseAll: 'Recolher tudo',
      retry: 'Tentar novamente',
      allProposals: 'Todas as propostas',
      reviewPage: 'Página {{page}} de {{pages}} · {{total}} no total',
      previous: 'Anterior',
      next: 'Próxima',
      empty: 'Não há espaços de conhecimento acessíveis',
      emptyAccessHint:
        'Solicite a um administrador acesso ao conhecimento do projeto ou do sistema.',
      noAccess:
        'Este conhecimento não está disponível ou você não tem mais acesso.',
      emptyHint:
        'Abra este espaço para criar um documento ou peça a um editor para adicionar um.',
      createFailed:
        'Não foi possível criar este item. Verifique o destino e tente novamente.',
      showResults: 'Mostrar resultados principais para “{{q}}”',
      topResults:
        'Seções mais bem classificadas de todos os projetos e do conhecimento do sistema.',
      welcome:
        'Expanda um projeto ou o conhecimento compartilhado do sistema para ver os documentos. Selecione um espaço para criar nele ou pesquise em todo o conhecimento a que você tem acesso.',
      count_many: '{{count}} documentos',
      archivedCount_many: '{{count}} documentos arquivados',
    },
    title: 'Conhecimento',
    someone: 'Alguém',
    loading: 'Carregando',
    index: {
      states: {
        pending: 'Aguardando',
        done: 'Indexado',
        failed: 'Falha',
      },
      done: 'Indexado',
      pending: 'Indexando {{indexed}}/{{total}}',
      failed: 'Falha na indexação',
      failedHint:
        'Não foi possível gerar os vetores de algumas seções após várias tentativas.',
      reason: 'Motivo: {{reason}}',
      retry: 'Indexar novamente',
      refreshFailed: 'Não é possível atualizar o status da indexação',
      retryRefresh: 'Tentar atualizar novamente',
      queued: 'Colocado novamente na fila de indexação',
    },
    chunks: {
      open: 'Ver seções',
      title: 'Seções',
      description:
        'A versão atual de “{{title}}” está dividida em {{count}} seções; a pesquisa e as citações funcionam seção por seção. Escolha uma para encontrá-la no documento.',
      lead: '(Antes do primeiro título)',
      lines: 'Linhas {{start}}–{{end}}',
      chars_one: '{{count}} caractere',
      chars_other: '{{count}} caracteres',
      empty: 'Este documento ainda não possui seções.',
      showing: 'Linhas {{start}}–{{end}} destacadas.',
      clear: 'Limpar destaque',
      chars_many: '{{count}} caracteres',
    },
    chunking: {
      title: 'Configurações de seções',
      description:
        'Os artigos e arquivos (o texto extraído deles) em {{space}} são divididos em seções pelos títulos, para pesquisa e citações: o Word mantém os próprios títulos, cada página de PDF ou slide e cada planilha conta como título de nível 2, e o texto sem títulos é dividido por comprimento. Este espaço pode ter uma divisão diferente da padrão.',
      own: 'Definir para este espaço',
      defaults:
        'Padrão: títulos até o nível {{depth}}, alvo de {{target}} caracteres, no máximo {{max}}.',
      depth: 'Dividir pelos títulos',
      depths: {
        '1': 'Somente nível 1 (#)',
        '2': 'Até o nível 2 (##)',
        '3': 'Até o nível 3 (###)',
      },
      depthHint:
        'Títulos de níveis inferiores ficam dentro da sua seção. Com somente o nível 1, os arquivos não são divididos por página nem por planilha.',
      target: 'Comprimento alvo (caracteres)',
      max: 'Limite (caracteres)',
      sizesHint:
        'Uma seção maior que o limite é dividida entre parágrafos em partes próximas ao comprimento alvo; blocos de código e tabelas nunca são divididos.',
      invalid:
        'Os comprimentos devem estar entre {{min}} e {{max}}, e o alvo não pode passar do limite.',
      effect:
        'Ao salvar, os documentos são divididos novamente em segundo plano e, se a busca semântica estiver ativada, suas seções são reindexadas.',
      rechunking: 'Dividindo novamente os documentos em segundo plano…',
      save: 'Salvar',
      saved: 'Configurações de seções salvas',
    },
    loadFailed: 'Não foi possível carregar o conhecimento',
    kinds: {
      folder: 'Pasta',
      article: 'Artigo',
      file: 'Arquivo',
    },
    folder: {
      empty: 'Esta pasta está vazia.',
    },
    new: {
      label: 'Novo',
      article: 'Novo artigo',
      folder: 'Nova pasta',
      childArticle: 'Novo artigo dentro',
      childFolder: 'Nova pasta dentro',
    },
    files: {
      upload: 'Carregar arquivos',
      uploadHere: 'Carregue arquivos aqui',
      dropHint: 'Solte os arquivos aqui ou em uma pasta para carregá-los.',
      uploaded_one: '{{count}} arquivo carregado; o texto está sendo extraído.',
      uploaded_other:
        '{{count}} arquivos carregados; o texto está sendo extraído.',
      download: 'Baixar',
      fullscreen: 'Tela cheia',
      close: 'Fechar',
      olderVersion: 'Versão {{version}} (versão anterior)',
      textHint_one:
        'A busca e as respostas da IA usam exatamente este texto · {{count}} linha',
      textHint_other:
        'A busca e as respostas da IA usam exatamente este texto · {{count}} linhas',
      textHint_many:
        'A busca e as respostas da IA usam exatamente este texto · {{count}} linhas',
      copy: 'Copiar',
      copied: 'Copiado.',
      copyFailed:
        'Não é possível copiar automaticamente aqui; selecione o texto e copie-o você mesmo.',
      version: 'Versão {{version}}',
      statusHint: {
        parsing:
          'O texto está sendo extraído; a pesquisa encontrará o arquivo quando estiver pronto.',
        ready: 'O texto foi extraído; a pesquisa e os agentes podem lê-lo.',
        failed: 'O texto não pôde ser extraído.',
        unsupported:
          'O texto não é extraído de arquivos deste tipo; ele é armazenado como está.',
      },
      replace: 'Substituir',
      replaced: 'Substituído: versão {{version}}.',
      reparse: 'Extrair novamente',
      file: 'Arquivo',
      propose: 'Propor',
      proposeNew: 'Propor um arquivo',
      proposeNewHint:
        'Alguém que pode editar este conhecimento decide; ao aceitar, o arquivo é adicionado.',
      proposeReplace: 'Propor uma substituição',
      proposeReplaceHint:
        'Alguém que pode editar este conhecimento decide; ao aceitar, seu arquivo vira a próxima versão de “{{title}}”.',
      proposeReasonHint:
        'Explique por que ele deve ficar aqui, para quem vai decidir.',
      proposed: 'Proposto; alguém com permissão de edição decidirá.',
      preview: 'Visualização',
      text: 'Texto extraído',
      failed: 'Não foi possível extrair o texto: {{reason}}',
      status: {
        parsing: 'Extraindo texto',
        ready: 'Texto extraído',
        failed: 'Falha na extração',
        unsupported: 'Somente armazenado',
      },
      noText: {
        parsing:
          'O texto está sendo extraído; aparecerá aqui quando estiver pronto.',
        ready: 'O arquivo não contém texto.',
        failed: 'O texto não pôde ser extraído.',
        unsupported:
          'O texto não é extraído de arquivos deste tipo; o arquivo é armazenado como está.',
      },
      uploaded_many:
        '{{count}} arquivos carregados; o texto está sendo extraído.',
    },
    spaces: {
      actions: 'Ações do espaço',
      access: 'Acesso ao espaço',
      proposeOnly: 'Somente propor',
      inherited: 'Herdado',
      inheritedHint: 'Herdado de outro espaço; somente leitura aqui.',
      default: 'Conhecimento',
      readOnly: 'Somente leitura',
      empty: 'Ainda não há documentos.',
    },
    tree: {
      actions: 'Ações',
      expand: 'Expandir',
      collapse: 'Recolher',
      label: 'Documentos',
      newDoc: 'Novo documento',
      archived: 'Mostrar arquivados',
      archivedBadge: 'Arquivado',
      pending: '{{count}} aguardando',
      back: 'Todos os documentos',
      restricted:
        'Restrito: somente as pessoas listadas e quem gerencia o espaço podem acessá-lo',
    },
    doc: {
      permissions: 'Permissões',
      restricted: 'Restrito · {{count}}',
      restrictedHint:
        'Somente as pessoas listadas e quem gerencia o espaço podem acessar.',
      verifiedLabel: 'Verificado',
      versionBy: 'v{{version}} · {{name}}',
      proposeChanges: 'Propor alterações',
      more: 'Mais ações',
      pending_one: '{{count}} pendente',
      pending_other: '{{count}} pendentes',
      updatedAgo: 'Atualizado {{time}}',
      updatedDetail: '{{name}} · v{{version}}',
      renameTitle: 'Renomear “{{title}}”',
      renamedToast: 'Renomeado.',
      notFound:
        'Este documento não existe mais ou você não tem permissão para vê-lo.',
      notVerified: 'Ainda não verificado',
      contents: 'Sumário',
      edit: 'Editar',
      rename: 'Renomear',
      properties: 'Propriedades e resumo',
      history: 'Histórico',
      verify: 'Marcar como verificado',
      verifiedToast: 'Marcado como verificado.',
      archive: 'Arquivar',
      archiveTitle: 'Arquivar “{{title}}”?',
      archiveDescription:
        'Ele some da árvore e os agentes deixam de vê-lo. Você pode restaurá-lo depois; as versões são mantidas.',
      archivedToast: 'Arquivado.',
      restore: 'Restaurar',
      restoredToast: 'Restaurado.',
      move: 'Mover',
      moveTitle: 'Mover “{{title}}”',
      moveTo: 'Mover para',
      root: 'Nível superior',
      movedToast: 'Movido.',
      archivedNotice: 'Este documento está arquivado e é somente leitura.',
      oldVersion: 'Você está lendo a versão {{version}}.',
      backToCurrent: 'Voltar para a versão atual',
      proposals: 'Propostas aguardando',
      empty: 'Este documento está vazio.',
      pending_many: '{{count}} pendentes',
    },
    editor: {
      editing: 'Editando',
      proposing: 'Propondo alterações',
      properties: 'Propriedades',
      propertiesHint: 'Informações deste documento lidas por agentes e links.',
      nothingToPreview: 'Nada para visualizar ainda.',
      reasonPlaceholder: 'Explique por que alterar, para quem vai decidir',
      submitProposal: 'Enviar proposta',
      proposed: 'Proposto; alguém com permissão de edição decidirá.',
      title: 'Título',
      slug: 'Slug',
      slugHint:
        'Letras minúsculas, dígitos e hífens; é como agentes e links o identificam. Se ficar em branco, é gerado a partir do título.',
      summary: 'Resumo',
      summaryHint: 'Uma linha que os agentes leem no índice.',
      content: 'Conteúdo',
      contentPlaceholder: 'Markdown',
      write: 'Escrever',
      preview: 'Visualização',
      note: 'Nota da alteração',
      notePlaceholder: 'O que mudou, para o histórico (opcional)',
      parent: 'Documento superior',
      save: 'Salvar',
      saved: 'Salvo como versão {{version}}.',
      unchanged: 'Nenhuma alteração.',
      create: 'Criar',
      created: 'Documento criado.',
      cancel: 'Cancelar',
      conflict:
        'Alguém salvou a versão {{version}} enquanto você editava. Copie seu texto, recarregue e aplique sua alteração novamente.',
      reload: 'Recarregar',
    },
    history: {
      by: 'por {{name}}',
      title: 'Histórico',
      current: 'Atual',
      fromProposal: 'De uma proposta',
      compare: 'Comparar',
      with: 'com',
      previous: 'a versão anterior',
      noChanges: 'Sem diferenças.',
      view: 'Visualizar',
      unchangedLines: '{{count}} linhas inalteradas',
      approvedBy: 'aprovado por {{name}}',
    },
    search: {
      description:
        'Pesquise nos documentos deste espaço e dos espaços que ele herda.',
      hint: 'Digite para pesquisar títulos e texto.',
      emptyHint: 'Experimente outras palavras, ou menos.',
      all: 'Mostrar todos os resultados para “{{q}}”',
      resultsFor: 'Resultados para “{{q}}”',
      placeholder: 'Pesquisar conhecimento',
      label: 'Pesquisar conhecimento',
      empty: 'Nada encontrado para “{{q}}”.',
      results: 'Resultados',
      inherited: 'Herdado',
    },
    home: {
      emptyTitle: 'Ainda não há documentos em {{space}}',
      emptyEdit: 'Escreva o primeiro artigo ou carregue arquivos para começar.',
      emptyPropose:
        'Proponha um arquivo; alguém com permissão de edição decide se ele será adicionado.',
      emptyRead: 'Ainda não há nada escrito aqui.',
      count_one: '{{count}} documento',
      count_other: '{{count}} documentos',
      pending_one: 'Aguardando revisão ({{count}})',
      pending_other: 'Aguardando revisão ({{count}})',
      all: 'Ver tudo',
      recent: 'Atualizado recentemente',
      updated: '{{time}} · {{name}}',
      unindexed: 'Indexação incompleta',
      unindexedFailed: '{{failed}} com falha · {{pending}} aguardando',
      unindexedPending_one: '{{count}} seção aguardando',
      unindexedPending_other: '{{count}} seções aguardando',
      unverified: 'Não verificado recentemente',
      verifiedAgo: 'Verificado {{time}}',
      count_many: '{{count}} documentos',
      pending_many: 'Aguardando revisão ({{count}})',
      unindexedPending_many: '{{count}} seções aguardando',
    },
    diff: {
      changes_one: '{{count}} alteração',
      changes_other: '{{count}} alterações',
      previous: 'Alteração anterior',
      next: 'Próxima alteração',
      layout: 'Exibição da comparação',
      inline: 'No texto',
      split: 'Lado a lado',
      changes_many: '{{count}} alterações',
    },
    access: {
      you: {
        manage: 'Você pode gerenciar',
        edit: 'Você pode editar',
        propose: 'Você pode propor',
        read: 'Você pode ler',
        none: 'Sem acesso',
      },
      title: 'Acesso ao espaço',
      description: 'Quem pode acessar {{space}}.',
      yours: 'Seu acesso',
      actions: {
        read: 'Ler os documentos e pesquisar neles',
        propose:
          'Propor alterações para alguém com permissão de edição decidir',
        edit: 'Editar, organizar e verificar documentos',
        manage: 'Alterar quem pode acessar cada pasta e artigo',
      },
      allowed: 'Permitido',
      notAllowed: 'Não permitido',
      matrix: 'Por papel',
      role: 'Papel',
      columns: {
        read: 'Ler',
        propose: 'Propor',
        edit: 'Editar',
        manage: 'Gerenciar',
      },
      from: 'Origem: {{source}}',
      source: {
        space: 'seu acesso a {{space}}',
        manager: 'você gerencia {{space}}',
        entry: '{{subject}}, definido em “{{title}}”',
      },
      restrictedAt:
        'Restrito em “{{title}}”: somente as pessoas ali listadas e quem gerencia o espaço podem acessá-lo.',
      viewOnly: 'Somente quem o gerencia pode alterar quem tem acesso.',
      mine: '(seu)',
      howTitle: 'Como funciona o acesso aqui',
      agents:
        'Agentes que agem por alguém podem, no máximo, ler e propor; nunca editam nem decidem.',
      manage: 'Alterar em Papéis',
    },
    permissions: {
      title: 'Permissões de “{{title}}”',
      description: {
        folder:
          'Quem pode ler, propor, editar e administrar esta pasta e o que ela contém.',
        article: 'Quem pode ler, propor, editar e administrar este artigo.',
        file: 'Quem pode ler, propor, editar e administrar este arquivo.',
      },
      modeLabel: 'Acesso',
      modes: {
        inherit: 'Herdar do nível superior',
        custom: 'Somente as pessoas listadas',
      },
      inheritHint:
        'Quem pode acessar o nível superior também pode acessar este item, e as pessoas adicionadas abaixo têm pelo menos a permissão indicada.',
      customHint:
        'Somente as pessoas listadas abaixo têm acesso, seja qual for a permissão do nível superior. O conteúdo segue a mesma regra, a menos que tenha a própria restrição.',
      inherited: 'Herdado',
      fromSpace: 'Todos com acesso a {{space}}, conforme seus papéis',
      fromDoc: 'De “{{title}}”',
      fromRestricted:
        'De “{{title}}”, que somente as pessoas listadas podem acessar',
      added: 'Também tem acesso',
      listed: 'Pessoas listadas',
      add: 'Adicionar pessoas',
      addPlaceholder: 'Adicione pessoas, papéis…',
      noMatches: 'Sem correspondências.',
      noneAdded: 'Ninguém além dos acessos herdados.',
      noneListed:
        'Ninguém listado: somente quem gerencia o espaço pode acessar.',
      managers:
        'Quem gerencia o espaço sempre mantém o acesso. Os agentes podem, no máximo, ler e propor, e somente onde eles e a pessoa por quem agem têm acesso.',
      levelOf: 'Permissão de {{subject}}',
      levels: {
        read: 'Pode ler',
        propose: 'Pode propor',
        edit: 'Pode editar',
        manage: 'Pode gerenciar',
      },
      remove: 'Remover',
      removedSubject: 'Removido ({{id}})',
      save: 'Salvar',
      close: 'Fechar',
      saved: 'Permissões salvas.',
      loadFailed: 'Não foi possível carregar as permissões.',
    },
    searchTest: {
      title: 'Teste de pesquisa',
      description:
        'Executa uma pesquisa com as suas permissões e mostra como cada resultado foi classificado: relevância, posição por palavras-chave e por significado, pontuação de reclassificação e localização no documento.',
      keyword: 'Palavras-chave',
      semantic: 'Significado',
      relevance: 'Relevância {{score}}',
      rank: '{{name}} #{{rank}} · {{score}}',
      unranked: '{{name}}: não encontrado',
      lines: 'Linhas {{start}}–{{end}}',
      notExplained:
        'Os detalhes da classificação são mostrados apenas para as pessoas que gerenciam o espaço ou as configurações de pesquisa.',
      query: 'Palavras a pesquisar',
      run: 'Pesquisar',
      fused: 'Combinado {{score}}',
      provider: '{{name}} #{{rank}} · {{score}}',
      reranked: 'Reclassificado {{score}}',
      notReranked: 'Não reclassificado',
    },
    proposals: {
      listTitle: 'Propostas',
      statuses: {
        pending: 'Pendente',
        accepted: 'Aceita',
        rejected: 'Rejeitada',
        withdrawn: 'Retirada',
      },
      none: {
        pending: 'Nenhuma proposta aguardando revisão.',
        accepted: 'Nenhuma proposta aceita ainda.',
        rejected: 'Nenhuma proposta rejeitada.',
      },
      about: 'Sobre “{{title}}”',
      clearAbout: 'Mostrar todas as propostas',
      onBehalf: '{{proposer}} em nome de {{person}}',
      overview: 'Visão geral',
      changes: 'Alterações',
      staleTitle: 'O documento foi alterado desde então',
      decision: 'Decisão',
      commentLabel: 'Comentário',
      pendingEntry: 'Revisão pendente · {{count}}',
      kinds: {
        update: 'Alteração',
        create: 'Novo documento',
        verify: 'Continua válido',
      },
      by: '{{proposer}} para {{person}}',
      from: 'De {{source}}',
      reason: 'Motivo',
      summary: 'Resumo',
      stale:
        'O documento mudou desde que a proposta foi escrita (v{{base}} → v{{current}}). Ao aceitar, a proposta inteira substitui a versão atual.',
      diffProposed: 'Alteração proposta (v{{base}} → proposta)',
      diffCurrent: 'Em relação à versão atual (v{{current}} → proposta)',
      newContent: 'Conteúdo proposto',
      newFile: 'Arquivo proposto',
      replacementFile: 'Substituição da versão {{base}}',
      fileNote: 'O texto é extraído depois que ela é aceita.',
      verifyNote:
        'O documento não muda; é marcado como verificado com a data de hoje.',
      accept: 'Aceitar',
      acceptAnyway: 'Aceitar mesmo assim',
      reject: 'Rejeitar',
      comment: 'Comentário (opcional)',
      accepted: 'Aceita.',
      rejected: 'Rejeitada.',
      decided: '{{outcome}} por {{name}}',
      open: 'Abrir',
      readOnly: 'Quem decide é alguém que pode editar este conhecimento.',
    },
    breadcrumb: 'Localização do documento',
  },
  errors: {
    DOC_NOT_FOUND: 'O documento não foi encontrado.',
    VERSION_NOT_FOUND: 'A versão não foi encontrada.',
    PROPOSAL_NOT_FOUND: 'A proposta não foi encontrada.',
    FILE_NOT_FOUND: 'O arquivo não foi encontrado.',
    SPACE_NOT_FOUND: 'O espaço não foi encontrado.',
    KNOWLEDGE_PROPOSAL_PENDING:
      'Sua proposta anterior para este documento ainda está pendente; ela precisa ser decidida primeiro.',
    KNOWLEDGE_PROPOSAL_REJECTED:
      'Essa mesma alteração já foi rejeitada; proponha algo diferente.',
    EMPTY_CONTENT: 'O conteúdo proposto está vazio.',
    INVALID_REASON: 'Informe o motivo da alteração (no máximo 500 caracteres).',
    KNOWLEDGE_VERSION_CONFLICT:
      'Alguém salvou uma versão mais recente; recarregue e aplique sua alteração novamente.',
    KNOWLEDGE_SLUG_TAKEN: 'Outro documento deste espaço já usa esse slug.',
    KNOWLEDGE_HAS_CHILDREN: 'Arquive ou mova primeiro seus subdocumentos.',
    KNOWLEDGE_ARCHIVED: 'O documento está arquivado; restaure-o primeiro.',
    KNOWLEDGE_DEPTH_EXCEEDED:
      'Os documentos podem ser aninhados em até quatro níveis.',
    KNOWLEDGE_INVALID_MOVE:
      'Um documento não pode ser movido para dentro de si mesmo nem de um de seus subdocumentos.',
    KNOWLEDGE_PROPOSAL_STALE:
      'O documento mudou desde que a proposta foi escrita.',
    KNOWLEDGE_PROPOSAL_DECIDED: 'Esta proposta já foi decidida.',
    INVALID_SLUG: 'O slug aceita letras minúsculas, dígitos e hífens.',
    INVALID_TITLE: 'É necessário um título (no máximo 200 caracteres).',
    FILE_TOO_LARGE: 'O arquivo é muito grande.',
    FILES_UNAVAILABLE: 'Este aplicativo não armazena arquivos.',
    INVALID_FILE: 'Envie um arquivo.',
    INVALID_PARENT: 'Não é possível colocar nada dentro de um arquivo.',
    KNOWLEDGE_NOT_FAILED:
      'Somente um arquivo cuja extração falhou pode ser extraído novamente.',
    INVALID_CONTENT: 'O texto é muito longo (no máximo 200.000 caracteres).',
    INVALID_SUMMARY: 'O resumo é muito longo (no máximo 300 caracteres).',
    INVALID_NOTE:
      'A nota da alteração é muito longa (no máximo 500 caracteres).',
    INVALID_COMMENT: 'O comentário é muito longo (no máximo 1.000 caracteres).',
    INVALID_CHUNKING:
      'Escolha uma profundidade de título de 1 a 3 e comprimentos de 200 a 8.000 caracteres; o comprimento desejado não pode passar do limite.',
    UNSUPPORTED_CONTENT_TYPE:
      'Não foi possível ler o arquivo. Selecione-o novamente e tente outra vez.',
    SEMANTIC_SEARCH_UNAVAILABLE:
      'A busca semântica não está disponível. Verifique as configurações do índice.',
    INDEXING_DISABLED: 'A indexação está desativada.',
    INDEXING_UNAVAILABLE:
      'A indexação não está disponível. Verifique as configurações do índice.',
    INDEXING_JOBS_UNAVAILABLE:
      'As tarefas em segundo plano não estão disponíveis; não é possível indexar.',
  },
  ui: {
    nav: {
      knowledge: 'Conhecimento',
    },
  },
  common: {
    forbidden: 'Você não tem permissão para fazer isso.',
    requestFailed: 'A solicitação falhou. Por favor, tente novamente.',
  },
};

export default ptBR;
