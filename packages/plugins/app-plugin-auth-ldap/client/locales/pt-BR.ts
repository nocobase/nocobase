import type { AuthLdapResource } from './en-US.js';

const ptBR: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description:
      'Nome de usuário e senha do diretório, verificados pelo servidor LDAP',
  },
  login: {
    label: 'Conta do diretório',
  },
  errors: {
    LDAP_SIGN_IN_DISABLED: 'O login com conta do diretório não está ativado.',
    LDAP_UNAVAILABLE:
      'Não foi possível acessar o diretório. Tente novamente mais tarde ou fale com o administrador.',
    LDAP_USER_NOT_PROVISIONED:
      'Sua conta do diretório não tem acesso a este aplicativo. Peça acesso a um administrador.',
    LDAP_ACCOUNT_CONFLICT:
      'Já existe uma conta com o mesmo e-mail. Peça a um administrador para vinculá-la.',
    LDAP_SIGN_IN_REFUSED: 'Este login foi recusado. Fale com um administrador.',
  },
  settings: {
    title: 'LDAP / Active Directory',
    description:
      'Somente leitura. Altere a seção ldap da configuração ou as variáveis de ambiente LDAP_* e reinicie o aplicativo.',
    enabled: 'Ativado',
    disabled: 'Desativado',
    issues: 'Corrija a configuração',
    loadError: 'Não foi possível carregar as configurações de LDAP.',
    retry: 'Tentar novamente',
    yes: 'Sim',
    no: 'Não',
    none: 'Nenhum',
    loading: 'Carregando',
    connection: {
      title: 'Conexão',
      servers: 'Servidores',
      encryption: 'Criptografia',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: 'Nenhuma (as senhas trafegam em texto puro)',
      certificate: 'Certificado do servidor',
      verified: 'Verificado',
      verifiedWithCa: 'Verificado com a CA configurada',
      notVerified: 'Não verificado',
      serviceAccount: 'Conta de serviço',
      anonymous: 'Anônima',
      passwordSet: 'senha definida',
      passwordMissing: 'sem senha',
      timeouts: 'Tempos limite',
      timeoutValue: 'conexão {{connect}} ms, operação {{operation}} ms',
    },
    users: {
      title: 'Usuários',
      searchBase: 'Base de pesquisa',
      filter: 'Filtro de pesquisa',
      dnTemplate: 'Modelo de DN de bind',
      idAttribute: 'Vinculados por',
      attributes: 'Atributos',
      autoCreate: 'Criar usuários no primeiro login',
      linkExisting: 'Vincular usuários existentes por',
      updateOnSignIn: 'Atualizar nome e e-mail no login',
      defaultPermissionSets: 'Conjuntos de permissões para novos usuários',
    },
    groups: {
      title: 'Grupos e conjuntos de permissões',
      mode: 'Grupos de',
      modes: {
        memberOf: 'Atributo de grupo ({{attribute}})',
        search: 'Pesquisa de grupos',
        none: 'Não lidos',
      },
      nested: 'Grupos aninhados',
      mappings: 'Mapeamentos de grupos',
    },
    test: {
      title: 'Testar a conexão',
      description:
        'Conecta com as configurações acima e faz login com a conta de serviço. Informe um nome de usuário para também encontrar esse usuário. Nenhuma senha é enviada e ninguém faz login.',
      username: 'Nome de usuário (opcional)',
      run: 'Testar',
      running: 'Testando…',
      ok: 'O diretório pode ser usado.',
      failed: 'O teste falhou.',
      error: 'Não foi possível executar o teste.',
      stages: {
        config: 'Configuração',
        dns: 'Nome do host',
        connect: 'Conexão',
        tls: 'TLS',
        bind: 'Conta de serviço',
        search: 'Pesquisa',
        groups: 'Grupos',
      },
      status: {
        ok: 'Aprovado',
        failed: 'Falhou',
        skipped: 'Ignorado',
      },
    },
  },
};

export default ptBR;
