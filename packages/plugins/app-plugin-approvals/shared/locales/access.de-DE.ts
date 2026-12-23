import type { LocaleResource } from '@nocobase/i18n';

import type accessEnUS from './access.en-US.js';

const accessDeDE: LocaleResource<typeof accessEnUS> = {
  access: {
    retainedAction:
      'Wirkt nur mit Approvals Pro. Die Berechtigung bleibt erhalten, damit Rollen, denen sie bei installiertem Approvals Pro erteilt wurde, weiterhin geladen werden; schalten Sie sie aus, wenn Sie Approvals Pro nicht erneut installieren.',
    businesses: {
      flows: {
        title: 'Genehmigungsabläufe',
        description:
          'Definitionen der Genehmigungsabläufe, ihre Entwürfe, Versionen und Einstellungen.',
        actions: {
          view: {
            title: 'Genehmigungsabläufe ansehen',
          },
          manage: {
            title: 'Genehmigungsabläufe verwalten',
            description:
              'Genehmigungsabläufe anlegen und gestalten, ihren Code schreiben, Tests ausführen, Versionen importieren und festlegen, welche Version verwendet wird. Die berechtigte Person oder ein Agent, der für sie handelt, kann Hooks schreiben, die in der Genehmigungstransaktion mit Datenbankrechten auf Systemebene laufen und jede Tabelle außer den Genehmigungstabellen selbst lesen und schreiben können. Das entspricht einem Systemadministrator: Erteilen Sie diese Berechtigung nur Systemadministratoren.',
          },
          configure: {
            title: 'Beteiligte konfigurieren',
          },
          delete: {
            title: 'Genehmigungsabläufe löschen',
            humanOnly:
              'Das Löschen eines Genehmigungsablaufs lässt sich nicht rückgängig machen.',
          },
        },
      },
      documents: {
        title: 'Genehmigungsanträge',
        description:
          'Alle Anträge aus allen Abläufen und die Verwaltungsaktionen darauf.',
        actions: {
          view: {
            title: 'Alle Anträge ansehen',
          },
          manage: {
            title: 'Anträge verwalten',
            humanOnly:
              'Das Beenden eines Antrags und andere Administratoraktionen betreffen die Arbeit anderer und müssen von einem Menschen ausgeführt werden.',
          },
        },
      },
    },
  },
};

export default accessDeDE;
