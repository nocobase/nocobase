import type { AuthLdapResource } from './en-US.js';
import server from '../../locales/pt-BR.js';

const ptBR: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description:
      'Nome de usuário e senha do diretório, verificados pelo servidor LDAP',
  },
  login: {
    label: 'LDAP',
    usernameLabel: 'Nome de usuário do diretório',
    usernamePlaceholder: {
      activeDirectory: 'nome, nome@domínio ou DOMÍNIO\\nome',
      openldap: 'ID de usuário (uid)',
    },
    password: 'Senha',
    showPassword: 'Mostrar a senha',
    hidePassword: 'Ocultar a senha',
    submit: 'Entrar',
    usernameRequired: 'Informe seu nome de usuário.',
    passwordRequired: 'Informe sua senha.',
  },
  authenticator: {
    connection: 'Conexão',
    attributes: 'Atributos',
    users: 'Pessoas que entram',
    required: 'Este campo é obrigatório.',
    choose: 'Escolher…',
    locked: 'Definido pela implantação; não pode ser alterado aqui.',
    server: 'Servidor {{index}}',
    serversHint:
      'ldaps://, ou ldap:// criptografado com StartTLS. Os servidores são tentados em ordem.',
    serverInvalid:
      'Informe um endereço ldaps:// ou ldap:// formado por um host e uma porta opcional.',
    addServer: 'Adicionar servidor',
    removeServer: 'Remover o servidor {{index}}',
    bindDnHint: 'A conta que busca as pessoas. Sem ela, a busca é anônima.',
    keepPassword: 'Deixe vazio para manter a senha salva',
    passwordRequired: 'Informe a senha da conta de serviço.',
    caHint:
      'Texto PEM dos certificados confiáveis. Se vazio, são usados os certificados do sistema.',
    externalIdHint:
      'Reconhece cada pessoa no diretório. Após uma mudança, as contas vinculadas podem não conseguir entrar, e as fontes de sincronização que já gravaram dados não poderão mais sincronizar.',
    filterHint:
      '{{placeholder}} representa o que foi digitado. Se vazio, é usado o filtro do tipo de diretório.',
    autoCreateHint:
      'Quando desativado, só entram pessoas cuja conta já está vinculada ou é vinculada pelas configurações abaixo.',
    linkBy: {
      username: 'Vincular uma conta existente com o mesmo nome de usuário',
      email: 'Vincular uma conta existente com o mesmo e-mail',
    },
    linkWarning:
      'Se um nome de usuário ou e-mail for reatribuído, o novo dono entra na conta existente.',
    syncEmailHint: 'Também substitui o endereço usado para recuperar a conta.',
    setsNone: 'Nenhum',
    setsSearch: 'Buscar conjuntos de permissões',
    setsEmpty: 'Nenhum conjunto de permissões encontrado.',
    setsUnavailable:
      'Para alterar, é preciso ter permissão para ver as funções.',
    setHidden: 'Salvo, não pode ser mostrado',
    setMissing: '{{name}} (não existe)',
    legacyTitle: 'Usa as contas do login LDAP existente',
    legacyDescription:
      'O aplicativo já autentica pessoas com LDAP sob o nome {{name}}. Um método com o mesmo nome entra nas contas vinculadas lá.',
    legacyConfirm: 'Usar essas contas',
    legacyRequired: 'Confirme ou escolha outro nome.',
  },
  syncSource: {
    externalIdHint:
      'Reconhece cada pessoa e departamento no diretório. Não pode ser alterado depois que dados forem gravados.',
    bindDnHint:
      'A conta que lê os usuários e as unidades organizacionais a sincronizar.',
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
      'Somente leitura. Altere a seção ldap da configuração ou as variáveis de ambiente LDAP_* e recarregue a configuração ou reinicie o aplicativo.',
    enabled: 'Ativado',
    disabled: 'Desativado',
    issues: 'Corrija a configuração',
    warnings: 'Verifique a configuração',
    endpointMissing:
      'O login com LDAP está ativado, mas o aplicativo não o oferece: adicione ldap(runtime) de @nocobase/app-plugin-auth-ldap/server a auth.plugins em server/config/auth.ts.',
    loading: 'Carregando',
    loadError: 'Não foi possível carregar as configurações de LDAP.',
    retry: 'Tentar novamente',
    yes: 'Sim',
    no: 'Não',
    none: 'Nenhum',
    connection: {
      title: 'Conexão',
      servers: 'Servidores',
      encryption: 'Criptografia',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: 'Nenhuma (as senhas trafegam em texto puro)',
      insecureAllowed:
        'allowInsecureTransport está ativado: as senhas podem trafegar na rede sem criptografia. Use apenas com um diretório de teste.',
      certificate: 'Certificado do servidor',
      verified: 'Verificado',
      verifiedWithCa: 'Verificado com a CA configurada',
      notVerified: 'Não verificado',
      serviceAccount: 'Conta de serviço',
      anonymous: 'Anônima',
      passwordSet: 'senha definida',
      passwordMissing: 'sem senha',
      timeouts: 'Tempos limite',
      timeoutValue:
        'conexão {{connect}} ms, operação {{operation}} ms, login completo {{deadline}} ms',
      clientCertificate: 'Certificado de cliente',
      clientCertificateSet:
        'Configurado (apresentado aos servidores que o pedem)',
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
      syncName: 'Atualizar o nome no login',
      syncEmail: 'Atualizar o e-mail no login',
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
      matchByName: 'Corresponder grupos pelo nome',
      mappings: 'Mapeamentos de grupos',
      missingSet: '(não existe)',
    },
    test: {
      title: 'Testar a conexão',
      description:
        'Conecta com as configurações acima e usa as credenciais da conta de serviço, se houver uma configurada. Informe um nome de usuário para também encontrar esse usuário e listar seus grupos com os conjuntos de permissões que concedem. A senha desse usuário não é enviada e ninguém faz login em nome dele.',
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
      noPermission:
        'Testar a conexão exige a permissão “Testar a conexão” do diretório LDAP, que seu papel não tem.',
      groupsTitle:
        'Os grupos do usuário e os conjuntos de permissões que concedem',
      noSets: 'nenhum conjunto de permissões',
    },
    enabledWithErrors: 'Ativado, com erros',
  },
  permissions: {
    directory: 'Diretório LDAP',
    testConnection: 'Testar a conexão',
  },
  audit: {
    operations: {
      testConnection: 'Testar a conexão LDAP',
    },
  },
  issues: {
    BOOLEAN: 'deve ser true ou false.',
    TEXT: 'deve ser texto.',
    ONE_OF: 'deve ser um destes valores: {{values}}.',
    PROVIDER_ID:
      'deve começar com uma letra minúscula e conter apenas letras minúsculas, dígitos e hífens (no máximo 64).',
    NUMBER_RANGE: 'deve ser um número inteiro de {{min}} a {{max}}.',
    URL_LIST: 'deve ser uma URL ou uma lista de URLs.',
    URL_INVALID:
      'o servidor {{index}} não é uma URL ldap:// ou ldaps:// formada por host e porta opcional; não pode conter usuário, senha, caminho, consulta ou fragmento.',
    URL_TOO_MANY: 'lista mais de {{max}} servidores.',
    URL_INSECURE:
      'o servidor {{index}} usa ldap:// sem criptografia e sem startTls, então as senhas trafegariam na rede em texto simples. Use ldaps:// ou startTls, ou defina allowInsecureTransport para um diretório de teste.',
    STARTTLS_WITH_LDAPS:
      'aplica-se apenas a URLs ldap://; uma URL ldaps:// já é criptografada.',
    CERTIFICATE_UNCHECKED:
      'é false, então qualquer pessoa entre o aplicativo e o diretório pode ler as senhas. Configure tls.ca no lugar, ou defina allowInsecureTransport para um diretório de teste.',
    INSECURE_ALLOWED:
      'está ativado: as senhas podem trafegar sem criptografia ou chegar a um servidor não verificado. Use apenas com um diretório de teste.',
    PLACEHOLDER_UNKNOWN:
      'usa o marcador {{name}}; só é possível usar {{allowed}}.',
    PLACEHOLDER_MISSING:
      'deve usar {{placeholders}}; caso contrário, todos os logins correspondem às mesmas entradas.',
    FILTER_SHAPE: 'deve ser um único filtro LDAP entre parênteses.',
    ATTRIBUTE_NAME: 'deve ser um nome de atributo.',
    IDENTIFIER_UNSUPPORTED:
      'deve ser objectGUID ou entryUUID; outros atributos, incluindo o DN e binários como objectSid, não são identificadores compatíveis.',
    LINK_ATTRIBUTES: 'deve ser uma lista de username e email.',
    PERMISSION_SETS: 'deve ser uma lista de chaves de conjuntos de permissões.',
    MAPPINGS: 'deve ser uma lista de { group, permissionSets }.',
    MAPPING_NOT_DN:
      'a entrada {{index}} nomeia um grupo pelo nome; escreva o DN completo do grupo ou ative groups.matchByName.',
    MAPPING_INVALID_DN: 'a entrada {{index}} não é um DN válido.',
    MATCH_BY_NAME:
      'está ativado: um mapeamento por nome corresponde a todos os grupos com esse nome, em qualquer unidade organizacional. Prefira DNs completos.',
    REQUIRED: 'é obrigatório enquanto o LDAP estiver ativado.',
    SEARCH_BASE_REQUIRED:
      'é obrigatório enquanto o LDAP estiver ativado, a menos que userDnTemplate esteja definido.',
    BIND_PASSWORD_REQUIRED:
      'é obrigatório com bindDn; defina LDAP_BIND_PASSWORD.',
    NESTED_NEEDS_AD:
      'requer Active Directory; os outros diretórios não têm regra de associação transitiva.',
    CA_UNREADABLE: 'não é texto PEM nem um arquivo legível.',
    AUTHORIZATION_MISSING:
      'requer o plugin de autorização para atribuir conjuntos de permissões; registre-o ou remova a configuração.',
    ENDPOINT_MISSING:
      'é true, mas auth.plugins não tem nenhum plugin ldap(runtime). Adicione ldap(runtime) de @nocobase/app-plugin-auth-ldap/server a auth.plugins em server/config/auth.ts.',
    ENDPOINT_DUPLICATE:
      'é true, mas auth.plugins contém mais de um ldap(runtime).',
    PERMISSION_SET_MISSING:
      'cita conjuntos de permissões que não existem: {{keys}}. Os logins dos usuários que os receberiam são recusados até que sejam criados.',
    LABEL: 'deve mapear localidades ({{locales}}) para texto não vazio.',
    ENDPOINT_FOREIGN:
      'não pode ser aplicado: auth.plugins contém um ldap(runtime) que não foi criado com o runtime desta aplicação. Crie-o no server/config/auth.ts desta aplicação como ldap(runtime), com o runtime que defineAuthConfig({ defaults: (runtime) => … }) recebe, e nunca compartilhe uma instância entre aplicações.',
    ENDPOINT_NOT_SERVED:
      'é true, mas o serviço de autenticação não serve um único endpoint ldap(runtime) criado para esta aplicação. Adicione ldap(runtime) de @nocobase/app-plugin-auth-ldap/server a auth.plugins em server/config/auth.ts.',
    PROVIDER_ID_RESERVED:
      'já é o provider id de conta de outro método de login ({{method}}), cujos vínculos de conta o LDAP compartilharia. Dê ao LDAP um id próprio, como ldap ou ldap-corp.',
    CLIENT_CERT_PAIR:
      'precisa de tls.cert e tls.key: um certificado de cliente é apresentado com sua chave privada.',
    CLIENT_PASSPHRASE_WITHOUT_KEY: 'está definido, mas tls.key não.',
    CLIENT_CERT_UNREADABLE:
      'não é texto PEM nem um arquivo legível com um certificado.',
    CLIENT_KEY_UNREADABLE:
      'não é texto PEM nem um arquivo legível com uma chave privada, ou sua senha (tls.passphrase) está ausente ou errada.',
    CLIENT_KEY_MISMATCH: 'não é a chave privada do certificado em tls.cert.',
  },
  diagnostics: server.diagnostics,
};

export default ptBR;
