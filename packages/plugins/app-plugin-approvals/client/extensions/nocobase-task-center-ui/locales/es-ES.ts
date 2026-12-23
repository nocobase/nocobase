import type { TaskCenterUiLocale } from './en-US.js';

const esES: TaskCenterUiLocale = {
  taskCenterUi: {
    nav: {
      label: 'Origen de las tareas',
      search: 'Buscar tipos de tarea',
      noMatches: 'Ningún tipo de tarea coincide',
      clearSearch: 'Borrar búsqueda',
      expand: 'Expandir {{name}}',
      collapse: 'Contraer {{name}}',
      subjects: 'Tipos de tarea de {{name}}',
      pending: '{{count}} por hacer',
    },
    tabs: {
      pending: 'Por hacer',
      closed: 'Hechas',
      all: 'Todas',
    },
    groups: {
      today: 'Hoy',
      yesterday: 'Ayer',
      earlier: 'Anteriores',
    },
    time: {
      received: 'Recibida {{time}}',
      closed: 'Cerrada {{time}}',
    },
    selection: {
      select: 'Seleccionar «{{name}}»',
      lockedTask:
        '«{{name}}» no está disponible: se ha seleccionado {{type}} y solo se pueden seleccionar juntas tareas del mismo tipo',
      otherType:
        'Se ha seleccionado {{type}}; solo se pueden seleccionar juntas tareas del mismo tipo',
      unsupportedTask: '«{{name}}» no admite acciones en lote',
      unsupported: 'Las tareas de este tipo se gestionan de una en una',
    },
    bulk: {
      label: 'Acciones en lote',
      selected: 'Seleccionadas: {{count}}',
      clear: 'Borrar selección',
      cancel: 'Cancelar',
      skipped:
        'Otras tareas seleccionadas que no lo admiten y quedarán como están: {{count}}.',
    },
    empty: {
      pending: {
        title: 'Todo al día',
        description: 'No hay nada pendiente para ti.',
      },
      closed: {
        title: 'Aún no hay nada hecho',
        description:
          'Aquí aparecen las tareas que completas o que se cancelan.',
      },
      all: {
        title: 'No hay tareas',
        description:
          'Las tareas de este tipo aparecerán aquí cuando te lleguen.',
      },
      showAll: 'Ver todas',
    },
    loading: 'Cargando tareas',
    pagination: {
      label: 'Páginas',
      summary: 'Página {{page}} de {{pages}}, {{total}} tareas',
      previous: 'Anterior',
      next: 'Siguiente',
    },
  },
};

export default esES;
