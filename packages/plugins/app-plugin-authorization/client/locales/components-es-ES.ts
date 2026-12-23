import type { LocaleResource } from '@nocobase/i18n';

import type componentsEnUS from './components-en-US.js';

const components: LocaleResource<typeof componentsEnUS> = {
  actions: {
    close: 'Cerrar',
    done: 'Listo',
  },
  dataTable: {
    noResults: 'Sin resultados',
    sortAscending: 'Ascendente',
    sortDescending: 'Descendente',
    sort: 'Ordenar',
    sortBy: 'Ordenar por',
    filters: 'Filtros',
    filtersApplied: 'Filtros ({{count}})',
    selectPage: 'Seleccionar todo en esta página',
    hideColumn: 'Ocultar',
    view: 'Vista',
    toggleColumns: 'Mostrar u ocultar columnas',
    selectedCount: 'Filas seleccionadas: {{selected}} de {{total}}',
    rowsPerPage: 'Filas por página',
    pageOf: 'Página {{page}} de {{pageCount}}',
    firstPage: 'Ir a la primera página',
    previousPage: 'Ir a la página anterior',
    nextPage: 'Ir a la página siguiente',
    lastPage: 'Ir a la última página',
  },
  formFeedback: {
    required: 'Rellena este campo.',
    invalidValue: 'Revisa este valor.',
    field: 'No se ha aceptado este valor. Revísalo e inténtalo de nuevo.',
    invalid: 'Revisa los campos resaltados e inténtalo de nuevo.',
    failed:
      'No se pudo guardar. Se conserva lo que has escrito. Inténtalo de nuevo.',
    network:
      'No se pudo conectar. Comprueba tu conexión e inténtalo de nuevo. Se conserva lo que has escrito.',
    denied:
      'Con tu acceso actual no puedes enviar este formulario. Se conserva lo que has escrito.',
  },
  listFeedback: {
    loading: 'Cargando',
    empty: 'Aún no hay datos',
    noResults: 'Sin resultados',
    forbidden: 'Acceso denegado',
    unauthenticated: 'Sesión caducada',
    failed: 'No se pudo cargar la lista',
    refreshFailed: 'No se pudo actualizar; se muestran los datos anteriores',
    retry: 'Reintentar',
    retrying: 'Reintentando…',
    clear: 'Borrar filtros',
    signIn: 'Iniciar sesión',
  },
  status: {
    loading: 'Cargando',
    refreshing: 'Actualizando',
  },
  pendingFeedback: {
    working: 'Procesando…',
    longWait: 'Está tardando más de lo habitual. Puedes seguir esperando.',
  },
};

export default components;
