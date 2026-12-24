import accessFrFR from '../../shared/locales/access.fr-FR.js';
import notificationsFrFR from '../../shared/locales/notifications.fr-FR.js';
import taskCenterUiFrFR from '../extensions/nocobase-task-center-ui/locales/fr-FR.js';
import adminFrFR from './admin.fr-FR.js';
import centerFrFR from './center.fr-FR.js';
import type { ApprovalFlowsResource } from './en-US.js';
import { todoCenterUi } from './task-center-ui.js';

const frFR: ApprovalFlowsResource = {
  ...todoCenterUi(taskCenterUiFrFR, {
    label: 'Sources des tâches',
    search: 'Rechercher une approbation',
    noMatches: 'Aucune approbation correspondante',
    subjects: 'Approbations de {{name}}',
    summary: 'Page {{page}} sur {{pages}}, demandes : {{total}}',
  }),
  ...accessFrFR,
  ...notificationsFrFR,
  delivery: {
    pending: 'En attente de première activation',
    unpublished: 'V{{no}} non publiée',
  },
  fileUsage: 'Pièces jointes des approbations',
  nav: {
    center: 'Approbations',
    groupApprovals: 'Approbations',
    admin: 'Approbations',
    administration: 'Administration des approbations',
    adminDescription:
      'Consultez les demandes soumises et gérez les circuits d’approbation.',
  },
  center: centerFrFR,
  admin: adminFrFR,
  timeControl: {
    hour: 'Heure',
    minute: 'Minute',
  },
  actions: {
    close: 'Fermer',
    done: 'Terminé',
  },
  status: {
    loading: 'Chargement',
  },
};

export default frFR;
