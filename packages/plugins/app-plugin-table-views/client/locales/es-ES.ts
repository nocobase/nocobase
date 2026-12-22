import type { TableViewsResource } from './en-US.js';

const esES: TableViewsResource = {
  tableViews: {
    permissions: {
      section: 'Configuración de tabla',
      title: 'Configuración de tabla',
      description:
        'Columnas, orden, filtro predeterminado y exportación personales en las listas que ofrecen configuración de tabla.',
      customize: 'Usar la configuración de tabla',
      publish: 'Definir el valor predeterminado de la tabla para todos',
    },
    settings: 'Configuración de tabla',
    settingsCustomized: 'Configuración de tabla (se aplica tu configuración)',
    search: 'Buscar',
    export: 'Exportar',
    exporting: 'Exportando…',
    exportFailed: 'No se pudo completar la exportación. Inténtalo de nuevo.',
    loadFailed: 'No se pudo cargar la configuración de la tabla.',
    retry: 'Reintentar',
    defaultRange: 'Rango predeterminado: {{conditions}}',
    and: '; ',
    me: 'Yo',
    ops: {
      eq: 'es',
      ne: 'no es',
      contains: 'contiene',
      gte: 'es al menos',
      lte: 'es como máximo',
      empty: 'está vacío',
      notEmpty: 'no está vacío',
      within: 'está en',
    },
    ranges: {
      today: 'hoy',
      thisWeek: 'esta semana',
      thisMonth: 'este mes',
      lastNDays: 'los últimos N días',
      lastDays_one: 'el último {{count}} día',
      lastDays_many: 'los últimos {{count}} días',
      lastDays_other: 'los últimos {{count}} días',
    },
    errors: {
      pending:
        'Puede que el guardado anterior no haya terminado. Vuelve a intentarlo o recarga la página para comprobarlo.',
      forbidden: 'No tienes permiso para hacer este cambio.',
      notFound: 'Esta tabla ya no ofrece configuración.',
      fieldNotAllowed:
        'Esta tabla no se puede filtrar ni ordenar de esa forma.',
      failed: 'No se pudo guardar la configuración. Inténtalo de nuevo.',
    },
    drawer: {
      title: 'Configuración de tabla',
      description:
        'Solo se aplica a ti. Los cambios se aplican al instante y se guardan automáticamente.',
      saving: 'Guardando…',
      saved: 'Guardado',
      tabs: {
        columns: 'Columnas',
        sort: 'Orden',
        filters: 'Filtro predeterminado',
        display: 'Visualización',
      },
      show: 'Mostrar {{name}}',
      label: 'Nombre visible de {{name}}',
      rename: 'Cambiar nombre de {{name}}',
      confirmLabel: 'Guardar nombre',
      originalName: 'Nombre original: {{name}}',
      drag: 'Arrastra para reordenar {{name}} o usa las flechas',
      freeze: 'Fijar columnas iniciales',
      freezeNone: 'Ninguna',
      freezeCount_one: 'Primera {{count}} columna',
      freezeCount_many: 'Primeras {{count}} columnas',
      freezeCount_other: 'Primeras {{count}} columnas',
      widthHint:
        'Arrastra el borde de una columna en el encabezado para cambiar su ancho; haz doble clic para ajustarla al contenido.',
      addSort: 'Añadir campo de orden',
      noSort:
        'Sin campos de orden; se aplica el orden predeterminado de la tabla.',
      sortField: 'Campo de orden',
      direction: 'Dirección',
      ascending: 'Ascendente',
      descending: 'Descendente',
      remove: 'Quitar',
      filtersHint:
        'Las filas que muestra la tabla al abrirse; una fila debe cumplir todas las condiciones. El filtro de la tabla restringe aún más dentro de este rango.',
      addFilter: 'Añadir condición',
      noFilters: 'Sin condiciones; se muestran todas las filas.',
      filterField: 'Campo',
      operator: 'Condición',
      value: 'Valor',
      days: 'Número de días',
      density: 'Altura de fila',
      densities: {
        compact: 'Compacta',
        standard: 'Estándar',
        comfortable: 'Amplia',
      },
      pageSize: 'Filas por página',
      reset: 'Restaurar valores predeterminados',
      done: 'Listo',
      close: 'Cerrar',
      cancel: 'Cancelar',
      setEveryoneDefault: 'Establecer como predeterminado para todos',
      publishTitle:
        '¿Establecer esta configuración como predeterminada para todos?',
      publishDescription:
        'Quienes no tengan configuración propia verán la tabla con estas columnas, orden, filtro predeterminado y visualización. Quienes ya tengan su propia configuración no se verán afectados.',
      publishConfirm: 'Establecer como predeterminado',
      restoreOwnDefault: 'Restaurar valor predeterminado de la tabla',
      restoreTitle:
        '¿Restaurar para todos el valor predeterminado propio de la tabla?',
      restoreDescription:
        'Quienes no tengan configuración propia volverán a ver la tabla tal como la define la aplicación. Quienes tengan su propia configuración no se verán afectados.',
      restoreConfirm: 'Restaurar',
    },
  },
};

export default esES;
