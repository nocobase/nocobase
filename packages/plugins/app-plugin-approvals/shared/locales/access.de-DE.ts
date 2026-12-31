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
              'Abläufe erstellen und gestalten, Tests ausführen und Kandidaten ohne Code importieren.',
          },
          code: {
            title: 'Genehmigungscode bearbeiten',
            description:
              'Eigene Seiten und Hooks mit Datenbankzugriff auf Systemebene schreiben oder importieren.',
          },
          publish: {
            title: 'Genehmigungsabläufe veröffentlichen',
            description:
              'Versionen wechseln, Abläufe aktivieren oder deaktivieren und direkte Änderungen an der aktiven Version erlauben.',
          },
          configure: {
            title: 'Beteiligte konfigurieren',
          },
          delete: {
            title: 'Genehmigungsabläufe löschen',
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
          },
          // Approvals Pro's action, kept registered without it (`RETAINED_PRO_ACTIONS`).
          handover: { title: 'Genehmigungsaufgaben übergeben' },
        },
      },
    },
  },
};

export default accessDeDE;
