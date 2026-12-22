import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const versionPage: LocaleResource<(typeof admin)['versionPage']> = {
  tabs: {
    flow: 'Ablauf',
  },
  enable: 'Aktivieren',
  flowSwitch: 'Genehmigungsablauf aktivieren',
  invalidVersion: 'Version „{{version}}“ existiert nicht',
  versionFailed: 'Diese Version konnte nicht geladen werden',
  noVersion: 'Diese Genehmigung hat noch keine Version',
  noVersionHint:
    'Importieren Sie die Definition aus dem Repository, um die erste Version zu erstellen.',
  versions: {
    activate: 'Diese Version verwenden',
    activated: 'V{{no}} ist jetzt die aktuelle Version',
    history: 'Versionsverlauf',
    viewing: 'Angezeigt',
    view: 'Ansehen',
    actionsOf: 'Aktionen für V{{no}}',
    remove: 'Version löschen',
    deleteCurrent:
      'Aktivieren Sie eine andere Version, bevor Sie diese löschen.',
  },
};

export default versionPage;
