import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const deDE: LocaleResource<typeof enUS> = {
  scheduler: {
    skills: {
      title: 'Skill-Dateien bereinigen',
      description:
        'Nicht referenzierte Skill-Dateien nach der Schonfrist löschen.',
    },
    runs: {
      title: 'Laufdaten bereinigen',
      description:
        'Abgelaufene Prozessdaten abgeschlossener Agentenläufe löschen.',
    },
    archived: {
      title: 'Archivierte Gespräche löschen',
      description:
        'Archivierte Gespräche nach Ablauf der Aufbewahrungsfrist löschen.',
    },
  },
  access: {
    section: 'KI',
    businessSection: 'KI',
    businesses: {
      agents: {
        title: 'Agenten und Fähigkeiten',
        description:
          'Die Agenten des Teams und die von ihnen eingesetzten Fähigkeiten.',
        actions: {
          edit: {
            title: 'Change Agents und Fähigkeiten',
            description:
              'Ändern Sie die Einstellungen, Fähigkeiten und Variablen eines Agent, archivieren, wiederherstellen und löschen Sie ihn und bearbeiten Sie Fähigkeiten. Einem Agent werden keine Befugnisse eingeräumt, die über die des Herausgebers hinausgehen',
            related: 'Verwalten (eigene)',
            relatedDescription:
              'Gilt für eigene Agents und selbst erstellte Fähigkeiten. Ändern Sie die Einstellungen, Fähigkeiten und Variablen eines Agent, archivieren, wiederherstellen und löschen Sie ihn und bearbeiten Sie Fähigkeiten. Einem Agent werden keine Befugnisse eingeräumt, die über die des Herausgebers hinausgehen.',
            relatedLabel:
              'Agenten, die ich besitze, und Fähigkeiten, die ich erstellt habe',
            relatedHint:
              'Agenten, deren Eigentümer ich bin, und von mir erstellte Fähigkeiten',
            all: 'Verwalten (alle)',
          },
        },
      },
      cli: {
        title: 'Anwendungs-CLI',
        description:
          'Anwendungs-CLI aus externen Coding-Agents installieren und verwenden.',
        actions: {
          use: {
            title: 'In externen Agents verwenden',
            description:
              'Anwendungs-CLI herunterladen und in externen Coding-Agents anmelden.',
            all: 'Anwendungs-CLI verwenden',
          },
        },
      },
      mcpClient: {
        title: 'MCP-Clients',
        description: 'Externe KI-Clients mit einem API-Schlüssel verbinden.',
        actions: {
          use: {
            title: 'MCP verwenden',
            description:
              'Externe KI-Clients über den MCP-Zugriff mit der Anwendung verbinden, beschränkt auf das, was der Aufrufer darf.',
            all: 'MCP verwenden',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'Agenten',
        runners: 'Laufzeitumgebungen',
        prices: 'Nutzung',
        services: 'Modelldienste',
        skills: 'Fähigkeiten',
        mcp: 'MCP-Zugriff',
        cliAccess: 'CLI-Zugriff',
      },
    },
    mcpSettings: {
      read: 'Einstellungen anzeigen',
      manage: 'Einstellungen verwalten',
    },
    cliSettings: {
      read: 'Einstellungen anzeigen',
      manage: 'Einstellungen verwalten',
    },
    actions: { read: 'Anzeigen', manage: 'Verwalten' },
    keyScopes: {
      agents: {
        title: 'Agenten',
        description:
          'Agents, Skills und Läufe ansehen; Agents und Skills ändern, Läufe abbrechen und wiederholen.',
      },
      runners: {
        title: 'Laufzeitumgebungen',
        description: 'Siehe Runner und Registrierungsmarken; Runner verwalten.',
      },
      prices: {
        title: 'Nutzung',
        description:
          'Nutzung aller Ausführungen und die Modellpreise für die Kostenschätzung anzeigen und Preise ändern.',
      },
      services: {
        title: 'Modelldienste',
        description:
          'Sehen Sie sich die Modeldienste und die von ihnen angebotenen Models an, niemals deren Schlüssel.',
      },
    },
  },
  runnerConversation: {
    title: 'Unterhaltung: {{title}}',
    other: 'Unterhaltung einer anderen Person',
    untitled: 'Neue Unterhaltung',
  },
};

export default deDE;
