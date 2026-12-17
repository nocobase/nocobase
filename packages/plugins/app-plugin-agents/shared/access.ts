/** Settings page entry is independent of the resources each API checks. */
export const SETTINGS_PAGES = {
  'agents.agents': 'settings.agents',
  'agents.services': 'settings.models',
  'agents.runners': 'settings.runtimes',
  'agents.skills': 'settings.skills',
  'agents.prices': 'settings.usage',
  'agents.mcp': 'settings.mcp',
} as const;

/** The namespace of every title below, in the plugin's locales. */
export const ACCESS_NAMESPACE = '@nocobase/app-plugin-agents';

export function accessText(key: string): {
  readonly key: string;
  readonly ns: string;
} {
  return { key: `access.${key}`, ns: ACCESS_NAMESPACE };
}

/**
 * The settings items in the order the permission workspace lists them, each the authorization of the System settings
 * page of the same name: Agent, Model services, Runtimes, Skills and Usage.
 */
export const SETTINGS_ACTIONS = {
  'agents.agents': ['read', 'manage'],
  'agents.services': ['read', 'manage'],
  'agents.runners': ['read', 'manage'],
  'agents.skills': ['read', 'manage'],
  'agents.prices': ['read', 'manage'],
  'agents.mcp': ['read', 'manage'],
} as const;

/**
 * Actions a settings item holds beside its page's `read` and `manage`: `agents.mcp/use` lets a person (or an API key
 * whose scope includes it) call the application through its MCP Server, as `agents.cli/use` does for the CLI. It sits on
 * the MCP Server settings item because one resource id carries both, and it names no records.
 */
export const SETTINGS_EXTRA_ACTIONS: Readonly<
  Record<
    string,
    Readonly<
      Record<
        string,
        {
          readonly title: { readonly key: string; readonly ns: string };
          readonly description: { readonly key: string; readonly ns: string };
        }
      >
    >
  >
> = {
  'agents.mcp': {
    use: {
      title: accessText('mcpUse.title'),
      description: accessText('mcpUse.description'),
    },
  },
};

/** The action that lets a caller use the MCP Server (`/api/mcp`). */
export const MCP_USE_ACTION = 'agents.mcp/use';

export type SettingsItem = keyof typeof SETTINGS_ACTIONS;

export type SettingsAction = 'read' | 'manage';

/**
 * Business actions, each reaching every record, none, or the records related to a set of users (`Scope`). The
 * application that keeps the roles tells the plugin a caller's scope (`agentsAccessToken`); managing agents
 * (`agents.agents` `manage` above) reaches every record whatever the scope.
 *
 * | Action               | What it allows                                                                              |
 * | -------------------- | ------------------------------------------------------------------------------------------- |
 * | `agents.workspace/edit` | edit a skill (save it, restore a version). Related to a user: the skills they created.      |
 * |                      | Creating and deleting skills needs `agents.skills` manage; changing an agent `agents.agents`. |
 */
export const BUSINESS_ACTIONS = {
  'agents.workspace': ['edit'],
  'agents.cli': ['use'],
} as const;

export type Business = keyof typeof BUSINESS_ACTIONS;
export type BusinessAction<B extends Business = Business> =
  (typeof BUSINESS_ACTIONS)[B][number];

/** `business/action`, the key of a level. */
export type BusinessKey = {
  [B in Business]: `${B}/${BusinessAction<B>}`;
}[Business];

/** Every business action, in declaration order. */
export const BUSINESS_KEYS: readonly {
  readonly business: Business;
  readonly action: BusinessAction;
  readonly key: BusinessKey;
}[] = Object.entries(BUSINESS_ACTIONS).flatMap(([business, actions]) =>
  actions.map((action: string) => ({
    business: business as Business,
    action: action as BusinessAction,
    key: `${business}/${action}` as BusinessKey,
  })),
);

/**
 * How far a business action reaches for a caller: every record, none, or the records related to any of `users`
 * (`RELATIONS`). The application resolves the level a role gives to this; an empty set reaches nothing.
 */
export type Scope = 'all' | 'none' | { readonly users: readonly string[] };

/** Whether `scope` reaches a record related to any of `userIds` (null and undefined relate nothing). */
export function reaches(
  scope: Scope,
  ...userIds: readonly (string | null | undefined)[]
): boolean {
  if (scope === 'all') return true;
  if (scope === 'none') return false;
  return userIds.some((id) => !!id && scope.users.includes(id));
}

/** How a record relates to a user, as the application words it: the agents they own and the skills they created. */
export type Relation = 'own';

/** Each business action's relation; null where the action has no records to relate, so it is held or not. */
export const RELATIONS: Readonly<Record<BusinessKey, Relation | null>> = {
  'agents.workspace/edit': 'own',
  'agents.cli/use': null,
};

/** The authorization resource type the businesses are registered under; every business id starts with it. */
export const RESOURCE_TYPE = 'resource';

/** The permission workspace subsection (under administration) that lists the businesses. */
export const BUSINESS_SECTION = 'agents.business';

/**
 * The levels an action whose records relate to users (`RELATIONS`) is registered at, lowest first, each its own
 * authorization action: `edit.related` reaches the related records, `edit.all` every one. An action without related
 * records is registered as itself, held or not. Holding a level reaches at least what the lower ones do, so the
 * application takes the highest one held.
 */
export const ACTION_LEVELS = ['related', 'all'] as const;

export type ActionLevel = (typeof ACTION_LEVELS)[number];

