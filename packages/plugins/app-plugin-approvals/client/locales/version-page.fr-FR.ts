import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const versionPage: LocaleResource<(typeof admin)['versionPage']> = {
  tabs: {
    flow: 'Circuit',
  },
  enable: 'Activer',
  flowSwitch: 'Activer le circuit d’approbation',
  invalidVersion: 'La version « {{version}} » n’existe pas',
  versionFailed: 'Impossible de charger cette version',
  noVersion: 'Cette approbation n’a pas encore de version',
  noVersionHint:
    'Importez sa définition depuis le dépôt pour créer la première version.',
  versions: {
    activate: 'Utiliser cette version',
    activated: 'V{{no}} est désormais la version actuelle',
    history: 'Historique des versions',
    viewing: 'Consultée',
    view: 'Voir',
    actionsOf: 'Actions de V{{no}}',
    remove: 'Supprimer la version',
    deleteCurrent: 'Utilisez une autre version avant de supprimer celle-ci.',
  },
};

export default versionPage;
