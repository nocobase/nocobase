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
    forbidden: 'Acceso denegado',
    unauthenticated: 'La sesión ha caducado',
  },
  pendingFeedback: {
    longWait: 'Está tardando más de lo habitual. Puedes seguir esperando.',
    working: 'Procesando…',
  },
  status: { loading: 'Cargando', refreshing: 'Actualizando' },
  storage: {
    title: 'Almacenamiento de archivos',
    navDescription:
      'Dónde se guardan los archivos subidos y qué funciones los guardan',
    description:
      'Gestiona dónde se guardan los archivos y consulta las funciones que usan cada disco.',
    checkAction: 'Comprobar almacenamiento',
    configureAction: 'Configurar almacenamiento',
    separator: ', ',
    refresh: 'Actualizar',
    refreshErrors: {
      failed: 'No se pudo actualizar. Se muestran los últimos datos cargados.',
      forbidden:
        'Ya no tienes permiso para ver el almacenamiento de archivos. Se muestran los últimos datos cargados.',
      unauthenticated:
        'Tu sesión ha caducado. Vuelve a iniciar sesión para actualizar. Se muestran los últimos datos cargados.',
    },
    justNow: 'hace un momento',
    back: 'Volver al almacenamiento de archivos',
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
      type: 'Tipo y ubicación',
      visibility: 'Visibilidad',
      maxFileSize: 'Tamaño máximo de archivo',
      usages: 'Funciones',
      status: 'Estado',
      feature: 'Función',
      collection: 'Tabla de archivos',
      disk: 'Guardado en',
      download: 'Descarga',
      files: 'Archivos',
      actions: 'Acciones',
    },
    default: 'Predeterminado',
    builtin: 'Integrado',
    builtinHelp:
      'Almacenamiento integrado del sistema. Está protegido y no se puede eliminar.',
    usageCount_one: '{{count}} función',
    usageCount_many: '{{count}} funciones',
    usageCount_other: '{{count}} funciones',
    drivers: { custom: 'Controlador personalizado' },
    location: {
      inApp: '{{path}} (en el directorio de la aplicación)',
      outsideApp: 'Fuera del directorio de la aplicación',
      bucketMissing: 'bucket sin definir',
      endpoint: 'endpoint {{host}}',
      domain: 'dominio {{host}}',
      unknown: 'Definido en el código',
      notDescribed: 'Sin descripción de su plugin',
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
      DRIVER_NOT_REGISTERED:
        'el plugin que ofrece este tipo de almacenamiento no está instalado o activado',
    },
    sources: {
      code: 'Código',
      config: 'Configuración',
      default: 'Valor predeterminado',
      store: 'Página de ajustes',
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
    configuration: 'Configuración básica',
    rowActions: 'Acciones de {{disk}}',
    viewDetails: 'Ver configuración y diagnóstico',
    unavailableActions: 'Acciones no disponibles',
    howToChange: 'Cómo cambiarlo',
    howToChangeIntro:
      'Define `drive.disks.{{disk}}` en `config.yml` y vuelve a desplegar la aplicación.',
    howToChangeNote:
      'También se admiten Alibaba Cloud OSS (`oss`) y controladores personalizados. Vuelve a desplegar tras el cambio y aumenta el límite del cuerpo de la solicitud del proxy inverso al menos hasta el tamaño máximo de archivo.',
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
      title: 'Comprobación de lectura y escritura',
      run: 'Comprobar disco',
      all: 'Comprobar todos los discos',
      announce: '{{disk}}: {{result}}',
      announceAll:
        'Se han comprobado todos los discos. Correctos: {{ok}}. Con fallos o sin ejecutar: {{failed}}.',
      leftBehind:
        'El archivo temporal {{key}} sigue en el disco. Elimínalo manualmente.',
      stepStatus: { passed: 'Correcto', failed: 'Fallido', skipped: 'Omitido' },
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
        existing: 'Leer un archivo existente',
      },
      details: {
        bytes: '{{bytes}} bytes coinciden',
        APPLICATION: 'Servido a través de la aplicación',
        PUBLIC: 'URL pública creada',
        SIGNED: 'URL firmada creada',
        deleted: 'Eliminado',
        skipped: 'Omitido',
        existing: 'Los archivos existentes se pueden leer',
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
        EXISTING_FILE_UNREADABLE:
          'No se pudo leer un archivo existente con estos ajustes',
        EXISTING_FILES_UNKNOWN:
          'No se pudieron enumerar los archivos que ya hay en este disco',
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
    filesValue_one: '{{files}} archivo ({{size}})',
    filesValue_many: '{{files}} archivos ({{size}})',
    filesValue_other: '{{files}} archivos ({{size}})',
    filesUnavailable: 'No se pudo contar',
    empty: {
      title: 'Ninguna función guarda archivos todavía',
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
    loadFailed: 'No se pudo cargar el almacenamiento de archivos',
    noDisks: {
      title: 'No hay ningún disco configurado',
      description:
        'Añade uno en `drive.disks` de `config.yml` y vuelve a desplegar.',
    },
    filesOnDisk: 'En {{disk}}: {{files}}',
    actions: {
      add: 'Añadir almacenamiento',
      edit: 'Editar',
      default: 'Establecer como predeterminado',
      restore: 'Restaurar los ajustes del despliegue',
      delete: 'Eliminar',
    },
    readonly: {
      storeDisabled:
        'El almacenamiento no se puede cambiar aquí porque esta aplicación tiene desactivado el guardado de ajustes durante la ejecución. Cambia `config.yml` y vuelve a desplegarla.',
      locked:
        'El almacenamiento no se puede cambiar aquí porque el despliegue bloquea estos ajustes.',
      notWritable:
        'El almacenamiento no se puede cambiar aquí porque el despliegue no permite guardar estos ajustes.',
    },
    reasons: {
      builtin: 'Este disco está integrado en la aplicación.',
      code: 'Este disco está definido en el código de la aplicación.',
      incomplete: 'Completa primero sus ajustes en el despliegue.',
      driver:
        'El plugin que ofrece este tipo de almacenamiento no está instalado o activado.',
      locked: 'El despliegue bloquea estos ajustes.',
      storeDisabled:
        'El guardado de ajustes durante la ejecución está desactivado.',
      notWritable: 'Estos ajustes no se pueden guardar aquí.',
      deployment: 'Este disco está definido en el despliegue. Quítalo allí.',
      readonly: 'Este disco no se puede cambiar aquí.',
      default: 'Es el disco predeterminado. Elige otro primero.',
      referenced: 'Lo usan los ajustes {{settings}}. Cámbialos primero.',
      written: 'Una función guarda sus archivos nuevos en este disco.',
      hasFiles: 'Todavía hay archivos guardados en este disco.',
      unknown: 'No se pudieron contar los archivos de este disco.',
      notPrivate: 'Solo un disco privado puede ser el predeterminado.',
      notConfigured: 'Completa primero sus ajustes.',
      checkFailed:
        'La última comprobación falló. Vuelve a comprobar el disco primero.',
      restorePublic:
        'Es el disco predeterminado y, al restaurarlo, pasaría a ser público. Elige otro primero.',
    },
    failures: {
      network:
        'No se pudo conectar con el servidor. Comprueba la conexión e inténtalo de nuevo.',
      conflict:
        'Otra persona ha cambiado los ajustes. Se han cargado los más recientes: revísalos e inténtalo de nuevo.',
      check: 'No se ha guardado: el almacenamiento no superó la comprobación.',
      overlap:
        'Este directorio se solapa con el del disco {{disk}}. Elige otro nombre.',
      notDeletable: 'El disco no se ha eliminado. {{reason}}',
      notFound: 'Este disco ya no existe.',
      notPrivate: 'Solo un disco privado puede ser el predeterminado.',
      readonly: 'Este disco no se puede cambiar aquí.',
      busy: 'Se está guardando otro cambio. Inténtalo de nuevo en un momento.',
      unsealed:
        'No se pueden guardar las credenciales porque esta aplicación no tiene una clave para cifrarlas. Pide al administrador del servidor que configure una.',
      forbidden:
        'No tienes permiso para cambiar el almacenamiento de archivos.',
      unauthenticated: 'Tu sesión ha caducado. Vuelve a iniciar sesión.',
      failed: 'Algo ha salido mal. No se ha guardado nada.',
    },
    form: {
      addTitle: 'Añadir almacenamiento',
      editTitle: 'Editar almacenamiento',
      addDescription:
        'Los ajustes se comprueban en el almacenamiento antes de guardarse.',
      type: 'Tipo de almacenamiento',
      name: 'Nombre',
      namePlaceholder: 'nombre',
      nameHelp:
        'Letras, números, guiones y guiones bajos, empezando por una letra. No se puede cambiar después.',
      advanced: 'Ajustes avanzados',
      choose: 'Elegir',
      fixed: 'No se puede cambiar una vez creado el disco.',
      setByDeployment: 'El despliegue define este valor.',
      builtin:
        'Este almacenamiento está integrado, así que solo se puede cambiar el tamaño máximo de archivo.',
      defaultPrivate:
        'El almacenamiento predeterminado debe ser privado. Para hacer público este, establece primero otro como predeterminado.',
      addressChanged: 'La dirección cambió. Vuelve a introducir este valor.',
      secretSet: 'Definido. Déjalo vacío para conservarlo.',
      secretRemoved: 'Se quitará al guardar',
      removeSecret: 'Quitar',
      removeSecretOf: 'Quitar {{field}}',
      keepSecret: 'Conservar',
      keepSecretOf: 'Conservar {{field}}',
      test: 'Probar conexión',
      testOk: 'La conexión funciona.',
      testFailed: 'La prueba de conexión ha fallado.',
      close: 'Cerrar',
      cancel: 'Cancelar',
      add: 'Añadir',
      save: 'Guardar',
      discardTitle: '¿Descartar los cambios sin guardar?',
      discardDescription: 'Tus cambios no se han guardado y se perderán.',
      discard: 'Descartar cambios',
      keepEditing: 'Seguir editando',
      errors: {
        required: 'Introduce un valor.',
        name: 'Empieza por una letra y usa solo letras, números, guiones y guiones bajos, hasta 100 caracteres.',
        nameTaken: 'Ya existe un disco con este nombre.',
        number: 'Introduce un número.',
        min: 'Introduce {{min}} o más.',
        max: 'Introduce {{max}} o menos.',
      },
    },
    confirm: {
      visibility: {
        public: {
          title: '¿Cambiar la visibilidad a pública?',
          description:
            'Cambiar la visibilidad no actualiza automáticamente los permisos de los archivos que ya están en este almacenamiento. Al hacerlo público, los archivos privados antiguos quedarán expuestos y los que se suban a partir de entonces también serán públicos.',
          confirm: 'Hacer público',
        },
        private: {
          title: '¿Cambiar la visibilidad a privada?',
          description:
            'Cambiar la visibilidad no actualiza automáticamente los permisos de los archivos que ya están en este almacenamiento. Al hacerlo privado, los enlaces directos públicos antiguos dejarán de funcionar.',
          confirm: 'Hacer privado',
        },
      },
      default: {
        title: '¿Establecer {{disk}} como predeterminado?',
        description:
          'Las nuevas subidas que usan el disco predeterminado irán a {{disk}} en lugar de a {{current}}. Los archivos existentes no se mueven. Antes se comprueba el disco.',
      },
      restore: {
        title: '¿Restaurar los ajustes del despliegue de {{disk}}?',
        description:
          'Se descartan los cambios guardados en esta página y se vuelven a aplicar los ajustes del despliegue. Antes se comprueba el disco.',
      },
      delete: {
        title: '¿Eliminar {{disk}}?',
        description:
          'Solo se eliminan los ajustes. El contenido del propio almacenamiento se conserva.',
      },
    },
    saved: {
      added: 'Almacenamiento {{disk}} añadido',
      updated: 'Almacenamiento {{disk}} actualizado',
      default: '{{disk}} es ahora el disco predeterminado',
      restore: 'Ajustes del despliegue de {{disk}} restaurados',
      delete: 'Almacenamiento {{disk}} eliminado',
      later: 'Surte efecto cuando se reinicie la aplicación.',
      shadowed: 'El despliegue define otro valor, que se sigue aplicando.',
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
};

export default esES;
