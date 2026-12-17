import auditLabels from '../../locales/es-ES.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  ...auditLabels,
  errors: {
    generic: 'Algo salió mal. Por favor inténtalo de nuevo.',
    network:
      'No se pudo comunicar con el servidor. Comprueba tu conexión y vuelve a intentarlo.',
    rateLimited: 'Demasiados intentos. Espere un momento e inténtelo de nuevo.',
    INVALID_EMAIL_OR_PASSWORD: 'Correo electrónico o contraseña incorrectos.',
    INVALID_USERNAME_OR_PASSWORD: 'Nombre de usuario o contraseña incorrectos.',
    INVALID_PASSWORD: 'Contraseña incorrecta.',
    INVALID_EMAIL: 'Ingrese una dirección de correo electrónico válida.',
    INVALID_USERNAME:
      'Los nombres de usuario pueden contener solo letras, dígitos, guiones bajos y puntos.',
    USERNAME_TOO_SHORT: 'Este nombre de usuario es demasiado corto.',
    USERNAME_TOO_LONG: 'Este nombre de usuario es demasiado largo.',
    USERNAME_IS_ALREADY_TAKEN: 'Este nombre de usuario ya está en uso.',
    USER_ALREADY_EXISTS: 'Ya existe una cuenta con este correo electrónico.',
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
      'Ya existe una cuenta con este correo electrónico. Utilice otro correo electrónico.',
    PASSWORD_TOO_SHORT: 'Esta contraseña es demasiado corta.',
    RESET_PASSWORD_DISABLED:
      'El restablecimiento de contraseña de autoservicio no está habilitado. Póngase en contacto con un administrador para restablecer su contraseña.',
    PASSWORD_TOO_LONG: 'Esta contraseña es demasiado larga.',
    EMAIL_NOT_VERIFIED:
      'Verifique su dirección de correo electrónico antes de iniciar sesión.',
    INVALID_TOKEN: 'Este enlace no es válido o ha caducado.',
    TOKEN_EXPIRED: 'Este enlace ha caducado.',
    ACCOUNT_DISABLED:
      'Esta cuenta está deshabilitada. Póngase en contacto con su administrador.',
    SERVICE_ACCOUNT_NO_LOGIN:
      'Una cuenta de servicio no puede iniciar sesión; actúa únicamente a través de claves API.',
    invalidOriginWithAddress:
      'No se confía en este origen. Configure app.publicOrigin en config.yml en {{origin}}, reinicie la aplicación y vuelva a intentarlo.',
    INVALID_ORIGIN:
      'No se confía en este origen. Verifique app.publicOrigin en config.yml, reinicie la aplicación e inténtelo nuevamente.',
    FAILED_TO_UNLINK_LAST_ACCOUNT:
      'No puedes desvincular tu única forma de iniciar sesión.',
    INVALID_CSRF_ORIGIN:
      'Esta solicitud provino de otro sitio y fue rechazada. Vuelve a cargar la página e inténtalo de nuevo.',
    SESSION_NOT_FRESH:
      'Por tu seguridad, cierra sesión, vuelve a iniciarla e inténtalo de nuevo.',
    ACCOUNT_NOT_FOUND:
      'No se encontró esta cuenta. Vuelve a cargar la página e inténtalo de nuevo.',
    APP_ACCESS_DENIED: 'Tu cuenta no tiene acceso a esta aplicación.',
  },
  settings: {
    title: 'Autenticación',
    navigationDescription:
      'Cómo inician sesión, se registran, recuperan su contraseña y mantienen la sesión las personas.',
    description:
      'Quién puede iniciar sesión y cómo, si las personas pueden registrarse, cómo se recuperan las contraseñas y cuánto dura una sesión. Cambia aquí los ajustes de registro, contraseña y sesión: un cambio guardado se aplica de inmediato a los nuevos inicios de sesión y solicitudes. Los métodos de inicio de sesión se añaden en el código y se listan aquí.',
    loadFailed: 'No se pudo cargar la configuración de autenticación.',
    retry: 'Reintentar',
    yes: 'Sí',
    no: 'No',
    source: {
      env: 'Variable de entorno',
      file: 'config.yml',
      code: 'Código',
      default: 'Predeterminado',
      store: 'Guardado aquí',
    },
    columns: {
      source: 'Origen',
      method: 'Método',
      config: 'Configuración',
      status: 'Estado',
    },
    duration: {
      days_one: '{{count}} día',
      days_many: '{{count}} de días',
      days_other: '{{count}} días',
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
      methods: 'Métodos de inicio de sesión',
      registration: 'Registro',
      password: 'Contraseña y recuperación',
      session: 'Sesiones y seguridad',
    },
    issues: {
      title_one: '{{count}} elemento requiere atención',
      title_many: '{{count}} de elementos requieren atención',
      title_other: '{{count}} elementos requieren atención',
      passwordResetUnavailable:
        'La recuperación de contraseña está desactivada: quien olvide su contraseña debe pedir a un administrador que la restablezca.',
      publicOriginMissing:
        'app.publicOrigin no está definido: no se pueden construir los enlaces de los correos ni las URL de retorno del inicio de sesión de terceros.',
      registrationFeedback:
        'Registrarse con un correo que ya tiene cuenta no ofrece ninguna indicación a la persona. Activa el inicio de sesión tras el registro, la verificación del correo o un aviso de usuario existente.',
      view: 'Ver',
    },
    status: {
      enabled: 'Activado',
      incomplete: 'Incompleto',
      notConfigured: 'Sin configurar',
    },
    methods: {
      details: 'Detalles',
      howToEnable: 'Cómo activarlo',
      addProvider: 'Añadir un proveedor',
      missingSettings: 'A {{provider}} le falta {{settings}}',
      migration: 'Migración de base de datos',
      noteRedeploy:
        'Activar un método de inicio de sesión requiere cambiar el código o la configuración y volver a desplegar; los métodos que necesitan tablas nuevas (autenticación en dos pasos, llaves de acceso) también requieren una migración de la base de datos.',
      noteUsers:
        'Desactiva a un usuario, restablece su contraseña o revoca sus sesiones desde el menú de acciones de su fila en Usuarios.',
      password: {
        title: 'Contraseña',
        descriptionEmail: 'Correo electrónico y contraseña',
        description: 'Correo electrónico o nombre de usuario y contraseña',
      },
      device: {
        title: 'Inicio de sesión por línea de comandos',
        description:
          'Aprueba en el navegador el inicio de sesión de una herramienta de línea de comandos (/device)',
      },
      apiKey: {
        title: 'Claves API',
        description:
          'Los programas llaman a la API sin pasar por la página de inicio de sesión',
      },
      sso: {
        title: 'Inicio de sesión único (OIDC)',
        description: 'Feishu, DingTalk, WeCom, Okta, Microsoft Entra ID y más',
      },
      social: {
        title: 'Cuentas sociales',
        description: 'Google, GitHub, Microsoft y más',
      },
      twoFactor: {
        title: 'Autenticación de dos factores',
        description: 'Introduce un código de un solo uso tras la contraseña',
      },
      passkey: {
        title: 'Claves de acceso',
        description:
          'Inicia sesión con una huella dactilar, el rostro o una llave de seguridad',
      },
    },
    signInPage: {
      title: 'Qué muestra la página de inicio de sesión',
      password: 'Correo electrónico o nombre de usuario y contraseña',
      signUp: '¿No tienes cuenta? Regístrate',
      forgotPassword: 'He olvidado mi contraseña',
      providers: 'Iniciar sesión con {{names}}',
      noProviders: 'Botones de inicio de sesión de terceros',
      noButton: 'configurado, sin botón en la página de inicio de sesión',
      notRendered: 'activado, pero tu página de inicio de sesión no lo muestra',
      hidden: 'no se muestra',
    },
    registration: {
      title: 'Autorregistro',
      selfSignUp: 'Las personas pueden registrarse por sí mismas',
      selfSignUpHint:
        'La página de inicio de sesión muestra «¿No tienes cuenta? Regístrate». Al desactivarlo se oculta la entrada y el servidor rechaza los registros; puede volver a activarse más tarde.',
      allowed: 'Permitido',
      notAllowed: 'No permitido',
      autoSignIn: 'Sesión iniciada justo después de registrarse',
      requireEmailVerification: 'Verificación del correo',
      requireEmailVerificationHint:
        'Las cuentas nuevas confirman su correo antes de poder iniciar sesión.',
      required: 'Obligatoria',
      notRequired: 'No obligatoria',
      invite: 'Invitaciones',
      inviteAction: 'Invitar en Usuarios',
      inviteDescription:
        'Con el autorregistro desactivado, los nuevos miembros se unen mediante un enlace de invitación enviado desde Usuarios.',
      autoSignInHint:
        'Las personas inician sesión justo después de registrarse. Si esto y la verificación del correo están desactivados, registrar un correo que ya tiene cuenta no le indica nada a la persona.',
      requireEmailVerificationNoSender:
        'Las cuentas nuevas confirman su correo antes de poder iniciar sesión. Necesita un remitente de correos de verificación, que la aplicación aún no tiene.',
      inviteLabel: 'Enlaces de invitación',
      inviteValue: 'Se envían desde Usuarios',
    },
    password: {
      title: 'Reglas de contraseña',
      username: 'Nombre de usuario',
      usernameValue:
        '{{min}}–{{max}} letras, dígitos, guiones bajos o puntos, sin distinguir mayúsculas de minúsculas',
      minLength: 'Longitud mínima',
      minLengthHint:
        'Las contraseñas más cortas se rechazan al registrarse, cambiar o restablecer la contraseña.',
      maxLength: 'Longitud máxima',
      maxLengthHint: 'Las contraseñas más largas se rechazan.',
      characters: 'caracteres',
      usernameHint: 'Definido por username() en el código.',
    },
    reset: {
      title: 'Contraseña olvidada (recuperación por correo)',
      off: 'Desactivada',
      custom:
        'La aplicación envía los correos de restablecimiento con su propia función sendResetPassword, que tiene prioridad sobre las comprobaciones siguientes.',
      enabled: 'Recuperar por correo',
      senderMailer: 'Usa el servicio de correo {{name}}',
      senderInline: 'Usa auth.email ({{provider}})',
      sender_legacyChannel: 'Usa un canal de notificaciones heredado',
      sender_custom: 'La función propia de la aplicación',
      sender_none: 'No hay ningún remitente de correo configurado',
      publicOrigin: 'Dirección pública de la aplicación',
      publicOriginMissing:
        'sin definir, por lo que no se pueden construir los enlaces de restablecimiento',
      availableNote:
        'La página de inicio de sesión muestra «He olvidado mi contraseña» y las personas restablecen su contraseña desde el enlace recibido por correo.',
      unavailableNote:
        'La página de inicio de sesión muestra «¿Olvidaste la contraseña?» solo cuando esto está activado, hay un remitente elegido y la dirección pública está definida. Hasta entonces, quien olvide su contraseña pide a un administrador que la restablezca en Usuarios.',
      customLabel: 'Correos de restablecimiento',
      mailer: 'Remitente de los correos de restablecimiento',
      mailerHint:
        'En uso: {{sender}}. Los correos de restablecimiento se limitan por correo y dirección IP.',
      mailerMissing:
        'Aún no hay ningún remitente disponible; primero añade uno a la aplicación.',
      mailerDeployment: 'Según el despliegue',
      mailerDeploymentNamed: 'Según el despliegue ({{name}})',
      mailerDefault: '{{name}} (predeterminado)',
      publicOriginHint:
        'Los enlaces de los correos de restablecimiento se crean a partir de ella. Define app.publicOrigin en el despliegue.',
    },
    session: {
      title: 'Sesiones',
      expiresIn: 'Mantener la sesión iniciada durante',
      expiresInHint:
        'Cuánto dura un inicio de sesión; se amplía automáticamente mientras se usa.',
      updateAge: 'Intervalo de renovación',
      updateAgeValue: 'Como máximo una vez cada {{duration}}',
      storage: 'Almacenadas en',
      storageHint:
        'La base de datos conserva las sesiones tras reiniciar y permite a un administrador revocarlas en Usuarios.',
      storage_database: 'Base de datos',
      storage_cache: 'Solo caché',
      cookieCache: 'Caché de cookies',
      cookieCacheHint:
        'Si está activada, un dispositivo que cerró sesión sigue con la sesión iniciada hasta que caduque su sesión en caché.',
      cookie: 'Cookie',
      httpsOnly: 'Solo HTTPS',
      httpAndHttps: 'HTTP y HTTPS',
      updateAgeHint:
        'Una sesión en uso se amplía como mucho con esta frecuencia. No puede ser mayor que la duración de la sesión.',
      cookieHint:
        'Lo define el despliegue: cambiar los atributos de la cookie cierra la sesión de todos.',
    },
    security: {
      title: 'Claves y cookies',
      signingKeys: 'Claves de firma',
      signingKeysHint:
        'Se gestionan en los secretos de la aplicación y nunca se muestran aquí. Quitar una versión antigua cierra la sesión de todos.',
      keys_authSecret: 'Un único auth.secret, sin versiones',
      keys_authSecrets_one:
        'Definidas en auth.secrets · actual v{{version}}, se conserva {{count}} versión anterior',
      keys_authSecrets_many:
        'Definidas en auth.secrets · actual v{{version}}, se conservan {{count}} de versiones anteriores',
      keys_authSecrets_other:
        'Definidas en auth.secrets · actual v{{version}}, se conservan {{count}} versiones anteriores',
      keys_secretsKeys_one:
        'Derivadas de secrets.keys · actual v{{version}}, se conserva {{count}} versión anterior',
      keys_secretsKeys_many:
        'Derivadas de secrets.keys · actual v{{version}}, se conservan {{count}} de versiones anteriores',
      keys_secretsKeys_other:
        'Derivadas de secrets.keys · actual v{{version}}, se conservan {{count}} versiones anteriores',
      oauthTokens: 'Tokens de terceros',
      encrypted: 'Almacenados cifrados',
      notEncrypted: 'Almacenados sin cifrar',
      rateLimit: 'Límite de frecuencia del inicio de sesión',
      rateLimitHint:
        'Limita con qué frecuencia se aceptan solicitudes de inicio de sesión y otras de autenticación desde una misma dirección.',
      rateLimitEnabled: 'Limitar solicitudes',
      rateLimitWindow: 'Ventana de tiempo',
      rateLimitWindowHint: 'Las solicitudes se cuentan durante este periodo.',
      rateLimitMax: 'Solicitudes por ventana',
      rateLimitMaxHint:
        'Las solicitudes adicionales desde la misma dirección se rechazan hasta que pase la ventana.',
      requests: 'solicitudes',
      oauthTokensHint:
        'Lo define el despliegue: cambiarlo hace ilegibles los tokens ya guardados.',
    },
    blocked: {
      title: 'Cuentas que no pueden iniciar sesión',
      disabled: 'Usuarios desactivados',
      disabledDescription:
        'Al iniciar sesión se indica que la cuenta está desactivada; se cierra la sesión en sus dispositivos y se cierran sus conexiones en tiempo real.',
      service: 'Cuentas de servicio',
      serviceDescription:
        'Las identidades detrás de las claves API del sistema; solo llaman a la API con claves y no pueden iniciar sesión con contraseña ni con inicio de sesión único.',
      cannotSignIn: 'No puede iniciar sesión',
    },
    off: 'Desactivado',
    form: {
      unsaved: 'Cambios sin guardar',
      discard: 'Descartar cambios',
      save: 'Guardar',
      saved: 'Ajustes guardados',
      savedNow: 'Los nuevos inicios de sesión y solicitudes ya los usan.',
      shadowed:
        'Aún no se usa: la variable de entorno {{name}} todavía lo define.',
      overridden: 'Aún no se usa: el despliegue todavía lo define.',
      discardTitle: '¿Descartar los cambios sin guardar?',
      discardDescription:
        'Tus cambios no se han guardado. Si continúas, se perderán.',
      keepEditing: 'Seguir editando',
      readOnlyFrom: 'No se puede cambiar aquí · definido por',
      unit: 'Unidad',
      units: {
        seconds: 'segundos',
        minutes: 'minutos',
        hours: 'horas',
        days: 'días',
      },
      viewOnly:
        'Puedes ver estos ajustes, pero no cambiarlos: hace falta el permiso Configurar de Autenticación.',
      storeDisabled:
        'Estos ajustes no se pueden guardar aquí porque la aplicación no tiene almacén de configuración. Cámbialos en config.yml y reinicia.',
      noStore:
        'Estos ajustes no se pueden cambiar mientras la aplicación está en marcha. Cámbialos en config.yml y reinicia.',
      errors: {
        range: 'Introduce un número entero entre {{min}} y {{max}}.',
        durationRange: 'Introduce una duración entre {{min}} y {{max}}.',
        minAboveMax: 'La longitud mínima no puede ser mayor que la máxima.',
        updateAgeAboveExpiry:
          'No puede ser mayor que la duración de la sesión.',
        noVerificationSender:
          'La aplicación aún no puede enviar correos de verificación. Añade un remitente de verificación en el código (emailVerification.sendVerificationEmail) antes de activarlo.',
        invalid: 'Este valor no se aceptó.',
        conflict:
          'Otra persona cambió estos ajustes antes. Se cargaron sus valores y se conservan tus cambios; revísalos y guarda de nuevo.',
        readOnly: 'Estos ajustes no se pueden guardar aquí.',
        locked:
          'Un ajuste que cambiaste está fijado por el despliegue y no se puede cambiar aquí.',
        forbidden: 'No tienes permiso para cambiar estos ajustes.',
        failed: 'No se pudieron guardar los ajustes. Inténtalo de nuevo.',
      },
    },
  },
  guide: {
    handOver: 'Pasar a un agente',
    promptHint:
      'Rellenado con la configuración de esta aplicación; edítalo antes de copiarlo si hace falta.',
    publicOriginMissing:
      'app.publicOrigin no está definido, así que el prompt usa la dirección que estás visitando ({{origin}}). Confirma que es la dirección pública.',
    notes: 'Notas',
    after: 'Tras el despliegue',
    twoFactor: {
      title: 'Activar la autenticación de dos factores',
      description:
        'Una vez activada, las personas configuran una aplicación de autenticación en Cuenta y seguridad y, tras la contraseña, introducen un código de 6 dígitos. Requiere un cambio de código, una migración de la base de datos y un nuevo despliegue: entrega el prompt siguiente a tu agente de desarrollo (Claude Code, Codex y similares, en el repositorio de la aplicación). Esta página no guarda nada.',
      note1:
        'Nadie está obligado a usarla: cada persona la configura por sí misma en Cuenta y seguridad.',
      after:
        'En Métodos de inicio de sesión la fila muestra Activado, y Cuenta y seguridad muestra una sección de Autenticación de dos factores.',
    },
    passkey: {
      title: 'Activar las claves de acceso',
      description:
        'Una vez activadas, las personas añaden una clave de acceso (huella dactilar, rostro o llave de seguridad) en Cuenta y seguridad, y la página de inicio de sesión ofrece «Iniciar sesión con una clave de acceso». Requiere un cambio de código, una migración de la base de datos y un nuevo despliegue: entrega el prompt siguiente a tu agente de desarrollo (Claude Code, Codex y similares, en el repositorio de la aplicación). Esta página no guarda nada.',
      note1:
        'Las claves de acceso solo funcionan con HTTPS (salvo en localhost); de lo contrario, el navegador las rechaza.',
      note2:
        'Cambiar el dominio después del despliegue invalida todas las claves de acceso ya añadidas.',
      after:
        'En Métodos de inicio de sesión la fila muestra Activado, la página de inicio de sesión ofrece «Iniciar sesión con una clave de acceso» y Cuenta y seguridad muestra una sección de Claves de acceso.',
    },
  },
  prompt: {
    title: 'Prompt',
    copy: 'Copiar prompt',
    label: 'Prompt para tu agente de desarrollo',
    followSignIn:
      'Sigue la referencia «Adding sign-in methods» de la Skill nocobase-app-plugin-authentication:',
    followPlugin:
      'Sigue la referencia «Enabling an official Better Auth plugin» de la Skill nocobase-app-plugin-authentication:',
    discoveryUnknown:
      '(la URL de descubrimiento OIDC que publica {{name}}, que termina en /.well-known/openid-configuration)',
    sso: {
      intro:
        'Activa el inicio de sesión único con {{name}} en esta aplicación NocoBase (Better Auth genericOAuth, OIDC).',
      add: 'En server/config/auth.ts, añade genericOAuth de better-auth/plugins a los plugins, conservando los que ya haya, con providerId {{id}} y discoveryUrl {{discovery}}. Lee clientId y clientSecret de las variables de entorno {{prefix}}_CLIENT_ID y {{prefix}}_CLIENT_SECRET; nunca las escribas en el código. El navegador no necesita ningún plugin de cliente: el inicio de sesión y la vinculación pasan por signIn.social y linkSocial.',
    },
    application: 'La aplicación es {{appName}}, accesible en {{origin}}.',
    oauth: {
      intro:
        'Activa el inicio de sesión con {{name}} en esta aplicación NocoBase. {{name}} no es uno de los proveedores sociales integrados de Better Auth, así que conéctalo con el plugin genérico de OAuth (genericOAuth, OAuth 2.0 u OIDC) en lugar de socialProviders, que solo acepta los id integrados.',
      add: 'En server/config/auth.ts, añade genericOAuth de better-auth/plugins a los plugins, conservando los que ya haya, con providerId {{id}}. Si {{name}} publica el descubrimiento OIDC, define su discoveryUrl y no uses accountSubject: Better Auth toma el id de la cuenta del claim sub. En caso contrario, define authorizationUrl, tokenUrl y userInfoUrl a partir de la documentación de {{name}}: Better Auth leerá entonces el id de la cuenta del campo id de la información del usuario y, solo cuando {{name}} nombre de otra forma su id de cuenta estable, como user_id, añade accountSubject leyendo ese campo, por ejemplo ({ profile }) => String(profile.user_id). Usa mapProfileToUser solo para datos del perfil como email, name e image. Lee clientId y clientSecret de las variables de entorno {{prefix}}_CLIENT_ID y {{prefix}}_CLIENT_SECRET; nunca las escribas en el código. El navegador no necesita ningún plugin de cliente: el inicio de sesión y la vinculación pasan por signIn.social y linkSocial.',
    },
    social: {
      intro:
        'Activa el inicio de sesión con {{name}} en esta aplicación NocoBase (Better Auth socialProviders.{{id}}).',
      add: 'En server/config/auth.ts, añade {{id}} a socialProviders. Lee clientId y clientSecret de las variables de entorno {{prefix}}_CLIENT_ID y {{prefix}}_CLIENT_SECRET; nunca las escribas en el código.',
    },
    firstSignIn: {
      create:
        'Primer inicio de sesión: crear una cuenta automáticamente, con los mismos roles que el autorregistro (disableSignUp: false).',
      existing:
        'Primer inicio de sesión: solo cuentas existentes (disableSignUp: true). Primero se invita a las personas en Usuarios y vinculan {{name}} en Cuenta y seguridad antes de iniciar sesión con él.',
    },
    matching:
      'Haz coincidir las cuentas por la identidad del proveedor (issuer + subject) y nunca las fusiones con un usuario existente por correo electrónico: define account.accountLinking.disableImplicitLinking: true.',
    callback:
      'La URL de retorno es {{callback}}. Asegúrate de que app.publicOrigin sea {{origin}}.',
    checkProvider:
      'Comprueba que la página de inicio de sesión muestre «Iniciar sesión con {{name}}» (nombra también al proveedor en authentication({ signInButtons })) y que Cuenta y seguridad pueda vincular y desvincular {{name}}.',
    testsProvider:
      'Añade una prueba del flujo de inicio de sesión y ejecuta lint, typecheck, test y build. No hace falta ninguna migración de la base de datos.',
    configIntro: 'Configuración de partida:',
    config: {
      noImplicitLinking:
        'no vincular nunca un inicio de sesión a un usuario existente por correo electrónico',
      chooseOne: 'Usa una de las dos.',
      discovery:
        'A. El proveedor publica el descubrimiento OIDC: Better Auth toma el ID de cuenta de la declaración sub; no definas accountSubject.',
      plainOauth:
        'B. OAuth 2.0 simple: Better Auth lee el ID de cuenta del campo id de la información de usuario.',
      accountSubject:
        'Solo cuando el proveedor nombra de otro modo su ID de cuenta estable, como user_id:',
      profileOnly:
        'Solo datos de perfil: el ID de cuenta nunca proviene de aquí.',
      noClientPlugin:
        'El navegador no necesita ningún plugin de cliente: el inicio de sesión y la vinculación pasan por signIn.social y linkSocial.',
    },
    doneProvider:
      'Cuando termines, dime qué archivos has cambiado y qué variables de entorno debe definir el despliegue.',
    twoFactor: {
      intro:
        'Activa la autenticación de dos factores en esta aplicación NocoBase (el plugin oficial de Better Auth twoFactor).',
      add: 'En server/config/auth.ts, añade twoFactor({ issuer: {{appName}} }) de better-auth/plugins a los plugins y, en client/config/auth.ts, añade twoFactorClient() de better-auth/client/plugins, conservando los plugins que ya haya.',
      migration:
        'Añade una migración en database/main/migrations/ que siga el esquema twoFactor de la versión instalada de better-auth (la Skill incluye el de la 1.7.21): crea la tabla twoFactor y añade twoFactorEnabled a user, con su down. No ejecutes el migrate propio de better-auth ni la generación de esquemas.',
      account:
        'Añade una sección de Autenticación de dos factores a Cuenta y seguridad (amplía la página o sustitúyela con authentication({ accountSecurityComponentLoader })): las personas la activan con su contraseña, escanean el código con una aplicación de autenticación, lo verifican, guardan sus códigos de respaldo y pueden desactivarla de nuevo. Sigue siendo opcional para todos.',
      signIn:
        'En la página de inicio de sesión, cuando el inicio de sesión responda twoFactorRedirect, pide el código y termina con twoFactor.verifyTotp, o con twoFactor.verifyBackupCode para un código de respaldo.',
      tests:
        'Confirma que Cuenta y seguridad muestra la sección de Autenticación de dos factores. Añade una prueba de la migración y una del flujo de inicio de sesión, y ejecuta lint, typecheck, test y build.',
    },
    passkey: {
      intro:
        'Activa las claves de acceso en esta aplicación NocoBase (el plugin oficial de Better Auth passkey, del paquete @better-auth/passkey).',
      add: "Instala @better-auth/passkey en la misma versión que better-auth. En server/config/auth.ts, añade passkey de @better-auth/passkey a los plugins con rpName {{appName}}, leyendo rpID (el nombre de host) y origin de app.publicOrigin en lugar de fijarlos en el código; la dirección pública es {{origin}}, así que define app.publicOrigin con ella. Pasa schema: { passkey: { fields: { credentialID: 'credentialId' } } }, porque los nombres de columna en snake_case no permiten reconstruir credentialID. En client/config/auth.ts, añade passkeyClient de @better-auth/passkey/client, conservando los plugins que ya haya.",
      migration:
        'Añade una migración en database/main/migrations/ que siga el esquema passkey de la versión instalada (la Skill incluye el de la 1.7.21), guardando credentialID como credentialId: crea la tabla passkey, con su down. No ejecutes el migrate propio de better-auth ni la generación de esquemas.',
      account:
        'Añade una sección de Claves de acceso a Cuenta y seguridad (amplía la página o sustitúyela con authentication({ accountSecurityComponentLoader })) donde las personas añadan, renombren y eliminen sus claves de acceso.',
      signIn:
        'Añade «Iniciar sesión con una clave de acceso» a la página de inicio de sesión (signIn.passkey).',
      tests:
        'Confirma que Cuenta y seguridad muestra la sección de Claves de acceso y que la página de inicio de sesión muestra el botón de clave de acceso. Añade una prueba de la migración y ejecuta lint, typecheck, test y build.',
    },
    doneMethod:
      'Cuando termines, dime qué archivos has cambiado y qué tener en cuenta al desplegar.',
  },
  sso: {
    breadcrumb: 'Activar el inicio de sesión único o social',
    title: 'Activar el inicio de sesión único (OIDC)',
    socialTitle: 'Activar el inicio de sesión social',
    description:
      'Crea una aplicación en el proveedor de identidad y entrega después el prompt siguiente a tu agente de desarrollo (Claude Code, Codex y similares, en el repositorio de la aplicación). El secreto de cliente permanece en las variables de entorno del despliegue y nunca se introduce aquí. Esta página no guarda nada.',
    provider: 'Proveedor de identidad',
    presets: { feishu: 'Feishu', dingtalk: 'DingTalk', wecom: 'WeCom' },
    other: 'Otro',
    id: 'Identificador',
    idLocked:
      'El id propio de Better Auth para {{name}}, que socialProviders exige. Para otro proveedor, elige Otro.',
    idHint:
      'Forma parte de la URL de retorno. No lo cambies después del despliegue o las cuentas vinculadas dejarán de funcionar.',
    createApp: '1. Crea la aplicación en {{name}}',
    copy: 'Copiar',
    copied: 'Copiado',
    callbackHint:
      'Introduce esta URL de retorno como URL de redirección en la consola de desarrolladores de {{name}} y anota el ID de cliente y el secreto de cliente.',
    publicOriginMissing:
      'app.publicOrigin no está definido, así que la URL de retorno usa la dirección que estás visitando. Confirma que es la dirección pública.',
    firstSignIn: '2. Primer inicio de sesión',
    create: 'Crear una cuenta automáticamente',
    createHint:
      'El primer inicio de sesión con {{name}} crea un usuario nuevo, con los mismos roles que el autorregistro.',
    existing: 'Solo cuentas existentes',
    existingHint:
      'Invita primero a las personas en Usuarios; vinculan {{name}} en Cuenta y seguridad antes de iniciar sesión con él.',
    handOver: '3. Pasar a un agente',
    promptHint:
      'Se actualiza con las opciones anteriores; edítalo antes de copiarlo si hace falta.',
    deploy: '4. Desplegar',
    deployDescription:
      'Define {{prefix}}_CLIENT_ID y {{prefix}}_CLIENT_SECRET en el despliegue y vuelve a desplegar. En Métodos de inicio de sesión la fila muestra Activado y la página de inicio de sesión muestra «Iniciar sesión con {{name}}».',
    back: 'Volver',
  },
  account: {
    title: 'Cuenta y seguridad',
    navigationDescription:
      'Tus datos de inicio de sesión, tu contraseña y tus dispositivos.',
    description:
      'Tus datos de inicio de sesión, tu contraseña y los dispositivos en los que has iniciado sesión. Los cambios aquí solo te afectan a ti.',
    cancel: 'Cancelar',
    save: 'Guardar',
    failed: 'Algo salió mal. Por favor inténtalo de nuevo.',
    loadFailed: 'No se pudieron cargar tus cuentas de inicio de sesión.',
    signIn: {
      title: 'Datos de inicio de sesión',
      username: 'Nombre de usuario',
      email: 'Correo electrónico',
      contactAdmin:
        'Pide a un administrador que cambie tu nombre de usuario o tu correo electrónico.',
    },
    password: {
      title: 'Contraseña',
      changedAt: 'Último cambio {{date}}',
      change: 'Cambiar contraseña',
      none: 'Inicias sesión sin contraseña, a través de una cuenta vinculada.',
      mismatch: 'Las contraseñas nuevas no coinciden.',
      changed: 'Contraseña cambiada',
      current: 'Contraseña actual',
      new: 'Contraseña nueva',
      confirm: 'Confirmar contraseña nueva',
      revokeOthers: 'Cerrar sesión en los demás dispositivos',
      revokeOthersCount_one:
        'Cerrar sesión en los demás dispositivos ({{count}})',
      revokeOthersCount_many:
        'Cerrar sesión en los demás dispositivos ({{count}})',
      revokeOthersCount_other:
        'Cerrar sesión en los demás dispositivos ({{count}})',
    },
    devices: {
      title: 'Dispositivos con sesión iniciada',
      count_one: '{{count}} dispositivo',
      count_many: '{{count}} de dispositivos',
      count_other: '{{count}} dispositivos',
      signOutOthers: 'Cerrar sesión en todos los demás dispositivos',
      signedOutOthers: 'Se cerró la sesión en todos los demás dispositivos',
      signOutOthersTitle: '¿Cerrar sesión en todos los demás dispositivos?',
      signOutOthersDescription_one:
        'El otro dispositivo ({{count}}) tendrá que volver a iniciar sesión. Este dispositivo mantiene la sesión iniciada.',
      signOutOthersDescription_many:
        'Los otros {{count}} de dispositivos tendrán que volver a iniciar sesión. Este dispositivo mantiene la sesión iniciada.',
      signOutOthersDescription_other:
        'Los otros {{count}} dispositivos tendrán que volver a iniciar sesión. Este dispositivo mantiene la sesión iniciada.',
      loadFailed: 'No se pudieron cargar tus dispositivos.',
      commandLine: '{{client}} · línea de comandos',
      unknown: 'Dispositivo desconocido',
      noAddress: 'Dirección desconocida',
      current: 'Este dispositivo',
      lastUsed: 'Último uso {{date}}',
      signOut: 'Cerrar sesión',
      signedOut: 'Sesión del dispositivo cerrada',
      note: 'Las herramientas de línea de comandos aprobadas mediante /device también aparecen aquí; cerrar la sesión de una revoca su inicio de sesión. Las claves API no se muestran aquí.',
    },
    linked: {
      title: 'Cuentas vinculadas',
      description:
        'Cuentas de inicio de sesión único y sociales con las que puedes iniciar sesión',
      linkedAs: 'Vinculada · {{id}}',
      notLinked: 'No vinculada',
      link: 'Vincular',
      unlink: 'Desvincular',
      unlinked: 'Cuenta desvinculada',
      unlinkTitle: '¿Desvincular {{name}}?',
      unlinkDescription:
        'No podrás iniciar sesión con {{name}} hasta que lo vincules de nuevo.',
      loadFailed: 'No se pudieron cargar tus cuentas vinculadas.',
      lastMethod: 'No puedes desvincular tu única forma de iniciar sesión.',
    },
  },
};

export default esES;
