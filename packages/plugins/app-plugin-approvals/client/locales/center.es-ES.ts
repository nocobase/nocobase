import type { LocaleResource } from '@nocobase/i18n';

import display from '../../shared/locales/document-display.es-ES.js';
import type center from './center.en-US.js';

const centerEsES: LocaleResource<typeof center> = {
  unavailableNode:
    'El paso se pausó porque el complemento {{type}} no estaba disponible.',
  copy: {
    markRead: 'Marcar como leído',
    markUnread: 'Marcar como no leído',
    round: 'Envío {{seq}}',
  },
  description:
    'Atienda lo que tiene pendiente y siga las aprobaciones que ha iniciado.',
  tabs: {
    pending: 'Pendientes de mí',
    done: 'Gestionadas por mí',
    mine: 'Iniciadas por mí',
    cc: 'En copia para mí',
  },
  empty: {
    pending: 'No tienes solicitudes pendientes',
    done: 'Aún no has gestionado ninguna solicitud',
    mine: 'Aún no has iniciado ninguna solicitud',
    cc: 'No has recibido ninguna copia',
  },
  filters: {
    search: 'Buscar por título o número',
    approval: 'Aprobación',
    allApprovals: 'Todas las aprobaciones',
    searchApprovals: 'Filtrar aprobaciones',
    selectedApproval: 'Aprobación seleccionada',
    clear: 'Borrar filtros',
  },
  emptyHint: {
    pending: 'Las solicitudes aparecerán aquí cuando te lleguen.',
    done: 'Aquí aparecen las solicitudes que has aprobado, rechazado, devuelto o completado.',
    mine: 'Aquí aparecen las solicitudes que envías y tus borradores.',
    cc: 'Aquí aparecen las solicitudes que recibes en copia.',
    filtered:
      'Prueba con otra aprobación u otra búsqueda, o borra los filtros.',
  },
  statusTabs: {
    inProgress: 'En curso',
    finished: 'Concluidas',
    draft: 'Borradores',
  },
  list: {
    toRevise: 'Por corregir',
    view: 'Ver',
    unread: 'No leída',
    loadMore: 'Cargar más',
    end: 'No hay más elementos',
    failed: 'No se pudo cargar la lista',
    retry: 'Reintentar',
    noMatches: 'Nada coincide con el filtro',
    pagination: 'Páginas',
    previous: 'Anterior',
    next: 'Siguiente',
    page: 'Página {{page}} de {{pages}}',
    read: 'Leída',
    applicant: 'Solicitante',
    number: 'Número',
    submitted: 'Enviada',
  },
  start: {
    action: 'Iniciar una aprobación',
    title: 'Iniciar una aprobación',
    search: 'Buscar aprobaciones',
    empty: 'No hay aprobaciones que puedas iniciar',
    emptyAdmin: 'Crea una en la administración de aprobaciones.',
    toAdmin: 'Ir a la administración de aprobaciones',
    uncategorized: 'Otros',
  },
  form: {
    reviewCurrent:
      'Revisa la solicitud actual. No se pudieron verificar los valores originales.',
    uncertain:
      'Es posible que la operación se haya completado. Comprueba el estado o reintenta con los valores originales.',
    uncertainReloaded:
      'Es posible que la operación se haya completado antes de recargar la página. Lo que escribiste no se guarda en este dispositivo, por eso el formulario está vacío: comprueba primero el estado o vuelve a introducir los mismos valores para reintentarlo.',
    check: 'Comprobar estado',
    retrySubmit: 'Reintentar envío original',
    retrySave: 'Reintentar guardado original',
    noReceipt:
      'Sin resultado todavía. Vuelve a comprobar antes de iniciar otra solicitud.',
    restore:
      'Restaura los valores originales para reintentar o comprueba el estado.',
    reviewDraft: 'Revisa el borrador guardado antes de guardar los cambios.',
    confirmed:
      'Solicitud #{{id}} ({{status}}). Las ediciones posteriores siguen en esta página.',
    restoreRow: 'Restaurar fila',
    rowState: {
      added: 'Añadida',
      modified: 'Modificada',
      removed: 'Quitada',
    },
    rowActions: 'Acciones de la fila',
    rowField: '{{name}}, fila {{row}}',
    addRow: 'Añadir fila',
    removeRow: 'Quitar fila',
    submit: 'Enviar',
    saveDraft: 'Guardar borrador',
    deleteDraft: 'Eliminar borrador',
    deleteDraftConfirm:
      'Se eliminará el borrador con todo su contenido. Esta acción no se puede deshacer.',
    submitted: 'Enviada',
    draftSaved: 'Borrador guardado',
    draftDeleted: 'Borrador eliminado',
    required: 'Este campo es obligatorio',
    invalid: 'Este valor no es válido',
    noFields: 'No hay nada que rellenar aquí.',
    dropped:
      'La aprobación ha cambiado. No se enviarán estos campos: {{fields}}',
  },
  leave: {
    title: '¿Salir de esta página?',
    description: 'Lo que has introducido no se ha guardado.',
    stay: 'Quedarse',
    leave: 'Salir',
  },
  path: {
    deferred: 'Se determina al llegar a este paso',
    title: 'Flujo de aprobación',
    titleCount_one: 'Flujo de aprobación ({{count}} paso)',
    titleCount_many: 'Flujo de aprobación ({{count}} pasos)',
    titleCount_other: 'Flujo de aprobación ({{count}} pasos)',
    failed: 'No se pudo calcular el flujo de aprobación previsto.',
    empty: 'Rellena el formulario para ver a las personas asignadas previstas.',
    stale: 'No se pudo actualizar el flujo; se muestra el resultado anterior.',
    toAdmin: 'No se encontró a nadie; se asigna a un administrador',
    autoApprove: 'Omitido (no se encontró a nadie)',
    later: 'Se determina al llegar a este paso',
    total_one: '{{count}} paso, omitidos: {{skipped}}',
    total_many: '{{count}} pasos, omitidos: {{skipped}}',
    total_other: '{{count}} pasos, omitidos: {{skipped}}',
  },
  nodeType: {
    approve: 'Aprobación',
    handle: 'Gestión',
    cc: 'Copia',
  },
  mode: {
    any: 'cualquiera',
    all: 'todos',
    seq: 'unánime, en orden',
  },
  auto: {
    label: 'Automático',
    applicant: 'Es el propio solicitante',
  },
  taskStatus: {
    waiting: 'en espera',
    pending: 'pendiente',
    unassigned: 'sin persona asignada',
    approved: 'aprobó',
    rejected: 'rechazó',
    returned: 'devolvió',
    done: 'completó la tarea',
    transferred: 'transfirió la tarea',
    cancelled: 'ya no tiene que actuar',
    unread: 'aún no la ha leído',
    read: 'la ha leído',
  },
  event: {
    transferTo: 'transfirió la tarea a {{name}}',
    transferFromTo: 'transfirió la tarea de {{from}} a {{to}}',
    moreSeats_one: 'Te queda {{count}} tarea pendiente más en esta solicitud.',
    moreSeats_many:
      'Te quedan {{count}} tareas pendientes más en esta solicitud.',
    moreSeats_other:
      'Te quedan {{count}} tareas pendientes más en esta solicitud.',
    save: 'guardó',
    submit: 'envió la solicitud',
    resubmit: 'reenvió la solicitud',
    approve: 'aprobó',
    reject: 'rechazó',
    done: 'completó la tarea',
    return: 'devolvió',
    transfer: 'transfirió la tarea',
    comment: 'comentó',
    withdraw: 'retiró la solicitud',
    cancel: 'anuló la solicitud',
    terminate: 'finalizó la solicitud',
    cc: 'envió copia',
    read: 'marcó como leída',
    unread: 'marcó como no leída',
    branch: 'entró en una rama',
    emptyBranch: 'omitió una rama vacía',
    resolve: 'encargados determinados',
  },
  steps: {
    label: 'Progreso',
    submit: 'Envío',
    skipped: 'Omitido',
    stopped: 'Sin terminar',
    branch: 'Rama',
  },
  flow: {
    initialValues: 'Valores al enviar',
    computed: 'Calculado automáticamente',
    inProgress: 'En curso',
    waitingFor: 'A la espera de {{people}}',
    unassigned:
      'No se encontró a nadie; pendiente de que un administrador asigne a una persona',
    system: 'Sistema',
    separator: ', ',
    personStatus: '{{name}} {{status}}',
    notStarted: 'La solicitud aún no se ha enviado.',
    earlierRun: 'Envío {{seq}}, devuelto',
    earlierRunWithdrawn: 'Envío {{seq}}, retirado',
    end: 'Fin',
    ccTo: 'copia a {{people}}',
    applicant: 'Solicitante',
    editing: 'En corrección',
    editingHint: 'A la espera de que el solicitante la corrija y la reenvíe',
  },
  wait: {
    label: 'en espera: {{duration}}',
    now: 'menos de un minuto',
    minutes_one: '{{count}} minuto',
    minutes_many: '{{count}} minutos',
    minutes_other: '{{count}} minutos',
    hours_one: '{{count}} hora',
    hours_many: '{{count}} horas',
    hours_other: '{{count}} horas',
    days_one: '{{count}} día',
    days_many: '{{count}} días',
    days_other: '{{count}} días',
  },
  files: {
    preview: 'Vista previa',
    download: 'Descargar',
    remove: 'Quitar',
    previewName: 'Vista previa de {{name}}',
    downloadName: 'Descargar {{name}}',
    removeName: 'Quitar {{name}}',
  },
  detail: {
    changedByApprover: 'Modificado por un aprobador',
    adminView:
      'Los administradores ven todos los campos que usa la solicitud, en modo de solo lectura.',
    title: 'Solicitud',
    back: 'Volver',
    forbidden: 'No tienes permiso para ver esta solicitud',
    notFound: 'La solicitud no existe o se ha eliminado',
    refresh: 'Actualizar',
    handle: 'Tu acción',
    handleHint:
      'Te encargas de «{{node}}». Los campos editables son los que se rellenan o cambian en este paso.',
    resubmit: 'Corregir y reenviar',
    returnedBy: 'Devuelta por {{name}}: {{comment}}',
    withdrawnBy: 'Retirada por {{name}}',
    content: 'Contenido',
    myTask: 'Mi tarea',
    flow: 'Flujo',
    activity: 'Actividad',
    handleHintFields:
      'Te encargas de este paso. Rellena o cambia lo que se pide a continuación.',
    resubmitHint: 'Haz los cambios solicitados y vuelve a enviarla.',
    resubmitHintWithdrawn:
      'Haz los cambios que necesites y vuelve a enviarla. La aprobación empezará de nuevo desde el primer paso.',
    opinionLabel: 'Comentario de la decisión',
    opinionPlaceholder: 'Opcional; obligatorio al rechazar o devolver',
    nextStep: 'Si la apruebas, pasará a «{{node}}»',
    moreHint: {},
    moreActions: 'Más acciones',
    copyLink: 'Copiar enlace',
    linkCopied: 'Enlace copiado',
    submittedAt: 'Enviada: {{time}}',
    ended: '{{status}}, {{time}}',
    commentLabel: 'Comentario',
    commentPlaceholder:
      'Escribe un comentario visible para todos los que ven la solicitud',
    send: 'Enviar',
    more: 'Más',
    nextItem: 'Siguiente',
  },
  withdraw: {
    never: 'Esta solicitud no se puede retirar',
    beforeFirstAction: 'Alguien ya ha actuado, así que no se puede retirar',
  },
  info: {
    title: 'Información',
    number: 'Número',
    approval: 'Aprobación',
    version: 'Versión',
    versionValue: 'V{{no}} (versión al enviar, se aplica hasta el final)',
    current: 'Paso actual',
    record: 'Registro de negocio',
    submitted: 'Enviada',
    ended: 'Concluida',
  },
  done: 'Hecho: {{action}}',
  op: {
    approve: {
      title: 'Aprobar',
      description: '',
      hint: '',
    },
    reject: {
      title: 'Rechazar',
      description:
        'Rechazar pone fin a la solicitud. Para pedir cambios, devuélvela.',
      hint: '',
    },
    complete: {
      title: 'Completar',
      description: '',
      hint: '',
    },
    return: {
      title: 'Devolver',
      description: '',
      hint: '',
    },
    resubmit: {
      title: 'Reenviar',
      description: '',
      hint: '',
    },
    withdraw: {
      title: 'Retirar',
      description:
        'Los aprobadores dejarán de verla. Después podrás modificarla y reenviarla, o anularla.',
      hint: '',
    },
    cancel: {
      title: 'Anular la solicitud',
      description:
        'Anular pone fin a la solicitud de forma definitiva. No se puede restaurar, modificar ni reenviar.',
      hint: '',
    },
    comment: {
      title: 'Comentar',
      description: '',
      hint: 'Un comentario no cambia el flujo. Lo pueden leer todos los que ven esta solicitud.',
    },
    terminate: {
      title: 'Finalizar',
      description: '',
      hint: 'La solicitud termina ahora. Se avisará al solicitante, que podrá leer el motivo.',
    },
  },
  dialog: {
    cancel: 'Cancelar',
    confirm: '{{action}}',
    comment: 'Comentario',
    reason: 'Motivo',
    returnTo: 'Devolver a',
    applicant: 'Solicitante',
    person: 'Persona',
    commentRequired: 'Escribe un comentario',
    targetRequired: 'Elige adónde devolverla',
    personRequired: 'Elige una persona',
    task: 'Tarea',
  },
  picker: {
    namesakeNotice:
      'Hay otra persona activa que también se llama {{name}}. Comprueba que has elegido a la persona correcta antes de continuar.',
    namesakeTag: 'Nombre repetido',
    typeToSearch: 'Escribe un nombre para buscar',
    selectAll: 'Incorporar todos los registros',
    scopeChanged:
      'El rango de selección ha cambiado. Revisa los registros del rango anterior antes de enviar.',
    removeEarlierSelection: 'Quitar selecciones anteriores',
    chooseDependency: 'Selecciona primero el valor del que depende.',
    replaceRecord: '¿Reemplazar el registro seleccionado?',
    replaceHint: 'Conserva tus cambios o usa los valores del nuevo registro.',
    keepEdits: 'Conservar cambios',
    useNewValues: 'Usar valores del nuevo registro',
    recordsFailed: 'No se pudieron cargar los registros.',
    chooseRecord: 'Elegir registros',
    recordKey: 'Clave del registro',
    findRecord: 'Buscar',
    noRecords: 'No se encontraron registros',
    search: 'Buscar por nombre',
    selected: 'Seleccionados: {{names}}',
    withUsername: '{{name}} ({{username}})',
    userId: 'ID de usuario {{id}}',
    failed: 'No se pudieron cargar las personas',
    disabled: 'Desactivado',
    none: 'Ningún usuario coincide',
  },
  people: {
    separator: ', ',
    more: '{{names}} y {{count}} más',
  },
  errors: {
    HOOK_FAILED:
      'Falló la lógica de negocio de la aprobación. Inténtalo de nuevo.',
    externalReadTimeout:
      'La base de datos externa no respondió a tiempo. Inténtalo de nuevo.',
    network: 'Error de red. Inténtalo de nuevo.',
    generic: 'No se pudo completar la operación.',
    genericWithId:
      'No se pudo completar la operación (petición {{requestId}}).',
    fieldsInvalid: 'Corrige los campos resaltados e inténtalo de nuevo.',
    reloaded:
      'Otra persona actualizó esta solicitud. Se ha cargado la última versión.',
    DRAFT_CHANGED:
      'Esta versión se ha actualizado recientemente. Recarga la página y vuelve a guardar.',
    VERSION_NOT_FOUND: 'Esta versión se ha eliminado.',
    VERSION_ACTIVE:
      'El agente no puede editar la versión activa. Cópiala, cambia de versión o desactiva la aprobación.',
    VERSION_FROZEN:
      'Esta versión ya tiene solicitudes y no se puede modificar. Modifica el flujo de aprobación en el repositorio de la aplicación y vuelve a desplegar la aplicación.',
    rebuildApproval:
      'Restaura este flujo de aprobación en el repositorio y vuelve a compilar la aplicación antes de usar esta versión.',
    DEFINITION_INVALID:
      'La validación ha fallado. Revisa el diagnóstico de la versión.',
    formChanged:
      'El formulario se ha actualizado. Al actualizar la página, se conserva lo introducido en los campos que siguen siendo editables y no han cambiado de tipo.',
    refreshForm: 'Actualizar formulario',
    HAS_DOCUMENTS:
      'No se puede eliminar esta versión porque hay solicitudes que la usan.',
    DRAFT_HAS_CONFLICTS:
      'Revisa y confirma los conflictos de migración en el diagnóstico de la versión.',
    DOCUMENT_CHANGED:
      'La solicitud se ha actualizado. Recarga la página antes de continuar.',
    DOCUMENT_NOT_FOUND: 'La solicitud no existe o se ha eliminado.',
    TASK_NOT_FOUND: 'La tarea no existe.',
    TASK_NOT_PENDING: 'Esta tarea ya se ha gestionado.',
    NOT_PARTICIPANT: 'No participas en esta solicitud.',
    NOT_INITIATOR: 'Solo el solicitante puede realizar esta acción.',
    NOT_ASSIGNEE: 'Esta tarea no está asignada a ti.',
    PERMISSION_DENIED: 'No tienes permiso para realizar esta acción.',
    ENV_MISSING:
      'Faltan personas asignadas. Asígnalas antes de usar esta versión.',
    CODE_NOT_ALLOWED:
      'Editar el código de la interfaz requiere el permiso «Gestionar flujos de aprobación».',
    VERSION_NOT_PENDING:
      'Esta versión ya se ha procesado. Recarga la página para ver el estado más reciente.',
    APPROVAL_DISABLED: 'Este flujo de aprobación está desactivado.',
    APPROVAL_FLOW_NOT_FOUND: 'El flujo de aprobación no existe.',
    INVALID_DOCUMENT_STATE:
      'Esta acción no está permitida en el estado actual de la solicitud.',
    ACTION_NOT_ALLOWED: 'Esta acción no está permitida en este paso.',
    WITHDRAW_NOT_ALLOWED: 'Esta solicitud ya no se puede retirar.',
    COMMENT_REQUIRED: 'El comentario es obligatorio.',
    FIELD_NOT_WRITABLE: 'Un campo modificado no se puede editar en este paso.',
    FIELD_REQUIRED: 'Rellena todos los campos obligatorios.',
    INVALID_RETURN_TARGET: 'No se puede devolver al paso seleccionado.',
    INVALID_ASSIGNEE: 'No se puede asignar al usuario seleccionado.',
    ASSIGNEE_LIMIT: 'Un paso puede tener hasta 500 personas asignadas.',
    ASSIGNEE_UNAVAILABLE:
      'El usuario seleccionado no está disponible en este momento.',
    NO_ASSIGNEE:
      'No hay ninguna persona disponible para el paso «{{stepName}}». El flujo de aprobación está mal configurado y no puede continuar, por lo que la acción no se ha completado. Ponte en contacto con un administrador.',
    AGENT_NOT_ALLOWED: 'El agente no puede realizar esta acción.',
    UPLOAD_BUSY:
      'Otro de tus archivos aún se está cargando. Inténtalo cuando termine.',
  },
  status: display.status,
  values: display.values,
};

export default centerEsES;
