import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const flowView: LocaleResource<(typeof admin)['flowView']> = {
  diagram: {
    label: 'Diagrama del flujo',
    zoom: 'Zoom',
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
    zoomReset: 'Restablecer zoom',
    fit: 'Ajustar',
    applicant: 'Solicitante',
    initiators: 'Quién puede iniciar:',
    ccTo: 'Enviado a',
    approvers: 'Aprobadores',
    handlers: 'Encargados',
    end: 'Fin',
    emptyBranch: 'No hay nada que hacer en esta rama',
    priority: 'Prioridad {{n}}',
    fallback: 'Rama predeterminada',
    fallbackSummary: 'No se cumple ninguna otra condición',
  },
  nodeTypes: {
    start: 'Inicio',
    approve: 'Aprobar',
    handle: 'Gestionar',
    branch: 'Condición',
    cc: 'Copia',
  },
  people: {
    allUsers: 'Todos los usuarios',
    missing: 'Nadie todavía',
    roleEmpty: 'El rol no tiene miembros',
    rolesCount_one: '{{count}} rol',
    rolesCount_many: '{{count}} roles',
    rolesCount_other: '{{count}} roles',
    usersCount_one: '{{count}} usuario',
    usersCount_many: '{{count}} usuarios',
    usersCount_other: '{{count}} usuarios',
    role: 'Rol «{{role}}»',
    specific: 'Elegidos: {{names}}',
    applicant: 'Solicitante',
    subject: 'la persona solicitante',
    andMore_one: '{{names}} y {{count}} más',
    andMore_many: '{{names}} y {{count}} más',
    andMore_other: '{{names}} y {{count}} más',
    separator: ', ',
  },
  modes: {
    any: 'Cualquiera',
    all: 'Todos',
    seq: 'Unánime, en orden',
  },
  tags: {
    draft: 'Admite borradores',
    return: 'Se puede devolver',
  },
  details: {
    branches: 'Ramas',
    condition: 'Condición',
    steps_one: '{{count}} paso',
    steps_many: '{{count}} pasos',
    steps_other: '{{count}} pasos',
    noSteps: 'Sin pasos',
  },
  fields: {
    empty: 'Esta versión no tiene campos de formulario.',
  },
  notifications: {
    title: 'Notificaciones',
    description:
      'A quién se avisa de qué y por qué canales, cuando la aplicación los tiene configurados.',
    event: 'Evento',
    recipients: 'Destinatarios',
    channels: 'Canales',
    customized:
      'Esta versión define sus propios canales en notifications.json o en sus pasos. Se aplican con Approvals Pro; mientras tanto, se usan los canales siguientes.',
    events: {
      todo: 'Hay una tarea pendiente',
      cc: 'Se envía una copia de una solicitud',
      approved: 'Aprobada',
      rejected: 'Rechazada',
      returned: 'Devuelta',
    },
    eventRecipients: {
      todo: 'Las personas asignadas del paso',
      cc: 'Las personas en copia',
      approved: 'El solicitante',
      rejected: 'El solicitante',
      returned: 'El solicitante',
    },
    channelNames: {
      'in-app': 'Mensaje en la aplicación',
      email: 'Correo electrónico',
      'web-push': 'Notificación web',
    },
  },
};

export default flowView;
