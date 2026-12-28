import type { ConfigExampleResource } from './en-US.js';

const deDE: ConfigExampleResource = {
  navigation: {
    title: 'Konfigurationsbeispiel',
    description: 'Vorlagenfreies Server- und Client-Konfigurationsbeispiel',
  },
  access: {
    resourceTitle: 'Beispielkonfiguration',
    resourceDescription:
      'Beispiellimits, Server-Geheimnis und benannte Anbieter verwalten.',
    actions: {
      read: 'Beispielkonfiguration lesen',
      manage: 'Beispielkonfiguration verwalten',
    },
  },
  page: {
    title: 'Konfigurationsbeispiel',
    subtitle:
      'Zeigt vorlagenfreie Plugin-Konfiguration, Live-Updates, versiegelte Geheimnisse, benannte Anbieter und Client-Hooks.',
    loading: 'Konfiguration wird geladen...',
    loadError: 'Einstellungen konnten nicht geladen werden.',
    refresh: 'Aktualisieren',
    storeBadge: 'Speicher: {{name}}',
    storeDisabledNotice:
      'Der Laufzeit-Konfigurationsspeicher ist deaktiviert ({{name}}). Bearbeiten Sie stattdessen config.yml oder Umgebungsvariablen.',
    tabs: {
      basic: 'Grundeinstellungen',
      providers: 'Benannte Anbieter',
    },
  },
  server: {
    title: 'Server-Konfiguration',
    revision: 'Rev {{rev}}',
    timeoutLabel: 'Anfrage-Zeitlimit (ms)',
    restartRequired: 'Neustart erforderlich',
    enabledLabel: 'Beispielfunktion aktivieren',
    publicLive: 'Öffentlich, live',
    pageSizeLabel: 'Einträge pro Seite (1 bis 100)',
    apiSecretLabel: 'API-Geheimnis',
    serverSecret: 'Server-Geheimnis',
    apiSecretRedacted: '[redacted] Neues Geheimnis zum Rotieren eingeben',
    apiSecretPlaceholder: 'API-Geheimnis eingeben',
    reset: 'Zurücksetzen',
    defaultProviderLabel: 'Standardanbieter',
    defaultProviderNone: 'Keiner (im Speicher)',
    save: 'Einstellungen speichern',
    saving: 'Wird gespeichert...',
    sourceBadge: 'Quelle: {{source}}',
  },
  client: {
    title: 'Client-Konfiguration',
    customFormatter: 'Benutzerdefiniertes Format',
    defaultFormatter: 'Standardformat',
    publicSection: 'Öffentliche Werte vom Server',
    clientSection: 'Client-Konfigurationswerte',
    queryLabel: 'Suchbegriff',
    previewButton: 'Vorschau',
    running: 'Wird ausgeführt...',
    minLengthError: 'Geben Sie mindestens {{count}} Zeichen ein.',
    resultSummary:
      'Anbieter: {{provider}}, Treffer {{total}}, angezeigt {{shown}}',
  },
  providers: {
    title: 'Benannte Anbieter',
    activeCount: 'Aktiv: {{count}}',
    empty: 'Noch keine Anbieter konfiguriert.',
    secretBadge: 'Geheimnis gesetzt',
    delete: 'Löschen',
    nameLabel: 'Anbietername',
    typeLabel: 'Anbietertyp',
    prefixLabel: 'Schlüsselpräfix',
    endpointLabel: 'Endpunkt-URL',
    apiKeyLabel: 'API-Schlüssel (optional)',
    enabledLabel: 'Aktiviert',
    saveProvider: 'Anbieter speichern',
  },
  toasts: {
    saved: 'Einstellungen gespeichert',
    savedDescription: 'Sofort übernommen ({{mode}}).',
    secretCleared: 'API-Geheimnis gelöscht',
    invalidPageSize:
      'Einträge pro Seite muss eine ganze Zahl zwischen 1 und 100 sein.',
    missingProviderName: 'Geben Sie zuerst einen Anbieternamen ein.',
    providerSaved: 'Anbieter „{{name}}“ gespeichert',
    providerDeleted: 'Anbieter „{{name}}“ gelöscht',
    saveFailed: 'Einstellungen konnten nicht gespeichert werden.',
    clearFailed: 'Geheimnis konnte nicht gelöscht werden.',
    providerSaveFailed: 'Anbieter „{{name}}“ konnte nicht gespeichert werden.',
    providerDeleteFailed: 'Anbieter „{{name}}“ konnte nicht gelöscht werden.',
    previewFailed: 'Vorschau konnte nicht ausgeführt werden.',
  },
};

export default deDE;
