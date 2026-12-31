import auditLabels from '../../locales/es-ES.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  ...auditLabels,
  errors: {
    generic: 'Algo salió mal. Por favor inténtalo de nuevo.',
    network:
      'No se pudo comunicar con el servidor. Comprueba tu conexión y vuelve a intentarlo.',
    rateLimited: 'Demasiados intentos. Espera un momento e inténtalo de nuevo.',
    INVALID_EMAIL_OR_PASSWORD: 'Correo electrónico o contraseña incorrectos.',
    INVALID_USERNAME_OR_PASSWORD: 'Nombre de usuario o contraseña incorrectos.',
    INVALID_PASSWORD: 'Contraseña incorrecta.',
    INVALID_EMAIL: 'Introduce una dirección de correo electrónico válida.',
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
      'El restablecimiento de contraseña por cuenta propia no está activado. Ponte en contacto con un administrador para restablecer tu contraseña.',
    PASSWORD_TOO_LONG: 'Esta contraseña es demasiado larga.',
    verificationEmailSent:
      'Verifica tu correo electrónico antes de iniciar sesión. Se ha enviado un correo de verificación; revisa tu bandeja de entrada.',
    verificationEmailResent:
      'El correo de verificación se ha enviado de nuevo. Revisa tu bandeja de entrada.',
    EMAIL_NOT_VERIFIED:
      'Verifica tu dirección de correo electrónico antes de iniciar sesión.',
    INVALID_TOKEN: 'Este enlace no es válido o ha caducado.',
    TOKEN_EXPIRED: 'Este enlace ha caducado.',
    ACCOUNT_DISABLED:
      'Esta cuenta está desactivada. Ponte en contacto con tu administrador.',
    SERVICE_ACCOUNT_NO_LOGIN:
      'Una cuenta de servicio no puede iniciar sesión; actúa únicamente a través de claves API.',
    invalidOriginWithAddress:
      'Este origen no es de confianza. Establece app.publicOrigin en config.yml como {{origin}}, reinicia la aplicación e inténtalo de nuevo.',
    INVALID_ORIGIN:
      'Este origen no es de confianza. Revisa app.publicOrigin en config.yml, reinicia la aplicación e inténtalo de nuevo.',
    FAILED_TO_UNLINK_LAST_ACCOUNT:
      'No puedes desvincular tu única forma de iniciar sesión.',
    INVALID_CSRF_ORIGIN:
      'Esta solicitud provino de otro sitio y fue rechazada. Vuelve a cargar la página e inténtalo de nuevo.',
    SESSION_NOT_FRESH:
      'Por tu seguridad, cierra sesión, vuelve a iniciarla e inténtalo de nuevo.',
    ACCOUNT_NOT_FOUND:
      'No se encontró esta cuenta. Vuelve a cargar la página e inténtalo de nuevo.',
    APP_ACCESS_DENIED: 'Tu cuenta no tiene acceso a esta aplicación.',
    SESSION_EXPIRED:
      'Tu sesión ha caducado. Vuelve a iniciar sesión e inténtalo de nuevo.',
    SOCIAL_ACCOUNT_ALREADY_LINKED:
      'Esta cuenta externa ya está vinculada a otro usuario.',
    LINKED_ACCOUNT_ALREADY_EXISTS: 'Ya has vinculado esta cuenta.',
    CREDENTIAL_ACCOUNT_NOT_FOUND: 'Tu cuenta no tiene contraseña.',
    INVALID_CODE:
      'Código incorrecto. Comprueba que la hora del teléfono sea correcta e introduce el código actual.',
    INVALID_BACKUP_CODE:
      'Este código de respaldo es incorrecto o ya se ha usado.',
    TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE:
      'Demasiados códigos incorrectos. Vuelve a iniciar sesión con tu contraseña.',
    ACCOUNT_TEMPORARILY_LOCKED:
      'Demasiados códigos incorrectos. La cuenta está bloqueada temporalmente. Inténtalo de nuevo en 15 minutos.',
    INVALID_TWO_FACTOR_COOKIE:
      'Ha pasado demasiado tiempo. Vuelve a iniciar sesión con tu contraseña.',
    TWO_FACTOR_NOT_ENABLED:
      'Esta cuenta no tiene configurada la autenticación de dos factores.',
    TOTP_ALREADY_ENABLED:
      'La autenticación de dos factores ya está configurada. Recarga la página.',
  },
  accountMail: {
    category: 'Cuentas',
    reset: 'Restablecer contraseña',
    verify: 'Verificar correo electrónico',
    request: 'Un usuario solicita restablecer su contraseña.',
    signup: 'Un usuario se registra o solicita un enlace de verificación.',
    recipient: 'Correo de la cuenta',
    rule: 'Envío directo si el servicio integrado está habilitado.',
    language: 'Idioma de la solicitud o inglés si no hay traducción.',
    app: 'Nombre de la aplicación',
    url: 'Enlace de un solo uso',
  },
  settings: {
    title: 'Autenticación',
    navigationDescription:
      'Cómo inician sesión, se registran, recuperan su contraseña y mantienen la sesión las personas.',
    description:
      'Cómo inician sesión, se registran, recuperan su contraseña y mantienen la sesión las personas.',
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
      authenticators: 'Métodos de inicio de sesión',
      session: 'Sesiones y seguridad',
    },
    status: {
      enabled: 'Activado',
      incomplete: 'Incompleto',
      disabled: 'Desactivado',
      error: 'Sin uso',
      notConfigured: 'Sin configurar',
    },
    methods: {
      missingSettings: 'A {{provider}} le falta {{settings}}',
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
    registration: {
      title: 'Autorregistro',
      selfSignUp: 'Las personas pueden registrarse por sí mismas',
      allowed: 'Permitido',
      notAllowed: 'No permitido',
      autoSignIn: 'Sesión iniciada justo después de registrarse',
      requireEmailVerification: 'Verificación del correo',
      required: 'Obligatoria',
      notRequired: 'No obligatoria',
      invite: 'Invitaciones',
      inviteAction: 'Invitar en Usuarios',
      inviteLabel: 'Enlaces de invitación',
      inviteValue: 'Se envían desde Usuarios',
      inviteEmail: 'Correos de invitación',
    },
    password: {
      minLength: 'Longitud mínima',
      maxLength: 'Longitud máxima',
      characters: 'caracteres',
    },
    reset: {
      enabled: 'Recuperar por correo',
      senderMailer: 'Usa el servicio de correo {{name}}',
      senderInline: 'Usa auth.email ({{provider}})',
      sender_legacyChannel: 'Usa un canal de notificaciones heredado',
      sender_custom: 'La función propia de la aplicación',
      sender_none: 'No hay ningún remitente de correo configurado',
      publicOrigin: 'Dirección pública de la aplicación',
      publicOriginMissing:
        'Sin definir, por lo que no se pueden construir los enlaces de restablecimiento',
      customLabel: 'Correos de restablecimiento',
      mailer: 'Servicio de envío',
      mailerDefault: 'Servicio de envío predeterminado ({{name}})',
      mailerDefaultNone: 'Servicio de envío predeterminado',
      addMailChannel: 'Añadir un canal de correo en Notificaciones',
    },
    session: {
      title: 'Sesiones',
      expiresIn: 'Mantener la sesión iniciada durante',
      updateAge: 'Intervalo de renovación',
      updateAgeValue: 'Como máximo una vez cada {{duration}}',
      storage: 'Almacenadas en',
      storage_database: 'Base de datos',
      storage_cache: 'Solo caché',
      cookieCache: 'Caché de cookies',
      cookie: 'Cookie',
      httpsOnly: 'Solo HTTPS',
      httpAndHttps: 'HTTP y HTTPS',
    },
    security: {
      title: 'Claves y cookies',
      signingKeys: 'Claves de firma',
      keys_authSecret: 'Un único auth.secret, sin versiones',
      keys_authSecrets_one:
        'Definidas en auth.secrets, actual v{{version}}, se conserva {{count}} versión anterior',
      keys_authSecrets_many:
        'Definidas en auth.secrets, actual v{{version}}, se conservan {{count}} de versiones anteriores',
      keys_authSecrets_other:
        'Definidas en auth.secrets, actual v{{version}}, se conservan {{count}} versiones anteriores',
      keys_secretsKeys_one:
        'Derivadas de secrets.keys, actual v{{version}}, se conserva {{count}} versión anterior',
      keys_secretsKeys_many:
        'Derivadas de secrets.keys, actual v{{version}}, se conservan {{count}} de versiones anteriores',
      keys_secretsKeys_other:
        'Derivadas de secrets.keys, actual v{{version}}, se conservan {{count}} versiones anteriores',
      oauthTokens: 'Tokens de terceros',
      encrypted: 'Almacenados cifrados',
      notEncrypted: 'Almacenados sin cifrar',
      rateLimit: 'Límite de frecuencia del inicio de sesión',
      rateLimitEnabled: 'Limitar solicitudes',
      rateLimitWindow: 'Ventana de tiempo',
      rateLimitMax: 'Solicitudes por ventana',
      requests: 'solicitudes',
    },
    blocked: {
      title: 'Cuentas que no pueden iniciar sesión',
      disabled: 'Usuarios desactivados',
      service: 'Cuentas de servicio',
      none: 'Ninguna',
      count_one: '{{count}} cuenta',
      count_many: '{{count}} cuentas',
      count_other: '{{count}} cuentas',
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
      readOnlyFrom: 'No se puede cambiar aquí, definido por',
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
          'Aún no hay ningún servicio de envío que pueda enviar correos de verificación. Añade primero un canal de correo.',
        noResetSender:
          'Aún no hay ningún servicio de envío que pueda enviar correos de restablecimiento. Añade primero un canal de correo.',
        invalid: 'Este valor no se aceptó.',
        conflict:
          'Otra persona cambió estos ajustes antes. Se cargaron sus valores y se conservan tus cambios; revísalos y guarda de nuevo.',
        readOnly: 'Estos ajustes no se pueden guardar aquí.',
        locked:
          'Un ajuste que cambiaste está fijado por el despliegue y no se puede cambiar aquí.',
        forbidden: 'No tienes permiso para cambiar estos ajustes.',
        failed: 'No se pudieron guardar los ajustes. Inténtalo de nuevo.',
        partial: 'Solo se guardaron algunos de los cambios.',
      },
    },
  },
  authenticatorUi: {
    listFailed: 'No se pudieron cargar los métodos.',
    loadFailed: 'No se pudo cargar esta parte de la página.',
    copy: 'Copiar {{name}}',
    copied: 'Copiado',
    copyFailed: 'No se pudo copiar. Seleccione el texto y cópielo usted.',
    columns: {
      name: 'Nombre',
      type: 'Tipo',
      config: 'Configurado en {{path}}',
    },
    signIn: {
      verificationLink:
        'Este enlace de verificación no es válido o ha caducado. Inicia sesión con tu contraseña para recibir uno nuevo.',
      failed: 'No se pudo iniciar sesión. Inténtelo de nuevo.',
      notLinked:
        'Esta cuenta todavía no está vinculada a un usuario. Inicie sesión de otra forma y vincúlela en Cuenta y seguridad.',
      signUpDisabled:
        'Ningún usuario corresponde a esta cuenta. Pida acceso a un administrador.',
      cancelled: 'Se canceló el inicio de sesión.',
    },
    form: {
      addTitle: 'Añadir un método',
      addDescription: 'Se usa en cuanto se guarda, sin reiniciar.',
      nameHint:
        'Letras minúsculas, dígitos y guiones, empezando por una letra. No se puede cambiar después.',
      callbackUrl: 'URL de retorno',
      callbackHint: 'Registre esta dirección en el proveedor de identidad.',
      locked: 'Lo fija el despliegue, así que no se puede cambiar aquí.',
      onePerLine: 'Escriba uno por línea.',
      choose: 'Elegir',
      keepSecret: 'Guardado. Déjelo vacío para conservarlo.',
      test: 'Probar conexión',
      testPassed: 'La conexión funciona.',
      testFailed: 'No se pudo probar la conexión. Inténtelo de nuevo.',
      saved: 'Se guardó {{name}}',
      saveFailed: 'No se pudo guardar el método. Inténtelo de nuevo.',
      errors: {
        required: 'Rellene este campo.',
        name: 'Use hasta 32 letras minúsculas, dígitos y guiones, empezando por una letra.',
        nameTaken: 'Este nombre ya está en uso.',
      },
      added: '{{name}}: añadido',
      create: 'Añadir y activar',
      advanced: 'Ajustes avanzados',
    },
    identityChange: {
      title: '¿Cambiar cómo se reconocen las cuentas?',
      description:
        'Cuentas vinculadas a {{name}}: {{total}}. Tras este cambio, el proveedor puede identificar a estas personas de otra forma y quizá no puedan iniciar sesión.',
      usedBySync:
        'Este método se usa en: «{{names}}». Tras este cambio, los orígenes de sincronización que ya hayan escrito datos no podrán volver a sincronizar hasta que restaure el valor o añada un origen con un método nuevo.',
      action: 'Cambiar de todos modos',
    },
    actionsFor: 'Acciones de {{name}}',
    use: 'Usar {{name}}',
    turnOn: 'Activar',
    turnOff: 'Desactivar',
    turnedOn: '{{name}}: activado',
    turnedOff: '{{name}}: desactivado',
    toggleFailed: 'No se pudo cambiar {{name}}. Inténtalo de nuevo.',
    linkedAccounts: 'Cuentas vinculadas',
    usedByLabel: 'Usado por',
    usedBy: 'Usado por {{names}}',
    inCode:
      'El código de la aplicación lo configura en {{path}}, así que aquí solo se muestra.',
    notOnPage:
      'Está activado, pero tu página de inicio de sesión no lo muestra.',
    openSettings: 'Abrir la configuración',
    password: {
      title: 'Correo y contraseña',
      rules: 'Inicio de sesión y contraseña',
      registration: 'Registro e invitaciones',
      recovery: 'Recuperación de contraseña',
      off: 'Nadie puede iniciar sesión, registrarse ni recuperar una cuenta con contraseña. Las contraseñas, los nombres de usuario y estos ajustes se conservan.',
      username: 'Inicio de sesión con nombre de usuario',
      usernameHint:
        'Si se desactiva, solo se puede iniciar sesión con el correo electrónico y la contraseña.',
    },
    commandLine: {
      bearer: 'Acceso con token Bearer',
      bearerHint:
        'Las herramientas de línea de comandos llaman a la API con este token tras iniciar sesión.',
    },
    apiKeys: {
      description:
        'Las claves se crean y revocan en la página de claves de API. Mientras está desactivado, las claves se conservan pero no se aceptan.',
      manage: 'Gestionar claves de API',
    },
    twoFactor: {
      description:
        'Pide un código de un solo uso después de la contraseña. Nadie está obligado a usarla: cada persona la configura en {{link}}.',
    },
    remove: {
      title: '¿Eliminar {{name}}?',
      description:
        'Desde ese momento nadie podrá iniciar sesión con él y su configuración se eliminará.',
      linked:
        'Desde ese momento nadie podrá iniciar sesión con él y su configuración se eliminará. Cuentas vinculadas: {{total}}.',
      action: 'Eliminar',
      done: '{{name}}: eliminado',
      failed: 'No se pudo eliminar {{name}}. Inténtalo de nuevo.',
    },
  },
  placeholders: {
    passkey: {
      title: 'Clave de acceso',
      prompt:
        'Ejecuta pnpm nocobase plugin register auth-passkey para activar el plugin de claves de acceso.',
    },
  },
  twoFactorSignIn: {
    title: 'Autenticación de dos factores',
    description:
      'Introduce el código de seis dígitos de tu aplicación de autenticación.',
    code: 'Código de verificación',
    backupDescription:
      'Introduce uno de los códigos de respaldo que guardaste. Cada uno sirve una sola vez.',
    backupCode: 'Código de respaldo',
    trust: 'Confiar en este dispositivo durante {{duration}}',
    submit: 'Verificar',
    useBackup: 'Usar un código de respaldo',
    useApp: 'Usar la aplicación de autenticación',
    back: 'Volver al inicio de sesión',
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
    profile: {
      title: 'Perfil',
      name: 'Nombre para mostrar',
      change: 'Cambiar nombre para mostrar',
      changed: 'Nombre para mostrar actualizado',
    },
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
    twoFactor: {
      title: 'Autenticación de dos factores',
      descriptionOn:
        'Al iniciar sesión, después de la contraseña se pide un código de tu aplicación de autenticación.',
      descriptionOff:
        'Al iniciar sesión, después de la contraseña se pide un código de una aplicación de autenticación, así que nadie puede entrar solo con tu contraseña.',
      noPassword:
        'Tu cuenta no tiene contraseña, así que no necesita un segundo paso.',
      setUp: 'Configurar',
      newCodes: 'Nuevos códigos de respaldo',
      turnOff: 'Desactivar',
      setUpTitle: 'Configurar la autenticación de dos factores',
      setUpDescription:
        'Necesitas una aplicación de autenticación en el teléfono, como Google Authenticator, Microsoft Authenticator o 1Password. Introduce tu contraseña para empezar.',
      continue: 'Continuar',
      scan: 'Escanea el código QR con tu aplicación de autenticación e introduce el código que muestra.',
      qrCode: 'Código QR para tu aplicación de autenticación',
      keyHint: '¿No puedes escanearlo? Introduce esta clave en la aplicación:',
      key: 'Clave de configuración',
      code: 'Código de seis dígitos',
      verify: 'Verificar y activar',
      codesTitle: 'Guarda tus códigos de respaldo',
      codesDescription:
        'Sin tu teléfono, cada código te permite iniciar sesión una vez. Solo se muestran ahora, así que guárdalos en un lugar seguro.',
      copyCodes: 'Copiar códigos',
      done: 'Los he guardado',
      newCodesTitle: '¿Crear nuevos códigos de respaldo?',
      newCodesDescription:
        'Tus códigos de respaldo actuales dejarán de funcionar. Introduce tu contraseña para continuar.',
      createCodes: 'Crear nuevos códigos',
      turnOffTitle: '¿Desactivar la autenticación de dos factores?',
      turnOffDescription:
        'Para iniciar sesión bastará con la contraseña y tus códigos de respaldo dejarán de funcionar. Introduce tu contraseña para continuar.',
      turnedOn: 'La autenticación de dos factores está activada',
      turnedOff: 'La autenticación de dos factores está desactivada',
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
