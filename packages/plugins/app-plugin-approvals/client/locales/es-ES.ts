import accessEsES from '../../shared/locales/access.es-ES.js';
import notificationsEsES from '../../shared/locales/notifications.es-ES.js';
import taskCenterUiEsES from '../extensions/nocobase-task-center-ui/locales/es-ES.js';
import adminEsES from './admin.es-ES.js';
import centerEsES from './center.es-ES.js';
import type { ApprovalFlowsResource } from './en-US.js';
import { todoCenterUi } from './task-center-ui.js';

const esES: ApprovalFlowsResource = {
  ...todoCenterUi(taskCenterUiEsES, {
    label: 'Origen de las tareas',
    search: 'Buscar aprobaciones',
    noMatches: 'Ninguna aprobación coincide',
    subjects: 'Aprobaciones en {{name}}',
    summary: 'Página {{page}} de {{pages}}, solicitudes: {{total}}',
  }),
  ...accessEsES,
  ...notificationsEsES,
  delivery: {
    pending: 'Nunca activado',
    unpublished: 'V{{no}} sin publicar',
  },
  fileUsage: 'Adjuntos de aprobaciones',
  nav: {
    center: 'Aprobaciones',
    groupApprovals: 'Aprobaciones',
    admin: 'Aprobaciones',
    administration: 'Administración de aprobaciones',
    adminDescription:
      'Revisa las solicitudes enviadas y gestiona los flujos de aprobación.',
  },
  center: centerEsES,
  admin: adminEsES,
  timeControl: {
    hour: 'Hora',
    minute: 'Minuto',
  },
  actions: {
    close: 'Cerrar',
    done: 'Listo',
  },
  status: {
    loading: 'Cargando',
  },
};

export default esES;
