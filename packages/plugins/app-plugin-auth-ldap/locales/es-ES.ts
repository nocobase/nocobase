import type { AuthLdapServerResource } from './en-US.js';

const esES: AuthLdapServerResource = {
  type: 'LDAP / Active Directory',
  fields: {
    label: 'Nombre en la página de inicio de sesión',
    labelHint: 'Si se deja vacío, se muestra el nombre del método.',
    directoryType: 'Tipo de directorio',
    url: 'Servidores',
    userSearch_base: 'Base de búsqueda de usuarios',
    bindDn: 'DN de la cuenta de servicio',
    bindPassword: 'Contraseña de la cuenta de servicio',
    tls_ca: 'Certificado de la CA',
    attributes_id: 'Atributo del ID externo',
    userSearch_filter: 'Filtro de búsqueda de usuarios',
    attributes_username: 'Atributo del nombre de usuario',
    attributes_email: 'Atributo del correo electrónico',
    attributes_name: 'Atributo del nombre',
    users_autoCreate: 'Crear usuarios en el primer inicio de sesión',
    users_linkExistingBy: 'Vincular usuarios existentes por',
    users_syncName: 'Actualizar el nombre al iniciar sesión',
    users_syncEmail: 'Actualizar el correo electrónico al iniciar sesión',
    users_defaultPermissionSets: 'Conjuntos de permisos para usuarios nuevos',
    baseDn: 'DN base',
    baseDnHint: 'Solo se sincroniza lo que está por debajo.',
    userFilter: 'Filtro de usuarios',
    userFilterHint:
      'Un filtro LDAP para las personas que se sincronizan. Un filtro propio para Active Directory debe excluir las cuentas de equipo.',
  },
  problems: {
    hiddenSet:
      'Un conjunto de permisos guardado no se puede mostrar aquí. Quítelo y vuelva a elegir los conjuntos de permisos.',
    url: '{{label}}: introduzca como máximo 10 direcciones ldap:// o ldaps:// formadas por un host y un puerto opcional.',
    ca: '{{label}}: introduzca el texto de un certificado PEM.',
    filter:
      '{{label}}: introduzca un solo filtro entre paréntesis que contenga el marcador del nombre de usuario.',
    attribute: '{{label}}: introduzca el nombre de un atributo del directorio.',
    baseDn:
      '{{label}}: introduzca un nombre distintivo, como DC=example,DC=com.',
    userFilter:
      '{{label}}: introduzca un filtro LDAP válido entre paréntesis, sin el marcador del nombre de usuario.',
  },
  syncErrors: {
    authenticatorInvalid:
      'No se puede usar la configuración del autenticador. Revísela en la página Autenticación.',
    connectionInvalid:
      'No se puede usar la configuración de conexión. Revísela en la configuración del origen.',
    baseDnMissing: 'Introduzca un DN base en la configuración del origen.',
    userFilterMissing:
      'Introduzca un filtro de usuarios en la configuración del origen.',
    baseDnNotFound:
      'El DN base no existe, está en otro servidor o la cuenta de servicio no puede verlo.',
    userFilterRefused: 'El directorio no acepta el filtro de usuarios.',
    accessDenied:
      'El directorio no permite que la cuenta de servicio lea el DN base. Compruebe la cuenta y sus permisos.',
    tooManyUsers:
      'Hay más de 10 000 usuarios que coinciden. Divídalos en varios orígenes, cada uno con su DN base o su filtro de usuarios.',
    tooManyUnits:
      'Hay más de 2500 unidades organizativas por debajo del DN base. Divídalas en varios orígenes, cada uno con su DN base.',
    serverLimit:
      'El servidor limita la cantidad de resultados, por lo que no se pudo leer todo. Aumente sus límites para la cuenta de servicio.',
    interrupted:
      'La lectura del directorio se interrumpió antes de completarse. Inténtelo de nuevo más tarde.',
    unitWithoutId:
      'Una unidad organizativa no tiene un ID externo utilizable. Compruebe el atributo del ID externo y los permisos de la cuenta de servicio.',
  },
  testFailures: {
    SERVICE_BIND_REFUSED:
      'El directorio rechazó la cuenta de servicio. Compruebe su DN y su contraseña.',
    BIND_FAILED: 'El directorio no pudo comprobar la cuenta de servicio.',
    SEARCH_FAILED:
      'El directorio no pudo buscar en la base de búsqueda de usuarios.',
    LDAP_RESULT: 'El directorio respondió con un error.',
    PERMISSION_SET_MISSING:
      'Un conjunto de permisos para usuarios nuevos ya no existe, por lo que quienes no tienen cuenta no pueden iniciar sesión. Elija otro.',
    RATE_LIMITED:
      'Demasiadas pruebas de conexión. Inténtelo de nuevo en un minuto.',
  },
  diagnostics: {
    CONNECTION_REFUSED: 'El servidor rechazó la conexión.',
    HOST_NOT_FOUND: 'No se pudo resolver el nombre de host.',
    HOST_UNREACHABLE: 'No se puede llegar al host.',
    CONNECTION_CLOSED: 'El servidor cerró la conexión.',
    TIMEOUT: 'El servidor no respondió a tiempo.',
    TLS_FAILED:
      'Falló el handshake TLS: el certificado del servidor no es de confianza o no coincide con el nombre de host.',
    STARTTLS_FAILED:
      'Falló StartTLS: el servidor lo rechazó, o su certificado no es de confianza o no coincide con el nombre de host.',
    SERVICE_BIND_REFUSED:
      'El directorio rechazó la cuenta de servicio (bindDn / bindPassword).',
    BIND_FAILED: 'Falló el bind con el resultado LDAP {{result}}.',
    SEARCH_BASE_MISSING: 'La base de búsqueda de usuarios no existe.',
    SEARCH_FAILED: 'Falló la búsqueda con el resultado LDAP {{result}}.',
    GROUPS_FAILED:
      'Falló la lectura de los grupos del usuario con el resultado LDAP {{result}}.',
    CA_UNREADABLE: 'No se puede leer el archivo del certificado CA.',
    INSECURE_TRANSPORT:
      'El servidor {{index}} no está cifrado y allowInsecureTransport está desactivado.',
    NO_SERVER: 'No hay ninguna URL de servidor utilizable configurada.',
    DEADLINE_EXCEEDED: 'El directorio no terminó dentro del tiempo límite.',
    LDAP_RESULT: 'El servidor respondió con el resultado LDAP {{result}}.',
    UNKNOWN: 'No se pudo usar el directorio.',
    USER_NOT_FOUND: 'Ningún usuario coincide con el filtro.',
    USER_AMBIGUOUS:
      'Más de un usuario coincide con el filtro; haz que coincida con una sola entrada.',
    USER_DISABLED: 'El usuario está deshabilitado en el directorio.',
    USER_NO_IDENTIFIER:
      'El usuario no tiene un identificador {{attribute}} utilizable.',
    USER_REFUSED: 'El usuario no puede iniciar sesión.',
    NOT_REACHED: 'No se llegó a este paso.',
    RESOLVED: 'Resuelto.',
    PARTLY_RESOLVED: 'Resuelto; sin resolver: {{hosts}}.',
    CONNECTED: 'Conectado a {{url}}.',
    CONNECTED_STARTTLS: 'Conectado a {{url}} y TLS iniciado.',
    SERVICE_BOUND: 'La cuenta de servicio inició sesión.',
    ANONYMOUS_BOUND: 'Vinculado de forma anónima.',
    NO_SEARCH_BASE:
      'Sin base de búsqueda de usuarios: los usuarios se vinculan directamente con la plantilla de DN.',
    SEARCH_BASE_READABLE: 'La base de búsqueda de usuarios se puede leer.',
    USER_FOUND: 'Se encontró {{dn}}.',
    GROUPS_NOT_READ: 'No se leen los grupos.',
    GROUPS_COUNTED: '{{count}} grupo(s).',
    GROUPS_INCOMPLETE:
      'No se pudieron leer todos los grupos del usuario: el directorio devolvió una lista parcial o remitió a otro servidor.',
    GROUPS_USERNAME_MISSING:
      'El filtro de búsqueda de grupos necesita el atributo {{attribute}} del usuario, que el directorio no devolvió.',
    DN_TEMPLATE_NOT_TESTED:
      'Los usuarios se vinculan directamente con la plantilla de DN; introduce un nombre de usuario para leer la entrada que indica.',
    DN_TEMPLATE_UNREADABLE:
      'La entrada {{dn}} no existe o no se puede leer sin la contraseña del usuario, así que no se probaron la búsqueda ni los grupos.',
    GROUPS_MAPPING_AMBIGUOUS:
      'La asignación por nombre {{group}} coincide con más de un grupo del usuario, así que se rechaza su inicio de sesión. Asigna esos grupos por su DN completo.',
    STRONGER_AUTH_REQUIRED:
      'El directorio rechaza un bind simple en esta conexión (strongerAuthRequired): usa ldaps:// o startTls; un controlador de dominio que exige la firma LDAP lo rechaza sobre LDAP sin cifrar.',
    CLIENT_CERT_UNREADABLE:
      'No se puede leer el certificado de cliente o su clave (tls.cert, tls.key).',
    CLIENT_CERT_REQUIRED:
      'El servidor cerró la conexión durante el protocolo TLS: puede exigir un certificado de cliente y no hay ninguno configurado (tls.cert, tls.key).',
    CLIENT_CERT_REJECTED:
      'El servidor rechazó el certificado de cliente presentado: no lo acepta (no lo emitió una CA en la que confía, caducó o fue revocado).',
    CLIENT_CERT_MAYBE_REJECTED:
      'Todos los servidores cerraron la conexión tras presentarse el certificado de cliente, sin decir por qué: puede que no acepten ese certificado (no lo emitió una CA en la que confían, caducó o fue revocado) o que la red cortara la conexión.',
  },
};

export default esES;
