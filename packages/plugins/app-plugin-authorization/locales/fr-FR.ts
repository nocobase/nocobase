import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  audit: {
    operations: {
      createPermissionSet: 'Créer un jeu d’autorisations',
      assignPermissionSet: 'Attribuer un jeu d’autorisations',
      unassignPermissionSet: 'Retirer l’attribution d’un jeu d’autorisations',
      updatePermissionSet: 'Modifier un jeu d’autorisations',
      deletePermissionSet: 'Supprimer un jeu d’autorisations',
    },
  },
  sections: {
    pages: 'Accès aux pages',
    page: 'Pages',
    business: 'Opérations métier',
    administration: 'Système et outils',
    other: 'Autres',
  },
  options: {
    roles: {
      title: 'Rôles et autorisations',
      view: 'Voir',
      create: 'Créer',
      edit: 'Modifier',
      delete: 'Supprimer',
      assign: 'Affecter des membres',
      humanOnly:
        'Modifier un rôle change ce que ses membres peuvent faire ; seule une personne connectée peut le faire.',
    },
    defaultAndSharing: 'Utiliser le périmètre de données par défaut',
    actions: {
      assign: 'Gérer les attributions',
      configure: 'Configurer',
      read: 'Lecture',
      create: 'Création',
      update: 'Modification',
      delete: 'Suppression',
      access: 'Accès',
    },
    settingsModules: {
      authorization: 'Autorisation',
    },
    pages: {
      all: 'Toutes les pages',
      allDescription:
        'Autorise l’accès à toutes les pages, y compris celles ajoutées plus tard.',
    },
    settings: {
      'permission-sets': 'Jeux d’autorisations',
      'authentication-settings': 'Connexion et authentification',
    },
    subjectTypes: {
      authenticated: 'Tous les utilisateurs connectés',
      authenticatedDescription:
        'S’applique à tout utilisateur disposant d’une session valide.',
      user: 'Utilisateurs',
    },
    recordAccessPolicies: {
      allRecords: 'Tous les enregistrements',
      recordsIOwn: 'Mes enregistrements',
      recordsICreated: 'Enregistrements que j’ai créés',
      customFilter: 'Filtre personnalisé',
      customFilterHint:
        'Sélectionne les enregistrements selon une condition de filtre personnalisée.',
    },
  },
};

export default frFR;
