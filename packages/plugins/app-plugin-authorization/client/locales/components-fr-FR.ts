import type { LocaleResource } from '@nocobase/i18n';

import type componentsEnUS from './components-en-US.js';

const components: LocaleResource<typeof componentsEnUS> = {
  actions: {
    close: 'Fermer',
    done: 'Terminé',
  },
  dataTable: {
    noResults: 'Aucun résultat',
    sortAscending: 'Croissant',
    sortDescending: 'Décroissant',
    sort: 'Trier',
    sortBy: 'Trier par',
    filters: 'Filtres',
    filtersApplied: 'Filtres ({{count}})',
    selectPage: 'Tout sélectionner sur cette page',
    hideColumn: 'Masquer',
    view: 'Affichage',
    toggleColumns: 'Afficher ou masquer des colonnes',
    selectedCount: 'Lignes sélectionnées : {{selected}} sur {{total}}',
    rowsPerPage: 'Lignes par page',
    pageOf: 'Page {{page}} sur {{pageCount}}',
    firstPage: 'Aller à la première page',
    previousPage: 'Aller à la page précédente',
    nextPage: 'Aller à la page suivante',
    lastPage: 'Aller à la dernière page',
  },
  formFeedback: {
    required: 'Veuillez remplir ce champ.',
    invalidValue: 'Vérifiez cette valeur.',
    field: 'Cette valeur a été refusée. Vérifiez-la et réessayez.',
    invalid: 'Vérifiez les champs signalés et réessayez.',
    failed: 'Enregistrement impossible. Votre saisie est conservée. Réessayez.',
    network:
      'Connexion impossible. Vérifiez votre connexion et réessayez. Votre saisie est conservée.',
    denied:
      'Vos autorisations actuelles ne permettent pas d’envoyer ce formulaire. Votre saisie est conservée.',
  },
  listFeedback: {
    loading: 'Chargement',
    empty: 'Aucune donnée pour l’instant',
    noResults: 'Aucun résultat',
    forbidden: 'Accès refusé',
    unauthenticated: 'Session expirée',
    failed: 'Impossible de charger la liste',
    refreshFailed:
      'Échec de l’actualisation ; les données précédentes sont affichées',
    retry: 'Réessayer',
    retrying: 'Nouvel essai…',
    clear: 'Effacer les filtres',
    signIn: 'Se connecter',
  },
  status: {
    loading: 'Chargement',
    refreshing: 'Actualisation',
  },
  pendingFeedback: {
    working: 'En cours…',
    longWait:
      'L’opération prend plus de temps que d’habitude. Vous pouvez continuer à patienter.',
  },
};

export default components;
