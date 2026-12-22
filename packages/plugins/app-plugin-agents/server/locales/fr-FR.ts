import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const frFR: LocaleResource<typeof enUS> = {
  scheduler: {
    skills: {
      title: 'Nettoyer les fichiers de compétences',
      description:
        'Supprimer les fichiers non référencés après le délai de grâce.',
    },
    runs: {
      title: 'Nettoyer les données d’exécution',
      description:
        'Supprimer les données de traitement expirées des exécutions d’agents terminées.',
    },
    archived: {
      title: 'Supprimer les conversations archivées',
      description:
        'Supprimer les conversations archivées à la fin de la période de conservation.',
    },
  },
  access: {
    section: 'IA',
    businessSection: 'IA',
    businesses: {
      agents: {
        title: 'Agents et compétences',
        description:
          "Les agents de l'équipe et les compétences qu'ils utilisent.",
        actions: {
          edit: {
            title: 'Agents de changement et compétences',
            description:
              "Modifier les paramètres, les compétences et les variables d'un Agent, l'archiver, le restaurer et le supprimer, et modifier les compétences. Un Agent ne dispose d'aucune capacité autre que celle de l'éditeur.",
            related:
              'Modifier les agents et les compétences (agents que la personne possède et compétences qu’elle a créées)',
            relatedLabel:
              "Agents que je possède et compétences que j'ai créées",
            relatedHint:
              "Agents dont je suis propriétaire et compétences que j'ai créées",
            all: 'Agents de changement et compétences (tous)',
          },
        },
      },
      cli: {
        title: 'CLI de l’application',
        description:
          'Installer et utiliser la CLI de l’application depuis des agents de codage externes.',
        actions: {
          use: {
            title: 'Utiliser dans des agents externes',
            description:
              'Télécharger la CLI de l’application et se connecter depuis des agents de codage externes.',
            all: 'Utiliser la CLI de l’application',
          },
        },
      },
      mcpClient: {
        title: 'Clients MCP',
        description: 'Connectez des clients IA externes avec une clé API.',
        actions: {
          use: {
            title: 'Utiliser MCP',
            description:
              "Connecter des clients d'IA externes à l'application via son serveur MCP, dans la limite de ce que l'appelant peut faire.",
            all: 'Utiliser MCP',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'Agents',
        runners: 'Environnements d’exécution',
        prices: 'Utilisation',
        services: 'Services de modèles',
        skills: 'Compétences',
        mcp: 'Accès MCP',
      },
    },
    mcpSettings: {
      read: 'Voir les paramètres',
      manage: 'Gérer les paramètres',
    },
    actions: { read: 'Afficher', manage: 'Gérer' },
    humanOnly: {
      servicesManage:
        'Gérer les services de modèles écrit des clés de fournisseurs ; seule une personne peut le faire.',
      cliUse:
        'L’installation de la CLI de l’application nécessite une personne connectée ; les clés API ne peuvent pas émettre de jetons de téléchargement.',
      mcpManage:
        "Modifier ce qu'expose le serveur MCP nécessite une personne connectée ; les clés d'API ne le peuvent pas.",
    },
    keyScopes: {
      agents: {
        title: 'Agents',
        description:
          'Voir les agents, les compétences et les exécutions ; modifier les agents et les compétences, annuler et relancer des exécutions.',
      },
      runners: {
        title: 'Environnements d’exécution',
        description:
          "Voir environnements d’exécution et jetons d'inscription ; gérer les environnements d’exécution.",
      },
      prices: {
        title: 'Utilisation',
        description:
          'Consulter l’utilisation de toutes les exécutions et les tarifs des modèles servant à estimer les coûts, et modifier ces tarifs.',
      },
      services: {
        title: 'Services de modèles',
        description:
          "Voir les services de modèles et les modèles qu'ils proposent, jamais leurs clés.",
      },
    },
  },
  runnerConversation: {
    title: 'Conversation : {{title}}',
    other: 'Conversation de quelqu’un d’autre',
    untitled: 'Nouvelle conversation',
  },
};

export default frFR;
