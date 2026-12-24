import accessDeDE from '../../shared/locales/access.de-DE.js';
import notificationsDeDE from '../../shared/locales/notifications.de-DE.js';
import taskCenterUiDeDE from '../extensions/nocobase-task-center-ui/locales/de-DE.js';
import adminDeDE from './admin.de-DE.js';
import centerDeDE from './center.de-DE.js';
import type { ApprovalFlowsResource } from './en-US.js';
import { todoCenterUi } from './task-center-ui.js';

const deDE: ApprovalFlowsResource = {
  ...todoCenterUi(taskCenterUiDeDE, {
    label: 'Aufgabenquellen',
    search: 'Genehmigungen suchen',
    noMatches: 'Keine passende Genehmigung',
    subjects: 'Genehmigungen in {{name}}',
    summary: 'Seite {{page}} von {{pages}}, Anträge: {{total}}',
  }),
  ...accessDeDE,
  ...notificationsDeDE,
  delivery: {
    pending: 'Erste Aktivierung ausstehend',
    unpublished: 'V{{no}} unveröffentlicht',
  },
  fileUsage: 'Genehmigungsanhänge',
  nav: {
    center: 'Genehmigungen',
    groupApprovals: 'Genehmigungen',
    admin: 'Genehmigungen',
    administration: 'Genehmigungsverwaltung',
    adminDescription:
      'Eingereichte Anträge prüfen und Genehmigungsabläufe verwalten.',
  },
  center: centerDeDE,
  admin: adminDeDE,
  timeControl: {
    hour: 'Stunde',
    minute: 'Minute',
  },
  actions: {
    close: 'Schließen',
    done: 'Fertig',
  },
  status: {
    loading: 'Wird geladen',
  },
};

export default deDE;
