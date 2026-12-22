import type { TableViewsResource } from './en-US.js';

const frFR: TableViewsResource = {
  tableViews: {
    permissions: {
      section: 'Paramètres du tableau',
      title: 'Paramètres du tableau',
      description:
        'Colonnes, tri, filtre par défaut et export personnels sur les listes qui proposent des paramètres de tableau.',
      customize: 'Utiliser les paramètres du tableau',
      publish: 'Définir le tableau par défaut pour tous',
    },
    settings: 'Paramètres du tableau',
    settingsCustomized: 'Paramètres du tableau (vos paramètres s’appliquent)',
    search: 'Rechercher',
    export: 'Exporter',
    exporting: 'Exportation…',
    exportFailed: 'L’exportation n’a pas pu aboutir. Réessayez.',
    loadFailed: 'Impossible de charger les paramètres du tableau.',
    retry: 'Réessayer',
    defaultRange: 'Plage par défaut : {{conditions}}',
    and: '; ',
    me: 'Moi',
    ops: {
      eq: 'est',
      ne: 'n’est pas',
      contains: 'contient',
      gte: 'est au moins',
      lte: 'est au plus',
      empty: 'est vide',
      notEmpty: 'n’est pas vide',
      within: 'est dans',
    },
    ranges: {
      today: 'aujourd’hui',
      thisWeek: 'cette semaine',
      thisMonth: 'ce mois-ci',
      lastNDays: 'les N derniers jours',
      lastDays_one: 'le dernier {{count}} jour',
      lastDays_many: 'les {{count}} derniers jours',
      lastDays_other: 'les {{count}} derniers jours',
    },
    errors: {
      pending:
        'L’enregistrement précédent n’est peut-être pas terminé. Réessayez ou rechargez la page pour vérifier.',
      forbidden:
        'Vous n’avez pas l’autorisation d’effectuer cette modification.',
      notFound: 'Ce tableau ne propose plus de paramètres.',
      fieldNotAllowed:
        'Ce tableau ne peut pas être filtré ou trié de cette façon.',
      failed: 'Les paramètres n’ont pas pu être enregistrés. Réessayez.',
    },
    drawer: {
      title: 'Paramètres du tableau',
      description:
        'S’applique à vous seul. Les modifications s’appliquent immédiatement et sont enregistrées automatiquement.',
      saving: 'Enregistrement…',
      saved: 'Enregistré',
      tabs: {
        columns: 'Colonnes',
        sort: 'Tri',
        filters: 'Filtre par défaut',
        display: 'Affichage',
      },
      show: 'Afficher {{name}}',
      label: 'Nom affiché de {{name}}',
      rename: 'Renommer {{name}}',
      confirmLabel: 'Enregistrer le nom',
      originalName: 'Nom d’origine : {{name}}',
      drag: 'Faites glisser pour réordonner {{name}}, ou utilisez les flèches',
      freeze: 'Figer les premières colonnes',
      freezeNone: 'Aucune',
      freezeCount_one: '{{count}} première colonne',
      freezeCount_many: '{{count}} premières colonnes',
      freezeCount_other: '{{count}} premières colonnes',
      widthHint:
        'Faites glisser le bord d’une colonne dans l’en-tête pour changer sa largeur ; double-cliquez pour l’ajuster au contenu.',
      addSort: 'Ajouter un champ de tri',
      noSort: 'Aucun champ de tri ; l’ordre par défaut du tableau s’applique.',
      sortField: 'Champ de tri',
      direction: 'Sens',
      ascending: 'Croissant',
      descending: 'Décroissant',
      remove: 'Retirer',
      filtersHint:
        'Les lignes affichées à l’ouverture du tableau ; une ligne doit remplir toutes les conditions. Le filtre du tableau restreint encore dans cette plage.',
      addFilter: 'Ajouter une condition',
      noFilters: 'Aucune condition ; toutes les lignes s’affichent.',
      filterField: 'Champ',
      operator: 'Condition',
      value: 'Valeur',
      days: 'Nombre de jours',
      density: 'Hauteur des lignes',
      densities: {
        compact: 'Compacte',
        standard: 'Standard',
        comfortable: 'Confortable',
      },
      pageSize: 'Lignes par page',
      reset: 'Rétablir les valeurs par défaut',
      done: 'Terminé',
      close: 'Fermer',
      cancel: 'Annuler',
      setEveryoneDefault: 'Définir par défaut pour tous',
      publishTitle: 'Définir ces paramètres par défaut pour tous ?',
      publishDescription:
        'Les personnes sans paramètres propres verront le tableau avec ces colonnes, ce tri, ce filtre par défaut et cet affichage. Les personnes ayant leurs propres paramètres ne sont pas concernées.',
      publishConfirm: 'Définir par défaut',
      restoreOwnDefault: 'Rétablir la valeur par défaut du tableau',
      restoreTitle:
        'Rétablir pour tous la valeur par défaut propre au tableau ?',
      restoreDescription:
        'Les personnes sans paramètres propres reverront le tableau tel que l’application le définit. Les personnes ayant leurs propres paramètres ne sont pas concernées.',
      restoreConfirm: 'Rétablir',
    },
  },
};

export default frFR;
