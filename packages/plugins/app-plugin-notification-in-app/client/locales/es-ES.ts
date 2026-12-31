import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const esES: LocaleResource<typeof enUS> = {
  inbox: {
    title: 'Bandeja de entrada',
    views: {
      all: 'Todas',
      unread: 'No leídas',
      todo: 'Pendientes',
    },
    categories: 'Categorías',
    notificationCategories: 'Categorías de notificación',
    readAll: 'Marcar todas como leídas',
    readAllFailed:
      'No se pudieron marcar todas como leídas. Inténtalo de nuevo más tarde.',
    open: 'Abrir',
    actions: {
      read: 'Marcar como leída',
      unread: 'Marcar como no leída',
      delete: 'Eliminar',
    },
    tabs: {
      today: 'Hoy',
      info: 'Anteriores',
      decision: 'Pendientes',
    },
    actionsFor: 'Acciones para «{{title}}»',
    allRead: 'Todas marcadas como leídas',
    back: 'Volver a la lista',
    cancel: 'Cancelar',
    clearFilter: 'Borrar filtro',
    count: '×{{count}}',
    deleted: 'Eliminada',
    description: 'Notificaciones y solicitudes que te han enviado.',
    empty: {
      decision: 'No hay decisiones pendientes para ti',
      info: 'No hay notificaciones',
      todo: 'Nada pendiente para ti',
      unread: 'Todo al día',
    },
    emptyAll: 'No hay nada aquí',
    emptyDescription:
      'Aquí aparecen las notificaciones y solicitudes que te envían.',
    filters: 'Filtros de la bandeja de entrada',
    forbidden: 'No tienes permiso para hacer esto.',
    keyMove: 'Navegar',
    keyOpen: 'Abrir',
    kinds: {
      all: 'Todos los tipos',
      decision: 'Decisiones',
      info: 'Anteriores',
      label: 'Tipo',
      today: 'Hoy',
    },
    detailsUnavailable:
      'No se pudieron cargar algunos detalles de la bandeja de entrada.',
    loadFailed: 'No se pudo cargar la bandeja de entrada',
    loadFailedDescription: 'Comprueba la conexión e inténtalo de nuevo.',
    loadMore: 'Cargar más',
    loading: 'Cargando',
    noMatchDescription: 'Borra el filtro para ver todos los tipos.',
    nothingSelected: 'Selecciona un elemento para verlo',
    notification: 'Notificación',
    outcomes: {
      approved: 'Aprobada',
      rejected: 'Rechazada',
      withdrawn: 'Retirada',
    },
    pendingDecisions: 'Pendientes: {{count}}',
    request: {
      approve: 'Aprobar',
      commentFor: '{{action}}: {{title}}',
      commentPlaceholder: 'Escribe un mensaje…',
      newLine: 'para una nueva línea',
      quickSend: 'para enviar',
      reject: 'Rechazar',
    },
    requestFailed: 'No se pudo completar la solicitud. Inténtalo de nuevo.',
    resolved: 'Gestionada',
    retry: 'Reintentar',
    unread: 'No leída',
    unreadCount: '{{count}} sin leer',
  },
  inboxButton: {
    title: 'Bandeja de entrada',
    viewAll: 'Abrir la bandeja de entrada',
    empty: 'Aún no hay mensajes',
    pending: 'Bandeja de entrada, pendientes: {{count}}',
    recent: 'Mensajes recientes',
    unread: 'Bandeja de entrada, {{count}} sin leer',
  },
  nav: {
    inbox: 'Bandeja de entrada',
  },
  common: { loading: 'Cargando' },
};

export default esES;
