import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  providerDescription:
    'Diese Seite verwendet einen Anbieter, der vom selben Client-Plugin bereitgestellt wird.',
  loadError: 'Die Serverroute konnte nicht geladen werden.',
  clientExample: 'Beispiel für eine Client-Route',
  title: 'Beispiel für Routen',
  pageDescription:
    'Es wurde verzögert geladen und liest eine Antwort von der Serverroute desselben Plugins.',
  loading: 'Serverdaten werden geladen…',
  retry: 'Anfrage erneut senden',
  plugin: 'Plugin',
  scope: 'Geltungsbereich',
  message: 'Nachricht',
  settingsTitle: 'Einstellungen des Routenbeispiels',
  settingsDescription:
    'Vom Routenbeispiel-Plugin mit defineSystemSettingsRoutes() deklariert.',
  settingsBody:
    'Diese Einstellungsseite stammt aus einem Plugin. Sie wird mit defineSystemSettingsRoutes() deklariert, gehört zur Kategorie „System“ und liegt unter /settings.',
  workspaceTitle: 'Anfragedesk',
  workspaceSections: 'Bereiche des Anfragedesks',
  workspaceGroup: 'Anfragen',
  workspaceInbox: 'Posteingang',
  workspaceMine: 'Meine',
  workspaceDone: 'Erledigt',
  workspaceListDescription:
    'Beispielanfragen in diesem Bereich. Öffnen Sie eine, der Bereich bleibt in der Seitenleiste ausgewählt.',
  workspaceRequest: 'Anfrage Nr. {{id}}',
  workspaceRequestTitle: 'Anfrage',
  workspaceRequestDescription:
    'Diese Detailseite hat keinen eigenen Menüeintrag; der Bereich, aus dem sie geöffnet wurde, bleibt ausgewählt.',
  workspaceRequestMissing: 'Diese Anfrage existiert nicht.',
  workspaceNew: 'Neue Anfrage',
  workspaceNewDescription:
    'Die Hauptaktion der Seitenleiste des Anfragedesks öffnet diese Seite.',
};

export default deDE;
