/**
 * The titles this plugin registers with the authorization plugin (`{ key, ns }` descriptors under `access.*`). The
 * server and the client locales both spread them.
 */
export interface AccessLocale {
  readonly access: {
    readonly section: string;
    readonly settings: {
      readonly agents: {
        readonly agents: string;
        readonly services: string;
        readonly runners: string;
        readonly skills: string;
        readonly prices: string;
        readonly mcp: string;
      };
    };
    readonly mcpSettings: { readonly read: string; readonly manage: string };
    readonly actions: { readonly read: string; readonly manage: string };
    readonly businessSection: string;
    readonly businesses: {
      readonly agents: {
        readonly title: string;
        readonly description: string;
        readonly actions: {
          readonly edit: {
            readonly title: string;
            readonly description: string;
            readonly related: string;
            readonly relatedLabel: string;
            readonly relatedHint: string;
            readonly all: string;
          };
        };
      };
      readonly mcpClient: AccessLocale['access']['businesses']['cli'];
      readonly cli: {
        readonly title: string;
        readonly description: string;
        readonly actions: {
          readonly use: {
            readonly title: string;
            readonly description: string;
            readonly all: string;
          };
        };
      };
    };
    /** Why an action is a person's only, as the permission editor shows it for an API key. */
    readonly humanOnly: {
      readonly servicesManage: string;
      readonly cliUse: string;
      readonly mcpManage: string;
    };
    readonly keyScopes: {
      readonly [K in 'agents' | 'runners' | 'prices' | 'services']: {
        readonly title: string;
        readonly description: string;
      };
    };
  };
}

const accessEnUS: AccessLocale = {
  access: {
    section: 'AI',
    businessSection: 'AI',
    businesses: {
      agents: {
        title: 'Agents and skills',
        description: 'Agents and the skills they use.',
        actions: {
          edit: {
            title: 'Manage agents and skills',
            description:
              "Change an agent's settings, skills and variables, archive, restore and delete it, and edit skills. An agent is given no capability beyond the editor's own",
            related:
              'Manage agents and skills (agents they own and skills they created)',
            relatedLabel: 'Agents I own and skills I created',
            relatedHint: 'Agents I am the owner of, and skills I created',
            all: 'Manage agents and skills (all)',
          },
        },
      },
      cli: {
        title: 'Application CLI',
        description:
          'Install and use the application CLI from external coding agents.',
        actions: {
          use: {
            title: 'Use in external agents',
            description:
              'Download the application CLI and sign in from external coding agents.',
            all: 'Use application CLI',
          },
        },
      },
      mcpClient: {
        title: 'MCP clients',
        description: 'Connect external AI clients with an API key.',
        actions: {
          use: {
            title: 'Use MCP',
            description:
              'Connect external AI clients to the application through MCP access, limited to what the caller may do.',
            all: 'Use MCP',
          },
        },
      },
    },
    settings: {
      agents: {
        agents: 'Agent',
        services: 'Model services',
        runners: 'Runtimes',
        skills: 'Skills',
        prices: 'Usage',
        mcp: 'MCP access',
      },
    },
    mcpSettings: { read: 'View settings', manage: 'Manage settings' },
    actions: { read: 'View', manage: 'Manage' },
    humanOnly: {
      servicesManage:
        'Managing model services writes provider keys; only a person may do it.',
      cliUse:
        'Installing the application CLI requires a signed-in person; API keys cannot mint download tokens.',
      mcpManage:
        'Changing what MCP access exposes requires a signed-in person; API keys cannot do it.',
    },
    keyScopes: {
      agents: {
        title: 'Agents',
        description:
          'See agents, skills and runs; change agents and skills, cancel and retry runs.',
      },
      runners: {
        title: 'Runtimes',
        description: 'See runtimes and registration tokens; manage runtimes.',
      },
      prices: {
        title: 'Usage',
        description:
          "See every run's usage and the model prices costs are estimated from; change the prices.",
      },
      services: {
        title: 'Model services',
        description:
          'See the model services and the models they offer, never their keys.',
      },
    },
  },
};

export default accessEnUS;
