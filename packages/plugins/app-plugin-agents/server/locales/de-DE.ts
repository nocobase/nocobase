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
    section: 'Agententeam',
    businessSection: 'Agententeam',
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
            related:
              'Agents und Fähigkeiten ändern (Agents, die sie besitzen, und Fähigkeiten, die sie erstellt haben)',
            relatedLabel:
              'Agenten, die ich besitze, und Fähigkeiten, die ich erstellt habe',
            relatedHint:
              'Agenten, deren Eigentümer ich bin, und von mir erstellte Fähigkeiten',
            all: 'Change Agents und Fähigkeiten (alle)',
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
        prices: 'Modellpreise',
        services: 'Musterdienste',
        skills: 'Fähigkeiten',
        mcp: 'MCP-Zugriff',
      },
    },
    mcpSettings: {
      read: 'Einstellungen anzeigen',
      manage: 'Einstellungen verwalten',
    },
    actions: {
      read: 'Anzeigen',
      manage: 'Verwalten',
    },
    humanOnly: {
      servicesManage:
        'Das Verwalten von Modelldiensten schreibt Anbieterschlüssel; nur eine Person darf das tun.',
      cliUse:
        'Das Installieren der Anwendungs-CLI erfordert eine angemeldete Person; API-Schlüssel können keine Download-Tokens ausstellen.',
      mcpManage:
        'Um festzulegen, was der MCP-Zugriff freigibt, muss eine angemeldete Person handeln; API-Schlüssel können das nicht.',
    },
    keyScopes: {
      agents: {
        title: 'Agenten',
        description:
          'Siehe Agents, Fähigkeiten und Läufe; Agents und Fähigkeiten ändern, Läufe abbrechen und wiederholen.',
      },
      runners: {
        title: 'Laufzeitumgebungen',
        description: 'Siehe Runner und Registrierungsmarken; Runner verwalten.',
      },
      prices: {
        title: 'Modellpreise',
        description:
          'Siehe die Modellpreise, anhand derer die Kosten geschätzt werden; ändere sie.',
      },
      services: {
        title: 'Musterdienste',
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
