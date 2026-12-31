import type { DemoModeResource } from './en-US.js';
const resource: DemoModeResource = {
  scheduler: {
    reset: {
      title: 'Restablecer datos de demostración',
      description:
        'Comprobar la hora de reinicio diario y restaurar los datos cuando corresponda.',
    },
  },
  authorization: {
    title: 'Datos de demostración',
    read: 'Ver',
    manage: 'Generar y borrar',
    configuration: 'Configuración de demostración',
    configure: 'Configurar',
  },
  errors: {
    readOnly: 'Esta es una demostración. No se pueden guardar cambios.',
  },
};
export default resource;
