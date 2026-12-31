import type { TaskCenterUiLocale } from './en-US.js';

const frFR: TaskCenterUiLocale = {
  taskCenterUi: {
    nav: {
      label: 'Sources des tâches',
      search: 'Rechercher un type de tâche',
      noMatches: 'Aucun type de tâche correspondant',
      clearSearch: 'Effacer la recherche',
      expand: 'Développer {{name}}',
      collapse: 'Réduire {{name}}',
      subjects: 'Types de tâches de {{name}}',
      pending: '{{count}} à traiter',
    },
    tabs: {
      pending: 'À traiter',
      closed: 'Terminées',
      all: 'Toutes',
    },
    groups: {
      today: 'Aujourd’hui',
      yesterday: 'Hier',
      earlier: 'Plus tôt',
    },
    time: {
      received: 'Reçue {{time}}',
      closed: 'Close {{time}}',
    },
    selection: {
      select: 'Sélectionner « {{name}} »',
      lockedTask:
        '« {{name}} » n’est pas disponible : {{type}} est sélectionné et seules les tâches d’un même type peuvent être sélectionnées ensemble',
      otherType:
        '{{type}} est sélectionné ; seules les tâches d’un même type peuvent être sélectionnées ensemble',
      unsupportedTask: '« {{name}} » ne permet aucune action groupée',
      unsupported: 'Les tâches de ce type se traitent une par une',
    },
    bulk: {
      label: 'Actions groupées',
      selected: 'Sélection : {{count}}',
      clear: 'Effacer la sélection',
      cancel: 'Annuler',
      skipped:
        'Tâches sélectionnées ne prenant pas en charge cette action et laissées inchangées : {{count}}.',
    },
    empty: {
      pending: {
        title: 'Tout est à jour',
        description: 'Aucune tâche ne vous attend ici.',
      },
      closed: {
        title: 'Aucune tâche terminée',
        description:
          'Les tâches que vous terminez ou qui sont annulées s’affichent ici.',
      },
      all: {
        title: 'Aucune tâche',
        description:
          'Les tâches de ce type s’affichent ici dès qu’elles vous parviennent.',
      },
      showAll: 'Tout afficher',
    },
    loading: 'Chargement des tâches',
    pagination: {
      label: 'Pagination',
      summary: 'Page {{page}} sur {{pages}}, {{total}} tâches',
      previous: 'Précédent',
      next: 'Suivant',
    },
  },
};

export default frFR;
