import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const versionPage: LocaleResource<(typeof admin)['versionPage']> = {
  tabs: {
    flow: 'Flujo',
  },
  enable: 'Activar',
  flowSwitch: 'Activar flujo de aprobación',
  invalidVersion: 'La versión «{{version}}» no existe',
  versionFailed: 'No se pudo cargar esta versión',
  noVersion: 'Esta aprobación aún no tiene versiones',
  noVersionHint:
    'Importa su definición desde el repositorio para crear la primera versión.',
  versions: {
    activate: 'Usar esta versión',
    activated: 'V{{no}} es ahora la versión actual',
    history: 'Historial de versiones',
    viewing: 'Viendo',
    view: 'Ver',
    actionsOf: 'Acciones de V{{no}}',
    remove: 'Eliminar versión',
    deleteCurrent: 'Activa otra versión antes de eliminar esta.',
  },
};

export default versionPage;
