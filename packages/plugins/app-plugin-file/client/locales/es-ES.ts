import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  listFeedback: {
    clear: 'Borrar filtros',
    loading: 'Cargando',
    refreshFailed: 'Error al actualizar; se muestran los datos anteriores',
    retry: 'Reintentar',
    retrying: 'Reintentando…',
    signIn: 'Iniciar sesión',
    empty: 'Aún no hay datos',
    noResults: 'Sin resultados',
    forbidden: 'Acceso denegado',
    unauthenticated: 'La sesión ha caducado',
    failed: 'No se pudo cargar la lista',
  },
  pendingFeedback: {
    longWait: 'Está tardando más de lo habitual. Puedes seguir esperando.',
    working: 'Procesando…',
  },
  status: {
    loading: 'Cargando',
    refreshing: 'Actualizando',
  },
  storage: {
    title: 'Almacenamiento de archivos',
    navDescription:
      'Dónde se guardan los archivos subidos y qué funciones los guardan',
    description:
      'Consulta la configuración del almacenamiento y las funciones que usan cada disco.',
    checkAction: 'Comprobar almacenamiento',
    refresh: 'Actualizar',
    refreshing: 'Actualizando…',
    refreshErrors: {
      failed: 'No se pudo actualizar. Se muestran los últimos datos cargados.',
      forbidden:
        'Ya no tienes permiso para ver el almacenamiento de archivos. Se muestran los últimos datos cargados.',
      unauthenticated:
        'Tu sesión ha caducado. Vuelve a iniciar sesión para actualizar. Se muestran los últimos datos cargados.',
    },
    justNow: 'hace un momento',
    back: 'Volver al almacenamiento de archivos',
    emptyDisks:
      'No hay ningún disco configurado. Añade uno en `drive.disks` de `config.yml` y vuelve a desplegar.',
    tabs: { disks: 'Almacenamiento', usages: 'Funciones' },
    hints: {
      title_one: '{{count}} aviso',
      title_many: '{{count}} avisos',
      title_other: '{{count}} avisos',
      incomplete:
        'El disco {{disk}} no está configurado por completo ({{problems}}): no causa problemas mientras no se use y falla cuando se elige.',
    },
    columns: {
      name: 'Nombre',
      type: 'Tipo · ubicación',
      visibility: 'Visibilidad',
      maxFileSize: 'Tamaño máximo de archivo',
      usages: 'Funciones',
      status: 'Estado',
      feature: 'Función',
      collection: 'Tabla de archivos',
      disk: 'Guardado en',
      download: 'Descarga',
      files: 'Archivos',
      setting: 'Ajuste',
      value: 'Valor actual',
      source: 'Origen',
      actions: 'Acciones',
    },
    default: 'Predeterminado',
    usageCount_one: '{{count}} función',
    usageCount_many: '{{count}} funciones',
    usageCount_other: '{{count}} funciones',
    drivers: {
      fs: 'Disco local',
      s3: 'Almacenamiento compatible con S3',
      oss: 'Alibaba Cloud OSS',
      custom: 'Controlador personalizado',
    },
    location: {
      inApp: '{{path}} (en el directorio de la aplicación)',
      outsideApp: 'Fuera del directorio de la aplicación',
      bucketMissing: 'bucket sin definir',
      endpoint: 'endpoint {{host}}',
      domain: 'dominio {{host}}',
      unknown: 'Definido en el código',
    },
    visibility: {
      private: 'Privado',
      public: 'Público',
      privateLong: 'Privado: solo se descarga a través de la aplicación',
      publicLong: 'Público: cualquiera con la URL puede descargarlo',
      unknown: 'Lo decide el controlador',
    },
    urls: {
      application: 'Servido por la aplicación (stream)',
      public: 'URL pública',
      signed: 'URL firmada que caduca',
    },
    status: {
      ok: 'Lectura y escritura correctas',
      failed: 'Comprobación fallida',
      incomplete: 'Configuración incompleta',
      unchecked: 'Sin comprobar',
      checkedAgo: 'Comprobado {{time}}',
    },
    problems: {
      LOCATION_MISSING: 'location está vacío',
      BUCKET_MISSING: 'bucket está vacío',
      REGION_MISSING: 'region está vacío',
      CREDENTIALS_MISSING: 'faltan las credenciales',
      REGION_INVALID: 'region debe tener la forma oss-<region>',
      CREDENTIALS_INVALID:
        'las credenciales mezclan dos orígenes o no son válidas',
      SETTINGS_INVALID: 'timeout o domain no es válido',
      NOT_LOADED: 'la aplicación no lo ha cargado',
    },
    sources: {
      code: 'Código',
      config: 'Configuración',
      default: 'Valor predeterminado',
    },
    settings: {
      driver: 'Tipo',
      location: 'Ubicación',
      visibility: 'Visibilidad',
      maxFileSize: 'Tamaño máximo de archivo',
      urls: 'Enlaces de descarga',
    },
    backToList: 'Almacenamiento de archivos',
    defaultSubtitle:
      'Las nuevas subidas se guardan aquí de forma predeterminada.',
    notDefaultSubtitle: 'Solo lo usan las funciones que lo indican.',
    notFound: 'El disco {{disk}} no está configurado.',
    howToChange: 'Cómo cambiarlo',
    howToChangeNote:
      'También se admiten Alibaba Cloud OSS (`oss`) y controladores personalizados. Vuelva a desplegar tras el cambio y aumente el límite del cuerpo de la solicitud del proxy inverso al menos hasta el tamaño máximo de archivo.',
    snippet: {
      copy: 'Copiar',
      copied: 'Copiado',
      copyFailed: 'No se pudo copiar',
      default:
        'las nuevas subidas se guardan aquí; los archivos existentes no se mueven',
      location: 'un directorio, relativo al directorio de la aplicación',
      endpoint: 'solo para un servicio compatible con S3',
      ossRegion: 'siempre con la forma oss-<region>',
      ossDomain: 'dominio HTTPS personalizado, opcional',
      custom: 'el controlador de este disco se define en el código',
      maxFileSize: 'tamaño máximo de un archivo, en MB',
      s3Credentials:
        'omítelo para usar la cadena predeterminada del SDK de AWS, como un rol de IAM',
      ossCredentials:
        'o provider: aliyun-ecs-ram-role en lugar de las claves, nunca ambos',
    },
    check: {
      title: 'Comprobación',
      run: 'Comprobar',
      rerun: 'Comprobar de nuevo',
      all: 'Comprobar todos los discos',
      allRunning: 'Comprobando discos…',
      runDisk: 'Comprobar {{disk}}',
      announce: '{{disk}}: {{result}}',
      announceAll:
        'Se han comprobado todos los discos. Correctos: {{ok}}. Con fallos o sin ejecutar: {{failed}}.',
      leftBehind:
        'El archivo temporal {{key}} sigue en el disco. Elimínalo manualmente.',
      stepStatus: {
        passed: 'Correcto',
        failed: 'Fallido',
        skipped: 'Omitido',
      },
      running: 'Comprobando…',
      failed: 'No se pudo ejecutar la comprobación.',
      never:
        'Este disco no se ha comprobado en esta instancia desde que se inició.',
      scope:
        'Solo se escribe, lee y elimina un archivo temporal en el directorio `nocobase-check/` del disco; los archivos de negocio no se tocan. Con varias instancias, solo se comprueba esta instancia.',
      steps: {
        write: 'Escribir un archivo temporal',
        read: 'Leerlo y comparar',
        url: 'Crear un enlace de descarga',
        delete: 'Eliminar el archivo temporal',
      },
      details: {
        bytes: '{{bytes}} bytes coinciden',
        APPLICATION: 'Servido a través de la aplicación',
        PUBLIC: 'URL pública creada',
        SIGNED: 'URL firmada creada',
        deleted: 'Eliminado',
        skipped: 'Omitido',
      },
      reasons: {
        CONFIG_INCOMPLETE: 'Configuración incompleta: {{detail}}',
        DISK_UNAVAILABLE: 'No se pudo abrir el disco',
        WRITE_FAILED: 'Falló la escritura',
        READ_FAILED: 'Falló la lectura',
        CONTENT_MISMATCH: 'El contenido leído es distinto',
        URL_FAILED: 'No se pudo crear ningún enlace',
        DELETE_FAILED: 'Falló la eliminación',
        unknown: 'Fallido',
      },
    },
    usedBy: 'Funciones que usan este disco',
    noUsagesOnDisk: 'Ninguna función guarda archivos en este disco.',
    download: {
      authenticated: 'Inicio de sesión y permiso',
      public: 'Enlace público',
    },
    diskDefault: 'Predeterminado ({{disk}})',
    diskConfig: '{{path}} → {{disk}}',
    diskConfigDefault: '{{path}} → Predeterminado ({{disk}})',
    plugin: 'Plugin {{plugin}}',
    application: 'Aplicación',
    filesValue_one: '{{files}} archivo · {{size}}',
    filesValue_many: '{{files}} archivos · {{size}}',
    filesValue_other: '{{files}} archivos · {{size}}',
    filesUnavailable: 'No se pudo contar',
    empty: {
      title: 'Ninguna función guarda archivos todavía',
      description:
        'Las tablas de archivos las crean los plugins o el código de la aplicación. Cuando se instala un plugin con adjuntos (como proyectos, bases de conocimiento o agentes), aparece aquí sin más configuración.',
      defaultDisk:
        'La configuración de almacenamiento sigue aplicándose: las tablas de archivos que se añadan después guardarán los archivos en {{disk}} de forma predeterminada.',
    },
    notes: {
      changeDefault:
        'Cambiar el disco predeterminado solo afecta a las nuevas subidas.',
      deleteRecords: 'Eliminar un registro no elimina su archivo del disco.',
      publicLinks:
        'Cualquiera que conozca un enlace público puede abrirlo sin iniciar sesión. Los archivos sensibles deben servirse mediante las rutas autenticadas propias del plugin.',
      noBrowser:
        'No hay un explorador de archivos global: los archivos pertenecen a sus funciones y se consultan según los permisos de cada función.',
      readOnly:
        'Las funciones las declara el código del plugin o de la aplicación (tabla de archivos, disco, método de descarga). Esta lista es de solo lectura; aquí no se pueden crear tablas de archivos.',
    },
  },
  'files.ooxmlLoadFailed': 'No se puede procesar este archivo Office Open XML.',
  'files.ooxmlLoadTimedOut':
    'La vista previa no terminó de cargarse en {{minutes}} minutos.',
  'files.previewRequestFailed':
    'La solicitud de vista previa falló ({{status}}).',
  uploadFailed: 'Falló la carga del archivo.',
  fileLimitReached: 'Se alcanzó el número máximo de archivos.',
  fileTooLarge: 'El archivo excede el tamaño máximo.',
  fileTypeNotAllowed: 'El tipo de archivo no está permitido.',
  removalFailed: 'Falló la eliminación del archivo.',
  urlNotAllowed: 'La URL del archivo no está permitida.',
  downloadFailed: 'Falló la descarga del archivo.',
  invalidUrl: 'Falta la URL del archivo o no está permitida.',
  pdfPreviewFailed: 'No se puede cargar la vista previa del PDF.',
  pdfPreviewMarkup:
    'La URL del archivo devolvió HTML o XML en lugar de un PDF.',
  previewFailed: 'No se puede cargar la vista previa del archivo.',
  'files.empty': 'Sin archivos.',
  'files.preview': 'Vista previa',
  'files.download': 'Descargar',
  'files.remove': 'Quitar',
  'files.chooseMany': 'Elegir archivos',
  'files.chooseOne': 'Elegir archivo',
  'files.retry': 'Reintentar',
  'files.done': 'Hecho',
  'files.uploading': 'Subiendo',
  'files.failed': 'Falló',
  'files.pending': 'Pendiente',
  'files.previous': 'Archivo anterior',
  'files.next': 'Siguiente archivo',
  'files.loadingPreview': 'Cargando vista previa...',
  'files.downloadFile': 'Descargar archivo',
  'files.previewUnavailable':
    'La vista previa no está disponible para este tipo de archivo.',
  'files.imageFailed':
    'Esta imagen no se pudo mostrar. Puede que esté dañado o tenga un formato no compatible.',
  'files.officeFailed': 'Office Online no pudo cargar este archivo.',
  'files.officeUrl':
    'Office Online requiere una URL de archivo absoluta accesible desde Internet.',
  'files.cancelFile': 'Cancelar {{filename}}',
  'files.status.uploading': 'Subiendo',
  'files.status.pending': 'Pendiente',
  'files.status.error': 'Falló',
  configForms: {
    section: {
      title: 'Almacenamiento de archivos',
      description:
        'Discos donde se guardan los archivos y disco predeterminado para las nuevas subidas',
      disks: 'Discos de almacenamiento',
    },
    links: {
      configure: 'Configurar discos',
    },
    setDefault: 'Hacer predeterminado',
    check: {
      run: 'Probar conexión',
      pending:
        'Este disco aún no está en marcha. Pruébalo tras el reinicio que lo aplique.',
      pendingNote:
        'Los discos pendientes de reinicio se pueden probar cuando el reinicio los aplique.',
    },
    variants: {
      fs: {
        title: 'Disco local',
        description: 'Un directorio del servidor de la aplicación',
        hint: 'Un disco añadido aquí guarda los archivos en storage/uploads/: indica su ubicación con una ruta relativa como storage/uploads/archive. Otros directorios solo se definen en config.yml.',
      },
      s3: {
        title: 'Amazon S3 o compatible',
        description:
          'Amazon S3, MinIO, Cloudflare R2 y otros servicios compatibles con S3',
        hint: 'Deja vacías las claves de acceso para usar la cadena de credenciales predeterminada del SDK de AWS, como el rol IAM del servidor. Indica el endpoint solo para un servicio compatible con S3.',
      },
      oss: {
        title: 'Alibaba Cloud OSS',
        description: 'Servicio de almacenamiento de objetos de Alibaba Cloud',
        hint: 'Usa un par AccessKey o define el proveedor de credenciales como aliyun-ecs-ram-role para usar el rol RAM de la instancia ECS, nunca ambos. La región siempre tiene la forma oss-<region>, como oss-cn-hangzhou.',
      },
    },
    fields: {
      default: {
        title: 'Disco predeterminado',
        description:
          'Dónde se guardan las nuevas subidas; los archivos existentes no se mueven.',
      },
      visibility: {
        title: 'Visibilidad',
        description:
          'private: descargar requiere sesión y permiso. public: los archivos tienen enlaces públicos.',
      },
      maxFileSizeMb: {
        title: 'Tamaño máximo de archivo (MB)',
        description: 'El archivo más grande que acepta este disco.',
      },
      location: {
        title: 'Ubicación',
        description:
          'Una ruta relativa dentro de storage/uploads/, como storage/uploads/archive.',
      },
      url: {
        title: 'URL pública',
        description:
          'Desde dónde se sirven los archivos públicos, si un servidor web sirve este directorio.',
      },
      bucket: {
        title: 'Bucket',
      },
      region: {
        title: 'Región',
        description: 'Por ejemplo, us-east-1.',
      },
      ossRegion: {
        title: 'Región',
        description: 'Siempre oss-<region>, como oss-cn-hangzhou.',
      },
      accessKeyId: {
        title: 'ID de clave de acceso',
      },
      secretAccessKey: {
        title: 'Clave de acceso secreta',
        description:
          'Se guarda cifrada. Deja ambas claves vacías para usar un rol IAM.',
      },
      accessKeySecret: {
        title: 'Secreto de AccessKey',
        description:
          'Se guarda cifrado. Deja ambas claves vacías al usar un rol RAM de ECS.',
      },
      endpoint: {
        title: 'Endpoint',
        description:
          'Solo para un servicio compatible con S3, como https://minio.example.com.',
      },
      cdnUrl: {
        title: 'URL de CDN',
        description: 'Una CDN delante del bucket, para los enlaces públicos.',
      },
      forcePathStyle: {
        title: 'URL de estilo ruta',
        description:
          'La necesitan algunos servicios compatibles con S3, como MinIO.',
      },
      domain: {
        title: 'Dominio propio',
        description: 'Un dominio HTTPS propio opcional vinculado al bucket.',
      },
      internal: {
        title: 'Red interna',
        description:
          'Accede a OSS por la red interna de Alibaba Cloud desde ECS de la misma región.',
      },
      credentialsProvider: {
        title: 'Proveedor de credenciales',
        description:
          'aliyun-ecs-ram-role usa el rol RAM de la instancia ECS en lugar de un AccessKey.',
      },
      roleName: {
        title: 'Nombre del rol RAM',
        description:
          'El rol RAM de ECS que se usa; vacío usa el rol asociado a la instancia.',
      },
    },
  },
};

export default esES;
