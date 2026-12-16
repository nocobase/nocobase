import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

import pagesEsES from '../../shared/locales/pages.es-ES.js';

const esES: LocaleResource<typeof enUS> = {
  ...pagesEsES,
  content: {
    memberSyncPending:
      'El cuerpo aún no se ha descargado por completo. Podrá leerse tras la próxima sincronización del miembro.',
    tooLarge:
      'El cuerpo excede el límite de visualización de 16 MiB. Ábrelo en tu buzón original. Los archivos adjuntos aún se pueden descargar.',
    deferred:
      'Sólo se sincronizan los detalles del mensaje. Descargue el cuerpo cuando sea necesario.',
    failed:
      'El contenido del mensaje no se pudo sincronizar. Otros mensajes continúan sincronizándose.',
    size: 'Tamaño del mensaje: {{size}} MiB',
    retry: 'Cargar cuerpo del mensaje',
    loading: 'Cargando…',
    retryFailed: 'No se pudo cargar el contenido. Puedes volver a intentarlo.',
  },
  pagination: {
    label: 'Paginación',
    page: 'Página {{page}} · {{pageSize}} por página',
    total: 'Registros {{count}}',
    pageSize: 'Filas por página',
    perPage: '{{count}} por página',
    selectPage: 'Página {{page}}',
    jumpTo: 'Ir a la página',
    go: 'Ir',
    pageOf: 'Página {{page}} de {{pageCount}}',
    firstPage: 'Primera página',
    lastPage: 'Última página',
  },
  logs: {
    pagination: 'Paginación de registros',
    page: 'Página {{page}} · {{pageSize}} por página',
  },
  nav: {
    myAccounts: 'Mis buzones',
    mail: 'Buzones',
    unread: '{{count}} mensajes no leídos',
    syncLogs: 'Registros de sincronización',
    sendLogs: 'Enviar registros',
    devAccounts: 'Mis buzones',
    devBulkSend: 'Envío masivo',
  },
  actions: {
    refresh: 'Actualizar',
  },
  workspace: {
    pagination: 'Páginas de mensajes',
    pageNumber: 'Página {{page}}',
    pageRange: '{{start}}-{{end}} de {{total}}',
    noResults: '0 resultados',
    accountOfMessage: 'Cuenta',
    clearSearch: 'Borrar búsqueda',
    filter: 'Filtro',
    loadingConversation: 'Cargando conversación…',
    noMatchingAccounts: 'No hay cuentas coincidentes',
    participantHint: 'Muestra el correo que esta persona envió o recibió.',
    participantDomainHint:
      'Introduce una dirección completa, o @dominio para todas las personas de ese dominio.',
    removeParticipantFilter: 'Quitar el filtro de participante {{value}}',
    selectMessageHint:
      'Elige una conversación de la lista o usa Filtro para acotarla.',
    batch: {
      actions: 'Acciones para los mensajes seleccionados',
      addLabel: 'Añadir etiqueta',
      clear: 'Borrar selección',
      deleteConfirm: '¿Eliminar {{count}} conversaciones seleccionadas?',
      deleteDescription:
        'Los mensajes se mueven a la papelera; los que ya están en la papelera se eliminan definitivamente.',
      result: 'Correctos: {{succeeded}}. Fallidos: {{failed}}.',
      select: 'Seleccionar {{subject}}',
      selectAll: 'Seleccionar todo en esta página',
      selected: '{{count}} seleccionados',
    },
    imapSourceRequired:
      'Abra la carpeta de origen antes de mover o eliminar este mensaje.',
    imapTrashMissing:
      'Esta cuenta no tiene papelera. Use su cliente de correo.',
    deleteUnsupported:
      'Esta cuenta no permite eliminar mensajes. Use su cliente de correo.',
    imapScheduled:
      'Cancele el envío programado antes de eliminar este borrador.',
    invalidRecipient:
      'Corrija la dirección de correo electrónico o el nombre para mostrar: {{value}}. Use como máximo 100 destinatarios por campo.',
    senderLabel: 'De',
    attachmentNumber: 'Adjunto {{number}}',
    pendingDelivery:
      'Estas solicitudes de envío no pudieron confirmarse. Su contenido se conserva aquí.',
    reconcileDelivery: 'Reanudar la solicitud de envío original',
    pendingDeliveryOffline:
      'No se puede comunicar con el servicio de correo. La solicitud original aún se conserva.',
    sentContent: 'Contenido del mensaje',
    deleteImage: 'Eliminar imagen',
    scheduledSaved: 'Programado. Verlo o cancelarlo en Borradores.',
    scheduledCancelFailed:
      'El envío ha comenzado o el estado ha cambiado. Actualice para verificar el estado del envío.',
    scheduledPending: 'Programado',
    scheduledPendingCompact: 'Programado',
    cancelScheduled: 'Cancelar envío programado',
    cancelScheduledEdit: 'Cancelar programación y editar',
    reviewDeliveryBeforeSending:
      'Verifique los resultados de la entrega y elimine los destinatarios ya aceptados antes de volver a enviar.',
    deliveryReviewed: 'Revisé la entrega y corregí los destinatarios',
    resizeImage: 'Cambiar tamaño de imagen',
    quotedContent: 'Contenido citado',
    removeQuote: 'Eliminar el contenido citado',
    restoreQuote: 'Restaurar contenido citado',
    quotedMessage: 'Mensaje citado',
    uploadImage: 'Subir imagen',
    invalidImageType: 'Elija una imagen PNG, JPEG, GIF o WebP.',
    inlineImagesFailed:
      'Algunas imágenes no se pudieron adjuntar y permanecen incrustadas en el mensaje, donde algunas aplicaciones de correo no las muestran.',
    previousPage: 'Página anterior',
    nextPage: 'Página siguiente',
    submissionUnknown:
      'No se pudo confirmar el resultado del envío. Consulte su buzón con el proveedor antes de volver a enviar.',
    submissionPartial:
      'El proveedor rechazó estos destinatarios: {{recipients}}. Se aceptaron las solicitudes de envío para los demás destinatarios. Reenviar sólo a las direcciones rechazadas.',
    submissionFailed:
      'No se pudieron enviar uno o más mensajes. Verifique el resultado de la entrega antes de volver a intentarlo.',
    keepEditing: 'Sigue editando',
    closeDraftTitle: '¿Cerrar este mensaje?',
    discardChanges: 'Descartar cambios no guardados',
    dismiss: 'Descartar',
    accepted: 'Mensaje en cola para entrega.',
    loadedCount: '{{count}} cargado',
    mailboxNavigation: 'Buzones y carpetas',
    backToMessages: 'Volver a la lista de mensajes',
    closeNavigation: 'Cerrar navegación del buzón',
    retry: 'Inténtalo de nuevo',
    noAccountsTitle: 'Conecta tu primer buzón',
    connectAccount: 'Conectar cuenta de correo',
    title: 'Buzones',
    allAccounts: 'Todas las cuentas',
    allMail: 'Todo el correo',
    search: 'Buscar correo',
    participant: 'Participante',
    participantPlaceholder: 'Sender, recipient or @domain',
    participantInvalid:
      'Ingrese una dirección de correo electrónico completa válida o @dominio.',
    unreadOnly: 'No leído',
    starredOnly: 'Destacado',
    folders: 'Carpetas',
    accounts: 'Cuentas',
    defaultFolders: {
      inbox: 'Bandeja de entrada',
      sent: 'Enviado',
      drafts: 'Borradores',
      trash: 'Papelera',
      junk: 'Correo no deseado',
      archive: 'Archivar',
    },
    systemFolders: {
      allMail: 'Todo el correo',
      chat: 'Charlas',
      important: 'Importante',
      starred: 'Destacado',
      unread: 'No leído',
      personal: 'Personales',
      social: 'Sociales',
      promotions: 'Promociones',
      updates: 'Actualizaciones',
      forums: 'Foros',
    },
    noAccounts:
      'Conecta un buzón en Mis buzones para ver los mensajes sincronizados.',
    empty: 'Ningún mensaje coincide con esta vista de buzón.',
    selectMessage: 'Seleccione un mensaje para leerlo.',
    conversation: 'Mensajes {{count}} en esta conversación',
    subjectCount: 'Mensajes {{count}} en esta conversación',
    attachmentCount: 'Accesorios {{count}}',
    unknownSender: 'Remitente desconocido',
    noSubject: '(sin tema)',
    loadEarlier: 'Cargar mensajes anteriores',
    loading: 'Cargando correo…',
    syncAll: 'Sincronizar todos los buzones',
    incrementalRefresh: 'Sincronizar buzón',
    syncing: 'Sincronizando…',
    archive: 'Archivar',
    delete: 'Eliminar',
    permanentlyDelete: 'Eliminar permanentemente',
    permanentlyDeleteConfirm:
      '¿Eliminar permanentemente este mensaje? Esta acción no se puede deshacer.',
    download: 'Descargar',
    downloadOriginal: 'Descargar original',
    downloadOriginalFailed: 'No se pudo descargar el mensaje original.',
    downloadFailed: 'No se puede descargar el archivo adjunto.',
    markRead: 'Marcos leído',
    markUnread: 'Marcar como no leído',
    star: 'Estrella',
    unstar: 'Quitar estrella',
    collapseMessage: 'Contraer mensaje',
    expandMessage: 'Ampliar mensaje',
    compose: 'Redactar',
    composerTitle: 'Nuevo mensaje',
    replyLatest: 'Responder al último mensaje',
    forwardLatest: 'Reenviar último mensaje',
    composer: {
      new: 'Nuevo mensaje',
      reply: 'Responder',
      forward: 'Reenviar',
      edit: 'Editar borrador',
    },
    closeComposer: 'Cerrar el editor de correo',
    to: 'A',
    cc: 'CC',
    bcc: 'Cco',
    showCc: 'CC',
    showBcc: 'Cco',
    from: 'De la dirección',
    noSenders: 'No hay direcciones de remitente disponibles',
    collapseRecipients: 'Contraer destinatarios',
    expandRecipients: 'Ampliar destinatarios',
    subject: 'Asunto',
    messageBody: 'Escribe un mensaje…',
    messageBodyLabel: 'Cuerpo del mensaje',
    forwardedMessage: 'Mensaje reenviado',
    editor: {
      toolbar: 'Formato',
      bold: 'Negrita',
      italic: 'Cursiva',
      underline: 'Subrayado',
      bulletList: 'Lista con viñetas',
      numberedList: 'Lista numerada',
      undo: 'Deshacer',
      redo: 'Rehacer',
      clearFormatting: 'Borrar formato',
      fontSize: 'Tamaño de fuente',
      heading: 'Nivel de encabezado',
      link: 'Insertar enlace',
      image: 'Insertar imagen',
      normal: 'Normal',
      heading1: 'Título 1',
      heading2: 'Título 2',
      heading3: 'Título 3',
      heading4: 'Título 4',
      heading5: 'Título 5',
      heading6: 'Título 6',
      fontSizeSmall: 'Pequeño',
      fontSizeNormal: 'Normal',
      fontSizeLarge: 'Grande',
      linkAddress: 'Dirección del enlace',
      imageAddress: 'Dirección de la imagen',
      insert: 'Insertar',
      removeLink: 'Quitar enlace',
      invalidAddress: 'Introduce una dirección que empiece por https://.',
    },
    scheduledAt: 'Enviar más tarde (opcional)',
    scheduleSendToggle: 'Programar envío',
    scheduledAtRequired: 'Elija una hora de envío.',
    cancel: 'Cancelar',
    send: 'Enviar',
    sending: 'Enviando…',
    scheduleSend: 'Programar envío',
    saveDraft: 'Guardar borrador',
    draftSaving: 'Guardando…',
    draftSaved: 'Borrador guardado',
    draftPending: 'Cambios no guardados',
    draftSaveFailed: 'Borrador no guardado',
    draftConflict: {
      title: 'El borrador remoto cambió mientras estaba editando.',
      remoteSummary: 'Versión remota: {{subject}}',
      viewRemote: 'Ver versión remota',
      attachments: 'Accesorios remotos {{count}}',
      useRemote: 'Descartar cambios locales y usar remoto',
    },
    unsavedChangesConfirm:
      'Este mensaje tiene cambios que no han sido guardados. ¿Cerrarla de todos modos?',
    recoveryAvailable: 'Se puede restaurar un mensaje inacabado.',
    restoreDraft: 'Restaurar',
    discardRecovery: 'Descartar',
    recipientRequired: 'Añada al menos un destinatario.',
    emptySubjectConfirm: '¿Enviar este mensaje sin asunto?',
    messageRequired: 'Añadir un cuerpo de mensaje.',
    reply: 'Responder',
    forward: 'Reenviar',
    editDraft: 'Editar borrador',
    applyTemplate: 'Aplicar plantilla',
    uploadingAttachment: 'Subiendo…',
    addAttachment: 'Añadir archivo adjunto',
    removeAttachment: 'Eliminar {{fileName}}',
    labels: 'Etiquetas',
    note: 'Nota',
    notePlaceholder: 'Añadir una nota privada...',
    more: 'Más acciones',
    saveNote: 'Guardar nota',
    todo: 'Para hacer',
    markTodo: 'Marcar como hacer',
    cancelTodo: 'Eliminar marca de tarea pendiente',
    completeTodo: 'Marcar como completado',
    editNote: 'Editar nota',
    addLabel: 'Añadir etiqueta',
    signature: 'Firma',
    template: 'Plantilla',
    defaultSignature: 'Firma predeterminada',
    noSignature: 'Sin firma',
    templateReplaceConfirm:
      'Esto reemplaza el asunto y el cuerpo del mensaje existentes. ¿Continuar?',
  },
  templates: {
    list: 'Plantillas',
    loading: 'Cargando plantillas…',
    empty: 'Aún no hay plantillas.',
    emptyHint: 'Cree una plantilla para reutilizarla en el editor de correo.',
    formEyebrow: 'Configuración de plantilla',
    new: 'Nueva plantilla',
    edit: 'Editar plantilla',
    name: 'Nombre de la plantilla',
    delete: 'Eliminar plantilla',
    deleteTitle: '¿Eliminar plantilla?',
    deleteDescription:
      'Esto elimina permanentemente la plantilla. Esta acción no se puede deshacer.',
    deleting: 'Eliminando…',
    close: 'Cerrar',
    deleteAction: 'Eliminar {{name}}',
    add: 'Añadir plantilla',
    save: 'Guardar plantilla',
    cancel: 'Cancelar',
    saving: 'Guardando…',
    variablesHelp:
      'Para rellenar datos del registro desde el que escribes, como el nombre del cliente, escribe su campo entre llaves dobles: {{record.customer.name}}. Un dato que el registro no tiene se queda tal como lo escribiste.',
  },
  labels: {
    list: 'Etiquetas',
    loading: 'Cargando etiquetas…',
    empty: 'Aún no hay etiquetas.',
    emptyHint: 'Cree uno para organizar los mensajes visualmente.',
    formEyebrow: 'Configuración de etiquetas',
    new: 'Nueva etiqueta',
    edit: 'Editar etiqueta',
    name: 'Nombre de etiqueta',
    namePlaceholder: 'p.ej. Clientes',
    color: 'Color',
    colorOption: 'Elija {{color}}',
    preview: 'Vista previa',
    previewName: 'Nombre de etiqueta',
    add: 'Añadir etiqueta',
    save: 'Guardar etiqueta',
    cancel: 'Cancelar',
    adding: 'Añadiendo etiqueta...',
    saving: 'Guardando…',
    deleting: 'Eliminando…',
    delete: 'Eliminar etiqueta',
    editAction: 'Editar {{name}}',
    deleteAction: 'Eliminar {{name}}',
    deleteTitle: '¿Eliminar etiqueta?',
    deleteDescription:
      'Esto elimina la etiqueta y la elimina de todos los mensajes. Los mensajes no serán eliminados.',
    close: 'Cerrar',
    colors: {
      slate: 'Pizarra',
      red: 'Rojo',
      orange: 'Naranja',
      amber: 'Ámbar',
      green: 'Verde',
      sky: 'Cielo',
      blue: 'Azul',
      violet: 'Violeta',
      pink: 'Rosa',
    },
  },
  personal: {
    discardTitle: '¿Descartar los cambios sin guardar?',
    discardDescription:
      'Tus cambios no se han guardado. Si continúas, se perderán.',
    keepEditing: 'Seguir editando',
    discard: 'Descartar cambios',
    clearSearch: 'Borrar búsqueda',
    searchSignatures: 'Buscar firmas',
    searchTemplates: 'Buscar plantillas',
    searchLabels: 'Buscar etiquetas',
    signatureSaved: 'Firma guardada',
    templateSaved: 'Plantilla guardada',
    labelSaved: 'Etiqueta guardada',
    defaultSignature: 'Usar como firma predeterminada',
    defaultSignatureHint:
      'Se añade a los mensajes nuevos escritos desde esta cuenta. Cada cuenta tiene una firma predeterminada.',
    imageTooLarge: 'Elige una imagen de 512 KB o menos.',
    imageUnsupported: 'Elige una imagen PNG, JPEG, GIF o WebP.',
    goToMail: 'Ir a Buzones',
    goToMailSettings: 'Ir a la configuración de buzones',
    goToAccounts: 'Ir a Cuentas',
    signaturesNeedAccount:
      'Una firma pertenece a una cuenta de correo. Conecta primero una cuenta.',
    moreActions: 'Más acciones',
    showPassword: 'Mostrar contraseña',
    hidePassword: 'Ocultar contraseña',
  },
  settings: {
    eyebrow: 'Comunicación',
    loading: 'Cargando configuración de correo…',
    authorizationSuccess:
      'Cuenta conectada. Elija las carpetas que se sincronizan para empezar a importar mensajes. La sincronización inicial puede tardar; consulte el progreso en los registros de sincronización.',
    authorizationFailure:
      'No se pudo conectar la cuenta de correo. Intentar otra vez.',
    initialSync: {
      title: 'Fecha de sincronización inicial',
      description:
        'Elija la fecha de inicio de sincronización inicial para cuentas nuevas. La fecha de guardado de cada cuenta se muestra en la lista de cuentas.',
      receivedAfter: 'Importar mensajes recibidos después',
      pickDate: 'Elige una fecha',
    },
    syncFolders: {
      title: 'Confirmar el alcance de la sincronización',
      descriptionFirst:
        'La cuenta está conectada. Confirma el alcance para iniciar la primera sincronización.',
      description:
        'Confirma las carpetas que se sincronizan. Las sincronizaciones automáticas usarán el mismo alcance.',
      scope: 'Alcance de la sincronización',
      allFolders: 'Todo el buzón',
      allFoldersHint:
        'Sincroniza todas las carpetas, incluidas las que se creen más adelante.',
      someFolders: 'Carpetas seleccionadas',
      someFoldersHint:
        'Solo sincroniza las carpetas marcadas; las nuevas se añaden manualmente.',
      loading: 'Cargando carpetas…',
      listingFailed:
        'No se pudo leer la lista de carpetas del servidor de correo.',
      retry: 'Reintentar',
      waiting: 'Obteniendo la lista de carpetas del servidor de correo…',
      selectedCount: '{{count}} de {{total}} carpetas seleccionadas',
      selectAll: 'Seleccionar todo',
      clearAll: 'Deseleccionar todo',
      emptySelection: 'Selecciona al menos una carpeta.',
      sentHint:
        'Enviados no está seleccionado, por lo que es posible que sus propias respuestas no aparezcan en las conversaciones. El envío de correo sigue funcionando.',
      removeTitle: '¿Eliminar los mensajes locales fuera del alcance?',
      removeDescription:
        'Este cambio elimina {{count}} mensajes locales y sus datos locales. Los mensajes del servidor de correo no se eliminan y se conservan los que siguen en una carpeta seleccionada.',
      back: 'Atrás',
      confirm: 'Eliminar mensajes locales y sincronizar',
      saving: 'Guardando…',
      cancel: 'Cancelar',
      submit: 'Confirmar y sincronizar',
      outcomeInitial: 'Sincroniza los mensajes desde el {{date}}.',
      outcomeIncremental:
        'Sincroniza los mensajes nuevos y modificados desde la última sincronización.',
      outcomeRescan:
        'Vuelve a sincronizar con el nuevo alcance; los mensajes existentes no se duplican.',
      pending: 'Elija las carpetas para empezar a sincronizar',
    },
    providers: {
      title: 'Conectar un buzón',
      description:
        'Elija un tipo de cuenta y, a continuación, autorícela o introduzca las credenciales del buzón. Después de conectar, elija las carpetas que se sincronizan; los mensajes se importan desde la fecha de sincronización inicial. La sincronización inicial puede tardar según el número de mensajes y la red. Consulte el progreso en los registros de sincronización.',
      accountType: 'Tipo de cuenta de correo',
      chooseAccountType: 'Seleccione un tipo de cuenta',
      emptyTitle: 'No hay proveedores de correo configurados',
      emptyDescription:
        'Solicite a un administrador que configure un proveedor Gmail, Microsoft o IMAP/SMTP.',
      connect: 'Conectar cuenta',
      connecting: 'Conectando…',
      connected: '{{count}} conectado',
      configurationRequired:
        'Solicite a un administrador que configure este proveedor de correo primero',
      emailAddress: 'Dirección de correo electrónico',
      username: 'Nombre de usuario (opcional)',
      usernameDescription:
        'Generalmente su dirección de correo electrónico. Déjelo en blanco para utilizar la dirección de correo electrónico que ingresó.',
      password: 'Contraseña',
      displayName: 'Nombre del remitente (opcional)',
    },
    accounts: {
      emptyTitle: 'No hay cuentas conectadas',
      sync: 'Sincronización',
      syncProgress: 'Mensajes {{messages}} en lotes {{pages}}',
      deactivate: 'Desactivar',
      deactivateTitle: '¿Desactivar cuenta de correo?',
      deactivateDescription:
        'Esta cuenta dejará de sincronizar y enviar correo y se ocultará en Buzones. El correo sincronizado seguirá disponible en Buzones del equipo. Podrás volver a activar la cuenta más tarde.',
      deactivateCancel: 'Cancelar',
      deactivateConfirm: 'Desactivar cuenta',
      deactivating: 'Desactivando…',
      activate: 'Activar',
      remove: 'Eliminar cuenta',
      removalFailed: 'La eliminación falló; reintentando automáticamente',
      removing: 'Eliminando…',
      removeTitle: '¿Eliminar cuenta de correo?',
      removeDescription:
        'Esto eliminará el correo sincronizado, las carpetas, las firmas, los registros de sincronización y los datos de autorización almacenados en esta aplicación. No eliminará el correo de su proveedor.',
      removeLocalDataNotice:
        'Solo se eliminarán los datos de la cuenta local de esta aplicación.',
      removeCancel: 'Cancelar',
      removeConfirm: 'Eliminar cuenta',
    },
    identities: {
      title: 'Firmas de cuentas',
      list: 'Firmas',
      loading: 'Cargando firmas…',
      empty: 'Aún no hay firmas.',
      emptyHint: 'Cree una para una cuenta de correo conectada.',
      formEyebrow: 'Configuración de firma',
      new: 'Nueva firma',
      edit: 'Editar firma',
      cancel: 'Cancelar',
      account: 'Cuenta de correo',
      chooseAccount: 'Seleccione una cuenta de correo',
      signatureFor: 'Texto de firma',
      signaturePlaceholder: 'Firma adjunta a mensajes salientes',
      saving: 'Guardando…',
      save: 'Guardar firma',
      name: 'Nombre de la firma',
      add: 'Añadir firma',
      default: 'Predeterminado',
      clearDefault: 'Borrar valor predeterminado',
      makeDefault: 'Establecer por defecto',
      delete: 'Eliminar firma',
      deleteTitle: '¿Eliminar firma?',
      deleteDescription:
        'Esto elimina permanentemente la firma. Esta acción no se puede deshacer.',
      deleting: 'Eliminando…',
      close: 'Cerrar',
    },
    sendLogs: {
      eyebrow: 'Buzones',
      title: 'Enviar registros',
      description:
        'Revisar los envíos y resultados de entrega de correo recientes.',
    },
  },
  dev: {
    sendHub: {
      sendSeparately: 'Enviar por separado',
      bulkNoCopies:
        'El envío por separado no admite CC ni CCO. Bórrelos para enviarlos por separado.',
      bulkHelp:
        'Enviar por separado crea un mensaje independiente para cada destinatario (hasta 100); Se eliminan las direcciones duplicadas.',
      compose: 'Redactar',
      bulk: 'Envío masivo',
      bulkSubmitted:
        'Lote enviado. Vea el progreso de la entrega en los registros de correo.',
    },
    eyebrow: 'Herramientas de desarrollo',
    title: 'Patio de juegos de correo',
    description:
      'Ejercite las API de envío y sincronización con una cuenta conectada. Esta ruta está excluida de las construcciones de producción.',
    accountsTitle: 'Mis buzones',
    accountsDescription:
      'Conecte y administre sus cuentas de correo y elija cuándo comenzar a sincronizar mensajes.',
    connectedAccountsTitle: 'Cuentas conectadas',
    connectedAccountsDescription:
      'Administrar cuentas de correo y sus fechas de sincronización inicial guardadas.',
    connectedAccountsEmptyDescription:
      'Seleccione Conectar cuenta para conectar su primer buzón.',
    associateAccount: 'Conectar cuenta',
    templateManagement: 'Plantillas',
    labelManagement: 'Etiquetas',
    templateManagementTitle: 'Gestión de plantillas',
    templateManagementDescription:
      'Administrar plantillas de correo reutilizables.',
    labelManagementTitle: 'Gestión de etiquetas',
    labelManagementDescription: 'Administrar etiquetas de correo.',
    closePanel: 'Cerrar',
    accountColumn: 'Cuenta',
    providerColumn: 'Proveedor',
    statusColumn: 'Estado',
    initialSyncColumn: 'Fecha de inicio de sincronización inicial',
    actionsColumn: 'Acciones',
    signatureManagement: 'Firmas',
    signatureManagementTitle: 'Gestión de firmas',
    signatureManagementDescription:
      'Administrar firmas para cada cuenta conectada.',
    syncLogsCategory: 'Historial de tiempo de ejecución',
    sendLogsCategory: 'Historial de entregas',
    management: {
      pageSize: 'Mensajes por página',
      perPage: '{{count}} por página',
      providerMessageId: 'ID de mensaje del proveedor',
      loadMore: 'Cargar más mensajes',
    },
    bulkSend: {
      previousLogs: 'Página anterior',
      nextLogs: 'Página siguiente',
      category: 'Operaciones',
      description:
        'Cree un envío independiente para cada destinatario y revise cada resultado.',
      title: 'Envío masivo',
      sender: 'De la dirección',
      noSenders: 'No hay direcciones de remitente disponibles',
      recipients: 'Destinatarios',
      clearRecipients: 'Borrar',
      recipientPlaceholder:
        'Una dirección por línea, o separar con comas o punto y coma',
      duplicatesRemoved: 'duplicados eliminados',
      removeRecipient: 'Eliminar destinatario',
      body: 'Cuerpo del mensaje',
      bodyPlaceholder: 'Escribe un mensaje para cada destinatario.',
      review: 'Revisar destinatarios',
      signatureSelected: 'Firma: {{name}}',
      accountRequired: 'Seleccione una cuenta y una dirección de remitente.',
      recipientRequired: 'Añada al menos un destinatario válido.',
      invalidRecipient:
        'Primero elimine o corrija las direcciones de destinatarios no válidas.',
      tooManyRecipients:
        'El envío masivo admite un máximo de 100 destinatarios.',
      contentRequired: 'Añada primero un asunto y un cuerpo de mensaje.',
      templateConfirm:
        'Esto reemplaza el asunto y el cuerpo del mensaje existentes. ¿Continuar?',
      reviewTitle: 'Revisar envío masivo',
      attachments: 'Adjuntos',
      sendNow: 'Enviar ahora',
      back: 'Volver a editar',
      confirm: 'Confirmar y enviar',
      sending: 'Presentando…',
      resultsTitle: 'Resultados de la entrega',
      recipient: 'Destinatario',
    },
    sendPageTitle: 'Enviar correo',
    sendCategory: 'Operaciones',
    sendPageDescription:
      'Ejecute el envío de correo API contra una cuenta conectada y su dirección principal.',
    account: 'Cuenta',
    send: {
      title: 'Enviar un mensaje',
      description:
        'Cada envío recibe una clave de idempotencia nueva y se ejecuta a través de la operación de envío de correo.',
      to: 'A',
      toPlaceholder: 'alice@ejemplo.com, bob@ejemplo.com',
      from: 'De la dirección',
      noSenders: 'No hay direcciones de remitente disponibles',
      subject: 'Asunto',
      subjectPlaceholder: 'Prueba de correo NocoBase',
      body: 'Cuerpo en texto plano',
      bodyPlaceholder:
        'Este mensaje fue enviado desde la página de desarrollo de Correo NocoBase.',
      sending: 'Presentando…',
      submit: 'Enviar mensaje',
      accepted: 'Presentación',
      templateConfirm:
        'Esto reemplaza el asunto y el cuerpo del mensaje existentes. ¿Continuar?',
    },
    sync: {
      title: 'Sincronizar buzón',
      description:
        'Utilice sincronización inicial limitada para una cuenta nueva. Utilice la sincronización incremental después de que exista un cursor de referencia.',
      mode: 'Modo',
      initial: 'Inicial',
      incremental: 'Incremental',
      receivedAfter: 'Importar mensajes recibidos después',
      start: 'Iniciar sincronización',
      run: 'Ejecución de sincronización',
    },
    messages: {
      title: 'Mensajes sincronizados',
      empty:
        'No hay mensajes locales disponibles. Primero ejecute una sincronización.',
      noSubject: '(sin tema)',
      unknownSender: 'Remitente desconocido',
    },
  },
  capabilities: {
    receive: 'Recibir',
    send: 'Enviar',
    incrementalSync: 'Sincronización incremental',
    pushNotifications: 'Notificaciones push',
    folders: 'Carpetas',
    labels: 'Etiquetas de proveedor',
    drafts: 'Borradores',
    moveMessage: 'Mover mensajes',
    aliases: 'Alias',
    downloadOriginal: 'Descargar original',
  },
  status: {
    account: {
      connecting: 'Conectando',
      active: 'Activo',
      reauthorizationRequired: 'Se requiere reautorización',
      suspended: 'Desactivado',
      revoked: 'Revocado',
      removalFailed: 'La eliminación falló; reintentando automáticamente',
      removing: 'Eliminación',
    },
    sync: {
      partial: 'Parcialmente completado',
      pending: 'Pendiente',
      running: 'En ejecución',
      completed: 'Completado',
      failed: 'Falló',
      cancelled: 'Cancelado',
    },
    syncPhase: {
      preparing: 'Preparando',
      history: 'Historial de sincronización',
      catchUp: 'Ponerse al día',
      incremental: 'Sincronización incremental',
      completed: 'Completado',
    },
    submission: {
      partial: 'Aceptado parcialmente por el proveedor',
      cancelled: 'Cancelado',
      pending: 'Pendiente',
      submitting: 'Presentando',
      accepted: 'Aceptado por el proveedor',
      failed: 'Falló',
      unknown: 'Desconocido',
    },
  },
  errors: {
    messageNotFound: 'No se encontró el mensaje de correo.',
    requestFailed: 'La solicitud de correo falló.',
    authorizationFailed: 'No se pudo iniciar la autorización de correo.',
    syncFailed: 'No se pudo iniciar la sincronización del buzón.',
    sendFailed: 'No se pudo enviar el mensaje.',
    gmailRateLimitExceeded:
      'Gmail está limitando temporalmente las solicitudes para este buzón. Espere antes de volver a intentarlo; volver a conectarse no ayudará.',
    gmailUserRateLimitExceeded:
      'Este buzón ha alcanzado el límite de solicitudes por usuario de Gmail. Espere antes de volver a intentarlo; volver a conectarse no resolverá el límite.',
    gmailDailyLimitExceeded:
      'Se alcanzó la cuota diaria Gmail API. Espere a que se restablezca la cuota o solicite a su administrador de Google Workspace que revise la cuota del proyecto.',
    gmailDomainPolicy:
      'Su administrador de Google Workspace está bloqueando esta operación de Gmail. Pídales que revisen la política de dominio de esta aplicación.',
    gmailInsufficientPermissions:
      'Esta cuenta Google no ha otorgado los permisos Gmail requeridos. Vuelva a conectarlo y apruebe el acceso solicitado.',
    gmailAuthError:
      'Google rechazó las credenciales del buzón. Vuelva a conectar la cuenta Google y vuelva a intentarlo.',
    gmailApiNotEnabled:
      'El Gmail API no está habilitado para este proyecto Google. Pídale al administrador de la aplicación que la habilite.',
    authentication:
      'La autorización de la cuenta de correo no es válida o ha caducado. Vuelve a conectar la cuenta e inténtalo de nuevo.',
    configuration:
      'La configuración del proveedor de correo está incompleta o no es válida. Pídale al administrador de correo que verifique la configuración de la cuenta.',
    recipient:
      'El proveedor de correo rechazó uno o más destinatarios. Consulta las direcciones y política de destinatarios.',
    content:
      'El proveedor rechazó el contenido del mensaje. Verifique el tamaño, el formato y los archivos adjuntos del mensaje.',
    rateLimit:
      'El proveedor de correo está limitando temporalmente las solicitudes. Espere antes de volver a intentarlo; volver a conectarse no resolverá el límite.',
    network:
      'No se pudo comunicar con el servicio de correo. Verifique la conexión de red y vuelva a intentarlo.',
    timeout:
      'El servicio de correo no respondió a tiempo. Verifique el estado del buzón antes de volver a intentarlo.',
    provider:
      'El proveedor de correo rechazó la operación. Verifique la configuración del proveedor y el código de error a continuación.',
    unknown:
      'La operación de correo falló por un motivo inesperado. Comparta el siguiente código de error con el administrador de correo.',
  },
  configForms: {
    section: {
      title: 'Buzones',
      description:
        'Proveedores de correo con los que los miembros conectan sus buzones y cómo se sincroniza el correo',
      providers: 'Proveedores de correo',
    },
    callback: {
      title: 'URL de redirección OAuth',
      description:
        'Registra esta URL en Google Cloud Console o Microsoft Entra ID antes de añadir un proveedor de Gmail o Microsoft 365.',
    },
    variants: {
      gmail: {
        title: 'Gmail',
        description: 'Gmail o Google Workspace, mediante Google OAuth',
        hint: 'Crea en Google Cloud Console un cliente OAuth de tipo aplicación web y añade la URL de redirección OAuth que aparece sobre los proveedores a sus URI de redirección autorizados. Después copia aquí su ID y su secreto de cliente.',
      },
      microsoft: {
        title: 'Microsoft 365',
        description: 'Exchange Online, mediante Microsoft Entra ID',
        hint: 'Registra una aplicación en Microsoft Entra ID, añade la URL de redirección OAuth que aparece sobre los proveedores como URI de redirección web, crea un secreto de cliente y copia aquí el ID de la aplicación (cliente) y el secreto.',
      },
      'imap-smtp': {
        title: 'IMAP / SMTP',
        description:
          'Cualquier servicio de correo con IMAP y SMTP, como un servidor de empresa',
        hint: 'Aquí solo se guardan las direcciones de los servidores, así que no hace falta ningún secreto. Cada miembro indica su dirección y su contraseña o contraseña de aplicación al conectar un buzón.',
      },
    },
    fields: {
      enabled: {
        title: 'Activado',
        description:
          'Los miembros pueden conectar buzones nuevos con este proveedor.',
      },
      clientId: {
        title: 'ID de cliente',
      },
      clientSecret: {
        title: 'Secreto de cliente',
        description:
          'Se guarda cifrado. Al editar, déjalo vacío para conservar el actual.',
      },
      scopes: {
        title: 'Ámbitos',
        description:
          'Ámbitos OAuth que se solicitan en lugar de los predeterminados.',
      },
      pushTopicName: {
        title: 'Tema de Pub/Sub',
        description:
          'El tema de Google Cloud Pub/Sub para la sincronización en tiempo real, como projects/<project>/topics/<topic>. Configura también la URL del webhook de envío.',
      },
      tenant: {
        title: 'Inquilino',
        description:
          'common, organizations o el ID de tu directorio (inquilino).',
      },
      imapHost: {
        title: 'Servidor IMAP',
      },
      imapPort: {
        title: 'Puerto IMAP',
      },
      imapSecure: {
        title: 'IMAP con TLS',
        description:
          'Conecta con TLS desde el principio, normalmente en el puerto 993.',
      },
      smtpHost: {
        title: 'Servidor SMTP',
      },
      smtpPort: {
        title: 'Puerto SMTP',
      },
      smtpSecure: {
        title: 'SMTP con TLS',
        description:
          'Conecta con TLS desde el principio, normalmente en el puerto 465.',
      },
      sentCopyMode: {
        title: 'Copia de enviados',
        description:
          'server: el servidor de correo guarda lo enviado. client: la aplicación guarda una copia en la carpeta Enviados, para servidores que no lo hacen.',
      },
      automaticSyncIntervalMs: {
        title: 'Intervalo de sincronización automática (ms)',
        description:
          'Cada cuánto se sincronizan los buzones conectados; al menos 60000.',
      },
      syncBatchSize: {
        title: 'Mensajes por lote de sincronización',
        description: 'De 1 a 200.',
      },
      logRetentionDays: {
        title: 'Conservación de registros (días)',
        description:
          'Cuánto se conservan las sincronizaciones y envíos terminados; 0 los conserva para siempre.',
      },
      oauthCallbackUrl: {
        title: 'Ruta de redirección OAuth',
        description:
          'Adónde vuelven Google y Microsoft tras la autorización. Se define en config.yml o con MAIL_OAUTH_CALLBACK_URL.',
      },
      oauthReturnUrl: {
        title: 'Página tras la autorización',
        description: 'Adónde llegan los miembros tras conectar un buzón.',
      },
      pushEnabled: {
        title: 'Envío activado',
        description:
          'Activa o desactiva la recepción inmediata de correo nuevo. También necesita la URL y el secreto del webhook de envío.',
      },
      pushWebhookUrl: {
        title: 'URL del webhook de envío',
        description:
          'La URL pública a la que llegan las notificaciones de envío de Gmail.',
      },
      pushWebhookSecret: {
        title: 'Secreto del webhook de envío',
        description:
          'Comprueba que las notificaciones vienen de tu suscripción de Pub/Sub.',
      },
      jobs: {
        title: 'Configuración de tareas',
        description:
          'La configuración de tareas en la que se ejecutan la sincronización y los envíos programados; vacía, sigue jobs.default.',
      },
    },
  },
};

export default esES;
