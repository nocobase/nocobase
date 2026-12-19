import type { SchedulerResource } from './en-US.js';

const frFR: SchedulerResource = {
  nav: {
    automation: 'Automatisation',
  },
  authorization: {
    title: 'Planifications',
    read: 'Lire',
    manage: 'Gérer',
  },
  jobs: {
    pruneOccurrences: {
      title: "Nettoyer l'historique des planifications",
      description:
        "Supprime les exécutions plus anciennes que la durée de conservation et limite le nombre d'exécutions de chaque planification ; les échecs restent pendant toute la durée de conservation.",
    },
  },
  audit: {
    operations: {
      enableSchedule: 'Activer une planification',
      disableSchedule: 'Désactiver une planification',
      runSchedule: 'Exécuter une planification maintenant',
      retryOccurrence: 'Relancer une exécution',
      updateConfig: 'Modifier les paramètres du planificateur',
    },
  },
};

export default frFR;
