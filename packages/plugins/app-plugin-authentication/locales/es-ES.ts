import type { AuditLocaleResource } from './en-US.js';

const esES: AuditLocaleResource = {
  audit: {
    operations: {
      signIn: 'Iniciar sesión',
      signInWithEmail: 'Iniciar sesión con el correo electrónico',
      signInWithUsername: 'Iniciar sesión con el nombre de usuario',
      signUp: 'Registrarse',
      signOut: 'Cerrar sesión',
      changePassword: 'Cambiar la contraseña',
      resetPassword: 'Restablecer la contraseña',
      updateProfile: 'Actualizar el perfil',
      createApiKey: 'Crear una clave de API',
      revokeApiKey: 'Revocar una clave de API',
      signInWithProvider: 'Iniciar sesión con un proveedor',
      requestPasswordReset: 'Solicitar el restablecimiento de la contraseña',
      changeEmail: 'Cambiar el correo electrónico',
      deleteAccount: 'Eliminar la cuenta',
      revokeSessions: 'Revocar sesiones',
      linkAccount: 'Vincular una cuenta',
      unlinkAccount: 'Desvincular una cuenta',
      deviceAuthorization: 'Autorizar un dispositivo',
      twoFactor: 'Autenticación en dos pasos',
      passkey: 'Llave de acceso',
      testAuthenticator: 'Probar un método de acceso',
    },
  },
  authenticators: {
    types: {
      username: 'Acceso con nombre de usuario',
      deviceAuthorization: 'Acceso desde la línea de comandos',
      bearer: 'Token Bearer',
      twoFactor: 'Autenticación de dos factores',
      social: 'Acceso con redes sociales',
      oidc: 'Inicio de sesión único (OIDC)',
    },
    fields: {
      verificationUri: 'Página de aprobación',
      verificationUriHint: 'Dónde se aprueba un acceso, por ejemplo /device.',
      expiresIn: 'Validez del código',
      expiresInHint:
        'Cuánto tiempo se puede aprobar un código, por ejemplo 10m.',
      interval: 'Intervalo de consulta',
      intervalHint:
        'Cada cuánto consulta el resultado la línea de comandos, por ejemplo 5s.',
      clientIds: 'Clientes permitidos',
      clientIdsHint:
        'Los clientes de línea de comandos que pueden pedir acceso. nocobase-cli si está vacío.',
      provider: 'Proveedor',
      clientId: 'ID de cliente',
      clientSecret: 'Secreto de cliente',
      tenantId: 'ID de inquilino',
      tenantIdHint:
        'Solo para Microsoft: el inquilino de Entra ID cuyas cuentas pueden acceder.',
      signUp: 'Cuentas desconocidas',
      signUpHint:
        'Si al acceder con una cuenta aún no vinculada se crea un usuario o solo pueden acceder los usuarios existentes.',
      label: 'Nombre en la página de acceso',
      labelHint:
        'Texto del botón de acceso. El nombre del método si está vacío.',
      socialLabelHint:
        'Texto del botón de acceso. El nombre del proveedor, como GitHub, si está vacío.',
      discoveryUrl: 'URL de descubrimiento',
      discoveryUrlHint:
        'La dirección de la configuración OpenID Connect del proveedor. Las demás direcciones se obtienen automáticamente.',
      authorizationUrl: 'URL de autorización',
      authorizationUrlHint:
        'Solo para un proveedor sin URL de descubrimiento, junto con la URL del token.',
      tokenUrl: 'URL del token',
      userInfoUrl: 'URL de información del usuario',
      scopes: 'Ámbitos',
      scopesHint:
        'Lo que la aplicación solicita al proveedor. openid, profile y email si está vacío.',
      pkce: 'PKCE',
      pkceHint:
        'Impide que otra persona use el código de acceso. Desactívelo solo si el proveedor no lo admite.',
      issuer: 'Nombre en la aplicación de autenticación',
      issuerHint:
        'Aparece junto al código en Google Authenticator, 1Password y otras aplicaciones. Si está vacío, NocoBase.',
      trustDeviceDays: 'Confiar en los dispositivos (días)',
      trustDeviceDaysHint:
        'De 0 a 365. Durante este tiempo, un dispositivo de confianza no pide el código; con 0 se pide en cada inicio de sesión.',
    },
    signUp: {
      create: 'Crear un usuario',
      existing: 'Solo pueden acceder los usuarios existentes',
    },
    hints: {
      callbackUrl: 'URL de retorno',
      savedNotInUse: 'Guardado, pero sin uso: {{message}}',
      shadowed:
        'Una variable de entorno fija el valor: {{paths}}. Elimínela para cambiar el valor aquí.',
    },
    usedBy: {
      notificationChannel: 'Canal de notificación: {{name}}',
      userSync: 'Sincronización de usuarios: {{name}}',
    },
    test: {
      connected: 'La conexión funciona.',
      failed: 'La conexión ha fallado.',
      unreachable:
        'No se puede acceder al proveedor. Compruebe la dirección y la red.',
      discoveryInvalid:
        'La dirección no devolvió una configuración OpenID Connect válida. Compruebe la URL de descubrimiento.',
      credentialsRejected:
        'El proveedor rechazó el ID de cliente o el secreto de cliente.',
      tokenEndpointFailed:
        'La dirección del token del proveedor no respondió como se esperaba. Compruebe la URL del token.',
    },
    problems: {
      duration: '{{label}} debe ser una duración, por ejemplo 30s, 10m o 1h.',
      trustDeviceDays: '{{label}} debe ser un número entero de 0 a 365.',
    },
    errors: {
      readOnly:
        'Esta aplicación no puede cambiar su configuración en ejecución.',
      notFound: 'No hay ningún método de acceso llamado {{name}}.',
      nameTaken: 'El nombre {{name}} ya está en uso. Elija otro.',
      typeUnknown: 'Ningún plugin de esta aplicación ofrece el tipo {{type}}.',
      singletonExists:
        'Solo se permite un método de este tipo, y {{name}} ya existe.',
      notRestorable:
        '{{name}} se añadió aquí, así que no hay una definición desplegada que restaurar.',
      notDeletable:
        '{{name}} no se puede eliminar porque lo define el despliegue. Desactívelo en su lugar.',
      inUse: '{{name}} está en uso: {{labels}}. Elija antes otro método allí.',
      identityChange:
        'Este cambio puede impedir el acceso a {{total}} cuentas vinculadas. Confírmelo para continuar.',
      identityChangeUsedBy:
        'Este cambio puede impedir la sincronización de los orígenes que usan este método: {{names}}. Confírmelo para continuar.',
      identityChangeLinkedAndUsedBy:
        'Este cambio puede impedir el acceso a {{total}} cuentas vinculadas y la sincronización de los orígenes que usan este método: {{names}}. Confírmelo para continuar.',
      lastSignInMethod:
        'Es la última forma de iniciar sesión. Active antes otro método de inicio de sesión.',
      secretRequired:
        'La dirección es de otro servidor, así que hay que volver a introducir el secreto. Si el despliegue define el secreto, cambie allí la dirección.',
      testLimited:
        'Demasiadas pruebas de conexión. Inténtelo de nuevo en un minuto.',
      testUnsupported:
        'Los métodos de tipo {{type}} no tienen prueba de conexión.',
      invalid: '{{name}} no se puede usar con estos ajustes: {{message}}',
    },
  },
};

export default esES;
