import type { AuditLocaleResource } from './en-US.js';

const ptBR: AuditLocaleResource = {
  audit: {
    operations: {
      signIn: 'Entrar',
      signInWithEmail: 'Entrar com e-mail',
      signInWithUsername: 'Entrar com nome de usuário',
      signUp: 'Criar conta',
      signOut: 'Sair',
      changePassword: 'Alterar a senha',
      resetPassword: 'Redefinir a senha',
      updateProfile: 'Atualizar o perfil',
      createApiKey: 'Criar uma chave de API',
      revokeApiKey: 'Revogar uma chave de API',
      signInWithProvider: 'Entrar com um provedor',
      requestPasswordReset: 'Solicitar redefinição de senha',
      changeEmail: 'Alterar e-mail',
      deleteAccount: 'Excluir conta',
      revokeSessions: 'Revogar sessões',
      linkAccount: 'Vincular uma conta',
      unlinkAccount: 'Desvincular uma conta',
      deviceAuthorization: 'Autorizar um dispositivo',
      twoFactor: 'Autenticação em duas etapas',
      passkey: 'Chave de acesso',
      testAuthenticator: 'Testar um método de acesso',
    },
  },
  authenticators: {
    types: {
      username: 'Acesso com nome de usuário',
      deviceAuthorization: 'Acesso pela linha de comando',
      bearer: 'Token Bearer',
      twoFactor: 'Autenticação em duas etapas',
      social: 'Acesso com rede social',
      oidc: 'Logon único (OIDC)',
    },
    fields: {
      verificationUri: 'Página de aprovação',
      verificationUriHint:
        'Onde as pessoas aprovam um acesso, por exemplo /device.',
      expiresIn: 'Validade do código',
      expiresInHint:
        'Por quanto tempo um código pode ser aprovado, por exemplo 10m.',
      interval: 'Intervalo de consulta',
      intervalHint:
        'Com que frequência a linha de comando consulta o resultado, por exemplo 5s.',
      clientIds: 'Clientes permitidos',
      clientIdsHint:
        'Os clientes de linha de comando que podem pedir acesso. nocobase-cli quando vazio.',
      provider: 'Provedor',
      clientId: 'ID do cliente',
      clientSecret: 'Segredo do cliente',
      tenantId: 'ID do locatário',
      tenantIdHint:
        'Somente para Microsoft: o locatário do Entra ID cujas contas podem acessar.',
      signUp: 'Contas desconhecidas',
      signUpHint:
        'Define se o acesso com uma conta ainda não vinculada cria um usuário ou se somente usuários existentes podem acessar.',
      label: 'Nome na página de acesso',
      labelHint: 'Texto do botão de acesso. O nome do método quando vazio.',
      socialLabelHint:
        'Texto do botão de acesso. O nome do provedor, como GitHub, quando vazio.',
      discoveryUrl: 'URL de descoberta',
      discoveryUrlHint:
        'O endereço da configuração OpenID Connect do provedor. Os outros endereços são encontrados automaticamente.',
      authorizationUrl: 'URL de autorização',
      authorizationUrlHint:
        'Somente para um provedor sem URL de descoberta, junto com a URL do token.',
      tokenUrl: 'URL do token',
      userInfoUrl: 'URL de informações do usuário',
      scopes: 'Escopos',
      scopesHint:
        'O que o aplicativo pede ao provedor. openid, profile e email quando vazio.',
      pkce: 'PKCE',
      pkceHint:
        'Impede que outra pessoa use o código de acesso. Desative somente se o provedor não oferecer suporte.',
      issuer: 'Nome no aplicativo autenticador',
      issuerHint:
        'Aparece ao lado do código no Google Authenticator, 1Password e outros aplicativos. NocoBase se estiver vazio.',
      trustDeviceDays: 'Confiar nos dispositivos (dias)',
      trustDeviceDaysHint:
        'De 0 a 365. Durante esse período, um dispositivo confiável não pede o código; com 0, ele é pedido em cada login.',
    },
    signUp: {
      create: 'Criar um usuário',
      existing: 'Somente usuários existentes podem acessar',
    },
    hints: {
      callbackUrl: 'URL de retorno',
      savedNotInUse: 'Salvo, mas não está em uso: {{message}}',
      shadowed:
        'Uma variável de ambiente fixa o valor: {{paths}}. Remova-a para alterar o valor aqui.',
    },
    usedBy: {
      notificationChannel: 'Canal de notificação: {{name}}',
      userSync: 'Sincronização de usuários: {{name}}',
    },
    test: {
      connected: 'A conexão funciona.',
      failed: 'A conexão falhou.',
      unreachable:
        'Não foi possível acessar o provedor. Verifique o endereço e a rede.',
      discoveryInvalid:
        'O endereço não retornou uma configuração OpenID Connect válida. Verifique a URL de descoberta.',
      credentialsRejected: 'O provedor recusou o ID ou o segredo do cliente.',
      tokenEndpointFailed:
        'O endereço do token do provedor não respondeu como esperado. Verifique a URL do token.',
    },
    problems: {
      duration: '{{label}} deve ser uma duração, por exemplo 30s, 10m ou 1h.',
      trustDeviceDays: '{{label}} deve ser um número inteiro de 0 a 365.',
    },
    errors: {
      readOnly:
        'Este aplicativo não pode alterar a configuração durante a execução.',
      notFound: 'Não há método de acesso chamado {{name}}.',
      nameTaken: 'O nome {{name}} já está em uso. Escolha outro.',
      typeUnknown: 'Nenhum plugin deste aplicativo oferece o tipo {{type}}.',
      singletonExists:
        'Só é permitido um método deste tipo, e {{name}} já existe.',
      notRestorable:
        '{{name}} foi adicionado aqui, então não há definição implantada para restaurar.',
      notDeletable:
        '{{name}} não pode ser excluído porque a implantação o define. Desative-o em vez disso.',
      inUse:
        '{{name}} está em uso: {{labels}}. Escolha outro método lá primeiro.',
      identityChange:
        'Esta alteração pode impedir o acesso de {{total}} contas vinculadas. Confirme para continuar.',
      identityChangeUsedBy:
        'Esta alteração pode impedir a sincronização das fontes que usam este método: {{names}}. Confirme para continuar.',
      identityChangeLinkedAndUsedBy:
        'Esta alteração pode impedir o acesso de {{total}} contas vinculadas e a sincronização das fontes que usam este método: {{names}}. Confirme para continuar.',
      lastSignInMethod:
        'Esta é a última forma de entrar. Ative antes outro método de login.',
      secretRequired:
        'O endereço é de outro servidor, por isso é preciso informar o segredo novamente. Se a implantação define o segredo, altere o endereço nela.',
      testLimited: 'Muitos testes de conexão. Tente novamente em um minuto.',
      testUnsupported: 'Métodos do tipo {{type}} não têm teste de conexão.',
      invalid:
        '{{name}} não pode ser usado com estas configurações: {{message}}',
    },
  },
};

export default ptBR;
