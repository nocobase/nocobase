import type { AuthLdapResource } from './en-US.js';
import server from '../../locales/es-ES.js';

const esES: AuthLdapResource = {
  method: {
    title: 'LDAP / Active Directory',
    description:
      'Nombre de usuario y contraseña del directorio, comprobados por el servidor LDAP',
  },
  login: {
    label: 'LDAP',
    usernameLabel: 'Nombre de usuario del directorio',
    usernamePlaceholder: {
      activeDirectory: 'nombre, nombre@dominio o DOMINIO\\nombre',
      openldap: 'ID de usuario (uid)',
    },
    password: 'Contraseña',
    showPassword: 'Mostrar la contraseña',
    hidePassword: 'Ocultar la contraseña',
    submit: 'Iniciar sesión',
    usernameRequired: 'Introduzca su nombre de usuario.',
    passwordRequired: 'Introduzca su contraseña.',
  },
  authenticator: {
    connection: 'Conexión',
    attributes: 'Atributos',
    users: 'Personas que inician sesión',
    required: 'Este campo es obligatorio.',
    choose: 'Elegir…',
    locked: 'Lo define el despliegue y no se puede cambiar aquí.',
    server: 'Servidor {{index}}',
    serversHint:
      'ldaps://, o ldap:// cifrado con StartTLS. Los servidores se prueban en orden.',
    serverInvalid:
      'Introduzca una dirección ldaps:// o ldap:// formada por un host y un puerto opcional.',
    addServer: 'Añadir servidor',
    removeServer: 'Quitar el servidor {{index}}',
    bindDnHint:
      'La cuenta que busca a las personas. Sin ella, la búsqueda es anónima.',
    keepPassword: 'Déjelo vacío para conservar la contraseña guardada',
    passwordRequired: 'Introduzca la contraseña de la cuenta de servicio.',
    caHint:
      'Texto PEM de los certificados de confianza. Si está vacío, se usan los certificados del sistema.',
    externalIdHint:
      'Reconoce a cada persona del directorio. Tras un cambio, es posible que las cuentas vinculadas no puedan iniciar sesión, y los orígenes de sincronización que ya hayan escrito datos no podrán volver a sincronizar.',
    filterHint:
      '{{placeholder}} representa lo que se ha escrito. Si está vacío, se usa el filtro del tipo de directorio.',
    autoCreateHint:
      'Si está desactivado, solo pueden iniciar sesión las personas cuya cuenta ya está vinculada o se vincula con los ajustes de abajo.',
    linkBy: {
      username: 'Vincular una cuenta existente con el mismo nombre de usuario',
      email: 'Vincular una cuenta existente con el mismo correo electrónico',
    },
    linkWarning:
      'Si un nombre de usuario o un correo se reasigna, su nuevo titular inicia sesión en la cuenta existente.',
    syncEmailHint:
      'También sustituye la dirección usada para recuperar la cuenta.',
    setsNone: 'Ninguno',
    setsSearch: 'Buscar conjuntos de permisos',
    setsEmpty: 'No se encontraron conjuntos de permisos.',
    setsUnavailable: 'Para cambiarlo necesita permiso para ver los roles.',
    setHidden: 'Guardado, no se puede mostrar',
    setMissing: '{{name}} (no existe)',
    legacyTitle: 'Usa las cuentas del inicio de sesión LDAP existente',
    legacyDescription:
      'La aplicación ya inicia sesión con LDAP con el nombre {{name}}. Un método con el mismo nombre inicia sesión en las cuentas vinculadas allí.',
    legacyConfirm: 'Usar estas cuentas',
    legacyRequired: 'Confírmelo o elija otro nombre.',
  },
  syncSource: {
    externalIdHint:
      'Reconoce a cada persona y departamento del directorio. No se puede cambiar una vez escritos los datos.',
    bindDnHint:
      'La cuenta que lee los usuarios y las unidades organizativas que se sincronizan.',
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
      'Solo lectura. Cambia la sección ldap de la configuración o las variables de entorno LDAP_*, y vuelve a cargar la configuración o reinicia la aplicación.',
    enabled: 'Activado',
    disabled: 'Desactivado',
    issues: 'Corrige la configuración',
    warnings: 'Revisa la configuración',
    endpointMissing:
      'El inicio de sesión con LDAP está activado, pero la aplicación no lo ofrece: añade ldap(runtime) de @nocobase/app-plugin-auth-ldap/server a auth.plugins en server/config/auth.ts.',
    loading: 'Cargando',
    loadError: 'No se pudo cargar la configuración de LDAP.',
    retry: 'Reintentar',
    yes: 'Sí',
    no: 'No',
    none: 'Ninguno',
    connection: {
      title: 'Conexión',
      servers: 'Servidores',
      encryption: 'Cifrado',
      ldaps: 'LDAPS',
      startTls: 'StartTLS',
      unencrypted: 'Ninguno (las contraseñas viajan en texto claro)',
      insecureAllowed:
        'allowInsecureTransport está activado: las contraseñas pueden viajar por la red sin cifrar. Úsalo solo con un directorio de pruebas.',
      certificate: 'Certificado del servidor',
      verified: 'Verificado',
      verifiedWithCa: 'Verificado con la CA configurada',
      notVerified: 'Sin verificar',
      serviceAccount: 'Cuenta de servicio',
      anonymous: 'Anónima',
      passwordSet: 'contraseña configurada',
      passwordMissing: 'sin contraseña',
      timeouts: 'Tiempos de espera',
      timeoutValue:
        'conexión {{connect}} ms, operación {{operation}} ms, inicio de sesión completo {{deadline}} ms',
      clientCertificate: 'Certificado de cliente',
      clientCertificateSet:
        'Configurado (se presenta a los servidores que lo piden)',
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
      syncName: 'Actualizar el nombre al iniciar sesión',
      syncEmail: 'Actualizar el correo electrónico al iniciar sesión',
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
      matchByName: 'Hacer coincidir los grupos por nombre',
      mappings: 'Asignaciones de grupos',
      missingSet: '(no existe)',
    },
    test: {
      title: 'Probar la conexión',
      description:
        'Se conecta con la configuración anterior y usa las credenciales de la cuenta de servicio, si hay una configurada. Introduce un nombre de usuario para buscar también a ese usuario y ver sus grupos con los conjuntos de permisos que otorgan. No se envía la contraseña de ese usuario ni se inicia sesión en su nombre.',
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
      noPermission:
        'Probar la conexión requiere el permiso «Probar la conexión» del directorio LDAP, que tu rol no tiene.',
      groupsTitle:
        'Los grupos del usuario y los conjuntos de permisos que otorgan',
      noSets: 'ningún conjunto de permisos',
    },
    enabledWithErrors: 'Activado, con errores',
  },
  permissions: {
    directory: 'Directorio LDAP',
    testConnection: 'Probar la conexión',
  },
  audit: {
    operations: {
      testConnection: 'Probar la conexión LDAP',
    },
  },
  issues: {
    BOOLEAN: 'debe ser true o false.',
    TEXT: 'debe ser texto.',
    ONE_OF: 'debe ser uno de estos valores: {{values}}.',
    PROVIDER_ID:
      'debe empezar por una letra minúscula y contener solo letras minúsculas, dígitos y guiones (máximo 64).',
    NUMBER_RANGE: 'debe ser un número entero de {{min}} a {{max}}.',
    URL_LIST: 'debe ser una URL o una lista de URL.',
    URL_INVALID:
      'el servidor {{index}} no es una URL ldap:// o ldaps:// formada por un host y un puerto opcional; no debe incluir usuario, contraseña, ruta, consulta ni fragmento.',
    URL_TOO_MANY: 'incluye más de {{max}} servidores.',
    URL_INSECURE:
      'el servidor {{index}} usa ldap:// sin cifrar y sin startTls, por lo que las contraseñas viajarían por la red en texto claro. Usa ldaps:// o startTls, o define allowInsecureTransport para un directorio de pruebas.',
    STARTTLS_WITH_LDAPS:
      'solo se aplica a URL ldap://; una URL ldaps:// ya está cifrada.',
    CERTIFICATE_UNCHECKED:
      'es false, por lo que cualquiera entre la aplicación y el directorio puede leer las contraseñas. Configura tls.ca en su lugar, o define allowInsecureTransport para un directorio de pruebas.',
    INSECURE_ALLOWED:
      'está activado: las contraseñas pueden viajar sin cifrar o llegar a un servidor sin verificar. Úsalo solo con un directorio de pruebas.',
    PLACEHOLDER_UNKNOWN:
      'usa el marcador {{name}}; solo se puede usar {{allowed}}.',
    PLACEHOLDER_MISSING:
      'debe usar {{placeholders}}; de lo contrario, todos los inicios de sesión coinciden con las mismas entradas.',
    FILTER_SHAPE: 'debe ser un único filtro LDAP entre paréntesis.',
    ATTRIBUTE_NAME: 'debe ser un nombre de atributo.',
    IDENTIFIER_UNSUPPORTED:
      'debe ser objectGUID o entryUUID; los demás atributos, incluidos el DN y los binarios como objectSid, no son identificadores admitidos.',
    LINK_ATTRIBUTES: 'debe ser una lista de username y email.',
    PERMISSION_SETS: 'debe ser una lista de claves de conjuntos de permisos.',
    MAPPINGS: 'debe ser una lista de { group, permissionSets }.',
    MAPPING_NOT_DN:
      'la entrada {{index}} nombra un grupo por su nombre; escribe el DN completo del grupo o activa groups.matchByName.',
    MAPPING_INVALID_DN: 'la entrada {{index}} no es un DN válido.',
    MATCH_BY_NAME:
      'está activado: una asignación por nombre coincide con todos los grupos con ese nombre, en cualquier unidad organizativa. Es preferible usar DN completos.',
    REQUIRED: 'es obligatorio mientras LDAP esté activado.',
    SEARCH_BASE_REQUIRED:
      'es obligatorio mientras LDAP esté activado, salvo que se defina userDnTemplate.',
    BIND_PASSWORD_REQUIRED:
      'es obligatorio con bindDn; define LDAP_BIND_PASSWORD.',
    NESTED_NEEDS_AD:
      'requiere Active Directory; los demás directorios no tienen una regla de pertenencia transitiva.',
    CA_UNREADABLE: 'no es texto PEM ni un archivo legible.',
    AUTHORIZATION_MISSING:
      'requiere el plugin de autorización para asignar conjuntos de permisos; regístralo o elimina el ajuste.',
    ENDPOINT_MISSING:
      'es true, pero auth.plugins no tiene ningún plugin ldap(runtime). Añade ldap(runtime) de @nocobase/app-plugin-auth-ldap/server a auth.plugins en server/config/auth.ts.',
    ENDPOINT_DUPLICATE:
      'es true, pero auth.plugins contiene más de un ldap(runtime).',
    PERMISSION_SET_MISSING:
      'menciona conjuntos de permisos que no existen: {{keys}}. Se rechazan los inicios de sesión de los usuarios que los recibirían hasta que se creen.',
    LABEL:
      'debe asignar configuraciones regionales ({{locales}}) a texto no vacío.',
    ENDPOINT_FOREIGN:
      'no se puede aplicar: auth.plugins contiene un ldap(runtime) que no se creó con el runtime de esta aplicación. Créelo en el server/config/auth.ts de esta aplicación como ldap(runtime), con el runtime que recibe defineAuthConfig({ defaults: (runtime) => … }), y no comparta una instancia entre aplicaciones.',
    ENDPOINT_NOT_SERVED:
      'es true, pero el servicio de autenticación no sirve un único endpoint ldap(runtime) creado para esta aplicación. Añade ldap(runtime) de @nocobase/app-plugin-auth-ldap/server a auth.plugins en server/config/auth.ts.',
    PROVIDER_ID_RESERVED:
      'ya es el provider id de cuenta de otro método de inicio de sesión ({{method}}), cuyos vínculos de cuenta compartiría LDAP. Asigna a LDAP un id propio, como ldap o ldap-corp.',
    CLIENT_CERT_PAIR:
      'necesita tls.cert y tls.key: un certificado de cliente se presenta con su clave privada.',
    CLIENT_PASSPHRASE_WITHOUT_KEY: 'está configurado, pero tls.key no.',
    CLIENT_CERT_UNREADABLE:
      'no es texto PEM ni un archivo legible que contenga un certificado.',
    CLIENT_KEY_UNREADABLE:
      'no es texto PEM ni un archivo legible que contenga una clave privada, o falta su frase de contraseña (tls.passphrase) o es incorrecta.',
    CLIENT_KEY_MISMATCH: 'no es la clave privada del certificado de tls.cert.',
  },
  diagnostics: server.diagnostics,
};

export default esES;
