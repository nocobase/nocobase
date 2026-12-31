import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  notificationTemplates: {
    contributor: 'Ejemplos de notificaciones',
    category: 'Tareas',
    assigned: {
      name: 'Tarea asignada',
      trigger: 'Se crea una tarea.',
      recipients:
        'La persona asignada, incluso si se asignó la tarea a sí misma.',
    },
    updated: {
      name: 'Tarea actualizada',
      trigger: 'Se modifica una tarea, también cuando se reasigna.',
      recipients:
        'El creador, la persona asignada anterior y la nueva, una vez cada uno. Quien hizo el cambio no recibe aviso.',
    },
    businessRule:
      'Se envía cada vez que ocurre la acción de la tarea. No hay un interruptor aparte para desactivarlo.',
    languagePolicy:
      'Siempre en inglés, sea cual sea el idioma del destinatario.',
    channel: 'Bandeja de tareas',
    variables: {
      title: 'Título de la tarea',
      description: 'Descripción de la tarea',
      status: 'Estado de la tarea',
    },
  },
  navigation: {
    tasks: 'Ejemplos de notificación',
    taskManagement: 'Tareas',
    taskDetail: 'Detalles de la tarea',
  },
  common: {
    close: 'Cerrar',
    loading: 'Cargando…',
    saving: 'Guardando…',
  },
  fields: {
    title: 'Título',
    description: 'Descripción',
    status: 'Estado',
    assignee: 'Persona asignada',
    creator: 'Creador',
    chooseAssignee: 'Elige un usuario',
  },
  status: {
    open: 'Abierto',
    'in-progress': 'En curso',
    done: 'Hecho',
  },
  tasks: {
    title: 'Tareas',
    description:
      'Asigna una pequeña tarea a otro usuario. El asignado recibe una notificación en la aplicación con el resumen de la tarea y puede editar la tarea desde la página de detalles. Utilice el botón de notificación en la barra superior para abrir las notificaciones de sus mensajes.',
    listTitle: 'Todas las tareas',
    listDescription:
      'Todas las tareas que usted creó o a las que se le asignaron.',
    count: 'Registros {{count}}',
    empty: 'Aún no hay tareas.',
    assignee: 'Asignado a',
    columns: {
      title: 'Título',
      description: 'Descripción',
      status: 'Estado',
      creator: 'Creador',
      assignee: 'Persona asignada',
      updatedAt: 'Última actualización',
      actions: 'Acciones',
    },
    view: 'Ver detalles',
    retryRead: 'Reintentar',
    previous: 'Anterior',
    next: 'Siguiente',
    page: 'Página {{page}}',
    add: 'Nueva tarea',
    createdWithoutNotification:
      'Se creó la tarea, pero no se pudo enviar la notificación.',
    drawerTitle: 'Nueva tarea',
    drawerDescription:
      'La creación de una tarea envía su información básica al asignado.',
    create: 'Crear tarea',
    cancel: 'Cancelar',
  },
  taskDetail: {
    title: 'Detalles de la tarea',
    summary: 'Detalles de la tarea',
    createdAt: 'Creado',
    updatedAt: 'Última actualización',
    notificationHint:
      'Después de guardar una tarea, se notifica a las personas relacionadas además del editor actual: el creador y el asignado actual. Si el cesionario cambia, se notifica tanto al cesionario anterior como al nuevo.',
    edit: 'Editar tarea',
    retryRead: 'Reintentar',
    save: 'Guardar cambios',
    cancel: 'Cancelar',
    back: 'Volver a tareas',
  },
};

export default esES;
