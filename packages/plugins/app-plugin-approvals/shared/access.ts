/**
 * What this plugin offers to be granted (`docs/approval/spec/api.md` section 2): its two pages and the business
 * actions of its two businesses, each registered with the authorization plugin as a resource
 * (`server/providers/authorization.ts`), which is also how the agents plugin lists them as agent actions. In the first phase every action is held or not: there is no `related` level.
 * Starting, handling and reading one's own documents need no business action; the initiators and the task assignments
 * of an approval decide them (section 2.3).
 */
import { PACKAGE_NAME, PAGES, type Page } from './names.js';

export { PAGES, type Page };

/** The namespace of every title below, in the plugin's locales. */
export const ACCESS_NAMESPACE: typeof PACKAGE_NAME = PACKAGE_NAME;

/**
 * The resource type the businesses were first registered under; every business id starts with it. Grants and checks
 * that still name it resolve to the businesses' resources (`legacyAliases`).
 */
export const RESOURCE_TYPE = 'approvalFlows';

/**
 * | Business                  | Action      | Allows                                                                    |
 * | ------------------------- | ----------- | ------------------------------------------------------------------------- |
 * | `approvalFlows.flows`     | `view`      | open approval management; read approvals, versions, drafts, settings      |
 * |                           | `manage`    | create and design approvals, write their code, run tests, enable a        |
 * |                           |             | version, switch submissions, import                                       |
 * |                           | `configure` | change the people of this environment                                     |
 * | `approvalFlows.documents` | `view`      | read every document, read-only                                            |
 * |                           | `manage`    | administrator actions: terminate, and the `admin` role of custom actions  |
 *
 * `approvalFlows.flows/manage` alone decides who may change an approval: creating it, designing it, writing its code
 * (with Approvals Pro), testing, enabling and importing. `approvalFlows.documents/manage` is the one document
 * administrator permission: an extension plugin adds further administrator actions on top of it rather than
 * registering it again. Extension plugins contribute their own actions through
 * `approvalAccessRegistryToken` and the client's `impliedKeys` slot.
 */
export const BUSINESS_ACTIONS = {
  'approvalFlows.flows': ['view', 'manage', 'configure', 'delete'],
  'approvalFlows.documents': ['view', 'manage'],
} as const;

export type Business = keyof typeof BUSINESS_ACTIONS;
export type BusinessAction<B extends Business = Business> =
  (typeof BUSINESS_ACTIONS)[B][number];

/**
 * The actions Approvals Pro contributes that a role may still hold once it is uninstalled. The authorization plugin
 * refuses a stored grant of an action nobody registers, so the community plugin registers these, described as taking
 * effect only with Approvals Pro (`server/providers/authorization.ts`), and such roles keep loading.
 */
export const RETAINED_PRO_ACTIONS: Readonly<
  Partial<
    Record<
      Business,
      readonly {
        readonly action: string;
        readonly requires: readonly string[];
      }[]
    >
  >
> = {
  'approvalFlows.documents': [{ action: 'handover', requires: ['view'] }],
};

/** A business as a permission check names it. */
export function businessResource(business: string): {
  readonly type: 'resource';
  readonly id: string;
} {
  return { type: 'resource', id: business };
}

/** `business/action`, the key a permission check names. Extensible by Pro-contributed actions. */
export type CommunityBusinessKey = {
  [B in Business]: `${B}/${BusinessAction<B>}`;
}[Business];

export type BusinessKey = CommunityBusinessKey | (string & {});

/** Every community business action, in declaration order. */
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
 * No credential holds these: scoped API keys and agents are refused them, so deleting and administering documents stay
 * with people.
 */
export const HUMAN_ONLY_KEYS: readonly string[] = [
  'approvalFlows.flows/delete',
  'approvalFlows.documents/manage',
];

/**
 * Agents may take these but a scoped API key may not. An agent's routes keep activation, the enable switch and imports
 * with people (`identities: ['person']`); a scoped key has no such limit, so it never holds `manage`.
 */
export const KEY_EXCLUDED_KEYS: readonly string[] = [
  'approvalFlows.flows/manage',
  'approvalFlows.flows/configure',
];

/** How much harm an action can do: the role editor marks it and never turns it on by itself. */
export const ACTION_RISKS: Readonly<
  Partial<Record<string, 'sensitive' | 'high'>>
> = {
  'approvalFlows.flows/manage': 'high',
  'approvalFlows.flows/configure': 'sensitive',
  'approvalFlows.flows/delete': 'high',
  'approvalFlows.documents/manage': 'sensitive',
};

/** The actions whose title needs a line of explanation in the role editor (`…actions.<action>.description`). */
export const DESCRIBED_KEYS: readonly string[] = ['approvalFlows.flows/manage'];

/** Each key with the keys it requires as well. */
export type ImpliedKeys = Readonly<Partial<Record<string, readonly string[]>>>;

/**
 * The community actions a key requires as well: managing, configuring and deleting need `view`. An extension plugin adds the
 * requirements of the actions it contributes through `impliedKeysOf` and the client's `impliedKeys` slot.
 */
export const IMPLIED_KEYS: ImpliedKeys = {
  'approvalFlows.flows/manage': ['approvalFlows.flows/view'],
  'approvalFlows.flows/configure': ['approvalFlows.flows/view'],
  'approvalFlows.flows/delete': ['approvalFlows.flows/view'],
  'approvalFlows.documents/manage': ['approvalFlows.documents/view'],
};

/**
 * The keys contributed actions require, from the same `requires` the server registers them with: `{ action: 'x',
 * requires: ['view', 'y'] }` on `approvalFlows.flows` gives `approvalFlows.flows/x` → `view` and `y`.
 */
export function impliedKeysOf(
  contributions: Readonly<
    Record<
      string,
      readonly {
        readonly action: string;
        readonly requires?: readonly string[];
      }[]
    >
  >,
): ImpliedKeys {
  return Object.fromEntries(
    Object.entries(contributions).flatMap(([business, actions]) =>
      actions.flatMap(({ action, requires }) =>
        requires?.length
          ? [
              [
                `${business}/${action}`,
                requires.map((required) => `${business}/${required}`),
              ],
            ]
          : [],
      ),
    ),
  );
}

/** A title as the authorization plugin stores it: an i18n key in this plugin's namespace. */
export function accessText(
  key: string,
  namespace: string = ACCESS_NAMESPACE,
): {
  readonly key: string;
  readonly ns: string;
} {
  return { key: `access.${key}`, ns: namespace };
}

const localName = (business: string): string =>
  business.slice(business.indexOf('.') + 1);

/** A business's title or its one-line description (`access.businesses.flows.title`). */
export function businessText(
  business: string,
  part: 'title' | 'description',
  namespace: string = ACCESS_NAMESPACE,
): { readonly key: string; readonly ns: string } {
  return accessText(`businesses.${localName(business)}.${part}`, namespace);
}

/** A business action's title (`access.businesses.flows.actions.view.title`). */
export function actionText(
  key: string,
  part: 'title' | 'humanOnly' | 'description',
  namespace: string = ACCESS_NAMESPACE,
): { readonly key: string; readonly ns: string } {
  const [business = '', action = ''] = key.split('/');
  return accessText(
    `businesses.${localName(business)}.actions.${action}.${part}`,
    namespace,
  );
}
