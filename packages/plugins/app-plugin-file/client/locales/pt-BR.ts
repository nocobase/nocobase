import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ptBR: LocaleResource<typeof enUS> = {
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
  status: { loading: 'Carregando', refreshing: 'Atualizando' },
  storage: {
    title: 'Armazenamento de arquivos',
    navDescription:
      'Onde os arquivos enviados são armazenados e quais recursos os armazenam',
    description:
      'Gerencie onde os arquivos são armazenados e veja os recursos que usam cada disco.',
    checkAction: 'Verificar armazenamento',
    configureAction: 'Configurar armazenamento',
    separator: ', ',
    refresh: 'Atualizar',
    refreshErrors: {
      failed: 'Falha ao atualizar. Exibindo os últimos dados carregados.',
      forbidden:
        'Você não tem mais permissão para ver o armazenamento de arquivos. Exibindo os últimos dados carregados.',
      unauthenticated:
        'Sua sessão expirou. Entre novamente para atualizar. Exibindo os últimos dados carregados.',
    },
    justNow: 'agora mesmo',
    back: 'Voltar ao armazenamento de arquivos',
    tabs: { disks: 'Armazenamento', usages: 'Recursos' },
    hints: {
      title_one: '{{count}} aviso',
      title_many: '{{count}} avisos',
      title_other: '{{count}} avisos',
      incomplete:
        'O disco {{disk}} não está totalmente configurado ({{problems}}): não causa problemas enquanto não é usado e falha quando é escolhido.',
    },
    columns: {
      name: 'Nome',
      type: 'Tipo e local',
      visibility: 'Visibilidade',
      maxFileSize: 'Tamanho máximo do arquivo',
      usages: 'Recursos',
      status: 'Status',
      feature: 'Recurso',
      collection: 'Tabela de arquivos',
      disk: 'Armazenado em',
      download: 'Download',
      files: 'Arquivos',
      actions: 'Ações',
    },
    default: 'Padrão',
    builtin: 'Integrado',
    builtinHelp:
      'Armazenamento integrado do sistema. Ele é protegido e não pode ser excluído.',
    usageCount_one: '{{count}} recurso',
    usageCount_many: '{{count}} recursos',
    usageCount_other: '{{count}} recursos',
    drivers: { custom: 'Driver personalizado' },
    location: {
      inApp: '{{path}} (no diretório da aplicação)',
      outsideApp: 'Fora do diretório da aplicação',
      bucketMissing: 'bucket não definido',
      endpoint: 'endpoint {{host}}',
      domain: 'domínio {{host}}',
      unknown: 'Definido no código',
      notDescribed: 'Sem descrição do plugin',
    },
    visibility: {
      private: 'Privado',
      public: 'Público',
      privateLong: 'Privado: baixado somente pela aplicação',
      publicLong: 'Público: qualquer pessoa com a URL pode baixar',
      unknown: 'Definido pelo driver',
    },
    urls: {
      application: 'Servido pela aplicação (stream)',
      public: 'URL pública',
      signed: 'URL assinada que expira',
    },
    status: {
      ok: 'Leitura e gravação OK',
      failed: 'Falha na verificação',
      incomplete: 'Configuração incompleta',
      unchecked: 'Não verificado',
      checkedAgo: 'Verificado {{time}}',
    },
    problems: {
      LOCATION_MISSING: 'location está vazio',
      BUCKET_MISSING: 'bucket está vazio',
      REGION_MISSING: 'region está vazio',
      CREDENTIALS_MISSING: 'credenciais ausentes',
      REGION_INVALID: 'region deve ter a forma oss-<region>',
      CREDENTIALS_INVALID:
        'as credenciais misturam duas origens ou são inválidas',
      SETTINGS_INVALID: 'timeout ou domain é inválido',
      NOT_LOADED: 'não carregado pela aplicação',
      DRIVER_NOT_REGISTERED:
        'o plugin que fornece este tipo de armazenamento não está instalado ou ativado',
    },
    sources: {
      code: 'Código',
      config: 'Configuração',
      default: 'Valor padrão',
      store: 'Página de configurações',
    },
    settings: {
      driver: 'Tipo',
      location: 'Local',
      visibility: 'Visibilidade',
      maxFileSize: 'Tamanho máximo do arquivo',
      urls: 'Links de download',
    },
    backToList: 'Armazenamento de arquivos',
    defaultSubtitle: 'Novos envios são armazenados aqui por padrão.',
    notDefaultSubtitle: 'Usado apenas pelos recursos que o indicam.',
    notFound: 'O disco {{disk}} não está configurado.',
    configuration: 'Configuração básica',
    rowActions: 'Ações de {{disk}}',
    viewDetails: 'Ver configuração e diagnóstico',
    unavailableActions: 'Ações indisponíveis',
    howToChange: 'Como alterar',
    howToChangeIntro:
      'Defina `drive.disks.{{disk}}` em `config.yml` e implante a aplicação novamente.',
    howToChangeNote:
      'Alibaba Cloud OSS (`oss`) e drivers personalizados também são suportados. Faça uma nova implantação após a alteração e aumente o limite do corpo da requisição do proxy reverso para pelo menos o tamanho máximo do arquivo.',
    snippet: {
      copy: 'Copiar',
      copied: 'Copiado',
      copyFailed: 'Não foi possível copiar',
      default: 'novos envios ficam aqui; arquivos existentes não são movidos',
      location: 'um diretório, relativo ao diretório da aplicação',
      endpoint: 'apenas para um serviço compatível com S3',
      ossRegion: 'sempre no formato oss-<region>',
      ossDomain: 'domínio HTTPS personalizado, opcional',
      custom: 'o driver deste disco é definido no código',
      maxFileSize: 'tamanho máximo de um arquivo, em MB',
      s3Credentials:
        'omita para usar a cadeia padrão do AWS SDK, como uma função do IAM',
      ossCredentials:
        'ou provider: aliyun-ecs-ram-role no lugar das chaves, nunca os dois',
    },
    check: {
      title: 'Verificação de leitura e gravação',
      run: 'Verificar disco',
      all: 'Verificar todos os discos',
      announce: '{{disk}}: {{result}}',
      announceAll:
        'Todos os discos foram verificados. OK: {{ok}}. Com falha ou não executados: {{failed}}.',
      leftBehind:
        'O arquivo temporário {{key}} ainda está no disco. Remova-o manualmente.',
      stepStatus: { passed: 'Aprovado', failed: 'Falhou', skipped: 'Ignorado' },
      running: 'Verificando…',
      failed: 'Não foi possível executar a verificação.',
      never:
        'Este disco ainda não foi verificado nesta instância desde que ela foi iniciada.',
      scope:
        'Apenas um arquivo temporário no diretório `nocobase-check/` do disco é gravado, lido e excluído; os arquivos de negócio não são tocados. Com várias instâncias, apenas esta instância é verificada.',
      steps: {
        write: 'Gravar um arquivo temporário',
        read: 'Ler de volta e comparar',
        url: 'Criar um link de download',
        delete: 'Excluir o arquivo temporário',
        existing: 'Ler um arquivo existente',
      },
      details: {
        bytes: '{{bytes}} bytes conferem',
        APPLICATION: 'Servido pela aplicação',
        PUBLIC: 'URL pública criada',
        SIGNED: 'URL assinada criada',
        deleted: 'Excluído',
        skipped: 'Ignorado',
        existing: 'Os arquivos existentes podem ser lidos',
      },
      reasons: {
        CONFIG_INCOMPLETE: 'Configuração incompleta: {{detail}}',
        DISK_UNAVAILABLE: 'Não foi possível abrir o disco',
        WRITE_FAILED: 'Falha na gravação',
        READ_FAILED: 'Falha na leitura',
        CONTENT_MISMATCH: 'O conteúdo lido é diferente',
        URL_FAILED: 'Não foi possível criar um link',
        DELETE_FAILED: 'Falha na exclusão',
        unknown: 'Falhou',
        EXISTING_FILE_UNREADABLE:
          'Não foi possível ler um arquivo existente com estas configurações',
        EXISTING_FILES_UNKNOWN:
          'Não foi possível listar os arquivos que já estão neste disco',
      },
    },
    usedBy: 'Recursos que usam este disco',
    noUsagesOnDisk: 'Nenhum recurso armazena arquivos neste disco.',
    download: { authenticated: 'Login e permissão', public: 'Link público' },
    diskDefault: 'Padrão ({{disk}})',
    diskConfig: '{{path}} → {{disk}}',
    diskConfigDefault: '{{path}} → Padrão ({{disk}})',
    plugin: 'Plugin {{plugin}}',
    application: 'Aplicação',
    filesValue_one: '{{files}} arquivo ({{size}})',
    filesValue_many: '{{files}} arquivos ({{size}})',
    filesValue_other: '{{files}} arquivos ({{size}})',
    filesUnavailable: 'Não foi possível contar',
    empty: {
      title: 'Nenhum recurso armazena arquivos ainda',
      defaultDisk:
        'As configurações de armazenamento continuam valendo: tabelas de arquivos adicionadas depois armazenam arquivos em {{disk}} por padrão.',
    },
    notes: {
      changeDefault: 'Alterar o disco padrão afeta apenas os novos uploads.',
      deleteRecords: 'Excluir um registro não exclui o arquivo dele do disco.',
      publicLinks:
        'Um link público pode ser aberto por qualquer pessoa que o conheça, sem login. Arquivos sensíveis devem ser servidos pelas rotas autenticadas do próprio plugin.',
      noBrowser:
        'Não há um navegador de arquivos global: os arquivos pertencem aos seus recursos e são visualizados conforme as permissões de cada recurso.',
      readOnly:
        'Os recursos são declarados pelo código do plugin ou da aplicação (tabela de arquivos, disco, método de download). Esta lista é somente leitura; não é possível criar tabelas de arquivos aqui.',
    },
    loadFailed: 'Não foi possível carregar o armazenamento de arquivos',
    noDisks: {
      title: 'Nenhum disco está configurado',
      description:
        'Adicione um em `drive.disks` no `config.yml` e implante novamente.',
    },
    filesOnDisk: 'Em {{disk}}: {{files}}',
    actions: {
      add: 'Adicionar armazenamento',
      edit: 'Editar',
      default: 'Definir como padrão',
      restore: 'Restaurar configurações da implantação',
      delete: 'Excluir',
    },
    readonly: {
      storeDisabled:
        'O armazenamento não pode ser alterado aqui, porque salvar configurações durante a execução está desativado nesta aplicação. Altere `config.yml` e implante novamente.',
      locked:
        'O armazenamento não pode ser alterado aqui, porque a implantação bloqueia estas configurações.',
      notWritable:
        'O armazenamento não pode ser alterado aqui, porque a implantação não permite salvar estas configurações.',
    },
    reasons: {
      builtin: 'Este disco é integrado à aplicação.',
      code: 'Este disco é definido no código da aplicação.',
      incomplete: 'Complete primeiro as configurações na implantação.',
      driver:
        'O plugin que fornece este tipo de armazenamento não está instalado ou ativado.',
      locked: 'A implantação bloqueia estas configurações.',
      storeDisabled: 'Salvar configurações durante a execução está desativado.',
      notWritable: 'Estas configurações não podem ser salvas aqui.',
      deployment: 'Este disco é definido pela implantação. Remova-o lá.',
      readonly: 'Este disco não pode ser alterado aqui.',
      default: 'Este é o disco padrão. Escolha outro padrão primeiro.',
      referenced: 'Usado pelas configurações {{settings}}. Altere-as primeiro.',
      written: 'Um recurso armazena seus novos arquivos neste disco.',
      hasFiles: 'Ainda há arquivos armazenados neste disco.',
      unknown: 'Não foi possível contar os arquivos deste disco.',
      notPrivate: 'Somente um disco privado pode ser o padrão.',
      notConfigured: 'Complete primeiro as configurações.',
      checkFailed:
        'A última verificação falhou. Verifique o disco novamente primeiro.',
      restorePublic:
        'Este é o disco padrão, e a restauração o tornaria público. Escolha outro padrão primeiro.',
    },
    failures: {
      network:
        'Não foi possível acessar o servidor. Verifique sua conexão e tente novamente.',
      conflict:
        'Outra pessoa alterou as configurações. As mais recentes foram carregadas: confira e tente novamente.',
      check: 'Não salvo: o armazenamento não passou na verificação.',
      overlap:
        'Este diretório se sobrepõe ao do disco {{disk}}. Escolha outro nome.',
      notDeletable: 'O disco não foi excluído. {{reason}}',
      notFound: 'Este disco não existe mais.',
      notPrivate: 'Somente um disco privado pode ser o padrão.',
      readonly: 'Este disco não pode ser alterado aqui.',
      busy: 'Outra alteração está sendo salva. Tente novamente em instantes.',
      unsealed:
        'As credenciais não podem ser salvas, porque esta aplicação não tem uma chave para criptografá-las. Peça ao administrador do servidor para definir uma.',
      forbidden:
        'Você não tem permissão para alterar o armazenamento de arquivos.',
      unauthenticated: 'Sua sessão expirou. Entre novamente.',
      failed: 'Algo deu errado. Nada foi salvo.',
    },
    form: {
      addTitle: 'Adicionar armazenamento',
      editTitle: 'Editar armazenamento',
      addDescription:
        'As configurações são verificadas no armazenamento antes de serem salvas.',
      type: 'Tipo de armazenamento',
      name: 'Nome',
      namePlaceholder: 'nome',
      nameHelp:
        'Letras, números, hifens e sublinhados, começando com uma letra. Não pode ser alterado depois.',
      advanced: 'Configurações avançadas',
      choose: 'Escolher',
      fixed: 'Não pode ser alterado depois que o disco é criado.',
      setByDeployment: 'A implantação define este valor.',
      builtin:
        'Este armazenamento é integrado, portanto só o tamanho máximo do arquivo pode ser alterado.',
      defaultPrivate:
        'O armazenamento padrão deve ser privado. Para tornar este público, defina primeiro outro armazenamento como padrão.',
      addressChanged: 'O endereço mudou. Insira este valor novamente.',
      secretSet: 'Definido. Deixe em branco para manter.',
      secretRemoved: 'Será removido ao salvar',
      removeSecret: 'Remover',
      removeSecretOf: 'Remover {{field}}',
      keepSecret: 'Manter',
      keepSecretOf: 'Manter {{field}}',
      test: 'Testar conexão',
      testOk: 'A conexão funciona.',
      testFailed: 'O teste de conexão falhou.',
      close: 'Fechar',
      cancel: 'Cancelar',
      add: 'Adicionar',
      save: 'Salvar',
      discardTitle: 'Descartar alterações não salvas?',
      discardDescription: 'Suas alterações não foram salvas e serão perdidas.',
      discard: 'Descartar alterações',
      keepEditing: 'Continuar editando',
      errors: {
        required: 'Informe um valor.',
        name: 'Comece com uma letra e use apenas letras, números, hifens e sublinhados, com até 100 caracteres.',
        nameTaken: 'Já existe um disco com este nome.',
        number: 'Informe um número.',
        min: 'Informe {{min}} ou mais.',
        max: 'Informe {{max}} ou menos.',
      },
    },
    confirm: {
      visibility: {
        public: {
          title: 'Alterar a visibilidade para pública?',
          description:
            'Alterar a visibilidade não atualiza automaticamente as permissões dos arquivos que já estão neste armazenamento. Ao torná-lo público, os arquivos privados antigos ficarão expostos, e os novos arquivos enviados também serão públicos.',
          confirm: 'Tornar público',
        },
        private: {
          title: 'Alterar a visibilidade para privada?',
          description:
            'Alterar a visibilidade não atualiza automaticamente as permissões dos arquivos que já estão neste armazenamento. Ao torná-lo privado, os links diretos públicos antigos deixarão de funcionar.',
          confirm: 'Tornar privado',
        },
      },
      default: {
        title: 'Definir {{disk}} como padrão?',
        description:
          'Os novos uploads que seguem o padrão vão para {{disk}} em vez de {{current}}. Os arquivos existentes não são movidos. O disco é verificado antes.',
      },
      restore: {
        title: 'Restaurar as configurações da implantação de {{disk}}?',
        description:
          'As alterações salvas nesta página são descartadas, e as configurações da implantação voltam a valer. O disco é verificado antes.',
      },
      delete: {
        title: 'Excluir {{disk}}?',
        description:
          'Somente as configurações são excluídas. O conteúdo do próprio armazenamento é mantido.',
      },
    },
    saved: {
      added: 'Armazenamento {{disk}} adicionado',
      updated: 'Armazenamento {{disk}} atualizado',
      default: '{{disk}} agora é o disco padrão',
      restore: 'Configurações da implantação de {{disk}} restauradas',
      delete: 'Armazenamento {{disk}} excluído',
      later: 'Entra em vigor depois que a aplicação for reiniciada.',
      shadowed: 'A implantação define outro valor, que continua valendo.',
    },
  },
  'files.ooxmlLoadFailed':
    'Não é possível renderizar este arquivo Office Open XML.',
  'files.ooxmlLoadTimedOut':
    'A visualização não terminou de carregar em {{minutes}} minutos.',
  'files.previewRequestFailed':
    'Falha na solicitação de visualização ({{status}}).',
  uploadFailed: 'Falha no upload do arquivo.',
  fileLimitReached: 'O número máximo de arquivos foi atingido.',
  fileTooLarge: 'O arquivo excede o tamanho máximo.',
  fileTypeNotAllowed: 'O tipo de arquivo não é permitido.',
  removalFailed: 'Falha na remoção do arquivo.',
  urlNotAllowed: 'A URL do arquivo não é permitida.',
  downloadFailed: 'Falha no download do arquivo.',
  invalidUrl: 'A URL do arquivo está ausente ou não é permitida.',
  pdfPreviewFailed: 'Não é possível carregar a visualização do PDF.',
  pdfPreviewMarkup: 'A URL do arquivo retornou HTML ou XML em vez de PDF.',
  previewFailed: 'Não foi possível carregar a visualização do arquivo.',
  'files.empty': 'Nenhum arquivo.',
  'files.preview': 'Visualização',
  'files.download': 'Baixar',
  'files.remove': 'Remover',
  'files.chooseMany': 'Escolha arquivos',
  'files.chooseOne': 'Escolha o arquivo',
  'files.retry': 'Tentar novamente',
  'files.done': 'Concluído',
  'files.uploading': 'Carregando',
  'files.failed': 'Falha',
  'files.pending': 'Pendente',
  'files.previous': 'Arquivo anterior',
  'files.next': 'Próximo arquivo',
  'files.loadingPreview': 'Carregando visualização...',
  'files.downloadFile': 'Baixar arquivo',
  'files.previewUnavailable':
    'A visualização não está disponível para este tipo de arquivo.',
  'files.imageFailed':
    'Esta imagem não pôde ser exibida. Ele pode estar corrompido ou em um formato não compatível.',
  'files.officeFailed': 'O Office Online não pôde carregar este arquivo.',
  'files.officeUrl':
    'O Office Online requer um arquivo absoluto URL acessível pela Internet.',
  'files.cancelFile': 'Cancelar {{filename}}',
  'files.status.uploading': 'Carregando',
  'files.status.pending': 'Pendente',
  'files.status.error': 'Falha',
};

export default ptBR;
