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
    empty: 'Ainda não há dados',
    noResults: 'Nenhum resultado',
    forbidden: 'Acesso negado',
    unauthenticated: 'Sessão expirada',
    failed: 'Não foi possível carregar a lista',
  },
  pendingFeedback: {
    longWait:
      'Está demorando mais que o normal. Você pode continuar aguardando.',
    working: 'Processando…',
  },
  status: {
    loading: 'Carregando',
    refreshing: 'Atualizando',
  },
  storage: {
    title: 'Armazenamento de arquivos',
    navDescription:
      'Onde os arquivos enviados são armazenados e quais recursos os armazenam',
    description:
      'Veja as configurações de armazenamento e os recursos que usam cada disco.',
    checkAction: 'Verificar armazenamento',
    refresh: 'Atualizar',
    refreshing: 'Atualizando…',
    refreshErrors: {
      failed: 'Falha ao atualizar. Exibindo os últimos dados carregados.',
      forbidden:
        'Você não tem mais permissão para ver o armazenamento de arquivos. Exibindo os últimos dados carregados.',
      unauthenticated:
        'Sua sessão expirou. Entre novamente para atualizar. Exibindo os últimos dados carregados.',
    },
    justNow: 'agora mesmo',
    back: 'Voltar ao armazenamento de arquivos',
    emptyDisks:
      'Nenhum disco está configurado. Adicione um em `drive.disks` no `config.yml` e implante novamente.',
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
      type: 'Tipo · local',
      visibility: 'Visibilidade',
      maxFileSize: 'Tamanho máximo do arquivo',
      usages: 'Recursos',
      status: 'Status',
      feature: 'Recurso',
      collection: 'Tabela de arquivos',
      disk: 'Armazenado em',
      download: 'Download',
      files: 'Arquivos',
      setting: 'Configuração',
      value: 'Valor atual',
      source: 'Origem',
      actions: 'Ações',
    },
    default: 'Padrão',
    usageCount_one: '{{count}} recurso',
    usageCount_many: '{{count}} recursos',
    usageCount_other: '{{count}} recursos',
    drivers: {
      fs: 'Disco local',
      s3: 'Armazenamento compatível com S3',
      oss: 'Alibaba Cloud OSS',
      custom: 'Driver personalizado',
    },
    location: {
      inApp: '{{path}} (no diretório da aplicação)',
      outsideApp: 'Fora do diretório da aplicação',
      bucketMissing: 'bucket não definido',
      endpoint: 'endpoint {{host}}',
      domain: 'domínio {{host}}',
      unknown: 'Definido no código',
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
    },
    sources: {
      code: 'Código',
      config: 'Configuração',
      default: 'Valor padrão',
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
    howToChange: 'Como alterar',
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
      title: 'Verificação',
      run: 'Verificar',
      rerun: 'Verificar novamente',
      all: 'Verificar todos os discos',
      allRunning: 'Verificando discos…',
      runDisk: 'Verificar {{disk}}',
      announce: '{{disk}}: {{result}}',
      announceAll:
        'Todos os discos foram verificados. OK: {{ok}}. Com falha ou não executados: {{failed}}.',
      leftBehind:
        'O arquivo temporário {{key}} ainda está no disco. Remova-o manualmente.',
      stepStatus: {
        passed: 'Aprovado',
        failed: 'Falhou',
        skipped: 'Ignorado',
      },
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
      },
      details: {
        bytes: '{{bytes}} bytes conferem',
        APPLICATION: 'Servido pela aplicação',
        PUBLIC: 'URL pública criada',
        SIGNED: 'URL assinada criada',
        deleted: 'Excluído',
        skipped: 'Ignorado',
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
      },
    },
    usedBy: 'Recursos que usam este disco',
    noUsagesOnDisk: 'Nenhum recurso armazena arquivos neste disco.',
    download: {
      authenticated: 'Login e permissão',
      public: 'Link público',
    },
    diskDefault: 'Padrão ({{disk}})',
    diskConfig: '{{path}} → {{disk}}',
    diskConfigDefault: '{{path}} → Padrão ({{disk}})',
    plugin: 'Plugin {{plugin}}',
    application: 'Aplicação',
    filesValue_one: '{{files}} arquivo · {{size}}',
    filesValue_many: '{{files}} arquivos · {{size}}',
    filesValue_other: '{{files}} arquivos · {{size}}',
    filesUnavailable: 'Não foi possível contar',
    empty: {
      title: 'Nenhum recurso armazena arquivos ainda',
      description:
        'As tabelas de arquivos são criadas por plugins ou pelo código da aplicação. Quando um plugin com anexos é instalado (como projetos, bases de conhecimento ou agentes), ele aparece aqui sem configuração adicional.',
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
  configForms: {
    section: {
      title: 'Armazenamento de arquivos',
      description:
        'Discos onde os arquivos ficam e o disco padrão para novos envios',
      disks: 'Discos de armazenamento',
    },
    links: {
      configure: 'Configurar discos',
    },
    setDefault: 'Definir como padrão',
    check: {
      run: 'Testar conexão',
      pending:
        'Este disco ainda não está em execução. Teste-o após a reinicialização que o aplica.',
      pendingNote:
        'Discos aguardando reinicialização podem ser testados depois que ela os aplicar.',
    },
    variants: {
      fs: {
        title: 'Disco local',
        description: 'Um diretório no servidor do aplicativo',
        hint: 'Um disco adicionado aqui guarda os arquivos em storage/uploads/: informe o local como caminho relativo, como storage/uploads/archive. Outros diretórios só podem ser definidos em config.yml.',
      },
      s3: {
        title: 'Amazon S3 ou compatível',
        description:
          'Amazon S3, MinIO, Cloudflare R2 e outros serviços compatíveis com S3',
        hint: 'Deixe as chaves de acesso vazias para usar a cadeia de credenciais padrão do AWS SDK, como a função IAM do servidor. Defina o endpoint só para um serviço compatível com S3.',
      },
      oss: {
        title: 'Alibaba Cloud OSS',
        description: 'Serviço de armazenamento de objetos da Alibaba Cloud',
        hint: 'Use um par AccessKey ou defina o provedor de credenciais como aliyun-ecs-ram-role para usar a função RAM da instância ECS, nunca os dois. A região sempre tem a forma oss-<region>, como oss-cn-hangzhou.',
      },
    },
    fields: {
      default: {
        title: 'Disco padrão',
        description:
          'Onde os novos envios ficam; arquivos existentes não são movidos.',
      },
      visibility: {
        title: 'Visibilidade',
        description:
          'private: baixar exige login e permissão. public: os arquivos têm links públicos.',
      },
      maxFileSizeMb: {
        title: 'Tamanho máximo do arquivo (MB)',
        description: 'O maior arquivo aceito neste disco.',
      },
      location: {
        title: 'Local',
        description:
          'Um caminho relativo dentro de storage/uploads/, como storage/uploads/archive.',
      },
      url: {
        title: 'URL pública',
        description:
          'De onde os arquivos públicos são servidos, quando um servidor web serve este diretório.',
      },
      bucket: {
        title: 'Bucket',
      },
      region: {
        title: 'Região',
        description: 'Por exemplo, us-east-1.',
      },
      ossRegion: {
        title: 'Região',
        description: 'Sempre oss-<region>, como oss-cn-hangzhou.',
      },
      accessKeyId: {
        title: 'ID da chave de acesso',
      },
      secretAccessKey: {
        title: 'Chave de acesso secreta',
        description:
          'Guardada criptografada. Deixe as duas chaves vazias para usar uma função IAM.',
      },
      accessKeySecret: {
        title: 'Segredo do AccessKey',
        description:
          'Guardado criptografado. Deixe as duas chaves vazias ao usar uma função RAM do ECS.',
      },
      endpoint: {
        title: 'Endpoint',
        description:
          'Só para um serviço compatível com S3, como https://minio.example.com.',
      },
      cdnUrl: {
        title: 'URL de CDN',
        description: 'Uma CDN na frente do bucket, usada nos links públicos.',
      },
      forcePathStyle: {
        title: 'URLs no estilo de caminho',
        description:
          'Exigido por alguns serviços compatíveis com S3, como o MinIO.',
      },
      domain: {
        title: 'Domínio próprio',
        description: 'Um domínio HTTPS próprio opcional vinculado ao bucket.',
      },
      internal: {
        title: 'Rede interna',
        description:
          'Acessa o OSS pela rede interna da Alibaba Cloud a partir de ECS na mesma região.',
      },
      credentialsProvider: {
        title: 'Provedor de credenciais',
        description:
          'aliyun-ecs-ram-role usa a função RAM da instância ECS no lugar de um AccessKey.',
      },
      roleName: {
        title: 'Nome da função RAM',
        description:
          'A função RAM do ECS a usar; vazio usa a função vinculada à instância.',
      },
    },
  },
};

export default ptBR;
