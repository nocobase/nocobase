import type { SchedulerResource } from './en-US.js';

const esES: SchedulerResource = {
  nav: {
    automation: 'Automatización',
  },
  authorization: {
    title: 'Programaciones',
    read: 'Leer',
    manage: 'Gestionar',
  },
  jobs: {
    pruneOccurrences: {
      title: 'Limpiar el historial de ejecuciones programadas',
      description:
        'Elimina las ejecuciones anteriores a los días de retención y mantiene cada programación dentro de su límite; las ejecuciones fallidas se conservan durante todo el periodo de retención.',
    },
  },
  audit: {
    operations: {
      enableSchedule: 'Activar una programación',
      disableSchedule: 'Desactivar una programación',
      runSchedule: 'Ejecutar una programación ahora',
      retryOccurrence: 'Reintentar una ejecución',
      updateConfig: 'Cambiar la configuración del programador',
    },
  },
};

export default esES;
