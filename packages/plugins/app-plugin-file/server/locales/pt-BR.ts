import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ptBR: LocaleResource<typeof enUS> = {
  drivers: {
    fs: {
      label: 'Disco local',
      description:
        'Um diretório no servidor. Com vários servidores, ele precisa ser compartilhado entre todos.',
      hint: 'Os arquivos são armazenados em storage/uploads/{{name}}.',
    },
    s3: {
      label: 'Armazenamento compatível com S3',
      description:
        'Amazon S3, MinIO, Cloudflare R2 e outros serviços compatíveis.',
    },
    oss: {
      label: 'Alibaba Cloud OSS',
      description: 'Armazenamento de objetos da Alibaba Cloud.',
      accessKeys: 'Chaves de acesso',
      ramRole: 'Função RAM do servidor ECS',
    },
    units: { ms: 'ms' },
    fields: {
      bucket: 'Bucket',
      accessKeyId: 'ID da chave de acesso',
      supportsACL: 'Definir o acesso por arquivo (ACL)',
      supportsACLHelp: 'Desative se o bucket ou o serviço não aceitar ACLs.',
      url: 'Endereço público',
      urlHelp:
        'Onde um servidor web publica este diretório. Se ficar vazio, os arquivos são baixados pela aplicação.',
      region: 'Região',
      regionHelp:
        'Um serviço compatível sem regiões geralmente usa us-east-1 ou auto.',
      endpoint: 'Endpoint',
      endpointHelp:
        'Somente para um serviço compatível. Deixe vazio para o Amazon S3.',
      serverCredentials:
        'Deixe as duas chaves vazias para usar a função de nuvem do servidor.',
      secretAccessKey: 'Chave de acesso secreta',
      cdnUrl: 'Endereço público de download',
      cdnUrlHelp:
        'Uma CDN ou um domínio à frente do bucket, usado nos links de arquivos públicos.',
      forcePathStyle: 'Endereços com o bucket no caminho',
      forcePathStyleHelp:
        'Ative para o MinIO e outros serviços que colocam o bucket no caminho.',
      encryption: 'Criptografia no servidor',
      encryptionHelp:
        'O método com que o armazenamento criptografa novos arquivos.',
      credentials: 'Credenciais',
      accessKeySecret: 'Segredo da chave de acesso',
      roleName: 'Nome da função',
      roleNameHelp:
        'Se ficar vazio, a função atribuída ao servidor é localizada automaticamente.',
      domain: 'Domínio personalizado',
      domainHelp: 'Um domínio HTTPS vinculado ao bucket.',
      internal: 'Usar a rede interna',
      internalHelp:
        'Somente para um servidor na mesma região da Alibaba Cloud.',
      timeout: 'Tempo limite das requisições',
    },
    errors: {
      ossRegion: 'Use o formato oss-<region>.',
      httpsOrigin: 'Informe um endereço https sem caminho.',
      publicAddress:
        'Informe um endereço http ou https sem usuário nem senha, ou um caminho que comece com /.',
      keyPair:
        'Informe as duas chaves ou deixe ambas vazias para usar a função de nuvem do servidor.',
      webAddress: 'Informe um endereço http ou https sem usuário nem senha.',
    },
  },
  disk: {
    visibility: 'Visibilidade',
    private: 'Privado: baixado com permissão',
    public: 'Público: qualquer pessoa com o link pode baixar',
    maxFileSize: 'Tamanho máximo do arquivo',
    megabytes: 'MB',
  },
  errors: {
    required: 'Informe um valor.',
    type: 'Este valor não é válido.',
    option: 'Escolha uma das opções.',
    min: 'Informe {{min}} ou mais.',
    max: 'Informe {{max}} ou menos.',
    immutable: 'Isso não pode ser alterado depois que o disco é criado.',
    deployment:
      'A implantação define este valor, portanto ele só pode ser alterado lá.',
  },
};

export default ptBR;
