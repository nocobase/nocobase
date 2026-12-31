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
    verificationEmailSent:
      'Verifique seu e-mail antes de entrar. Um e-mail de verificação foi enviado; confira sua caixa de entrada.',
    verificationEmailResent:
      'O e-mail de verificação foi enviado novamente. Confira sua caixa de entrada.',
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
  accountMail: {
    category: 'Contas',
    reset: 'Redefinição de senha',
    verify: 'Verificação de e-mail',
    request: 'Um usuário solicita a redefinição de senha.',
    signup: 'Um usuário se cadastra ou solicita um link de verificação.',
    recipient: 'E-mail da conta',
    rule: 'Envio direto quando o serviço integrado está ativo.',
    language: 'Idioma da solicitação ou inglês se não houver tradução.',
    app: 'Nome do aplicativo',
    url: 'Link de uso único',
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
      verificationLink:
        'Este link de verificação é inválido ou expirou. Entre com sua senha para receber um novo.',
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
    identityChange: {
      title: 'Mudar a forma de reconhecer as contas?',
      description:
        'Contas vinculadas a {{name}}: {{total}}. Após esta mudança, o provedor pode identificar essas pessoas de outra forma, e talvez elas não consigam mais entrar.',
      usedBySync:
        'Este método é usado por: "{{names}}". Após esta mudança, as fontes de sincronização que já gravaram dados não poderão mais sincronizar até que você restaure o valor ou adicione uma fonte com um novo método.',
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
        'Pede um código de uso único após a senha. Ninguém é obrigado a usá-la: cada pessoa a configura em {{link}}.',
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
  placeholders: {
    passkey: {
      title: 'Passkey',
      prompt:
        'Execute pnpm nocobase plugin register auth-passkey para ativar o plugin de passkeys.',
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
