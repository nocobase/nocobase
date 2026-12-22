import auditLabels from '../../locales/fr-FR.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';
import components from './components-en-US.js';
import settings from './settings-en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  audit: auditLabels.audit,
  // The Roles and permissions pages are not translated into this language yet and show in English.
  ...components,
  formFeedback: {
    ...components.formFeedback,
    required: 'Veuillez remplir ce champ.',
    invalidValue: 'Vérifiez cette valeur.',
  },
  settings: {
    ...settings,
    members: {
      ...settings.members,
      onlyTypes: 'Ce rôle ne peut être attribué qu’à : {{types}}.',
      typeNotAllowed: 'Ce rôle ne peut pas être attribué à : {{type}}.',
    },
    review: {
      ...settings.review,
      description_many: settings.review.description_other,
      description_zero: settings.review.description_other,
      highRisk_many: settings.review.highRisk_other,
    },
    permissionEditor: {
      ...settings.permissionEditor,
      confirmDisable_many: settings.permissionEditor.confirmDisable_other,
      noticeScopeReset_many: settings.permissionEditor.noticeScopeReset_other,
      noticeStaysOff_many: settings.permissionEditor.noticeStaysOff_other,
      noticeTurnOnFirst_many: settings.permissionEditor.noticeTurnOnFirst_other,
      noticeManagedRequirement_many:
        settings.permissionEditor.noticeManagedRequirement_other,
      noticeManagedDependent_many:
        settings.permissionEditor.noticeManagedDependent_other,
    },
  },
  permissionSets: {
    builtIn: {
      root: 'Administrateur système',
      member: 'Membre',
    },
  },
  sections: {
    pages: 'Autorisations des pages',
    page: 'Pages',
    business: 'Autorisations professionnelles',
    administration: 'Administration',
    other: 'Autres',
  },
  options: {
    roles: auditLabels.options.roles,
    defaultAndSharing: 'Utiliser la portée des données par défaut',
    actions: {
      assign: 'Gérer les affectations',
      configure: 'Configurer',
      read: 'Lire',
      create: 'Créer',
      update: 'Mettre à jour',
      delete: 'Supprimer',
      access: 'Accès',
    },
    settingsModules: {
      authorization: 'Autorisation',
    },
    pages: {
      all: 'Toutes les pages',
      allDescription:
        "Autoriser l'accès à chaque page, y compris les pages ajoutées ultérieurement.",
    },
    settings: {
      'permission-sets': 'Ensembles de permissions',
      'authentication-settings': 'Connexion et authentification',
    },
    subjectTypes: {
      authenticated: 'Tous les utilisateurs connectés',
      authenticatedDescription:
        "S'applique à chaque utilisateur disposant d'une session connectée valide.",
      user: 'Utilisateurs',
    },
    recordAccessPolicies: {
      allRecords: 'Tous les enregistrements',
      recordsIOwn: 'Dossiers que je possède',
      recordsICreated: "Enregistrements que j'ai créés",
      customFilter: 'Filtre personnalisé',
      customFilterHint:
        'Sélectionnez les enregistrements avec une condition de filtre personnalisée.',
    },
  },
};

export default frFR;
