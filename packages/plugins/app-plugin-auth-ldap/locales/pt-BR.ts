import type { AuthLdapServerResource } from './en-US.js';

const ptBR: AuthLdapServerResource = {
  type: 'LDAP / Active Directory',
  fields: {
    label: 'Nome na página de login',
    labelHint: 'Se vazio, o nome do método é exibido.',
    directoryType: 'Tipo de diretório',
    url: 'Servidores',
    userSearch_base: 'Base de busca de usuários',
    bindDn: 'DN da conta de serviço',
    bindPassword: 'Senha da conta de serviço',
    tls_ca: 'Certificado da CA',
    attributes_id: 'Atributo do ID externo',
    userSearch_filter: 'Filtro de busca de usuários',
    attributes_username: 'Atributo do nome de usuário',
    attributes_email: 'Atributo do e-mail',
    attributes_name: 'Atributo do nome',
    users_autoCreate: 'Criar usuários no primeiro login',
    users_linkExistingBy: 'Vincular usuários existentes por',
    users_syncName: 'Atualizar o nome no login',
    users_syncEmail: 'Atualizar o e-mail no login',
    users_defaultPermissionSets: 'Conjuntos de permissões para novos usuários',
    baseDn: 'DN base',
    baseDnHint: 'Somente o que está abaixo dele é sincronizado.',
    userFilter: 'Filtro de usuários',
    userFilterHint:
      'Um filtro LDAP para as pessoas a sincronizar. Um filtro próprio para o Active Directory precisa excluir as contas de computador.',
  },
  problems: {
    hiddenSet:
      'Um conjunto de permissões salvo não pode ser mostrado aqui. Remova-o e escolha os conjuntos de permissões novamente.',
    url: '{{label}}: informe no máximo 10 endereços ldap:// ou ldaps:// formados por um host e uma porta opcional.',
    ca: '{{label}}: informe o texto de um certificado PEM.',
    filter:
      '{{label}}: informe um único filtro entre parênteses que contenha o marcador do nome de usuário.',
    attribute: '{{label}}: informe o nome de um atributo do diretório.',
    baseDn: '{{label}}: informe um nome distinto, como DC=example,DC=com.',
    userFilter:
      '{{label}}: informe um filtro LDAP válido entre parênteses, sem o marcador do nome de usuário.',
  },
  syncErrors: {
    authenticatorInvalid:
      'As configurações do autenticador não podem ser usadas. Verifique-as na página Autenticação.',
    connectionInvalid:
      'As configurações de conexão não podem ser usadas. Verifique-as nas configurações da origem.',
    baseDnMissing: 'Informe um DN base nas configurações da origem.',
    userFilterMissing:
      'Informe um filtro de usuários nas configurações da origem.',
    baseDnNotFound:
      'O DN base não existe, está em outro servidor ou a conta de serviço não consegue vê-lo.',
    userFilterRefused: 'O diretório não aceita o filtro de usuários.',
    accessDenied:
      'O diretório não permite que a conta de serviço leia o DN base. Verifique a conta e suas permissões.',
    tooManyUsers:
      'Mais de 10.000 usuários correspondem. Divida-os em várias origens, cada uma com seu DN base ou filtro de usuários.',
    tooManyUnits:
      'Há mais de 2.500 unidades organizacionais abaixo do DN base. Divida-as em várias origens, cada uma com seu DN base.',
    serverLimit:
      'O servidor limita a quantidade de resultados, então nem tudo pôde ser lido. Aumente os limites dele para a conta de serviço.',
    interrupted:
      'A leitura do diretório foi interrompida antes de terminar. Tente novamente mais tarde.',
    unitWithoutId:
      'Uma unidade organizacional não tem um ID externo utilizável. Verifique o atributo do ID externo e as permissões da conta de serviço.',
  },
  testFailures: {
    SERVICE_BIND_REFUSED:
      'O diretório recusou a conta de serviço. Verifique o DN e a senha.',
    BIND_FAILED: 'O diretório não conseguiu verificar a conta de serviço.',
    SEARCH_FAILED:
      'O diretório não conseguiu pesquisar a base de busca de usuários.',
    LDAP_RESULT: 'O diretório respondeu com um erro.',
    PERMISSION_SET_MISSING:
      'Um conjunto de permissões para novos usuários não existe mais, então pessoas sem conta não conseguem entrar. Escolha outro.',
    RATE_LIMITED: 'Muitos testes de conexão. Tente novamente em um minuto.',
  },
  diagnostics: {
    CONNECTION_REFUSED: 'O servidor recusou a conexão.',
    HOST_NOT_FOUND: 'Não foi possível resolver o nome do host.',
    HOST_UNREACHABLE: 'Não foi possível alcançar o host.',
    CONNECTION_CLOSED: 'O servidor encerrou a conexão.',
    TIMEOUT: 'O servidor não respondeu a tempo.',
    TLS_FAILED:
      'Falha no handshake TLS: o certificado do servidor não é confiável ou não corresponde ao nome do host.',
    STARTTLS_FAILED:
      'Falha no StartTLS: o servidor o recusou, ou o certificado não é confiável ou não corresponde ao nome do host.',
    SERVICE_BIND_REFUSED:
      'O diretório recusou a conta de serviço (bindDn / bindPassword).',
    BIND_FAILED: 'O bind falhou com o resultado LDAP {{result}}.',
    SEARCH_BASE_MISSING: 'A base de pesquisa de usuários não existe.',
    SEARCH_FAILED: 'A pesquisa falhou com o resultado LDAP {{result}}.',
    GROUPS_FAILED:
      'A leitura dos grupos do usuário falhou com o resultado LDAP {{result}}.',
    CA_UNREADABLE: 'Não foi possível ler o arquivo do certificado CA.',
    INSECURE_TRANSPORT:
      'O servidor {{index}} não é criptografado e allowInsecureTransport está desativado.',
    NO_SERVER: 'Nenhuma URL de servidor utilizável está configurada.',
    DEADLINE_EXCEEDED: 'O diretório não concluiu dentro do prazo.',
    LDAP_RESULT: 'O servidor respondeu com o resultado LDAP {{result}}.',
    UNKNOWN: 'Não foi possível usar o diretório.',
    USER_NOT_FOUND: 'Nenhum usuário corresponde ao filtro.',
    USER_AMBIGUOUS:
      'Mais de um usuário corresponde ao filtro; faça-o corresponder a uma única entrada.',
    USER_DISABLED: 'O usuário está desativado no diretório.',
    USER_NO_IDENTIFIER:
      'O usuário não tem um identificador {{attribute}} utilizável.',
    USER_REFUSED: 'O usuário não pode fazer login.',
    NOT_REACHED: 'Não alcançado.',
    RESOLVED: 'Resolvido.',
    PARTLY_RESOLVED: 'Resolvido; não resolvidos: {{hosts}}.',
    CONNECTED: 'Conectado a {{url}}.',
    CONNECTED_STARTTLS: 'Conectado a {{url}} e TLS iniciado.',
    SERVICE_BOUND: 'A conta de serviço fez login.',
    ANONYMOUS_BOUND: 'Bind anônimo realizado.',
    NO_SEARCH_BASE:
      'Sem base de pesquisa de usuários: os usuários fazem bind diretamente pelo modelo de DN.',
    SEARCH_BASE_READABLE: 'A base de pesquisa de usuários pode ser lida.',
    USER_FOUND: '{{dn}} encontrado.',
    GROUPS_NOT_READ: 'Os grupos não são lidos.',
    GROUPS_COUNTED: '{{count}} grupo(s).',
    GROUPS_INCOMPLETE:
      'Não foi possível ler todos os grupos do usuário: o diretório retornou uma lista parcial ou fez referência a outro servidor.',
    GROUPS_USERNAME_MISSING:
      'O filtro de busca de grupos precisa do atributo {{attribute}} do usuário, que o diretório não retornou.',
    DN_TEMPLATE_NOT_TESTED:
      'Os usuários fazem bind direto pelo modelo de DN; informe um nome de usuário para ler a entrada correspondente.',
    DN_TEMPLATE_UNREADABLE:
      'A entrada {{dn}} não existe ou não pode ser lida sem a senha do usuário; a busca e os grupos não foram testados.',
    GROUPS_MAPPING_AMBIGUOUS:
      'O mapeamento por nome {{group}} corresponde a mais de um grupo do usuário, então o login dele é recusado. Mapeie esses grupos pelo DN completo.',
    STRONGER_AUTH_REQUIRED:
      'O diretório recusa um bind simples nesta conexão (strongerAuthRequired): use ldaps:// ou startTls; um controlador de domínio que exige assinatura LDAP o recusa sobre LDAP sem criptografia.',
    CLIENT_CERT_UNREADABLE:
      'Não é possível ler o certificado de cliente ou sua chave (tls.cert, tls.key).',
    CLIENT_CERT_REQUIRED:
      'O servidor fechou a conexão durante o handshake TLS: ele pode exigir um certificado de cliente, e nenhum está configurado (tls.cert, tls.key).',
    CLIENT_CERT_REJECTED:
      'O servidor recusou o certificado de cliente apresentado: ele não o aceita (não emitido por uma CA confiável, expirado ou revogado).',
    CLIENT_CERT_MAYBE_REJECTED:
      'Todos os servidores fecharam a conexão depois que o certificado de cliente foi apresentado, sem dizer por quê: talvez não aceitem esse certificado (não emitido por uma CA confiável, expirado ou revogado), ou a rede derrubou a conexão.',
  },
};

export default ptBR;
