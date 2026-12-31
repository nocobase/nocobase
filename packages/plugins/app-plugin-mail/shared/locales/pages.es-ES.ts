import type { MailPagesResource } from './pages.en-US.js';

const pagesEsES: MailPagesResource = {
  navigation: {
    mail: 'Buzones',
    mailTeam: 'Buzones del equipo',
    mailAccounts: 'Configuración de correo',
    mailAccountsDescription:
      'Conecta tus buzones y gestiona firmas, plantillas y etiquetas.',
    mailSettings: 'Buzones',
    mailAdministration: 'Administración de correo',
    mailSettingsDescription:
      'Proveedores de correo, el estado de cada cuenta y los registros de sincronización y envío.',
  },
  access: {
    denied: 'No tienes permiso para ver estos datos de correo.',
    workspace: {
      title: 'Buzones',
      actions: { use: 'Usar el buzón', send: 'Enviar correo' },
    },
    section: 'Buzones',
    team: {
      title: 'Buzones del equipo',
      description:
        'Correo sincronizado de los miembros, salvo los borradores sin enviar.',
      actions: {
        view: 'Ver',
        process: 'Procesar',
        processDescription:
          'Marcar como leído o no leído, destacar, archivar; mover o eliminar mediante la API',
      },
    },
    settings: {
      title: 'Buzones',
      actions: {
        read: 'Ver',
        manage: 'Gestionar',
        manageDescription:
          'Reintentar y cancelar sincronizaciones y envíos de los miembros',
      },
    },
    configuration: {
      title: 'Configuración de buzones',
      actions: {
        manage: 'Cambiar ajustes',
        manageDescription: 'Cambiar proveedores y ajustes de ejecución',
      },
    },
  },
  pages: {
    loading: 'Cargando…',
    empty: 'No hay nada que mostrar.',
    member: 'Miembro',
    allMembers: 'Todos los miembros',
    workspace: {
      reauthorizationNotice:
        '{{addresses}} debe volver a conectarse: hasta entonces no sincroniza ni envía.',
      reauthorize: 'Volver a conectar en Configuración de correo',
      needsReauthorization: 'Requiere reautorización',
    },
    accounts: {
      title: 'Configuración de correo',
      description:
        'Conecta tus buzones para enviar y recibir correo. Los miembros que pueden ver los Buzones del equipo pueden leer tus mensajes sincronizados, salvo los borradores sin enviar. Los que pueden procesarlos también pueden cambiar su estado de lectura, destacarlos o quitarles el destacado, archivarlos y, mediante la API, moverlos o eliminarlos.',
      reauthorizationNotice:
        'La autorización de {{addresses}} ya no se acepta: no sincroniza ni envía hasta que vuelvas a conectarla con el mismo proveedor.',
      reauthorize: 'Volver a conectar',
      tabs: {
        accounts: 'Cuentas',
        signatures: 'Firmas',
        templates: 'Plantillas',
        labels: 'Etiquetas',
        activity: 'Actividad',
      },
    },
    activity: {
      sends: 'Envíos',
      syncs: 'Sincronizaciones',
      emptySends: 'Aún no hay envíos',
      emptySendsHint:
        'Aquí aparecen los mensajes que envía desde esta aplicación y su resultado.',
      emptySyncs: 'Aún no hay sincronizaciones',
      emptySyncsHint:
        'Aquí aparece cada sincronización de sus cuentas y su resultado.',
    },
    logs: {
      started: 'Inicio',
      time: 'Hora',
      account: 'Cuenta',
      accountMember: 'Cuenta · miembro',
      mode: 'Modo',
      initial: 'Primera sincronización',
      incremental: 'Incremental',
      result: 'Resultado',
      allResults: 'Todos los resultados',
      detail: 'Detalle',
      reason: 'Motivo',
      processed_one: '{{count}} mensaje',
      processed_other: '{{count}} mensajes',
      processed_many: '{{count}} mensajes',
      subject: 'Asunto',
      recipients: 'Destinatarios',
      recipientCount: 'Destinatarios',
      bulk: 'Envío masivo',
      bulkCount: '{{count}} (masivo)',
      showRecipients: 'Mostrar destinatarios',
      hideRecipients: 'Ocultar destinatarios',
      scheduled: 'Programado',
      retry: 'Reintentar',
      cancel: 'Cancelar',
      window: 'Periodo',
      windows: {
        day: 'Últimas 24 horas',
        week: 'Últimos 7 días',
        month: 'Últimos 30 días',
        all: 'Todo el tiempo',
      },
    },
    team: {
      anyFolder: 'Todas las carpetas',
      anyReadState: 'Leídos y no leídos',
      attachments: 'Adjuntos ({{count}})',
      batchActions: 'Acciones para los mensajes seleccionados',
      cancel: 'Cancelar',
      cc: 'Cc',
      clearSelection: 'Borrar selección',
      confirmArchive_one: '¿Archivar {{count}} mensaje?',
      confirmArchive_other: '¿Archivar {{count}} mensajes?',
      confirmArchive_many: '¿Archivar {{count}} mensajes?',
      confirmDescription:
        'Esto cambia los buzones de los miembros. Los cambios se envían de inmediato a sus proveedores de correo.',
      confirmMarkRead_one: '¿Marcar {{count}} mensaje como leído?',
      confirmMarkRead_other: '¿Marcar {{count}} mensajes como leídos?',
      confirmMarkRead_many: '¿Marcar {{count}} mensajes como leídos?',
      download: 'Descargar {{name}}',
      folder: 'Carpeta',
      from: 'De',
      hasAttachments: 'Tiene adjuntos',
      nextMessage: 'Mensaje siguiente',
      participantInvalid:
        'Introduce una dirección de correo completa o @dominio. La lista no se filtra hasta que sea válida.',
      position: '{{index}} de {{total}}',
      previousMessage: 'Mensaje anterior',
      read: 'Leídos',
      readState: 'Estado de lectura',
      received: 'Recibido',
      resetFilters: 'Restablecer filtros',
      filter: 'Filtrar',
      removeFilter: 'Quitar el filtro {{value}}',
      selectedCount: '{{count}} seleccionados',
      sent: 'Enviado',
      starredOnly: 'Solo destacados',
      to: 'Para',
      unread: 'No leídos',
      title: 'Buzones del equipo',
      description:
        'Lee el correo que han sincronizado los miembros, para traspasos de trabajo y controles de cumplimiento. Abrir un mensaje no lo marca como leído y no puedes responder.',
      account: 'Cuenta',
      allAccounts: 'Todas las cuentas',
      participant: 'Dirección o @dominio',
      keyword: 'Palabra clave del asunto',
      memberAccount: 'Miembro · cuenta',
      counterpart: 'Con',
      selectAll: 'Seleccionar todo en esta página',
      empty: 'Ningún correo sincronizado coincide',
      readOnly: 'Solo lectura. Abrirlo no lo marca como leído.',
      applied: '{{succeeded}} actualizados, {{failed}} con error.',
      actions: {
        markUnread: 'Marcar como no leído',
        unstar: 'Quitar destacado',
        markRead: 'Marcar como leído',
        star: 'Destacar',
        archive: 'Archivar',
      },
    },
    settings: {
      title: 'Buzones',
      description:
        'Los proveedores de correo que los miembros pueden conectar y el estado de conexión, sincronización y envío de cada cuenta. Aquí no se muestra ningún contenido de mensajes.',
      refresh: 'Actualizar',
      retry: 'Reintentar',
      close: 'Cerrar',
      copy: 'Copiar',
      copied: 'Copiado',
      copyItem: 'Copiar {{item}}',
      callbackUrl: 'URL de redirección de OAuth',
      copyCallbackUrl: 'Copiar la URL de redirección de OAuth',
      howToChange: 'Cómo cambiarlo',
      set: 'Configurado',
      notSet: 'Sin configurar',
      on: 'Activada',
      off: 'Desactivada',
      clearSearch: 'Borrar búsqueda',
      clearFilters: 'Borrar filtros',
      locked:
        'Lo define el despliegue, así que solo se puede cambiar en su configuración.',
      noMatches: 'Sin coincidencias',
      tabs: {
        providers: 'Proveedores',
        accounts: 'Cuentas',
        syncRuns: 'Registros de sincronización',
        submissions: 'Registros de envío',
        runtime: 'Configuración de ejecución',
      },
      providerTypes: {
        'imap-smtp': 'IMAP / SMTP',
        gmail: 'Gmail',
        microsoft: 'Microsoft 365',
      },
      providerPresets: {
        'gmail-imap': 'Gmail (IMAP)',
        'yahoo-mail': 'Yahoo Mail',
        'icloud-mail': 'iCloud Mail',
        'zoho-mail': 'Zoho Mail',
        fastmail: 'Fastmail',
        'tencent-exmail': 'Tencent Exmail',
        'aliyun-qiye': 'Alibaba Mail',
        'qq-mail': 'QQ Mail',
      },
      outlookNote:
        'Outlook.com y Hotmail ya no aceptan contraseñas por IMAP/SMTP. Para conectarlos, elija el tipo Microsoft 365 (OAuth).',
      alerts: {
        reauthorization_one:
          '{{count}} cuenta necesita volver a autorizarse y no sincronizará ni enviará hasta que su miembro la vuelva a conectar',
        reauthorization_other:
          '{{count}} cuentas necesitan volver a autorizarse y no sincronizarán ni enviarán hasta que sus miembros las vuelvan a conectar',
        reauthorization_many:
          '{{count}} cuentas necesitan volver a autorizarse y no sincronizarán ni enviarán hasta que sus miembros las vuelvan a conectar',
        syncFailures_one:
          '{{count}} sincronización falló en las últimas 24 horas',
        syncFailures_other:
          '{{count}} sincronizaciones fallaron en las últimas 24 horas',
        syncFailures_many:
          '{{count}} sincronizaciones fallaron en las últimas 24 horas',
        sendFailures_one: '{{count}} envío falló en las últimas 24 horas',
        sendFailures_other: '{{count}} envíos fallaron en las últimas 24 horas',
        sendFailures_many: '{{count}} envíos fallaron en las últimas 24 horas',
        separator: '; ',
        join: '{{items}}.',
        showAccounts: 'Ver cuentas',
        showSyncFailures: 'Ver sincronizaciones fallidas',
        showSendFailures: 'Ver envíos fallidos',
        dismiss: 'Descartar los avisos de fallos',
      },
      notes: {
        certificateCheckOff:
          'La verificación de certificados TLS está desactivada (rejectUnauthorized: false). Úsala solo con certificados autofirmados en una red interna; de lo contrario, las conexiones pueden interceptarse.',
        reauthorization_one:
          '{{count}} cuenta necesita que su miembro la vuelva a autorizar.',
        reauthorization_other:
          '{{count}} cuentas necesitan que sus miembros las vuelvan a autorizar.',
        reauthorization_many:
          '{{count}} cuentas necesitan que sus miembros las vuelvan a autorizar.',
        disabledWithAccounts_one:
          'Desactivado; {{count}} cuenta conectada dejó de sincronizar y enviar.',
        disabledWithAccounts_other:
          'Desactivado; {{count}} cuentas conectadas dejaron de sincronizar y enviar.',
        disabledWithAccounts_many:
          'Desactivado; {{count}} cuentas conectadas dejaron de sincronizar y enviar.',
        secretMissing:
          '{{secret}} no está configurado, por lo que los miembros no pueden conectarse.',
        noPushTopic:
          'Sin pushTopicName: el correo nuevo se comprueba en el intervalo de sincronización.',
      },
      providers: {
        disabled: 'Desactivado',
        accountCount_one: '{{count}} cuenta',
        accountCount_other: '{{count}} cuentas',
        accountCount_many: '{{count}} cuentas',
        view: 'Ver',
        howToAdd: 'Cómo añadir un proveedor',
        emptyTitle: 'Aún no hay proveedores de correo',
        add: 'Añadir proveedor',
        search: 'Buscar proveedores',
        allTypes: 'Todos los tipos',
        allStatuses: 'Todos los estados',
        actionsFor: 'Acciones de {{name}}',
        edit: 'Editar',
        enable: 'Activar',
        disable: 'Desactivar',
        delete: 'Eliminar',
        saved: '{{name}} guardado',
        enabledDone: '{{name}} activado',
        disabledDone: '{{name}} desactivado',
        deleted: '{{name}} eliminado',
        disableTitle: '¿Desactivar {{name}}?',
        deleteTitle: '¿Eliminar {{name}}?',
        deleteDescription:
          'Los miembros ya no podrán conectar buzones a través de él.',
        inUseTitle: '{{name}} está en uso',
        disableDescription_one:
          '{{count}} cuenta conectada dejará de sincronizar y enviar hasta que vuelvas a activarlo.',
        disableDescription_many:
          '{{count}} cuentas conectadas dejarán de sincronizar y enviar hasta que vuelvas a activarlo.',
        disableDescription_other:
          '{{count}} cuentas conectadas dejarán de sincronizar y enviar hasta que vuelvas a activarlo.',
        inUseDescription_one:
          'Todavía hay {{count}} cuenta conectada. Su miembro debe quitarla primero.',
        inUseDescription_many:
          'Todavía hay {{count}} cuentas conectadas. Sus miembros deben quitarlas primero.',
        inUseDescription_other:
          'Todavía hay {{count}} cuentas conectadas. Sus miembros deben quitarlas primero.',
        emptyHint:
          'Los miembros podrán conectar sus buzones cuando se añada un proveedor.',
      },
      provider: {
        title: 'Configuración del proveedor',
        name: 'Nombre',
        type: 'Tipo',
        status: 'Estado',
        enabled: 'Activado',
        accounts: 'Cuentas conectadas',
        settings: 'Configuración',
        capabilities: 'Funciones',
        key: 'Clave de configuración',
        copyKey: 'Copiar la clave de configuración',
        sentCopyServer: 'Guardadas por el servidor de correo',
        sentCopyClient: 'Guardadas por la aplicación en {{folder}}',
        noPushTopic:
          'Sin configurar; el correo nuevo se comprueba en el intervalo de sincronización',
        quotaPerUser_one: '{{count}} unidad por usuario y minuto',
        quotaPerUser_other: '{{count}} unidades por usuario y minuto',
        quotaPerUser_many: '{{count}} unidades por usuario y minuto',
        quotaPerProject_one: '{{count}} unidad por proyecto y minuto',
        quotaPerProject_other: '{{count}} unidades por proyecto y minuto',
        quotaPerProject_many: '{{count}} unidades por proyecto y minuto',
        defaultQuota: 'Valores predeterminados de Gmail',
        noSettings: 'Este proveedor no tiene configuración que mostrar.',
        fields: {
          imap: 'Servidor IMAP',
          smtp: 'Servidor SMTP',
          certificateCheck: 'Verificación de certificados',
          sentCopy: 'Copias enviadas',
          clientId: 'ID de cliente',
          clientSecret: 'Secreto de cliente',
          pushTopic: 'Tema de push',
          quota: 'Cuota',
          tenant: 'Inquilino',
          password: 'Contraseña',
          apiKey: 'Clave de API',
          secret: 'Secreto',
        },
      },
      guide: {
        title: 'Configurar en config.yml',
        description:
          'Los ajustes escritos en config.yml se aplican al reiniciar la aplicación.',
        configYml: 'config.yml',
        environment: 'Variables de entorno',
        prompt: 'Instrucción para un agente de desarrollo',
        'imap-smtp': {
          step1:
            'Consulta las direcciones, los puertos y el cifrado de los servidores IMAP y SMTP de tu servicio de correo.',
          step2:
            'Añade una instancia en mail.providers de config.yml como en el ejemplo y reinicia la aplicación.',
          step3:
            'Los miembros se conectan con su propia dirección y contraseña en Buzones › Configuración de correo; aquí no se guarda ningún secreto compartido.',
          prompt:
            'Añade un proveedor de correo IMAP / SMTP a esta aplicación de NocoBase 3:\n- Añade una instancia en mail.providers de config.yml con type: imap-smtp\n- Rellena host, port y secure de imap y smtp de nuestro servicio de correo y mantén activada la verificación de certificados\n- Si el servidor SMTP no guarda el correo enviado, configura sentCopyMode: client y sentFolder\nDespués comprueba que la configuración supera la validación de inicio.',
        },
        gmail: {
          step1:
            'En Google Cloud Console, habilita la API de Gmail y crea un cliente OAuth de tipo «Aplicación web».',
          step2:
            'Registra la URL de redirección de OAuth de abajo como URI de redirección autorizado.',
          step3:
            'Escriba el Client ID y el Client Secret directamente en config.yml como se muestra abajo y reinicie la aplicación. config.yml es un archivo privado del servidor: no lo suba al repositorio.',
          prompt:
            'Añade Gmail como proveedor de correo a esta aplicación NocoBase 3:\n- Añade una instancia gmail en mail.providers de config.yml con type: gmail\n- Escribe los valores de clientId y clientSecret directamente en config.yml; es un archivo privado del servidor, así que nunca lo subas al repositorio. Si esta aplicación guarda su configuración de servidor de otra forma, asigna los valores mediante ese mecanismo\n- Dime la URL de redirección OAuth que hay que registrar en Google Cloud Console: {{callbackUrl}}\n- Para el envío en tiempo real, explica cómo deben configurarse pushTopicName y mail.pushWebhookUrl\nDespués, comprueba que la configuración supera la validación de arranque.',
        },
        microsoft: {
          step1:
            'En el centro de administración de Microsoft Entra, registra una aplicación y añade una plataforma web.',
          step2:
            'Registra la URL de redirección de OAuth de abajo como URI de redirección y crea un secreto de cliente.',
          step3:
            'Escriba el ID de aplicación (cliente) y el secreto directamente en config.yml como se muestra abajo y reinicie la aplicación. config.yml es un archivo privado del servidor: no lo suba al repositorio.',
          prompt:
            'Añade Microsoft 365 como proveedor de correo a esta aplicación NocoBase 3:\n- Añade una instancia microsoft en mail.providers de config.yml con type: microsoft\n- Escribe los valores de clientId y clientSecret directamente en config.yml; es un archivo privado del servidor, así que nunca lo subas al repositorio. Si esta aplicación guarda su configuración de servidor de otra forma, asigna los valores mediante ese mecanismo\n- Establece tenant en common, organizations o el ID de nuestro directorio (inquilino)\n- Dime la URL de redirección OAuth que hay que registrar en Microsoft Entra: {{callbackUrl}}\nDespués, comprueba que la configuración supera la validación de arranque.',
        },
        runtime: {
          step1:
            'Define la configuración de ejecución directamente bajo mail en config.yml o con las variables de entorno MAIL_* de abajo; una variable de entorno prevalece sobre config.yml.',
          step2: 'Guarda el secreto de push solo en una variable de entorno.',
          step3: 'Reinicia la aplicación para que el cambio surta efecto.',
          prompt:
            'Ajusta la configuración de ejecución del correo de esta aplicación de NocoBase 3:\n- Cambia la configuración bajo mail en config.yml o las variables de entorno MAIL_* correspondientes\n- Guarda secretos como MAIL_PUSH_WEBHOOK_SECRET solo en variables de entorno\nDespués comprueba que la configuración supera la validación de inicio y enumera lo que cambió.',
        },
        custom: {
          step1:
            '{{title}} lo registra un plugin de esta aplicación. Consulta la documentación de ese plugin para ver su configuración.',
          step2:
            'Añade una instancia en mail.providers de config.yml con type: {{type}} y reinicia la aplicación.',
          step3: '',
          prompt:
            'Añade un proveedor de correo de tipo {{type}} ({{title}}) a esta aplicación NocoBase 3:\n- Añade una instancia en mail.providers de config.yml con type: {{type}}\n- Rellena los ajustes que exige el plugin que lo registra; config.yml es un archivo privado del servidor, así que nunca lo subas al repositorio\nDespués, comprueba que la configuración supera la validación de arranque.',
        },
      },
      accounts: {
        filter: {
          all: 'Todas',
        },
        statuses: {
          active: 'Activa',
          reauthorizationRequired: 'Requiere nueva autorización',
          connecting: 'Conectando',
          suspended: 'Desactivada',
          revoked: 'Autorización revocada',
          removing: 'Eliminando',
          removalFailed: 'Error al eliminar',
        },
        provider: 'Proveedor',
        allProviders: 'Todos los proveedores',
        search: 'Miembro o dirección',
        lastSynced: 'Última sincronización',
        status: 'Estado',
        showRuns: 'Registros de sincronización',
        showRunsOf: 'Registros de sincronización de {{address}}',
        empty: 'Ningún miembro ha conectado una cuenta todavía',
        note: 'Los administradores no pueden autorizar ni eliminar las cuentas de los miembros. Cada miembro vuelve a conectar su cuenta en Buzones › Configuración de correo.',
        emptyHint:
          'Las cuentas aparecerán aquí cuando los miembros conecten sus buzones.',
      },
      logs: {
        accountFilter: 'Cuenta: {{address}}',
        removeAccountFilter: 'Quitar el filtro de cuenta',
        asOf: 'Hasta las {{time}}; no cambia al paginar',
        empty: 'No hay registros en este periodo',
        keep: 'Volver',
        retrySyncTitle: '¿Reintentar esta sincronización?',
        retrySyncDescription:
          'Se inicia una nueva sincronización para la cuenta de este miembro.',
        retrySyncDone: 'La sincronización se ha iniciado de nuevo.',
        cancelSyncTitle: '¿Cancelar esta sincronización?',
        cancelSyncDescription:
          'La ejecución se detiene. Los mensajes ya importados se conservan y la siguiente sincronización automática continúa desde ahí.',
        cancelSync: 'Cancelar sincronización',
        cancelSyncDone: 'Sincronización cancelada.',
        retrySendTitle: '¿Volver a enviar este mensaje?',
        retrySendDescription:
          'El mensaje se entrega de nuevo al proveedor desde la cuenta de este miembro.',
        retryUnknownDescription:
          'No se sabe si el proveedor aceptó el primer intento, así que los destinatarios podrían recibir este mensaje dos veces.',
        retrySend: 'Volver a enviar',
        retrySendDone: 'El mensaje se ha vuelto a poner en cola para enviarse.',
        cancelSendTitle: '¿Cancelar este envío?',
        cancelSendDescription:
          'El mensaje no se envía. El miembro aún puede verlo en su historial de envíos.',
        cancelSend: 'Cancelar envío',
        cancelSendDone: 'Envío cancelado.',
        emptyHint:
          'Elija un intervalo más largo para ver registros anteriores.',
      },
      runtime: {
        groups: {
          sync: 'Sincronización y registros',
          oauth: 'Conexión de Gmail y Microsoft 365',
          push: 'Correo nuevo al instante',
        },
        automaticSyncInterval: 'Intervalo de sincronización automática',
        automaticSyncIntervalEffect:
          'Cada cuánto se comprueba si hay correo nuevo.',
        syncBatchSize: 'Mensajes por lote de sincronización',
        syncBatchSizeEffect:
          'Cuántos mensajes se obtienen cada vez. Redúcelo si un proveedor limita las solicitudes.',
        logRetention: 'Conservación de registros',
        logRetentionEffect:
          'Cuánto se conservan los registros; con 0, para siempre. El correo nunca se elimina.',
        oauthCallbackUrl: 'URL de redirección de OAuth',
        oauthCallbackUrlEffect:
          'Introdúcela en la consola de Google o Microsoft al añadir un proveedor de Gmail o Microsoft 365.',
        oauthReturnUrl: 'Página tras la conexión',
        oauthReturnUrlEffect:
          'Adónde llegan los miembros tras conectar un buzón.',
        minutes_one: '{{count}} minuto',
        minutes_other: '{{count}} minutos',
        minutes_many: '{{count}} minutos',
        days_one: '{{count}} día',
        days_other: '{{count}} días',
        days_many: '{{count}} días',
        keepForever: 'Se conservan siempre',
        minutesUnit: 'minutos',
        messagesUnit: 'mensajes',
        daysUnit: 'días',
        saved: 'Ajustes guardados',
        push: 'Recibir el correo nuevo al instante',
        pushEffect:
          'Gmail y Microsoft 365 avisan del correo nuevo sin esperar a la siguiente comprobación. Requiere una dirección HTTPS pública.',
        pushAddress: 'Dirección que recibe los avisos',
        pushGmailAddress: 'Dirección que debes introducir en Google Cloud',
        pushGmailTokenHint:
          'Úsela como punto de conexión de una suscripción push de Pub/Sub autenticada que firme como la cuenta de servicio configurada.',
        pushGmailHint:
          'Cópiala en tu suscripción push de Pub/Sub antes de guardar; no se volverá a mostrar.',
        pushGmailTopic:
          '{{name}} también necesita un tema push, en Avanzado al editarlo.',
        pushRegenerate: 'Generar una dirección nueva',
        pushGmailNeedsAddress:
          'Introduce arriba una dirección válida para obtener la dirección de Google Cloud.',
        copyPushGmailAddress: 'Copiar la dirección de {{name}}',
        copyPushAddress: 'Copiar la dirección que recibe las notificaciones',
        setByEnvironment: 'Definido por la variable de entorno {{name}}',
      },
      change: {
        reverted:
          'Los campos vaciados usan el valor definido en el despliegue.',
        shadowed:
          'Aún no se aplica: la variable de entorno {{name}} tiene prioridad.',
        overridden:
          'Aún no se aplica: la configuración del despliegue tiene prioridad.',
        restart: 'Se aplicará cuando se reinicie la aplicación.',
      },
      form: {
        addTitle: 'Añadir proveedor',
        editTitle: 'Editar proveedor',
        save: 'Guardar',
        discard: 'Descartar cambios',
        unsaved: 'Cambios sin guardar',
        cancel: 'Cancelar',
        keepSecret: 'Sin cambios',
        conflict:
          'Otra persona cambió la configuración antes. Se ha vuelto a cargar; guarda de nuevo para aplicar tus cambios.',
        preset: 'Plantilla',
        presetCustom: 'Personalizado',
        presetHints: {
          'gmail-imap':
            'Los miembros activan la verificación en dos pasos y se conectan con una contraseña de aplicación. Para un equipo o Google Workspace, es preferible el tipo Gmail (OAuth).',
          'yahoo-mail':
            'Los miembros se conectan con una contraseña de aplicación generada en la configuración de seguridad de su cuenta de Yahoo.',
          'icloud-mail':
            'SMTP solo funciona en el puerto 587 con STARTTLS, ya configurado. Los miembros se conectan con una contraseña específica de app de Apple.',
          'zoho-mail':
            'Estos son los servidores de las cuentas de EE. UU. (.com). Para cuentas de la UE, India o China, cambie el sufijo del host a .eu, .in o .com.cn.',
          fastmail:
            'Los miembros se conectan con una contraseña de aplicación creada para apps de terceros en la configuración de Fastmail.',
          'tencent-exmail':
            'Los miembros activan primero IMAP/SMTP en su correo web y se conectan con un código de autorización o una contraseña específica del cliente.',
          'aliyun-qiye':
            'Los miembros activan primero IMAP/SMTP en su correo web y se conectan con un código de autorización o una contraseña específica del cliente.',
          'qq-mail':
            'Los miembros activan primero IMAP/SMTP en su correo web y se conectan con un código de autorización o una contraseña específica del cliente.',
          custom:
            'Introduzca las direcciones, los puertos y el cifrado que indica su servicio de correo.',
        },
        typeFixed: 'El tipo no se puede cambiar una vez añadido.',
        advanced: 'Avanzado',
        port: 'Puerto',
        encryption: 'Cifrado',
        sentCopyServer: 'Guardadas por el servidor',
        sentCopyClient: 'Guardadas por la aplicación',
        sentFolder: 'Carpeta de enviados',
        verifyCertificate: 'Verificar el certificado del servidor',
        quotaProject: 'Proyecto de cuota',
        quotaPerUser: 'Unidades por usuario y minuto',
        quotaPerProject: 'Unidades por proyecto y minuto',
        errors: {
          required: 'Este campo es obligatorio.',
          nameTaken: 'Este nombre ya está en uso.',
          port: 'Introduce un puerto del 1 al 65535.',
          positiveInteger: 'Introduce un número entero mayor que 0.',
          range: 'Introduce un número entero de {{min}} a {{max}}.',
          https: 'Introduce una dirección pública que empiece por https://.',
          returnPage:
            'Introduce una ruta como /main/mailboxes/accounts o una dirección completa.',
          tooLong: 'Introduce como máximo {{max}} caracteres.',
          secretMissing:
            'No hay ningún secreto de cliente guardado, así que los miembros no pueden conectarse. Introduce uno.',
        },
      },
    },
  },
};

export default pagesEsES;
