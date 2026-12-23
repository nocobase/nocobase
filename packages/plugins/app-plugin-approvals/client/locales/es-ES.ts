import accessEsES from '../../shared/locales/access.es-ES.js';
import notificationsEsES from '../../shared/locales/notifications.es-ES.js';
// The todo center's and approval management's wording fall back to English until translated (decisions M4.1, M4.2).
import admin from './admin.en-US.js';
import designerView from './designer-view.es-ES.js';
import flowView from './flow-view.es-ES.js';
import versionPage from './version-page.es-ES.js';
import center from './center.en-US.js';
import type { ApprovalFlowsResource } from './en-US.js';
import { taskCenterUiEn } from './task-center-ui.js';
import { withManyForms } from './plural-fallback.js';
import { mergeMessages } from './merge-messages.js';
import versionDetail from './version-detail.es-ES.js';

const esES: ApprovalFlowsResource = {
  ...taskCenterUiEn,
  ...accessEsES,
  ...notificationsEsES,
  delivery: {
    pending: 'Pendiente de primera habilitación',
    unpublished: 'V{{no}} sin publicar',
  },
  nav: {
    center: 'Aprobaciones',
    groupApprovals: 'Aprobaciones',
    admin: 'Aprobaciones',
    administration: 'Administración de aprobaciones',
    adminDescription:
      'Revisa las aprobaciones enviadas y gestiona los flujos de aprobación.',
  },
  center: {
    ...withManyForms(center),
    filters: { ...center.filters, searchApprovals: 'Filtrar aprobaciones' },
    statusTabs: { ...center.statusTabs, draft: 'Borradores' },
    list: { ...center.list, retry: 'Reintentar' },
    dialog: { ...center.dialog, cancel: 'Cancelar' },
    errors: {
      ...center.errors,
      VERSION_FROZEN:
        'Esta versión ya se ha usado en solicitudes y no se puede modificar. Modifica la aprobación en el repositorio de la aplicación y vuelve a entregarla.',
      rebuildApproval:
        'Restaura este flujo de aprobación en el repositorio y vuelve a compilar la aplicación antes de usar esta versión.',
      ENV_MISSING:
        'Faltan responsables obligatorios. Asígnalos antes de usar esta versión.',
      VERSION_ACTIVE:
        'El agente no puede editar la versión activa. Cópiela, cambie de versión o deshabilite la aprobación.',
      refreshForm: 'Actualizar formulario',
      fieldsInvalid: 'Corrija los campos resaltados e inténtelo de nuevo.',
    },
    steps: { ...center.steps, branch: 'Rama' },
    copy: {
      markRead: 'Marcar como leído',
      markUnread: 'Marcar como no leído',
      round: 'Envío {{seq}}',
    },
    event: {
      ...center.event,
      transferTo: 'lo transfirió a {{name}}',
      transferFromTo: 'transfirió la tarea de {{from}} a {{to}}',
      moreSeats_one: 'Te queda {{count}} tarea más en esta aprobación.',
      moreSeats_other: 'Te quedan {{count}} tareas más en esta aprobación.',
      moreSeats_many: 'Te quedan {{count}} tareas más en esta aprobación.',

      read: 'marcó como leído',
      unread: 'marcó como no leído',
    },
    form: {
      ...center.form,
      reviewCurrent:
        'Revise la solicitud actual. No se pudieron verificar los valores originales.',
      uncertain:
        'La solicitud puede haberse completado. Compruebe el estado o reintente con los valores originales.',
      check: 'Comprobar estado',
      retrySubmit: 'Reintentar envío original',
      retrySave: 'Reintentar guardado original',
      noReceipt:
        'Sin resultado todavía. Vuelva a comprobar antes de iniciar otra solicitud.',
      restore: 'Restaure los valores originales o compruebe el estado.',
      reviewDraft: 'Revise el borrador antes de guardar los cambios.',
      confirmed:
        'Solicitud #{{id}} ({{status}}). Las ediciones posteriores siguen en esta página.',
      dropped:
        'La aprobación ha cambiado. No se enviarán estos campos: {{fields}}',
      restoreRow: 'Restaurar fila',
      rowState: {
        added: 'Añadida',
        modified: 'Modificada',
        removed: 'Quitada',
      },
    },
    picker: {
      ...center.picker,
      namesakeNotice:
        'Hay otra persona activa que también se llama {{name}}. Comprueba que has elegido a la persona correcta antes de continuar.',
      namesakeTag: 'Nombre repetido',
      typeToSearch: 'Escribe un nombre para buscar',
      withUsername: '{{name}} ({{username}})',
      userId: 'ID de usuario {{id}}',
      selectAll: 'Incorporar todos los registros',
      scopeChanged:
        'El rango de selección ha cambiado. Revisa los registros del rango anterior antes de enviar.',
      removeEarlierSelection: 'Eliminar selecciones anteriores',
      chooseDependency: 'Selecciona primero el valor del que depende.',
      replaceRecord: '¿Reemplazar el registro seleccionado?',
      replaceHint: 'Conserva tus cambios o usa los valores del nuevo registro.',
      keepEdits: 'Conservar cambios',
      useNewValues: 'Usar valores del nuevo registro',
      recordsFailed: 'No se pudieron cargar los registros.',
    },
  },
  admin: {
    ...admin,
    home: {
      denied: 'Todavía no puedes ver nada aquí',
      deniedHint:
        'Pide a un administrador el permiso «Ver flujos de aprobación» o «Ver todas las solicitudes».',
    },
    designer: {
      ...admin.designer,
      back: 'Volver a las aprobaciones',
      notFound: 'Esta aprobación no existe',
      failed: 'No se pudo cargar la aprobación',
    },
    people: {
      ...admin.people,
      none: 'Nadie elegido',
    },
    versionPage,
    flowView,
    designerView,
    list: {
      ...admin.list,
      open: 'Abrir',
      denied: 'No puedes ver los flujos de aprobación',
      deniedHint: 'Esta página requiere el permiso «Ver flujos de aprobación».',
    },
    documents: {
      ...admin.documents,
      denied: 'No puedes ver las solicitudes de aprobación',
      deniedHint:
        'Ver todas las solicitudes requiere el permiso «Ver todas las solicitudes».',
    },
    fieldDesigner: {
      ...admin.fieldDesigner,
      chooseFile: 'Elegir archivo',
      personPicker: 'Selector de personas',
      kind: {
        text: 'Texto de una línea',
        textarea: 'Texto de varias líneas',
        phone: 'Número de teléfono',
        email: 'Correo electrónico',
        url: 'URL',
        integer: 'Número entero',
        decimal: 'Número decimal',
        money: 'Importe',
        percent: 'Porcentaje',
        select: 'Selección única',
        multiSelect: 'Selección múltiple',
        boolean: 'Sí / no',
        date: 'Fecha',
        datetime: 'Fecha y hora',
        time: 'Hora',
        user: 'Persona',
        record: 'Registro vinculado',
        subtable: 'Subtabla',
        file: 'Archivo',
        json: 'JSON',
      },
    },
    events: {
      ...admin.events,
      refKey: 'Asignar clave de referencia',
    },
  },
  timeControl: { hour: 'Hora', minute: 'Minuto' },
  actions: { close: 'Cerrar', done: 'Listo' },
  status: { loading: 'Cargando' },
};

// Spanish plural forms are derived once the version page's translations are merged in.
const resource: ApprovalFlowsResource = {
  ...esES,
  admin: withManyForms(mergeMessages(esES.admin, versionDetail)),
};

export default resource;
