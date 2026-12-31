import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  fileUsage: 'Archivos de la base de conocimiento',
  indexing: {
    failedDocumentCount: 'Documentos fallidos: {{count}}',
    enabled: 'Activar indexación',
    enabledHint:
      'Desactive para usar solo búsqueda de texto. Los cambios se aplican al guardar.',
    chooseInstance: 'Selecciona una instancia de índice',
    documentProgress: 'Documentos indexados',
    pendingDocuments: 'Documentos pendientes',
    failedDocuments: 'Documentos fallidos',
    preparedChunks: 'Fragmentos preparados',
    committedChunks: 'Fragmentos confirmados',
    agentPrompt:
      'Ayúdame a configurar el índice de la base de conocimiento de esta aplicación NocoBase 3.\n\nLee AGENTS.md y comprueba los tipos de índice (type) realmente disponibles. Hay dos opciones de base de datos vectorial: SQLite con sqlite-vec (type sqlite-vec, archivo local) y PostgreSQL con pgvector (type pgvector, requiere la extensión vector). Explica las opciones y sus requisitos para este despliegue y deja que elija antes de continuar.\n\nDespués de elegir, pide la ruta del archivo para SQLite o la conexión y el estado de la extensión vector para PostgreSQL. No muestres contraseñas ni claves API.\n\nMuestra la configuración propuesta y espera mi confirmación antes de escribirla en knowledge.indexing dentro de config.yaml. Conserva los otros ajustes. Si la aplicación ya usa config.yml, edita ese archivo sin crear otro.\n\nValida la configuración de forma segura y explica cómo reiniciar la aplicación. Pide permiso antes de reiniciar o instalar dependencias. Después guíame para volver a los ajustes, activar el índice, elegir la instancia y un modelo de embeddings y guardar. Las llamadas a modelos de pago y la reconstrucción del índice también requieren mi confirmación.',
    databases: {
      sqlite: {
        name: 'Base de datos vectorial SQLite',
        description:
          'Usa la extensión vectorial sqlite-vec para guardar el índice en un archivo SQLite local del servidor de la aplicación. No necesita un servicio de base de datos aparte; adecuada para un solo servidor.',
      },
      pgvector: {
        name: 'Base de datos vectorial PostgreSQL',
        description:
          'Usa pgvector para guardar y buscar vectores en PostgreSQL. Necesita una conexión a la base de datos y la extensión vector habilitada. Adecuada para servicios PostgreSQL existentes o índices compartidos entre servidores.',
      },
    },
    setupTitle: 'Pasos de configuración',
    setup: {
      instance:
        'Abre config.yaml y añade una instancia en knowledge.indexing con nombre, tipo y ruta del archivo local o datos de conexión.',
      restart:
        'Guarda el archivo y reinicia la aplicación para cargar la configuración.',
      enable:
        'Vuelve a abrir los ajustes del índice, actívalo, selecciona la nueva instancia y un modelo de embeddings y guarda.',
    },
    agentHandoff:
      'Si no conoces los archivos de configuración, copia las instrucciones siguientes para un Agent de desarrollo.',
    global: 'Todos los espacios de conocimiento',
    back: 'Volver al conocimiento',
    configuration: 'Configuración del índice',
    typeHint:
      'Las instancias se agrupan por type. Cada tipo define su formulario y si necesita un modelo Embedding.',
    typeForm: 'Formulario dinámico de este tipo',
    openPage: 'Abrir página de configuración',
    emptyTitle: 'Configura primero una base de datos vectorial',
    emptyDescription:
      'El índice necesita una base de datos vectorial para guardar y buscar vectores de documentos. Elige una de estas opciones y añádela al config.yaml de la aplicación:',
    agentTitle: 'Instrucciones de configuración',
    copyPrompt: 'Copiar instrucciones',
    promptCopied:
      'Instrucciones copiadas. No se ha ejecutado ninguna operación.',
    promptCopyFallback:
      'No se puede copiar automáticamente. El texto está seleccionado para copiarlo manualmente.',
    promptLabel: 'Prompt para tu agente de desarrollo',
    rebuildHint: 'Los cambios requieren reconstruir el índice',
    editHint: 'Modifique la configuración para guardar',
    confirmRetryEmbedding:
      'Reintentar solo documentos fallidos de todos los espacios. No se repite el trabajo completado; puede haber costes de Embedding.',
    confirmRetry:
      'Reintentar solo documentos fallidos de todos los espacios. No se repite el trabajo completado, pero se utilizan recursos del servicio.',
    confirmResources:
      'Se reconstruirán los índices de todos los espacios. Este tipo no llama a Embedding, pero consume almacenamiento y recursos. El índice publicado sigue disponible hasta que el nuevo esté listo.',
    deploymentPg:
      'La conexión, el esquema y el prefijo de tabla se gestionan en la configuración del despliegue.',
    deploymentFile:
      'La ruta del archivo del índice se gestiona en la configuración del despliegue.',
    errors: {
      configurationChanged:
        'La configuración del índice o del modelo ha cambiado. El trabajo anterior no puede reintentarse con la nueva configuración. Revísala y reconstruye todos los espacios si es necesario (puede generar costes de Embedding).',
      modelAuth:
        'Falló la autenticación de Embedding. Revisa la clave de API, los permisos y la región del endpoint.',
      modelQuota:
        'Se agotó la cuota o el saldo de Embedding. Revisa la cuenta antes de reintentar.',
      modelRateLimit:
        'El servicio de Embedding limita las solicitudes. Espera antes de reintentar.',
      modelConfig:
        'El modelo de Embedding guardado no está disponible, ha cambiado o no es compatible. Revisa el servicio y el modelo.',
      modelInput:
        'La entrada de Embedding es demasiado larga. Revisa el tamaño de los fragmentos.',
      modelPolicy:
        'El servicio de Embedding rechazó la entrada por su política de contenido. Revisa el contenido afectado.',
      modelResponse:
        'El servicio de Embedding devolvió vectores no válidos. Revisa la compatibilidad y las dimensiones.',
      modelUnavailable:
        'No se puede acceder al servicio de Embedding o no está disponible temporalmente. Revisa el endpoint y la red.',
      storageAuth:
        'Falló la autenticación del almacenamiento del índice. Revisa el usuario, la contraseña y la conexión.',
      storagePermission:
        'El almacenamiento del índice denegó la operación o es de solo lectura. Revisa los permisos del esquema y las tablas.',
      storageSchema:
        'La base de datos, el esquema o una tabla necesaria del índice no están disponibles. Revisa el despliegue y el esquema.',
      storageUnavailable:
        'No se puede acceder al almacenamiento del índice o se interrumpió la conexión. Revisa la dirección, el puerto y la red.',
      storageBusy:
        'El almacenamiento del índice está ocupado o hubo un conflicto de transacción. Espera al reintento automático.',
      timeout:
        'La indexación agotó el tiempo de espera. Revisa el almacenamiento y el servicio de modelos antes de reintentar.',
      vectorExtension:
        'Falta la extensión vector de PostgreSQL. Pide al administrador de la base de datos que la instale.',
      ownership:
        'La propiedad o la estructura del destino del índice no coincide. Revisa la instancia; no elimines tablas ajenas.',
      dependencies:
        'No está disponible una instancia, una extensión o la configuración de jobs de la aplicación. Revisa el despliegue y reinicia si es necesario.',
    },
    invalidValue: 'Revisa este valor.',
    title: 'Configuración del índice de conocimiento',
    description:
      'Configura la indexación de búsqueda para todos los espacios de conocimiento.',
    progress: 'Progreso de indexación',
    instance: 'Instancia de indexación',
    off: 'Desactivado — solo búsqueda de texto',
    missingForm:
      'El formulario de esta instancia no está disponible. Se conservan las opciones guardadas.',
    statusFailed: 'No se pudo actualizar el estado del índice.',
    loadFailed:
      'No se ha podido cargar la configuración del índice. Comprueba tus permisos e inténtalo de nuevo.',
    saveFailed: 'La solicitud no fue aceptada. Se conservó el borrador.',
    conflict:
      'La configuración del índice cambió en otro lugar. Vuelve a cargar la última versión sin descartar tu borrador, revísala y guarda de nuevo.',
    saved: 'Solicitud aceptada. La indexación continúa en segundo plano.',
    workFailed:
      'Fallaron algunas tareas de indexación. Revisa la instancia y el servicio de modelos y vuelve a intentarlo.',
    rebuild: 'Reconstruir todos los espacios',
    retry: 'Reintentar tareas fallidas',
    confirmTitle: 'Confirmar cambio global del índice',
    confirmRebuild:
      'Afecta a todos los espacios y puede volver a generar los vectores de todos los documentos, generar costes del modelo y necesitar más almacenamiento. El índice actual sigue disponible hasta que el nuevo esté listo.',
    confirmDisable:
      'Desactiva la búsqueda por índice en todos los espacios. La búsqueda de texto sigue disponible. La limpieza se ejecuta en segundo plano.',
    discardTitle: '¿Descartar cambios sin guardar?',
    discardDescription:
      'Se perderá la configuración del índice que no haya guardado.',
    discard: 'Descartar cambios',
    confirm: 'Confirmar',
    documents:
      'Documentos: {{done}} / {{total}} · Pendientes: {{pending}} · Fallidos: {{failed}}',
    chunks: 'Fragmentos preparados: {{prepared}} · Confirmados: {{committed}}',
    availability: {
      disabled: 'Desactivado — solo búsqueda de texto',
      unavailable:
        'Índice no disponible — la búsqueda de texto sigue disponible',
      building: 'Creando índice',
      ready: 'Índice listo',
      degraded: 'Índice degradado — la búsqueda de texto sigue disponible',
    },
    table: 'Nombre de tabla',
    modelService: 'Servicio de modelos',
    model: 'Modelo de embeddings',
    chooseService: 'Elegir un servicio de modelos',
    chooseModel: 'Selecciona o escribe el nombre del modelo',
    loadingModels: 'Cargando modelos de embeddings…',
    modelsUnavailable:
      'Los modelos de embeddings no están disponibles. Comprueba el servicio y vuelve a intentarlo.',
  },
  access: {
    businessSection: 'Conocimiento',
    settingsSection: 'Conocimiento',
    settings: {
      indexing: {
        title: 'Indexación del conocimiento',
        read: 'Ver',
        configure: 'Configurar',
        rebuild: 'Reconstruir',
      },
    },
    businesses: {
      knowledge: {
        title: 'Conocimiento',
        description: 'Los documentos de cada espacio de conocimiento.',
        actions: {
          read: {
            title: 'Leer conocimiento',
            description:
              'Leer el conocimiento del sistema y el de los espacios vinculados al usuario',
            related: 'Leer (vinculados)',
            allDescription:
              'Leer el conocimiento de todos los espacios, incluido el del sistema.',
            relatedLabel: 'Espacios relacionados conmigo',
            relatedHint:
              'La aplicación decide qué espacios se relacionan con quién',
            all: 'Leer (todo)',
          },
          propose: {
            title: 'Proponer conocimiento',
            description:
              'Proponer cambios que decide alguien con permiso de edición; es lo máximo que se puede conceder a los agentes',
            related: 'Proponer (vinculados)',
            allDescription:
              'Proponer cambios en todos los espacios para que los revise un editor.',
            relatedLabel: 'Espacios relacionados conmigo',
            relatedHint:
              'La aplicación decide qué espacios se relacionan con quién',
            all: 'Proponer (todo)',
          },
          edit: {
            title: 'Editar conocimiento',
            description:
              'Editar, archivar, marcar como verificado y decidir propuestas; para el conocimiento del sistema se necesita «todo»',
            related: 'Editar (vinculados)',
            allDescription:
              'Editar, archivar, verificar y revisar propuestas en todos los espacios, incluido el del sistema.',
            relatedLabel: 'Espacios relacionados conmigo',
            relatedHint:
              'La aplicación decide qué espacios se relacionan con quién',
            all: 'Editar (todo)',
          },
          manage: {
            title: 'Gestionar el acceso al conocimiento',
            description:
              'Cambiar quién puede acceder a cada carpeta y artículo, conservando siempre el acceso a todo; para el conocimiento del sistema se necesita «todo»',
            related: 'Gestionar acceso (vinculados)',
            allDescription:
              'Administrar el acceso a carpetas y artículos en todos los espacios, incluido el del sistema.',
            relatedLabel: 'Espacios relacionados conmigo',
            relatedHint:
              'La aplicación decide qué espacios se relacionan con quién',
            all: 'Gestionar acceso (todo)',
          },
        },
      },
    },
  },
  knowledge: {
    directory: {
      title: 'Conocimiento',
      system: 'Conocimiento del sistema',
      count_one: '{{count}} documento',
      count_other: '{{count}} documentos',
      archivedCount_one: '{{count}} documento archivado',
      archivedCount_other: '{{count}} documentos archivados',
      target: 'Crear en {{title}}',
      chooseTarget:
        'Elige el proyecto o el conocimiento del sistema donde crear',
      expandAll: 'Expandir todo',
      collapseAll: 'Contraer todo',
      retry: 'Reintentar',
      allProposals: 'Todas las propuestas',
      reviewPage: 'Página {{page}} de {{pages}} · {{total}} en total',
      previous: 'Anterior',
      next: 'Siguiente',
      empty: 'No hay espacios de conocimiento accesibles',
      emptyAccessHint:
        'Pide a un administrador acceso al conocimiento del proyecto o del sistema.',
      noAccess: 'Este conocimiento no está disponible o ya no tienes acceso.',
      emptyHint:
        'Abre este espacio para crear un documento o pide a un editor que añada uno.',
      createFailed:
        'No se pudo crear este elemento. Comprueba el destino y vuelve a intentarlo.',
      showResults: 'Mostrar los mejores resultados para «{{q}}»',
      topResults:
        'Secciones mejor clasificadas de todos los proyectos y del conocimiento del sistema.',
      welcome:
        'Despliega un proyecto o el conocimiento compartido del sistema para ver sus documentos. Selecciona un espacio para crear en él, o busca en todo el conocimiento al que tienes acceso.',
      count_many: '{{count}} documentos',
      archivedCount_many: '{{count}} documentos archivados',
    },
    title: 'Conocimiento',
    someone: 'Alguien',
    loading: 'Cargando',
    index: {
      states: {
        pending: 'En espera',
        done: 'Indexado',
        failed: 'Falló',
      },
      done: 'Indexado',
      pending: 'Indexando {{indexed}}/{{total}}',
      failed: 'Falló la indexación',
      failedHint:
        'No se pudieron generar los vectores de algunas secciones tras varios intentos.',
      reason: 'Motivo: {{reason}}',
      retry: 'Volver a indexar',
      refreshFailed: 'No se puede actualizar el estado de indexación',
      retryRefresh: 'Reintentar actualización',
      queued: 'Vuelto a poner en cola para indexar',
    },
    chunks: {
      open: 'Ver secciones',
      title: 'Secciones',
      description:
        'La versión actual de «{{title}}» se divide en {{count}} secciones; la búsqueda y las citas funcionan sección a sección. Elige una para encontrarla en el documento.',
      lead: '(Antes del primer título)',
      lines: 'Líneas {{start}}–{{end}}',
      chars_one: '{{count}} carácter',
      chars_other: '{{count}} caracteres',
      empty: 'Este documento aún no tiene secciones.',
      showing: 'Líneas {{start}}–{{end}} resaltadas.',
      clear: 'Quitar resaltado',
      chars_many: '{{count}} caracteres',
    },
    chunking: {
      title: 'Configuración de secciones',
      description:
        'Los artículos y archivos (su texto extraído) de {{space}} se dividen en secciones por sus títulos para la búsqueda y las citas: Word conserva sus propios títulos, cada página de PDF o diapositiva y cada hoja de cálculo cuenta como título de nivel 2, y el texto sin títulos se divide por longitud. Este espacio puede dividirse de forma distinta a la predeterminada.',
      own: 'Configurar para este espacio',
      defaults:
        'Predeterminado: títulos hasta el nivel {{depth}}, objetivo de {{target}} caracteres, máximo {{max}}.',
      depth: 'Dividir por títulos',
      depths: {
        '1': 'Solo nivel 1 (#)',
        '2': 'Hasta el nivel 2 (##)',
        '3': 'Hasta el nivel 3 (###)',
      },
      depthHint:
        'Los títulos de niveles inferiores quedan dentro de su sección. Con «Solo nivel 1», los archivos no se dividen por página ni por hoja.',
      target: 'Longitud objetivo (caracteres)',
      max: 'Límite (caracteres)',
      sizesHint:
        'Una sección que supera el límite se divide entre párrafos en partes cercanas a la longitud objetivo; los bloques de código y las tablas nunca se dividen.',
      invalid:
        'Las longitudes deben estar entre {{min}} y {{max}}, y el objetivo no puede superar el límite.',
      effect:
        'Al guardar, los documentos se vuelven a dividir en segundo plano y, si la búsqueda semántica está activada, sus secciones se vuelven a indexar.',
      rechunking: 'Dividiendo de nuevo los documentos en segundo plano…',
      save: 'Guardar',
      saved: 'Configuración de secciones guardada',
    },
    loadFailed: 'No se puede cargar el conocimiento',
    kinds: {
      folder: 'Carpeta',
      article: 'Artículo',
      file: 'Archivo',
    },
    folder: {
      empty: 'Esta carpeta está vacía.',
    },
    new: {
      label: 'Nuevo',
      article: 'Nuevo artículo',
      folder: 'Nueva carpeta',
      childArticle: 'Nuevo artículo dentro',
      childFolder: 'Nueva carpeta dentro',
    },
    files: {
      upload: 'Subir archivos',
      uploadHere: 'Subir archivos aquí',
      dropHint: 'Suelta archivos aquí o sobre una carpeta para subirlos.',
      uploaded_one:
        'Se ha subido {{count}} archivo; se está extrayendo su texto.',
      uploaded_other:
        'Se han subido {{count}} archivos; se está extrayendo su texto.',
      download: 'Descargar',
      fullscreen: 'Pantalla completa',
      close: 'Cerrar',
      olderVersion: 'Versión {{version}} (versión anterior)',
      textHint_one:
        'La búsqueda y las respuestas de la IA usan exactamente este texto · {{count}} línea',
      textHint_other:
        'La búsqueda y las respuestas de la IA usan exactamente este texto · {{count}} líneas',
      textHint_many:
        'La búsqueda y las respuestas de la IA usan exactamente este texto · {{count}} líneas',
      copy: 'Copiar',
      copied: 'Copiado.',
      copyFailed:
        'Aquí no se puede copiar automáticamente; selecciona el texto y cópialo tú.',
      version: 'Versión {{version}}',
      statusHint: {
        parsing:
          'Se está extrayendo el texto; la búsqueda encontrará el archivo cuando esté listo.',
        ready:
          'El texto está extraído; la búsqueda y los agentes pueden leerlo.',
        failed: 'No se pudo extraer el texto.',
        unsupported:
          'No se extrae texto de este tipo de archivos; se guardan tal cual.',
      },
      replace: 'Reemplazar',
      replaced: 'Reemplazado: versión {{version}}.',
      reparse: 'Extraer de nuevo',
      file: 'Archivo',
      propose: 'Proponer',
      proposeNew: 'Proponer un archivo',
      proposeNewHint:
        'Decide alguien que puede editar este conocimiento; al aceptarlo, se añade el archivo.',
      proposeReplace: 'Proponer un reemplazo',
      proposeReplaceHint:
        'Decide alguien que puede editar este conocimiento; si lo acepta, tu archivo será la próxima versión de «{{title}}».',
      proposeReasonHint:
        'Explica por qué debe estar aquí, para quien vaya a decidir.',
      proposed: 'Propuesto; decide alguien con permiso de edición.',
      preview: 'Vista previa',
      text: 'Texto extraído',
      failed: 'No se pudo extraer el texto: {{reason}}',
      status: {
        parsing: 'Extrayendo texto',
        ready: 'Texto extraído',
        failed: 'La extracción falló',
        unsupported: 'Solo almacenado',
      },
      noText: {
        parsing:
          'Se está extrayendo el texto; aparecerá aquí cuando esté listo.',
        ready: 'El archivo no contiene texto.',
        failed: 'No se pudo extraer el texto.',
        unsupported:
          'No se extrae texto de este tipo de archivos; el archivo se guarda tal cual.',
      },
      uploaded_many:
        'Se han subido {{count}} archivos; se está extrayendo su texto.',
    },
    spaces: {
      actions: 'Acciones del espacio',
      access: 'Acceso al espacio',
      proposeOnly: 'Solo proponer',
      inherited: 'Heredado',
      inheritedHint: 'Heredado de otro espacio; aquí es de solo lectura.',
      default: 'Conocimiento',
      readOnly: 'Solo lectura',
      empty: 'Aún no hay documentos.',
    },
    tree: {
      actions: 'Acciones',
      expand: 'Expandir',
      collapse: 'Contraer',
      label: 'Documentos',
      newDoc: 'Nuevo documento',
      archived: 'Mostrar archivados',
      archivedBadge: 'Archivado',
      pending: '{{count}} en espera',
      back: 'Todos los documentos',
      restricted:
        'Restringido: solo pueden acceder las personas indicadas y quienes administran el espacio',
    },
    doc: {
      permissions: 'Permisos',
      restricted: 'Restringido · {{count}}',
      restrictedHint:
        'Solo pueden acceder las personas indicadas y quienes administran el espacio.',
      verifiedLabel: 'Verificado',
      versionBy: 'v{{version}} · {{name}}',
      proposeChanges: 'Proponer cambios',
      more: 'Más acciones',
      pending_one: '{{count}} pendiente',
      pending_other: '{{count}} pendientes',
      updatedAgo: 'Actualizado {{time}}',
      updatedDetail: '{{name}} · v{{version}}',
      renameTitle: 'Cambiar el nombre de «{{title}}»',
      renamedToast: 'Nombre cambiado.',
      notFound: 'Este documento ya no existe o no tienes permiso para verlo.',
      notVerified: 'Aún no verificado',
      contents: 'Índice',
      edit: 'Editar',
      rename: 'Cambiar nombre',
      properties: 'Propiedades y resumen',
      history: 'Historial',
      verify: 'Marcar como verificado',
      verifiedToast: 'Marcado como verificado.',
      archive: 'Archivar',
      archiveTitle: '¿Archivar «{{title}}»?',
      archiveDescription:
        'Desaparece del árbol y los agentes dejan de verlo. Puedes restaurarlo más tarde; sus versiones se conservan.',
      archivedToast: 'Archivado.',
      restore: 'Restaurar',
      restoredToast: 'Restaurado.',
      move: 'Mover',
      moveTitle: 'Mover «{{title}}»',
      moveTo: 'Mover a',
      root: 'Nivel superior',
      movedToast: 'Movido.',
      archivedNotice: 'Este documento está archivado y es de solo lectura.',
      oldVersion: 'Estás leyendo la versión {{version}}.',
      backToCurrent: 'Volver a la versión actual',
      proposals: 'Propuestas en espera',
      empty: 'Este documento está vacío.',
      pending_many: '{{count}} pendientes',
    },
    editor: {
      editing: 'Editando',
      proposing: 'Proponiendo cambios',
      properties: 'Propiedades',
      propertiesHint:
        'Información de este documento que leen los agentes y los enlaces.',
      nothingToPreview: 'Aún no hay nada que previsualizar.',
      reasonPlaceholder:
        'Explica por qué debería cambiar, para quien vaya a decidir',
      submitProposal: 'Enviar propuesta',
      proposed: 'Propuesto; decide alguien con permiso de edición.',
      title: 'Título',
      slug: 'Slug',
      slugHint:
        'Letras minúsculas, dígitos y guiones; así lo identifican los agentes y los enlaces. Si se deja vacío, se genera a partir del título.',
      summary: 'Resumen',
      summaryHint: 'Una línea que los agentes leen en el índice.',
      content: 'Contenido',
      contentPlaceholder: 'Markdown',
      write: 'Escribir',
      preview: 'Vista previa',
      note: 'Nota del cambio',
      notePlaceholder: 'Qué cambió, para el historial (opcional)',
      parent: 'Documento superior',
      save: 'Guardar',
      saved: 'Guardado como versión {{version}}.',
      unchanged: 'No hay cambios.',
      create: 'Crear',
      created: 'Documento creado.',
      cancel: 'Cancelar',
      conflict:
        'Alguien ha guardado la versión {{version}} mientras editabas. Copia tu texto, vuelve a cargar y aplica de nuevo tu cambio.',
      reload: 'Recargar',
    },
    history: {
      by: 'por {{name}}',
      title: 'Historial',
      current: 'Actual',
      fromProposal: 'De una propuesta',
      compare: 'Comparar',
      with: 'con',
      previous: 'la versión anterior',
      noChanges: 'Sin diferencias.',
      view: 'Ver',
      unchangedLines: '{{count}} líneas sin cambios',
      approvedBy: 'aprobado por {{name}}',
    },
    search: {
      description:
        'Busca en los documentos de este espacio y de los espacios que hereda.',
      hint: 'Escribe para buscar en títulos y texto.',
      emptyHint: 'Prueba con otras palabras, o con menos.',
      all: 'Mostrar todos los resultados para «{{q}}»',
      resultsFor: 'Resultados para «{{q}}»',
      placeholder: 'Buscar conocimiento',
      label: 'Buscar conocimiento',
      empty: 'No se encontró nada para «{{q}}».',
      results: 'Resultados',
      inherited: 'Heredado',
    },
    home: {
      emptyTitle: 'Aún no hay documentos en {{space}}',
      emptyEdit: 'Escribe el primer artículo o sube archivos para empezar.',
      emptyPropose:
        'Propón un archivo; alguien con permiso de edición decide si se añade.',
      emptyRead: 'Aquí todavía no se ha escrito nada.',
      count_one: '{{count}} documento',
      count_other: '{{count}} documentos',
      pending_one: 'Pendiente de revisión ({{count}})',
      pending_other: 'Pendientes de revisión ({{count}})',
      all: 'Ver todo',
      recent: 'Actualizado recientemente',
      updated: '{{time}} · {{name}}',
      unindexed: 'Indexación incompleta',
      unindexedFailed: '{{failed}} con error · {{pending}} en espera',
      unindexedPending_one: '{{count}} sección en espera',
      unindexedPending_other: '{{count}} secciones en espera',
      unverified: 'No verificado recientemente',
      verifiedAgo: 'Verificado {{time}}',
      count_many: '{{count}} documentos',
      pending_many: 'Pendientes de revisión ({{count}})',
      unindexedPending_many: '{{count}} secciones en espera',
    },
    diff: {
      changes_one: '{{count}} cambio',
      changes_other: '{{count}} cambios',
      previous: 'Cambio anterior',
      next: 'Cambio siguiente',
      layout: 'Vista de comparación',
      inline: 'En el texto',
      split: 'En paralelo',
      changes_many: '{{count}} cambios',
    },
    access: {
      you: {
        manage: 'Puedes gestionar',
        edit: 'Puedes editar',
        propose: 'Puedes proponer',
        read: 'Puedes leer',
        none: 'Sin acceso',
      },
      title: 'Acceso al espacio',
      description: 'Quién puede acceder a {{space}}.',
      yours: 'Tu acceso',
      actions: {
        read: 'Leer los documentos y buscar en ellos',
        propose: 'Proponer cambios que decide alguien con permiso de edición',
        edit: 'Editar, organizar y verificar documentos',
        manage: 'Cambiar quién puede acceder a cada carpeta y artículo',
      },
      allowed: 'Permitido',
      notAllowed: 'No permitido',
      matrix: 'Por rol',
      role: 'Rol',
      columns: {
        read: 'Leer',
        propose: 'Proponer',
        edit: 'Editar',
        manage: 'Gestionar',
      },
      from: 'Origen: {{source}}',
      source: {
        space: 'tu acceso a {{space}}',
        manager: 'administras {{space}}',
        entry: '{{subject}}, definido en «{{title}}»',
      },
      restrictedAt:
        'Restringido en «{{title}}»: solo pueden acceder las personas indicadas allí y quienes administran el espacio.',
      viewOnly: 'Solo quien lo administra puede cambiar quién tiene acceso.',
      mine: '(tuyo)',
      howTitle: 'Cómo funciona el acceso aquí',
      agents:
        'Los agentes que actúan por alguien pueden, como máximo, leer y proponer; nunca editan ni deciden.',
      manage: 'Cambiar en Roles',
    },
    permissions: {
      title: 'Permisos de «{{title}}»',
      description: {
        folder:
          'Quién puede leer, proponer, editar y administrar esta carpeta y lo que contiene.',
        article:
          'Quién puede leer, proponer, editar y administrar este artículo.',
        file: 'Quién puede leer, proponer, editar y administrar este archivo.',
      },
      modeLabel: 'Acceso',
      modes: {
        inherit: 'Heredar del nivel superior',
        custom: 'Solo las personas indicadas',
      },
      inheritHint:
        'Quien puede acceder al nivel superior también accede aquí, y las personas añadidas abajo tienen al menos el permiso indicado.',
      customHint:
        'Solo las personas indicadas abajo pueden acceder, sea cual sea el permiso del nivel superior. Lo que contiene sigue la misma regla, salvo que tenga su propia restricción.',
      inherited: 'Heredado',
      fromSpace: 'Todas las personas con acceso a {{space}}, según sus roles',
      fromDoc: 'De «{{title}}»',
      fromRestricted:
        'De «{{title}}», con acceso solo para las personas indicadas',
      added: 'También tiene acceso',
      listed: 'Personas indicadas',
      add: 'Añadir personas',
      addPlaceholder: 'Añadir personas, roles…',
      noMatches: 'Sin coincidencias.',
      noneAdded: 'Nadie aparte de los permisos heredados.',
      noneListed:
        'No hay nadie indicado: solo pueden acceder quienes administran el espacio.',
      managers:
        'Quienes administran el espacio siempre conservan el acceso. Los agentes pueden, como máximo, leer y proponer, y solo donde tanto ellos como la persona por la que actúan tienen acceso.',
      levelOf: 'Permiso de {{subject}}',
      levels: {
        read: 'Puede leer',
        propose: 'Puede proponer',
        edit: 'Puede editar',
        manage: 'Puede gestionar',
      },
      remove: 'Quitar',
      removedSubject: 'Eliminado ({{id}})',
      save: 'Guardar',
      close: 'Cerrar',
      saved: 'Permisos guardados.',
      loadFailed: 'No se pueden cargar los permisos.',
    },
    searchTest: {
      title: 'Prueba de búsqueda',
      description:
        'Ejecuta una búsqueda con tus permisos y muestra cómo se ha clasificado cada resultado: su relevancia, su posición por palabras clave y por significado, la puntuación de reordenación y su ubicación en el documento.',
      keyword: 'Palabras clave',
      semantic: 'Significado',
      relevance: 'Relevancia {{score}}',
      rank: '{{name}} #{{rank}} · {{score}}',
      unranked: '{{name}}: no encontrado',
      lines: 'Líneas {{start}}–{{end}}',
      notExplained:
        'Los detalles de clasificación se muestran solo a las personas que administran el espacio o la configuración de búsqueda.',
      query: 'Palabras para buscar',
      run: 'Buscar',
      fused: 'Combinado {{score}}',
      provider: '{{name}} #{{rank}} · {{score}}',
      reranked: 'Reordenado {{score}}',
      notReranked: 'No reordenado',
    },
    proposals: {
      listTitle: 'Propuestas',
      statuses: {
        pending: 'Pendiente',
        accepted: 'Aceptada',
        rejected: 'Rechazada',
        withdrawn: 'Retirada',
      },
      none: {
        pending: 'No hay nada pendiente de revisión.',
        accepted: 'Aún no hay propuestas aceptadas.',
        rejected: 'No hay propuestas rechazadas.',
      },
      about: 'Sobre «{{title}}»',
      clearAbout: 'Mostrar todas las propuestas',
      onBehalf: '{{proposer}} en nombre de {{person}}',
      overview: 'Descripción general',
      changes: 'Cambios',
      staleTitle: 'El documento ha cambiado desde entonces',
      decision: 'Decisión',
      commentLabel: 'Comentario',
      pendingEntry: 'Pendiente de revisión · {{count}}',
      kinds: {
        update: 'Cambio',
        create: 'Nuevo documento',
        verify: 'Sigue vigente',
      },
      by: '{{proposer}} en nombre de {{person}}',
      from: 'De {{source}}',
      reason: 'Motivo',
      summary: 'Resumen',
      stale:
        'El documento ha cambiado desde que se escribió la propuesta (v{{base}} → v{{current}}). Si la aceptas, la propuesta completa reemplaza la versión actual.',
      diffProposed: 'Cambio propuesto (v{{base}} → propuesta)',
      diffCurrent: 'Respecto a la versión actual (v{{current}} → propuesta)',
      newContent: 'Contenido propuesto',
      newFile: 'Archivo propuesto',
      replacementFile: 'Reemplazo para la versión {{base}}',
      fileNote: 'El texto se extrae cuando se acepta.',
      verifyNote:
        'El documento no cambia; se marca como verificado con la fecha de hoy.',
      accept: 'Aceptar',
      acceptAnyway: 'Aceptar de todos modos',
      reject: 'Rechazar',
      comment: 'Comentario (opcional)',
      accepted: 'Aceptada.',
      rejected: 'Rechazada.',
      decided: '{{outcome}} por {{name}}',
      open: 'Abrir',
      readOnly: 'Decide alguien que puede editar este conocimiento.',
    },
    breadcrumb: 'Ubicación del documento',
  },
  errors: {
    DOC_NOT_FOUND: 'No se encontró el documento.',
    VERSION_NOT_FOUND: 'No se encontró la versión.',
    PROPOSAL_NOT_FOUND: 'No se encontró la propuesta.',
    FILE_NOT_FOUND: 'No se encontró el archivo.',
    SPACE_NOT_FOUND: 'No se encontró el espacio.',
    KNOWLEDGE_PROPOSAL_PENDING:
      'Tu propuesta anterior para este documento sigue pendiente; primero hay que decidir sobre ella.',
    KNOWLEDGE_PROPOSAL_REJECTED:
      'Este mismo cambio ya se rechazó; propón algo diferente.',
    EMPTY_CONTENT: 'El contenido propuesto está vacío.',
    INVALID_REASON:
      'Indica por qué debería cambiar (como máximo 500 caracteres).',
    KNOWLEDGE_VERSION_CONFLICT:
      'Alguien ha guardado una versión más reciente; recarga y vuelve a aplicar tu cambio.',
    KNOWLEDGE_SLUG_TAKEN: 'Otro documento de este espacio ya usa ese slug.',
    KNOWLEDGE_HAS_CHILDREN: 'Primero archiva o mueve sus subdocumentos.',
    KNOWLEDGE_ARCHIVED: 'El documento está archivado; restáuralo primero.',
    KNOWLEDGE_DEPTH_EXCEEDED:
      'Los documentos pueden anidarse en cuatro niveles como máximo.',
    KNOWLEDGE_INVALID_MOVE:
      'Un documento no puede moverse dentro de sí mismo ni de uno de sus subdocumentos.',
    KNOWLEDGE_PROPOSAL_STALE:
      'El documento cambió desde que se redactó la propuesta.',
    KNOWLEDGE_PROPOSAL_DECIDED: 'Ya se ha decidido sobre esta propuesta.',
    INVALID_SLUG: 'El slug solo admite letras minúsculas, dígitos y guiones.',
    INVALID_TITLE: 'Se requiere un título (máximo 200 caracteres).',
    FILE_TOO_LARGE: 'El archivo es demasiado grande.',
    FILES_UNAVAILABLE: 'Esta aplicación no almacena archivos.',
    INVALID_FILE: 'Envía un archivo.',
    INVALID_PARENT: 'No se puede colocar nada dentro de un archivo.',
    KNOWLEDGE_NOT_FAILED:
      'Solo se puede volver a extraer un archivo cuya extracción haya fallado.',
    INVALID_CONTENT:
      'El texto es demasiado largo (como máximo 200.000 caracteres).',
    INVALID_SUMMARY:
      'El resumen es demasiado largo (como máximo 300 caracteres).',
    INVALID_NOTE:
      'La nota del cambio es demasiado larga (como máximo 500 caracteres).',
    INVALID_COMMENT:
      'El comentario es demasiado largo (como máximo 1000 caracteres).',
    INVALID_CHUNKING:
      'Elige un nivel de títulos de 1 a 3 y longitudes de 200 a 8000 caracteres; la longitud objetivo no puede superar el límite.',
    UNSUPPORTED_CONTENT_TYPE:
      'No se pudo leer el archivo. Selecciónalo de nuevo y vuelve a intentarlo.',
    SEMANTIC_SEARCH_UNAVAILABLE:
      'La búsqueda semántica no está disponible. Revisa la configuración del índice.',
    INDEXING_DISABLED: 'La indexación está desactivada.',
    INDEXING_UNAVAILABLE:
      'La indexación no está disponible. Revisa la configuración del índice.',
    INDEXING_JOBS_UNAVAILABLE:
      'Las tareas en segundo plano no están disponibles, por lo que no se puede indexar.',
  },
  ui: {
    nav: {
      knowledge: 'Conocimiento',
    },
  },
  common: {
    forbidden: 'No tiene permiso para hacer esto.',
    requestFailed: 'La solicitud falló. Por favor inténtalo de nuevo.',
  },
};

export default esES;
