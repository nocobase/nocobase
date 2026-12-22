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
    pages: 'Seitenzugriff',
    page: 'Seiten',
    business: 'Geschäftsvorgänge',
    administration: 'System und Werkzeuge',
    other: 'Sonstiges',
  },
  options: {
    roles: {
      title: 'Rollen und Berechtigungen',
      view: 'Anzeigen',
      create: 'Erstellen',
      edit: 'Bearbeiten',
      delete: 'Löschen',
      assign: 'Mitglieder zuweisen',
      humanOnly:
        'Rollenänderungen wirken sich darauf aus, was Mitglieder dürfen. Nur angemeldete Personen können sie vornehmen.',
    },
    defaultAndSharing: 'Standarddatenbereich verwenden',
    actions: {
      assign: 'Zuweisungen verwalten',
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
        'Erlaubt den Zugriff auf alle Seiten, auch auf später hinzugefügte.',
    },
    settings: {
      'permission-sets': 'Berechtigungssätze',
      'authentication-settings': 'Anmeldung und Authentifizierung',
    },
    subjectTypes: {
      authenticated: 'Alle angemeldeten Benutzer',
      authenticatedDescription:
        'Gilt für alle Benutzer mit einer gültigen Sitzung.',
      user: 'Benutzer',
    },
    recordAccessPolicies: {
      allRecords: 'Alle Datensätze',
      recordsIOwn: 'Eigene Datensätze',
      recordsICreated: 'Von mir erstellte Datensätze',
      customFilter: 'Benutzerdefinierter Filter',
      customFilterHint: 'Wählt Datensätze nach eigenen Filterbedingungen aus.',
    },
  },
};

export default deDE;
