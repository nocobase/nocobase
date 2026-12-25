import auditLabels from '../../locales/pt-BR.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const ptBR: LocaleResource<typeof enUS> = {
  ...auditLabels,
  errors: {
    generic: 'Algo correu mal. Por favor, tente novamente.',
    network:
      'Não foi possível acessar o servidor. Verifique sua conexão e tente novamente.',
    rateLimited: 'Muitas tentativas. Aguarde um momento e tente novamente.',
    INVALID_EMAIL_OR_PASSWORD: 'E-mail ou senha incorretos.',
    INVALID_USERNAME_OR_PASSWORD: 'Nome de usuário ou senha incorretos.',
    INVALID_PASSWORD: 'Senha incorreta.',
    INVALID_EMAIL: 'Insira um endereço de e-mail válido.',
    INVALID_USERNAME:
      'Os nomes de usuário podem conter apenas letras, dígitos, sublinhados e pontos.',
    USERNAME_TOO_SHORT: 'Este nome de usuário é muito curto.',
    USERNAME_TOO_LONG: 'Este nome de usuário é muito longo.',
    USERNAME_IS_ALREADY_TAKEN: 'Este nome de usuário já está em uso.',
    USER_ALREADY_EXISTS: 'Já existe uma conta com este e-mail.',
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
      'Já existe uma conta com este e-mail. Use outro e-mail.',
    PASSWORD_TOO_SHORT: 'Esta senha é muito curta.',
    RESET_PASSWORD_DISABLED:
      'A redefinição de senha de autoatendimento não está habilitada. Entre em contato com um administrador para redefinir sua senha.',
    PASSWORD_TOO_LONG: 'Esta senha é muito longa.',
    EMAIL_NOT_VERIFIED:
      'Verifique seu endereço de e-mail antes de fazer login.',
    INVALID_TOKEN: 'Este link é inválido ou expirou.',
    TOKEN_EXPIRED: 'Este link expirou.',
    ACCOUNT_DISABLED:
      'Esta conta está desativada. Entre em contato com seu administrador.',
    SERVICE_ACCOUNT_NO_LOGIN:
      'Uma conta de serviço não pode fazer login; ele atua apenas por meio de chaves API.',
    invalidOriginWithAddress:
      'Esta origem não é confiável. Defina app.publicOrigin em config.yml como {{origin}}, reinicie o aplicativo e tente novamente.',
    INVALID_ORIGIN:
      'Esta origem não é confiável. Verifique app.publicOrigin em config.yml, reinicie o aplicativo e tente novamente.',
    FAILED_TO_UNLINK_LAST_ACCOUNT:
      'Você não pode desvincular sua única forma de fazer login.',
    INVALID_CSRF_ORIGIN:
      'Este pedido veio de outro site e foi recusado. Atualize a página e tente novamente.',
    SESSION_NOT_FRESH:
      'Por segurança, saia e faça login novamente; depois, tente mais uma vez.',
    ACCOUNT_NOT_FOUND:
      'Esta conta não foi encontrada. Atualize a página e tente novamente.',
    APP_ACCESS_DENIED: 'Sua conta não tem acesso a este aplicativo.',
    SESSION_EXPIRED: 'Sua sessão expirou. Entre novamente e tente outra vez.',
    SOCIAL_ACCOUNT_ALREADY_LINKED:
      'Esta conta externa já está vinculada a outro usuário.',
    LINKED_ACCOUNT_ALREADY_EXISTS: 'Você já vinculou esta conta.',
    CREDENTIAL_ACCOUNT_NOT_FOUND: 'Sua conta não tem senha.',
    INVALID_CODE:
      'Código incorreto. Confira se a hora do celular está certa e informe o código atual.',
    INVALID_BACKUP_CODE:
      'Este código de backup está incorreto ou já foi usado.',
    TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE:
      'Muitos códigos incorretos. Faça login com sua senha novamente.',
    ACCOUNT_TEMPORARILY_LOCKED:
      'Muitos códigos incorretos. A conta está bloqueada temporariamente. Tente novamente em 15 minutos.',
    INVALID_TWO_FACTOR_COOKIE:
      'Passou muito tempo. Faça login com sua senha novamente.',
    TWO_FACTOR_NOT_ENABLED:
      'A autenticação em duas etapas não está configurada para esta conta.',
    TOTP_ALREADY_ENABLED:
      'A autenticação em duas etapas já está configurada. Recarregue a página.',
  },
  settings: {
    title: 'Autenticação',
    navigationDescription:
      'Como as pessoas fazem login, se cadastram, recuperam senhas e permanecem conectadas.',
    description:
      'Como as pessoas fazem login, se cadastram, recuperam senhas e permanecem conectadas.',
    loadFailed: 'Não foi possível carregar as configurações de autenticação.',
    retry: 'Tentar novamente',
    yes: 'Sim',
    no: 'Não',
    source: {
      env: 'Variável de ambiente',
      file: 'config.yml',
      code: 'Código',
      default: 'Padrão',
      store: 'Salvo aqui',
    },
    columns: {
      source: 'Origem',
    },
    duration: {
      days_one: '{{count}} dia',
      days_many: '{{count}} de dias',
      days_other: '{{count}} dias',
      hours_one: '{{count}} hora',
      hours_many: '{{count}} de horas',
      hours_other: '{{count}} horas',
      minutes_one: '{{count}} minuto',
      minutes_many: '{{count}} de minutos',
      minutes_other: '{{count}} minutos',
      seconds_one: '{{count}} segundo',
      seconds_many: '{{count}} de segundos',
      seconds_other: '{{count}} segundos',
    },
    tabs: {
      authenticators: 'Métodos de login',
      session: 'Sessões e segurança',
    },
    status: {
      enabled: 'Ativado',
      incomplete: 'Incompleto',
      disabled: 'Desativado',
      error: 'Fora de uso',
      notConfigured: 'Não configurado',
    },
    methods: {
      missingSettings: 'Falta {{settings}} em {{provider}}',
      migration: 'Migração de banco de dados',
      password: {
        title: 'Senha',
        descriptionEmail: 'E-mail e senha',
        description: 'E-mail ou nome de usuário e senha',
      },
      device: {
        title: 'Login pela linha de comando',
        description:
          'Aprove no navegador o login de uma ferramenta de linha de comando (/device)',
      },
      apiKey: {
        title: 'Chaves de API',
        description: 'Programas chamam a API sem passar pela página de login',
      },
      sso: {
        title: 'Login único (OIDC)',
        description:
          'Feishu, DingTalk, WeCom, Okta, Microsoft Entra ID e outros',
      },
      social: {
        title: 'Contas sociais',
        description: 'Google, GitHub, Microsoft e outros',
      },
      twoFactor: {
        title: 'Autenticação em duas etapas',
        description: 'Informe um código de uso único após a senha',
      },
      passkey: {
        title: 'Passkeys',
        description:
          'Faça login com impressão digital, rosto ou chave de segurança',
      },
    },
    registration: {
      title: 'Autocadastro',
      selfSignUp: 'As pessoas podem se cadastrar sozinhas',
      allowed: 'Permitido',
      notAllowed: 'Não permitido',
      autoSignIn: 'Login logo após o cadastro',
      requireEmailVerification: 'Verificação de e-mail',
      required: 'Obrigatória',
      notRequired: 'Não obrigatória',
      invite: 'Convites',
      inviteAction: 'Convidar em Usuários',
      inviteLabel: 'Links de convite',
      inviteValue: 'Enviados em Usuários',
      inviteEmail: 'E-mails de convite',
    },
    password: {
      username: 'Nome de usuário',
      usernameValue:
        '{{min}}–{{max}} letras, dígitos, sublinhados ou pontos, sem diferenciar maiúsculas de minúsculas',
      minLength: 'Comprimento mínimo',
      maxLength: 'Comprimento máximo',
      characters: 'caracteres',
    },
    reset: {
      enabled: 'Recuperar por e-mail',
      senderMailer: 'Usa o mailer {{name}}',
      senderInline: 'Usa auth.email ({{provider}})',
      sender_legacyChannel: 'Usa um canal de notificação legado',
      sender_custom: 'O callback próprio do aplicativo',
      sender_none: 'Nenhum remetente de e-mail está configurado',
      publicOrigin: 'Endereço público do aplicativo',
      publicOriginMissing:
        'Não definido, então os links de redefinição não podem ser montados',
      customLabel: 'E-mails de redefinição',
      mailer: 'Serviço de envio',
      mailerDefault: 'Serviço de envio padrão ({{name}})',
      mailerDefaultNone: 'Serviço de envio padrão',
      addMailChannel: 'Adicionar um canal de e-mail em Notificações',
    },
    session: {
      title: 'Sessões',
      expiresIn: 'Permanecer conectado por',
      updateAge: 'Intervalo de renovação',
      updateAgeValue: 'No máximo uma vez a cada {{duration}}',
      storage: 'Armazenadas em',
      storage_database: 'Banco de dados',
      storage_cache: 'Somente cache',
      cookieCache: 'Cache de cookie',
      cookie: 'Cookie',
      httpsOnly: 'Somente HTTPS',
      httpAndHttps: 'HTTP e HTTPS',
    },
    security: {
      title: 'Chaves e cookies',
      signingKeys: 'Chaves de assinatura',
      keys_authSecret: 'Um único auth.secret, sem versões',
      keys_authSecrets_one:
        'Definidas em auth.secrets, atual v{{version}}, {{count}} versão anterior mantida',
      keys_authSecrets_many:
        'Definidas em auth.secrets, atual v{{version}}, {{count}} de versões anteriores mantidas',
      keys_authSecrets_other:
        'Definidas em auth.secrets, atual v{{version}}, {{count}} versões anteriores mantidas',
      keys_secretsKeys_one:
        'Derivadas de secrets.keys, atual v{{version}}, {{count}} versão anterior mantida',
      keys_secretsKeys_many:
        'Derivadas de secrets.keys, atual v{{version}}, {{count}} de versões anteriores mantidas',
      keys_secretsKeys_other:
        'Derivadas de secrets.keys, atual v{{version}}, {{count}} versões anteriores mantidas',
      oauthTokens: 'Tokens de terceiros',
      encrypted: 'Armazenados criptografados',
      notEncrypted: 'Armazenados sem criptografia',
      rateLimit: 'Limite de taxa de login',
      rateLimitEnabled: 'Limitar solicitações',
      rateLimitWindow: 'Janela de tempo',
      rateLimitMax: 'Solicitações por janela',
      requests: 'solicitações',
    },
    blocked: {
      title: 'Contas que não podem fazer login',
      disabled: 'Usuários desativados',
      service: 'Contas de serviço',
      none: 'Nenhuma',
      count_one: '{{count}} conta',
      count_many: '{{count}} contas',
      count_other: '{{count}} contas',
    },
    off: 'Desativado',
    form: {
      unsaved: 'Alterações não salvas',
      discard: 'Descartar alterações',
      save: 'Salvar',
      saved: 'Configurações salvas',
      savedNow: 'Novos acessos e solicitações já as usam.',
      shadowed:
        'Ainda não está em uso: a variável de ambiente {{name}} ainda a define.',
      overridden: 'Ainda não está em uso: a implantação ainda a define.',
      discardTitle: 'Descartar alterações não salvas?',
      discardDescription:
        'Suas alterações não foram salvas. Se continuar, elas serão perdidas.',
      keepEditing: 'Continuar editando',
      readOnlyFrom: 'Não pode ser alterado aqui, definido por',
      unit: 'Unidade',
      units: {
        seconds: 'segundos',
        minutes: 'minutos',
        hours: 'horas',
        days: 'dias',
      },
      viewOnly:
        'Você pode ver estas configurações, mas não alterá-las: é preciso a permissão Configurar de Autenticação.',
      storeDisabled:
        'Estas configurações não podem ser salvas aqui porque o aplicativo não tem armazenamento de configuração. Altere-as no config.yml e reinicie.',
      noStore:
        'Estas configurações não podem ser alteradas com o aplicativo em execução. Altere-as no config.yml e reinicie.',
      errors: {
        range: 'Informe um número inteiro de {{min}} a {{max}}.',
        durationRange: 'Informe uma duração de {{min}} a {{max}}.',
        minAboveMax: 'O comprimento mínimo não pode ser maior que o máximo.',
        updateAgeAboveExpiry: 'Não pode ser maior que a duração da sessão.',
        noVerificationSender:
          'Ainda não há um serviço de envio que possa enviar e-mails de verificação. Adicione primeiro um canal de e-mail.',
        noResetSender:
          'Ainda não há um serviço de envio que possa enviar e-mails de redefinição. Adicione primeiro um canal de e-mail.',
        invalid: 'Este valor não foi aceito.',
        conflict:
          'Outra pessoa alterou estas configurações antes. Os valores dela foram carregados e suas alterações mantidas; confira e salve de novo.',
        readOnly: 'Estas configurações não podem ser salvas aqui.',
        locked:
          'Uma configuração que você alterou é fixada pela implantação e não pode ser alterada aqui.',
        forbidden: 'Você não tem permissão para alterar estas configurações.',
        failed: 'Não foi possível salvar as configurações. Tente novamente.',
        partial: 'Apenas parte das alterações foi salva.',
      },
    },
  },
  guide: {
    handOver: 'Passar para um agente',
    promptHint:
      'Preenchido com a configuração deste aplicativo; edite antes de copiar, se necessário.',
    publicOriginMissing:
      'app.publicOrigin não está definido, então o prompt usa o endereço que você está acessando ({{origin}}). Confirme que é o endereço público.',
    notes: 'Observações',
    after: 'Após a implantação',
    passkey: {
      title: 'Ativar passkeys',
      description:
        'Depois de ativadas, as pessoas adicionam uma passkey (impressão digital, rosto ou chave de segurança) em Conta e segurança, e a página de login oferece “Entrar com uma passkey”. Exige uma alteração de código, uma migração do banco de dados e uma reimplantação: passe o prompt abaixo ao seu agente de desenvolvimento (Claude Code, Codex e similares, no repositório do aplicativo). Esta página não salva nada.',
      note1:
        'As passkeys só funcionam por HTTPS (exceto em localhost); caso contrário, o navegador as recusa.',
      note2:
        'Mudar o domínio após a implantação invalida todas as passkeys já adicionadas.',
      after:
        'A página de login oferece “Entrar com uma passkey”, e Conta e segurança mostra uma seção de Passkeys.',
    },
  },
  prompt: {
    title: 'Prompt',
    copy: 'Copiar prompt',
    label: 'Prompt para o seu agente de desenvolvimento',
    followSignIn:
      'Siga a referência “Adding sign-in methods” da Skill nocobase-app-plugin-authentication:',
    followPlugin:
      'Siga a referência “Enabling an official Better Auth plugin” da Skill nocobase-app-plugin-authentication:',
    discoveryUnknown:
      '(a URL de descoberta OIDC que {{name}} publica, terminando em /.well-known/openid-configuration)',
    sso: {
      intro:
        'Ative o login único com {{name}} neste aplicativo NocoBase (auth.authenticators, type: oidc).',
      add: 'Em server/config/auth.ts, adicione a authenticators {{id}} com type: oidc e discoveryUrl {{discovery}}, mantendo as entradas que já estão lá.',
    },
    application: 'O aplicativo é {{appName}}, acessado em {{origin}}.',
    oauth: {
      intro:
        'Ative o login com {{name}} neste aplicativo NocoBase. type: social não inclui {{name}}, então conecte-o em auth.authenticators com type: oidc, que também aceita os endpoints de um provedor OAuth 2.0.',
      add: 'Em server/config/auth.ts, adicione a authenticators {{id}} com type: oidc, mantendo as entradas que já estão lá. Se {{name}} publica descoberta OIDC, defina o discoveryUrl. Caso contrário, defina authorizationUrl, tokenUrl e userInfoUrl a partir da documentação de {{name}}; as informações do usuário precisam então retornar o id da conta como sub ou id, e um e-mail. Se {{name}} funciona de outra forma, registre um tipo de autenticador para ele como descreve “Provide a type from the application” na referência authenticators da Skill.',
    },
    social: {
      intro:
        'Ative o login com {{name}} neste aplicativo NocoBase (auth.authenticators, type: social).',
      add: 'Em server/config/auth.ts, adicione a authenticators {{id}} com type: social e provider: {{id}}, mantendo as entradas que já estão lá.',
    },
    custom: {
      intro:
        'Ative o login único com {{name}} neste aplicativo NocoBase. O login do {{name}} não segue o padrão OIDC, então type: oidc não consegue conectá-lo: registre um tipo de autenticador para ele e configure-o em auth.authenticators.',
      add: 'Como descreve “Provide a type from the application” na referência authenticators da Skill, registre o tipo {{type}} por meio de authenticatorTypesToken em server/providers/{{id}}-sign-in.ts e adicione esse provider a server/providers/index.ts. Depois adicione {{id}} com esse tipo a authenticators em server/config/auth.ts, mantendo as entradas que já estão lá.',
      feishu:
        'O ID do cliente é o App ID do aplicativo Feishu e o segredo do cliente, o App Secret; as contas são identificadas por union_id. Para receber o e-mail, ative a permissão contact:user.email:readonly no aplicativo Feishu e solicite-a em scopes.',
      dingtalk:
        'O ID e o segredo do cliente são os do aplicativo DingTalk, que precisa da permissão Contact.User.Read; as contas são identificadas por unionId. Para admitir apenas a sua organização, solicite os escopos openid e corpid e recuse tokens com outro corpId.',
      wecom:
        'O ID do cliente é o CorpID da empresa, o segredo do cliente é o Secret do aplicativo e agentId é o AgentId dele; as contas são identificadas por userid. No console de administração do WeCom, defina o domínio de {{origin}} como domínio de retorno do aplicativo para o login web e adicione o IP de saída do servidor aos IPs confiáveis.',
    },
    credentials:
      'Mapeie clientId e clientSecret em env a partir das variáveis de ambiente {{prefix}}_CLIENT_ID e {{prefix}}_CLIENT_SECRET; nunca os escreva no código.',
    firstSignIn: {
      create:
        'Primeiro login: crie uma conta automaticamente, com os mesmos papéis do autocadastro (signUp: create).',
      existing:
        'Primeiro login: somente contas existentes (signUp: existing). As pessoas são convidadas primeiro em Usuários e vinculam {{name}} em Conta e segurança antes de entrar com ele.',
    },
    matching:
      'authenticators associa as contas pela identidade do provedor e nunca as mescla a um usuário existente pelo e-mail, então deixe account.accountLinking como está.',
    callback:
      'A URL de retorno é {{callback}}. Garanta que app.publicOrigin seja {{origin}}.',
    checkProvider:
      'Verifique se a página de login mostra “Entrar com {{name}}” e se Conta e segurança consegue vincular e desvincular {{name}}. Ambas o exibem por conta própria, então client/plugins.ts não muda; somente uma página de login que ainda não chama useAuthenticatorSignInButtons() precisa adicioná-lo.',
    testsProvider:
      'Adicione um teste do fluxo de login e execute lint, typecheck, test e build. Nenhuma migração do banco de dados é necessária.',
    configIntro: 'Configuração para começar:',
    config: {
      merge:
        'mescle ao defineAuthConfig() existente e mantenha as entradas que já estão lá',
      discovery: 'A. O provedor publica o discovery OIDC.',
      endpoints:
        'B. OAuth 2.0 simples: use esta entrada no lugar. As informações do usuário precisam retornar sub ou id, e email.',
      placeholderEmail:
        'O Better Auth exige um endereço de e-mail; os que terminam em .invalid nunca recebem mensagens.',
      authCode:
        'O DingTalk devolve o código como authCode; o Better Auth lê code.',
      corpToken:
        'Nunca retorne o token de acesso da empresa: o Better Auth o armazenaria como se fosse desta pessoa.',
    },
    doneProvider:
      'Quando terminar, diga-me quais arquivos você alterou e quais variáveis de ambiente a implantação deve definir.',
    passkey: {
      intro:
        'Ative as passkeys neste aplicativo NocoBase (o plugin oficial do Better Auth passkey, do pacote @better-auth/passkey).',
      add: "Instale @better-auth/passkey na mesma versão do better-auth. Em server/config/auth.ts, adicione passkey de @better-auth/passkey aos plugins com rpName {{appName}}, lendo rpID (o nome do host) e origin de app.publicOrigin em vez de fixá-los no código; o endereço público é {{origin}}, então defina app.publicOrigin com ele. Passe schema: { passkey: { fields: { credentialID: 'credentialId' } } }, porque nomes de coluna em snake_case não conseguem reproduzir credentialID. Em client/config/auth.ts, adicione passkeyClient de @better-auth/passkey/client, mantendo os plugins que já estão lá.",
      migration:
        'Adicione uma migração em database/main/migrations/ que siga o esquema passkey da versão instalada (a Skill traz o da 1.7.21), armazenando credentialID como credentialId: crie a tabela passkey, com um down. Não execute o migrate nem a geração de esquema do próprio better-auth.',
      account:
        'Adicione uma seção de Passkeys a Conta e segurança (estenda a página ou substitua-a com authentication({ accountSecurityComponentLoader })) em que as pessoas adicionem, renomeiem e excluam suas passkeys.',
      signIn:
        'Adicione “Entrar com uma passkey” à página de login (signIn.passkey).',
      tests:
        'Confirme que Conta e segurança mostra a seção de Passkeys e que a página de login mostra o botão de passkey. Adicione um teste de migração e execute lint, typecheck, test e build.',
    },
    doneMethod:
      'Quando terminar, diga-me quais arquivos você alterou e o que observar ao implantar.',
  },
  sso: {
    breadcrumb: 'Ativar login único ou login social',
    title: 'Ativar login único (OIDC)',
    socialTitle: 'Ativar login social',
    description:
      'Crie um aplicativo no provedor de identidade e passe o prompt abaixo ao seu agente de desenvolvimento (Claude Code, Codex e similares, no repositório do aplicativo). O segredo do cliente fica nas variáveis de ambiente da implantação e nunca é digitado aqui. Esta página não salva nada.',
    provider: 'Provedor de identidade',
    presets: { feishu: 'Feishu', dingtalk: 'DingTalk', wecom: 'WeCom' },
    other: 'Outro',
    id: 'Identificador',
    idLocked:
      'O id de {{name}}, que faz parte da URL de retorno. Para outro provedor, escolha Outro.',
    idHint:
      'Faz parte da URL de retorno. Não o altere após a implantação, ou as contas vinculadas deixam de funcionar.',
    createApp: '1. Crie o aplicativo em {{name}}',
    copy: 'Copiar',
    copied: 'Copiado',
    callbackHint:
      'Informe esta URL de retorno como URL de redirecionamento no console de desenvolvedor de {{name}} e anote o ID do cliente e o segredo do cliente.',
    publicOriginMissing:
      'app.publicOrigin não está definido, então a URL de retorno usa o endereço que você está acessando. Confirme que é o endereço público.',
    firstSignIn: '2. Primeiro login',
    create: 'Criar uma conta automaticamente',
    createHint:
      'O primeiro login com {{name}} cria um novo usuário, com os mesmos papéis do autocadastro.',
    existing: 'Somente contas existentes',
    existingHint:
      'Convide as pessoas primeiro em Usuários; elas vinculam {{name}} em Conta e segurança antes de entrar com ele.',
    handOver: '3. Passar para um agente',
    promptHint:
      'Atualiza com as escolhas acima; edite antes de copiar, se necessário.',
    deploy: '4. Implantar',
    deployDescription:
      'Defina {{prefix}}_CLIENT_ID e {{prefix}}_CLIENT_SECRET na implantação e reimplante. Em Métodos de login, a linha mostra Ativado, e a página de login mostra “Entrar com {{name}}”.',
    back: 'Voltar',
  },
  authenticatorUi: {
    listFailed: 'Não foi possível carregar os métodos.',
    loadFailed: 'Não foi possível carregar esta parte da página.',
    copy: 'Copiar {{name}}',
    copied: 'Copiado',
    copyFailed:
      'Não foi possível copiar. Selecione o texto e copie manualmente.',
    columns: {
      name: 'Nome',
      type: 'Tipo',
      config: 'Configurado em {{path}}',
    },
    signIn: {
      failed: 'Não foi possível entrar. Tente novamente.',
      notLinked:
        'Esta conta ainda não está vinculada a um usuário. Entre de outra forma e vincule-a em Conta e segurança.',
      signUpDisabled:
        'Nenhum usuário corresponde a esta conta. Peça acesso a um administrador.',
      cancelled: 'O acesso foi cancelado.',
    },
    form: {
      addTitle: 'Adicionar um método',
      addDescription: 'Passa a ser usado assim que é salvo, sem reiniciar.',
      nameHint:
        'Letras minúsculas, dígitos e hifens, começando com uma letra. Não pode ser alterado depois.',
      callbackUrl: 'URL de retorno',
      callbackHint: 'Registre este endereço no provedor de identidade.',
      locked: 'Definido pela implantação, por isso não pode ser alterado aqui.',
      onePerLine: 'Digite um por linha.',
      choose: 'Escolher',
      keepSecret: 'Salvo. Deixe vazio para manter.',
      test: 'Testar conexão',
      testPassed: 'A conexão funciona.',
      testFailed: 'Não foi possível testar a conexão. Tente novamente.',
      saved: '{{name}} foi salvo',
      saveFailed: 'Não foi possível salvar o método. Tente novamente.',
      errors: {
        required: 'Preencha este campo.',
        name: 'Use até 32 letras minúsculas, dígitos e hifens, começando com uma letra.',
        nameTaken: 'Este nome já está em uso.',
      },
      added: '{{name}}: adicionado',
      create: 'Adicionar e ativar',
      advanced: 'Configurações avançadas',
    },
    restore: {
      title: 'Restaurar {{name}}?',
      description:
        'As configurações salvas aqui são removidas, e as da implantação voltam a ser usadas.',
      action: 'Restaurar as configurações da implantação',
      done: '{{name}} foi restaurado',
    },
    identityChange: {
      title: 'Mudar a forma de reconhecer as contas?',
      description:
        'Contas vinculadas a {{name}}: {{total}}. Após esta mudança, o provedor pode identificar essas pessoas de outra forma, e talvez elas não consigam mais entrar.',
      action: 'Mudar mesmo assim',
    },
    actionsFor: 'Ações de {{name}}',
    use: 'Usar {{name}}',
    turnOn: 'Ativar',
    turnOff: 'Desativar',
    turnedOn: '{{name}}: ativado',
    turnedOff: '{{name}}: desativado',
    toggleFailed: 'Não foi possível alterar {{name}}. Tente novamente.',
    linkedAccounts: 'Contas vinculadas',
    usedByLabel: 'Usado por',
    usedBy: 'Usado por {{names}}',
    inCode:
      'O código da aplicação configura isto em {{path}}; aqui é apenas exibido.',
    notOnPage: 'Está ativado, mas a sua página de login não o mostra.',
    openSettings: 'Abrir configurações',
    password: {
      title: 'E-mail e senha',
      rules: 'Login e senha',
      registration: 'Cadastro e convites',
      recovery: 'Recuperação de senha',
      off: 'Ninguém pode entrar, se cadastrar ou recuperar a conta com senha. As senhas, os nomes de usuário e estas configurações são mantidos.',
      username: 'Login com nome de usuário',
      usernameHint:
        'Quando desativado, só é possível entrar com e-mail e senha.',
    },
    commandLine: {
      bearer: 'Acesso com token Bearer',
      bearerHint:
        'As ferramentas de linha de comando chamam a API com este token após o login.',
    },
    apiKeys: {
      description:
        'As chaves são criadas e revogadas na página de chaves de API. Enquanto estiver desativado, as chaves existentes são mantidas, mas não aceitas.',
      manage: 'Gerenciar chaves de API',
    },
    twoFactor: {
      description:
        'Pede um código de uso único após a senha. Ninguém é obrigado a usá-la: cada pessoa a configura em Conta e segurança.',
    },
    activation: {
      title: 'Ativar {{name}}',
      hint: 'Entregue esta linha ao seu agente de desenvolvimento. Depois de reimplantar a aplicação, este tipo poderá ser adicionado aqui.',
    },
    remove: {
      title: 'Excluir {{name}}?',
      description:
        'A partir de agora ninguém poderá entrar com ele, e suas configurações serão excluídas.',
      linked:
        'A partir de agora ninguém poderá entrar com ele, e suas configurações serão excluídas. Contas vinculadas: {{total}}.',
      action: 'Excluir',
      done: '{{name}}: excluído',
      failed: 'Não foi possível excluir {{name}}. Tente novamente.',
    },
  },
  twoFactorSignIn: {
    title: 'Autenticação em duas etapas',
    description:
      'Informe o código de seis dígitos do seu aplicativo autenticador.',
    code: 'Código de verificação',
    backupDescription:
      'Informe um dos códigos de backup que você salvou. Cada um funciona uma única vez.',
    backupCode: 'Código de backup',
    trust: 'Confiar neste dispositivo por {{duration}}',
    submit: 'Verificar',
    useBackup: 'Usar um código de backup',
    useApp: 'Usar o aplicativo autenticador',
    back: 'Voltar ao login',
  },
  account: {
    title: 'Conta e segurança',
    navigationDescription: 'Seus dados de login, senha e dispositivos.',
    description:
      'Seus dados de login, sua senha e os dispositivos em que você está conectado. As alterações aqui afetam apenas você.',
    cancel: 'Cancelar',
    save: 'Salvar',
    failed: 'Algo deu errado. Tente novamente.',
    loadFailed: 'Não foi possível carregar suas contas de login.',
    profile: {
      title: 'Perfil',
      name: 'Nome de exibição',
      change: 'Alterar nome de exibição',
      changed: 'Nome de exibição alterado',
    },
    signIn: {
      title: 'Dados de login',
      username: 'Nome de usuário',
      email: 'E-mail',
      contactAdmin:
        'Peça a um administrador para alterar seu nome de usuário ou e-mail.',
    },
    password: {
      title: 'Senha',
      changedAt: 'Alterada pela última vez em {{date}}',
      change: 'Alterar senha',
      none: 'Você faz login sem senha, por meio de uma conta vinculada.',
      mismatch: 'As novas senhas não coincidem.',
      changed: 'Senha alterada',
      current: 'Senha atual',
      new: 'Nova senha',
      confirm: 'Confirmar nova senha',
      revokeOthers: 'Sair dos outros dispositivos',
      revokeOthersCount_one: 'Sair dos outros dispositivos ({{count}})',
      revokeOthersCount_many: 'Sair dos outros dispositivos ({{count}})',
      revokeOthersCount_other: 'Sair dos outros dispositivos ({{count}})',
    },
    twoFactor: {
      title: 'Autenticação em duas etapas',
      descriptionOn:
        'No login, após a senha, é pedido um código do seu aplicativo autenticador.',
      descriptionOff:
        'No login, após a senha, é pedido um código de um aplicativo autenticador, então ninguém consegue entrar só com a sua senha.',
      noPassword:
        'Sua conta não tem senha, portanto não precisa de uma segunda etapa.',
      setUp: 'Configurar',
      newCodes: 'Novos códigos de backup',
      turnOff: 'Desativar',
      setUpTitle: 'Configurar a autenticação em duas etapas',
      setUpDescription:
        'Você precisa de um aplicativo autenticador no celular, como Google Authenticator, Microsoft Authenticator ou 1Password. Informe sua senha para começar.',
      continue: 'Continuar',
      scan: 'Escaneie o QR code com o aplicativo autenticador e informe o código exibido.',
      qrCode: 'QR code para o aplicativo autenticador',
      keyHint: 'Não consegue escanear? Informe esta chave no aplicativo:',
      key: 'Chave de configuração',
      code: 'Código de seis dígitos',
      verify: 'Verificar e ativar',
      codesTitle: 'Salve seus códigos de backup',
      codesDescription:
        'Sem o celular, cada código permite fazer login uma vez. Eles só são exibidos agora, então guarde-os em um lugar seguro.',
      copyCodes: 'Copiar códigos',
      done: 'Já salvei os códigos',
      newCodesTitle: 'Criar novos códigos de backup?',
      newCodesDescription:
        'Seus códigos de backup atuais deixarão de funcionar. Informe sua senha para continuar.',
      createCodes: 'Criar novos códigos',
      turnOffTitle: 'Desativar a autenticação em duas etapas?',
      turnOffDescription:
        'O login pedirá apenas a senha e seus códigos de backup deixarão de funcionar. Informe sua senha para continuar.',
      turnedOn: 'A autenticação em duas etapas está ativada',
      turnedOff: 'A autenticação em duas etapas está desativada',
    },
    devices: {
      title: 'Dispositivos conectados',
      count_one: '{{count}} dispositivo',
      count_many: '{{count}} de dispositivos',
      count_other: '{{count}} dispositivos',
      signOutOthers: 'Sair de todos os outros dispositivos',
      signedOutOthers: 'Você saiu de todos os outros dispositivos',
      signOutOthersTitle: 'Sair de todos os outros dispositivos?',
      signOutOthersDescription_one:
        'O outro dispositivo ({{count}}) precisará fazer login novamente. Este dispositivo continua conectado.',
      signOutOthersDescription_many:
        'Os outros {{count}} de dispositivos precisarão fazer login novamente. Este dispositivo continua conectado.',
      signOutOthersDescription_other:
        'Os outros {{count}} dispositivos precisarão fazer login novamente. Este dispositivo continua conectado.',
      loadFailed: 'Não foi possível carregar seus dispositivos.',
      commandLine: '{{client}} · linha de comando',
      unknown: 'Dispositivo desconhecido',
      noAddress: 'Endereço desconhecido',
      current: 'Este dispositivo',
      lastUsed: 'Último uso em {{date}}',
      signOut: 'Sair',
      signedOut: 'Dispositivo desconectado',
      note: 'As ferramentas de linha de comando aprovadas por /device também aparecem aqui; desconectar uma revoga o login dela. As chaves de API não são listadas aqui.',
    },
    linked: {
      title: 'Contas vinculadas',
      description:
        'Contas de login único e sociais com as quais você pode entrar',
      linkedAs: 'Vinculada · {{id}}',
      notLinked: 'Não vinculada',
      link: 'Vincular',
      unlink: 'Desvincular',
      unlinked: 'Conta desvinculada',
      unlinkTitle: 'Desvincular {{name}}?',
      unlinkDescription:
        'Você não poderá mais entrar com {{name}} até vinculá-la novamente.',
      loadFailed: 'Não foi possível carregar suas contas vinculadas.',
      lastMethod: 'Você não pode desvincular sua única forma de fazer login.',
    },
  },
};

export default ptBR;
