import type { AuthLdapResource } from './en-US.js';

const esES: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description:
      'Nombre de usuario y contraseña del directorio, comprobados por el servidor LDAP',
  },
  login: {
    label: 'Cuenta del directorio',
  },
  errors: {
    LDAP_SIGN_IN_DISABLED:
      'El inicio de sesión con cuenta del directorio no está activado.',
    LDAP_UNAVAILABLE:
      'No se puede contactar con el directorio. Inténtalo más tarde o contacta con tu administrador.',
    LDAP_USER_NOT_PROVISIONED:
      'Tu cuenta del directorio no tiene acceso a esta aplicación. Pide acceso a un administrador.',
    LDAP_ACCOUNT_CONFLICT:
      'Ya existe una cuenta con el mismo correo. Pide a un administrador que la vincule.',
    LDAP_SIGN_IN_REFUSED:
      'Se ha rechazado este inicio de sesión. Contacta con un administrador.',
  },
  settings: {
    title: 'LDAP / Active Directory',
    description:
      'Solo lectura. Cambia la sección ldap de la configuración o las variables de entorno LDAP_* y reinicia la aplicación.',
    enabled: 'Activado',
    disabled: 'Desactivado',
    issues: 'Corrige la configuración',
    loadError: 'No se pudo cargar la configuración de LDAP.',
    retry: 'Reintentar',
    yes: 'Sí',
    no: 'No',
    none: 'Ninguno',
    loading: 'Cargando',
    connection: {
      title: 'Conexión',
      servers: 'Servidores',
      encryption: 'Cifrado',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: 'Ninguno (las contraseñas viajan en texto claro)',
      certificate: 'Certificado del servidor',
      verified: 'Verificado',
      verifiedWithCa: 'Verificado con la CA configurada',
      notVerified: 'Sin verificar',
      serviceAccount: 'Cuenta de servicio',
      anonymous: 'Anónima',
      passwordSet: 'contraseña configurada',
      passwordMissing: 'sin contraseña',
      timeouts: 'Tiempos de espera',
      timeoutValue: 'conexión {{connect}} ms, operación {{operation}} ms',
    },
    users: {
      title: 'Usuarios',
      searchBase: 'Base de búsqueda',
      filter: 'Filtro de búsqueda',
      dnTemplate: 'Plantilla de DN de enlace',
      idAttribute: 'Vinculados por',
      attributes: 'Atributos',
      autoCreate: 'Crear usuarios en el primer inicio de sesión',
      linkExisting: 'Vincular usuarios existentes por',
      updateOnSignIn: 'Actualizar nombre y correo al iniciar sesión',
      defaultPermissionSets: 'Conjuntos de permisos para usuarios nuevos',
    },
    groups: {
      title: 'Grupos y conjuntos de permisos',
      mode: 'Grupos desde',
      modes: {
        memberOf: 'Atributo de grupo ({{attribute}})',
        search: 'Búsqueda de grupos',
        none: 'No se leen',
      },
      nested: 'Grupos anidados',
      mappings: 'Asignaciones de grupos',
    },
    test: {
      title: 'Probar la conexión',
      description:
        'Se conecta con la configuración anterior e inicia sesión con la cuenta de servicio. Escribe un nombre de usuario para buscar también a ese usuario. No se envía ninguna contraseña y nadie inicia sesión.',
      username: 'Nombre de usuario (opcional)',
      run: 'Probar',
      running: 'Probando…',
      ok: 'El directorio se puede usar.',
      failed: 'La prueba ha fallado.',
      error: 'No se pudo ejecutar la prueba.',
      stages: {
        config: 'Configuración',
        dns: 'Nombre de host',
        connect: 'Conexión',
        tls: 'TLS',
        bind: 'Cuenta de servicio',
        search: 'Búsqueda',
        groups: 'Grupos',
      },
      status: {
        ok: 'Correcto',
        failed: 'Fallido',
        skipped: 'Omitido',
      },
    },
  },
};

export default esES;
