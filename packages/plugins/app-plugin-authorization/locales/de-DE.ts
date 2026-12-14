import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  audit: {
    operations: {
      createPermissionSet: 'Berechtigungssatz erstellen',
      assignPermissionSet: 'Berechtigungssatz zuweisen',
      unassignPermissionSet: 'Zuweisung eines Berechtigungssatzes aufheben',
      updatePermissionSet: 'Berechtigungssatz bearbeiten',
      deletePermissionSet: 'Berechtigungssatz löschen',
    },
  },
  sections: {
    pages: 'Seitenberechtigungen',
    page: 'Seiten',
    business: 'Geschäftsgenehmigungen',
    administration: 'Verwaltung',
    other: 'Sonstiges',
  },
  options: {
    roles: {
      title: 'Rollen & Berechtigungen',
      view: 'Anzeigen',
      create: 'Erstellen',
      edit: 'Bearbeiten',
      delete: 'Löschen',
      assign: 'Mitglieder zuweisen',
      humanOnly:
        'Eine Rollenänderung ändert, was ihre Mitglieder tun dürfen; nur eine angemeldete Person darf das.',
    },
    defaultAndSharing: 'Standarddatenbereich verwenden',
    actions: {
      assign: 'Aufgaben verwalten',
      configure: 'Konfigurieren',
      read: 'Lesen',
      create: 'Erstellen',
      update: 'Aktualisieren',
      delete: 'Löschen',
      access: 'Zugriff',
    },
    settingsModules: {
      authorization: 'Autorisierung',
    },
    pages: {
      all: 'Alle Seiten',
      allDescription:
        'Erlauben Sie den Zugriff auf jede Seite, einschließlich später hinzugefügter Seiten.',
    },
    settings: {
      'permission-sets': 'Berechtigungssätze',
      'authentication-settings': 'Anmeldung und Authentifizierung',
    },
    subjectTypes: {
      authenticated: 'Alle angemeldeten Benutzer',
      authenticatedDescription:
        'Gilt für jeden Benutzer mit einer gültigen angemeldeten Sitzung.',
      user: 'Benutzer',
    },
    recordAccessPolicies: {
      allRecords: 'Alle Datensätze',
      recordsIOwn: 'Aufzeichnungen, die ich besitze',
      recordsICreated: 'Von mir erstellte Datensätze',
      customFilter: 'Benutzerdefinierter Filter',
      customFilterHint:
        'Wählen Sie Datensätze mit einer benutzerdefinierten Filterbedingung aus.',
    },
  },
};

export default deDE;