/** The authorization actions a business action is registered as, lowest level first. */
export function levelActionsOf(
  key: BusinessKey,
): readonly { readonly level: ActionLevel; readonly name: string }[] {
  const action = key.slice(key.indexOf('/') + 1);
  return RELATIONS[key]
    ? ACTION_LEVELS.map((level) => ({ level, name: `${action}.${level}` }))
    : [{ level: 'all', name: action }];
}

const localName = (business: string): string =>
  business === 'agents.workspace'
    ? 'agents'
    : business.slice(business.indexOf('.') + 1);

/** A business's title or its one-line description (`access.businesses.agents.title`). */
export function businessText(
  business: Business,
  part: 'title' | 'description',
): { readonly key: string; readonly ns: string } {
  return accessText(`businesses.${localName(business)}.${part}`);
}

/**
 * A business action's title, its one-line description, the title of one of its levels, or the wording of its `related`
 * level: `relatedLabel`, its short name in a level choice ("in projects I can see"), and `relatedHint`, one line on what
 * it reaches. An application reads the last two beside the `related` level's registered title.
 */
export function actionText(
  key: BusinessKey,
  part: 'title' | 'description' | ActionLevel | 'relatedLabel' | 'relatedHint',
): { readonly key: string; readonly ns: string } {
  const [business = '', action = ''] = key.split('/');
  return accessText(
    `businesses.${localName(business)}.actions.${action}.${part}`,
  );
}

/** The authorization workspace subsection (under administration) that lists the settings items. */
export const ACCESS_SECTION = 'agents';

/**
 * One permission a key-scope level covers: a settings action or a business action. The same shape as the API
 * keys plugin's `AccessRef`, written here so this plugin does not depend on it; the application assembles the groups.
 */
export type KeyScopeAccess =
  | {
      readonly kind: 'settings';
      readonly id: SettingsItem;
      readonly action: SettingsAction;
    }
  | {
      readonly kind: 'business';
      readonly id: Business;
      readonly action: BusinessAction;
    };

/**
 * Settings actions no API key may hold, with the reason the permission editor shows: managing model services writes
 * provider keys.
 */
export const HUMAN_ONLY_SETTINGS: Readonly<
  Record<
    string,
    Readonly<Record<string, { readonly key: string; readonly ns: string }>>
  >
> = {
  'agents.agents': { manage: accessText('settings.agents.agents') },
  'agents.runners': { manage: accessText('settings.agents.runners') },
  'agents.prices': { manage: accessText('settings.agents.prices') },
  'agents.services': { manage: accessText('humanOnly.servicesManage') },
  'agents.mcp': { manage: accessText('humanOnly.mcpManage') },
};

/** Business actions no API key may hold, with the reason shown in the permission editor. */
export const HUMAN_ONLY_BUSINESSES: Readonly<
  Record<
    string,
    Readonly<Record<string, { readonly key: string; readonly ns: string }>>
  >
> = {
  'agents.cli': { use: accessText('humanOnly.cliUse') },
};

/**
 * @deprecated Format `1` of API key scopes; the plugin now marks what no key may hold (`HUMAN_ONLY_SETTINGS`) with the
 * authorization plugin. Kept for applications that still register these groups.
 *
 * A permission group a scoped API key may hold, structurally the API keys plugin's `KeyScopeGroupDeclaration`. */
export interface KeyScopeGroup {
  readonly id: string;
  readonly category: 'business' | 'administration' | 'account';
  readonly title: { readonly key: string; readonly ns: string };
  readonly description?: { readonly key: string; readonly ns: string };
  readonly levels: {
    readonly read?: readonly KeyScopeAccess[];
    readonly write?: readonly KeyScopeAccess[];
  };
}

const setting = (id: SettingsItem, action: SettingsAction): KeyScopeAccess => ({
  kind: 'settings',
  id,
  action,
});

/**
 * @deprecated Format `1`; see `KeyScopeGroup`.
 *
 * What a scoped key may be given here. None of them limits to some records: agents and prices have no record-level
 * checks to enforce a selection. Writing agents covers editing them at whatever level the key's user
 * holds.
 */
export const KEY_SCOPE_GROUPS: readonly KeyScopeGroup[] = [
  {
    id: 'agents.agents',
    category: 'business',
    title: accessText('keyScopes.agents.title'),
    description: accessText('keyScopes.agents.description'),
    levels: {
      read: [
        setting('agents.agents', 'read'),
        setting('agents.skills', 'read'),
      ],
      write: [
        setting('agents.skills', 'manage'),
        { kind: 'business', id: 'agents.workspace', action: 'edit' },
      ],
    },
  },
  {
    id: 'agents.prices',
    category: 'administration',
    title: accessText('keyScopes.prices.title'),
    description: accessText('keyScopes.prices.description'),
    levels: {
      read: [setting('agents.prices', 'read')],
    },
  },
  {
    id: 'agents.runners',
    category: 'administration',
    title: accessText('keyScopes.runners.title'),
    description: accessText('keyScopes.runners.description'),
    levels: {
      read: [setting('agents.runners', 'read')],
    },
  },
  {
    // Reading only: managing sets provider keys, which a person does (the application lists `agents.services/manage`
    // among what no key holds).
    id: 'agents.services',
    category: 'administration',
    title: accessText('keyScopes.services.title'),
    description: accessText('keyScopes.services.description'),
    levels: { read: [setting('agents.services', 'read')] },
  },
];
