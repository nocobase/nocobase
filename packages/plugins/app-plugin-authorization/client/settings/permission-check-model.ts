import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import {
  findAction,
  menuLeaves,
  menuWarnings,
  pageAccessGaps,
  settingsPageMissing,
  settingsPageNeedsAny,
  viewActionOf,
  type PermissionAction,
  type PermissionGrant,
  type PermissionObject,
  type PermissionValue,
} from '#components/permission-editor-model';
import type {
  AuthorizationDecision,
  AuthorizationOptionsResponse,
  PermissionGrant as AuthorizationPermissionGrant,
  AuthorizationSubject,
  LocalizedText,
} from '../authorization-client.js';
import type { DataRuleKind } from './data-rule-kinds.js';
import type { DataRule } from './default-access-model.js';
import {
  pagePermissionTitle,
  routeChecks,
  type PagePermissionTitles,
} from './page-permissions.js';
import type { PermissionWorkspace } from './permissions-model.js';

/**
 * The sources of the grants a decision matched, each once: `{ plugin: 'permission-sets', id }` names a role. A role
 * that matches through several grants, such as a page and an action, is still one source.
 */
export function matchedSources(
  decision: AuthorizationDecision,
): readonly { readonly plugin: string; readonly id: string }[] {
  const seen = new Set<string>();
  return decision.reasons.flatMap((reason) => {
    if (reason.code !== 'GRANT_MATCHED') return [];
    const source: unknown = reason.details?.source;
    if (!source || typeof source !== 'object') return [];
    const plugin: unknown = Reflect.get(source, 'plugin');
    const id: unknown = Reflect.get(source, 'id');
    if (typeof plugin !== 'string' || typeof id !== 'string') return [];
    const key = `${plugin}:${id}`;
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ plugin, id }];
  });
}

/**
 * The rules of one kind that take part in a decision: the rule names the resource and the action, and, for a rule that
 * names people, one of the people is the checked user or a subject the user inherits.
 */
export function matchingRules(
  kind: DataRuleKind,
  rules: readonly DataRule[],
  resource: { readonly type: string; readonly id: string },
  action: string,
  holders: readonly AuthorizationSubject[],
): readonly DataRule[] {
  const held = new Set(
    holders.map((subject) => `${subject.type}:${subject.id}`),
  );
  return rules.filter(
    (rule) =>
      rule.resource.type === resource.type &&
      (rule.resource.id === '*' || rule.resource.id === resource.id) &&
      rule.actions.some((entry) => entry.action === action) &&
      (!kind.subjects ||
        (rule.subjects ?? []).some((subject) =>
          held.has(`${subject.type}:${subject.id}`),
        )),
  );
}

/** What a conditional decision limits one data table to, as the inspector explains it. */
export interface ScopeDetail {
  /** The data table's name. */
  readonly collection: string;
  /**
   * Each source's record selection, such as a role's "Own records": `expand` adds records (a role, default access,
   * a sharing rule), `restrict` limits them (a restriction rule).
   */
  readonly selections: readonly {
    readonly effect: 'expand' | 'restrict';
    readonly source: { readonly plugin: string; readonly id: string };
    readonly selection: {
      readonly type: string;
      readonly key?: string;
      readonly ids?: readonly unknown[];
    };
  }[];
  /** The records reached, as the conditions the scope resolves to, such as `ownerId = "u1"`. */
  readonly conditions?: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const OPERATORS: Readonly<Record<string, string>> = {
  $eq: '=',
  $ne: '≠',
  $gt: '>',
  $gte: '≥',
  $lt: '<',
  $lte: '≤',
  $in: 'in',
  $notIn: 'not in',
};

/**
 * A data scope's filter tree in one line, such as `ownerId = "u1" or teamId in ["t1"]`. Comparisons read as symbols;
 * another operator reads as its name in `operatorNames` (the filter editor's, such as "Is empty"), and an operator
 * that takes no value, such as `$empty`, shows none.
 */
export function describeScopeFilter(
  node: unknown,
  operatorNames: Readonly<Record<string, string>> = {},
): string {
  const describe = (item: unknown, nested: boolean): string => {
    if (!isRecord(item)) return '';
    if (item.kind === 'condition') {
      const path = Array.isArray(item.path) ? item.path.join('.') : '';
      const operator = String(item.operator);
      const name = OPERATORS[operator] ?? operatorNames[operator] ?? operator;
      return item.value === undefined
        ? `${path} ${name}`
        : `${path} ${name} ${JSON.stringify(item.value)}`;
    }
    if (item.kind === 'group' && Array.isArray(item.items)) {
      const parts = item.items
        .map((child) => describe(child, true))
        .filter(Boolean);
      const joined = parts.join(item.logic === 'or' ? ' or ' : ' and ');
      return nested && parts.length > 1 ? `(${joined})` : joined;
    }
    return '';
  };
  return describe(node, false);
}

/**
 * How much of its data table a decision reaches when nothing limits it: `unrestricted` for an unrestricted role, such
 * as the system administrator's, `everything` for grants that reach every record and every field. A decision limited
 * in records or fields, or no database decision at all, is `undefined`. The server still answers both as
 * `conditional`, because every database decision binds a policy; this only reads what that policy allows.
 */
export function unlimitedReach(
  decision: AuthorizationDecision,
): 'unrestricted' | 'everything' | undefined {
  const conditions = decision.conditions;
  if (
    decision.effect !== 'conditional' ||
    conditions?.type !== 'database' ||
    conditions.scope !== true ||
    conditions.allFields !== true
  )
    return undefined;
  return decision.reasons.some(
    (reason) => reason.code === 'UNRESTRICTED_ACCESS',
  )
    ? 'unrestricted'
    : 'everything';
}

/** The data tables a conditional decision limits and how, for each check on a data table it is made of. */
export function scopeDetails(
  decision: AuthorizationDecision,
  operatorNames: Readonly<Record<string, string>> = {},
): readonly ScopeDetail[] {
  const conditions = decision.conditions;
  const checks: readonly {
    resource: { type: string; id: string };
    decision: AuthorizationDecision;
  }[] =
    (conditions?.type === 'composite' || conditions?.type === 'resource') &&
    Array.isArray(conditions.checks)
      ? (conditions.checks as readonly {
          resource: { type: string; id: string };
          decision: AuthorizationDecision;
        }[])
      : conditions?.type === 'database' &&
          typeof conditions.collection === 'string'
        ? [
            {
              resource: {
                type: 'database.collection',
                id: conditions.collection,
              },
              decision,
            },
          ]
        : [];
  return checks
    .filter((check) => check.decision.effect === 'conditional')
    .map((check) => {
      const selections = check.decision.reasons.flatMap((reason) => {
        if (
          reason.code !== 'SELECTION_EXPANDED' &&
          reason.code !== 'SELECTION_RESTRICTED'
        )
          return [];
        const source: unknown = reason.details?.source;
        const selection: unknown = reason.details?.selection;
        if (
          !isRecord(source) ||
          typeof source.plugin !== 'string' ||
          typeof source.id !== 'string' ||
          !isRecord(selection) ||
          typeof selection.type !== 'string'
        )
          return [];
        return [
          {
            effect:
              reason.code === 'SELECTION_RESTRICTED'
                ? ('restrict' as const)
                : ('expand' as const),
            source: { plugin: source.plugin, id: source.id },
            selection: {
              type: selection.type,
              ...(typeof selection.key === 'string'
                ? { key: selection.key }
                : {}),
              ...(Array.isArray(selection.ids) ? { ids: selection.ids } : {}),
            },
          },
        ];
      });
      const scope = check.decision.conditions?.scope;
      const described = isRecord(scope)
        ? describeScopeFilter(scope.root, operatorNames)
        : '';
      return {
        collection: check.resource.id,
        selections,
        ...(described ? { conditions: described } : {}),
      };
    });
}

// The overview: the subject's decided permissions, laid out as the role editor lays out a role's.

/** One decision's key: the resource and the action, as the inspector answers them. */
export const decisionKey = (
  resource: { readonly type: string; readonly id: string },
  action: string,
): string => `${resource.type}:${resource.id}.${action}`;

/** Whether a decision lets the action through, on every record or on some. */
export const isAllowed = (
  decision: AuthorizationDecision | undefined,
): boolean => decision !== undefined && decision.effect !== 'deny';

/** A resource an extension tab, such as Multi-portal, owns, with the actions the inspector decides on it. */
export interface CheckTabResource {
  readonly type: string;
  readonly id: string;
  readonly title: LocalizedText;
  readonly actions: readonly {
    readonly name: string;
    readonly title: LocalizedText;
  }[];
}

/**
 * Every check the overview makes, once each: each action the workspace binds and each page a menu opens, then the
 * extension tabs' actions. A credential, such as an API key, never opens a page, so it is asked about none.
 */
export function overviewChecks(
  workspace: PermissionWorkspace,
  extra: readonly CheckTabResource[],
  credential: boolean,
): readonly AuthorizationCheckInput[] {
  const checks = new Map<string, AuthorizationCheckInput>();
  const add = (
    resource: { readonly type: string; readonly id: string },
    action: string,
  ): void => {
    if (credential && resource.type === 'page') return;
    const key = decisionKey(resource, action);
    if (!checks.has(key))
      checks.set(key, {
        resource: { type: resource.type, id: resource.id },
        action,
      });
  };
  for (const pages of workspace.menuPages.values())
    for (const page of pages) add({ type: 'page', id: page }, 'access');
  for (const binding of workspace.bindings.values())
    add(binding.resource, binding.action);
  for (const resource of extra)
    for (const action of resource.actions) add(resource, action.name);
  return [...checks.values()];
}

/**
 * What the subject may do on an extension tab's resources, as grants the tab's own view reads: each resource with
 * the actions it is allowed, on every record or on some. Resources with none allowed are left out.
 */
export function decidedGrants(
  resources: readonly CheckTabResource[],
  decisions: ReadonlyMap<string, AuthorizationDecision>,
): readonly AuthorizationPermissionGrant[] {
  return resources.flatMap((resource) => {
    const actions = resource.actions
      .filter((action) =>
        isAllowed(decisions.get(decisionKey(resource, action.name))),
      )
      .map((action) => ({ action: action.name }));
    return actions.length
      ? [{ resource: { type: resource.type, id: resource.id }, actions }]
      : [];
  });
}

/** A check without its subject. */
export interface AuthorizationCheckInput {
  readonly resource: { readonly type: string; readonly id: string };
  readonly action: string;
}

/**
 * What the subject has, in the role editor's terms: a menu is checked when one of its pages opens, and an action is on
 * when the inspector lets it through. Data scopes are not draft values here; the check explains them under each object.
 */
export function effectiveValue(
  workspace: PermissionWorkspace,
  decisions: ReadonlyMap<string, AuthorizationDecision>,
): PermissionValue {
  const menus = [...workspace.menuPages]
    .filter(([, pages]) =>
      pages.some((page) =>
        isAllowed(
          decisions.get(decisionKey({ type: 'page', id: page }, 'access')),
        ),
      ),
    )
    .map(([menu]) => menu);
  const grants: Record<string, PermissionGrant> = {};
  for (const [id, binding] of workspace.bindings)
    if (isAllowed(decisions.get(decisionKey(binding.resource, binding.action))))
      grants[id] = {};
  return { menus, grants };
}

/**
 * An object as the check shows it: without scope selects, since the decision, not a draft, says which records are
 * reached, and, for a credential, without page actions, which it never takes, and with the actions only a person
 * takes kept off and marked so.
 */
export function checkObject(
  object: PermissionObject,
  workspace: PermissionWorkspace,
  credential: boolean,
): PermissionObject {
  return {
    ...object,
    actions: object.actions.flatMap((action): PermissionAction[] => {
      const binding = workspace.bindings.get(action.id);
      if (credential && binding?.resource.type === 'page') return [];
      const { scopes: _scopes, ...rest } = action;
      return [
        credential && action.humanOnly ? { ...rest, managed: true } : rest,
      ];
    }),
  };
}

/** A configuration contradiction the overview points out, read from the page declarations (`usedOn`). */
export type ConsistencyIssue =
  | {
      /** A page opens, but nothing it lists can be viewed: it opens empty or answers 403. Names its first object. */
      readonly kind: 'empty-page';
      readonly page: string;
      readonly object: string;
      readonly action: string;
      readonly target: AuthorizationCheckInput | undefined;
    }
  | {
      /** Operations are on, but every page that uses them is closed: they are reachable only through the API. */
      readonly kind: 'unreachable';
      readonly object: string;
      readonly pages: readonly string[];
      readonly target: AuthorizationCheckInput | undefined;
    };

/**
 * Both kinds of contradiction in the subject's decided permissions: business pages through their menus' `uses`, and
 * settings pages through the objects they link (`usedOn`) and the operations opening them turns on (`defaultFor`). An
 * object several settings pages link is unreachable only when none of them opens.
 */
export function consistencyIssues(
  workspace: PermissionWorkspace,
  value: PermissionValue,
): readonly ConsistencyIssue[] {
  const target = (id: string): AuthorizationCheckInput | undefined => {
    const binding = workspace.bindings.get(id);
    return binding
      ? { resource: binding.resource, action: binding.action }
      : undefined;
  };
  const firstOn = (object: PermissionObject): string | undefined =>
    object.actions.find((action) => value.grants[action.id])?.id;
  const issues: ConsistencyIssue[] = [
    // Any one View fills a page, so an empty one is a single problem, named by the first object it lists.
    ...menuWarnings(workspace.menus, workspace.objects, value)
      .filter(
        (warning, index, all) => all[index - 1]?.menu.id !== warning.menu.id,
      )
      .map((warning): ConsistencyIssue => ({
        kind: 'empty-page',
        page: warning.menu.label,
        object: warning.object.label,
        action: warning.action.label,
        target: target(warning.action.id),
      })),
    ...pageAccessGaps(workspace.menus, workspace.objects, value).map(
      (gap): ConsistencyIssue => ({
        kind: 'unreachable',
        object: gap.object.label,
        pages: gap.menus.map((menu) => menu.label),
        target: target(firstOn(gap.object) ?? ''),
      }),
    ),
  ];
  // Settings pages: a page opens through its own entry; each object it links (`usedOn`, not `linkPage: false`) needs
  // View there, or one of them on a page of several with `defaultFor`, and an object with operations on needs one of the pages linking it to open.
  const isPage = (object: PermissionObject): boolean =>
    object.actions.some(
      (action) => workspace.bindings.get(action.id)?.resource.type === 'page',
    );
  const reach = new Map<
    string,
    { object: PermissionObject; pages: string[]; open: boolean }
  >();
  for (const page of workspace.settings) {
    if (page.standalone) continue;
    const entries = page.objects.filter(isPage);
    if (!entries.length) continue;
    const open = entries.some((object) =>
      object.actions.some((action) => value.grants[action.id]),
    );
    const linked = page.objects.filter(
      (object) => !isPage(object) && !page.unlinked?.includes(object.id),
    );
    if (open) {
      const reported = new Set<string>();
      const report = (object: PermissionObject, action: PermissionAction) => {
        if (reported.has(object.id)) return;
        reported.add(object.id);
        issues.push({
          kind: 'empty-page',
          page: page.label,
          object: object.label,
          action: action.label,
          target: target(action.id),
        });
      };
      // Where any one of several Views fills the page, an empty one is a single problem, named by its default.
      const any = settingsPageNeedsAny(page);
      if (!any)
        for (const object of linked) {
          const view = viewActionOf(object);
          if (view && !value.grants[view.id]) report(object, view);
        }
      const missing = settingsPageMissing(page, value.grants);
      for (const id of any ? missing.slice(0, 1) : missing) {
        const found = findAction(page.objects, id);
        if (found && !isPage(found.object)) report(found.object, found.action);
      }
    }
    for (const object of linked) {
      const entry = reach.get(object.id) ?? { object, pages: [], open: false };
      if (!entry.pages.includes(page.label)) entry.pages.push(page.label);
      entry.open ||= open;
      reach.set(object.id, entry);
    }
  }
  for (const { object, pages, open } of reach.values()) {
    if (open) continue;
    const on = object.actions.find((action) => value.grants[action.id]);
    if (on)
      issues.push({
        kind: 'unreachable',
        object: object.label,
        pages,
        target: target(on.id),
      });
  }
  return issues;
}

/** One object in the Check one picker, under the tab of the role editor that lists it. */
export interface CheckTarget {
  /** `type:id` of the resource, as the page address names it. */
  readonly key: string;
  readonly resource: { readonly type: string; readonly id: string };
  /** The other pages the same menu opens: it opens when `resource` or one of these does. */
  readonly alternatives?: readonly {
    readonly type: string;
    readonly id: string;
  }[];
  readonly label: string;
  readonly actions: readonly {
    readonly name: string;
    readonly label: string;
  }[];
  /** The data scopes the resource declares, by action, for their registered titles. */
  readonly scopes?: Readonly<
    Record<
      string,
      readonly { readonly collection: string; readonly title: string }[]
    >
  >;
}

/** The picker's groups, in the role editor's tab order. */
export interface CheckTargetGroup {
  readonly key: string;
  readonly label: string;
  readonly targets: readonly CheckTarget[];
}

/**
 * What Check one offers, grouped as the role editor's tabs: the pages (left out for a credential), the business
 * objects, the settings pages' objects and each extension tab's resources. Raw data tables are not offered; the
 * low-level view explains them.
 */
export function checkTargets(
  workspace: PermissionWorkspace,
  options: {
    readonly credential: boolean;
    readonly labels: {
      readonly menus: string;
      readonly objects: string;
      readonly settings: string;
      readonly access: string;
    };
    readonly tabs: readonly {
      readonly key: string;
      readonly label: string;
      readonly resources: readonly CheckTabResource[];
    }[];
    readonly text: (value: LocalizedText) => string;
  },
): readonly CheckTargetGroup[] {
  const pages: CheckTarget[] = [];
  const seenPages = new Set<string>();
  // One entry per menu: a menu opening any of several pages is one choice, opening when one of them does.
  for (const menu of menuLeaves(workspace.menus)) {
    const [first, ...rest] = (workspace.menuPages.get(menu.id) ?? []).filter(
      (page) => !seenPages.has(page),
    );
    if (first === undefined) continue;
    seenPages.add(first);
    rest.forEach((page) => seenPages.add(page));
    pages.push({
      key: `page:${first}`,
      resource: { type: 'page', id: first },
      ...(rest.length
        ? { alternatives: rest.map((id) => ({ type: 'page', id })) }
        : {}),
      label: menu.label,
      actions: [{ name: 'access', label: options.labels.access }],
    });
  }
  const targetsOf = (
    objects: readonly PermissionObject[],
    label: (object: PermissionObject) => string,
  ): CheckTarget[] => {
    const found = new Map<
      string,
      { target: CheckTarget; actions: { name: string; label: string }[] }
    >();
    for (const object of objects)
      for (const action of object.actions) {
        const binding = workspace.bindings.get(action.id);
        if (!binding) continue;
        if (options.credential && binding.resource.type === 'page') continue;
        const key = `${binding.resource.type}:${binding.resource.id}`;
        let entry = found.get(key);
        if (!entry) {
          entry = {
            target: {
              key,
              resource: binding.resource,
              label: label(object),
              actions: [],
            },
            actions: [],
          };
          found.set(key, entry);
        }
        if (!entry.actions.some((item) => item.name === binding.action))
          entry.actions.push({ name: binding.action, label: action.label });
      }
    return [...found.values()].map(({ target, actions }) => ({
      ...target,
      actions,
    }));
  };
  const groups: CheckTargetGroup[] = [
    ...(options.credential
      ? []
      : [{ key: 'menus', label: options.labels.menus, targets: pages }]),
    {
      key: 'objects',
      label: options.labels.objects,
      targets: targetsOf(workspace.objects, (object) => object.label),
    },
    {
      key: 'settings',
      label: options.labels.settings,
      targets: workspace.settings.flatMap((page) =>
        targetsOf(page.objects, (object) =>
          object.label === page.label
            ? page.label
            : `${page.label} · ${object.label}`,
        ),
      ),
    },
    ...options.tabs.map((tab) => ({
      key: tab.key,
      label: tab.label,
      targets: tab.resources.map((resource): CheckTarget => ({
        key: `${resource.type}:${resource.id}`,
        resource: { type: resource.type, id: resource.id },
        label: options.text(resource.title),
        actions: resource.actions.map((action) => ({
          name: action.name,
          label: options.text(action.title),
        })),
      })),
    })),
  ];
  return groups.filter((group) => group.targets.length > 0);
}

/**
 * The layers a data scope is made of, in the order the authorizer combines them; `keyScope` is what an API key keeps
 * of the records, applied last like a restriction rule.
 */
export type ScopeLayer =
  | 'role'
  | 'defaultAccess'
  | 'sharingRules'
  | 'restrictionRules'
  | 'keyScope'
  | 'other';

/** The layer of one source of a data scope: a role's own scope, one of the three kinds of data rule, or a key. */
export function scopeLayer(source: { readonly plugin: string }): ScopeLayer {
  switch (source.plugin) {
    case 'permission-sets':
      return 'role';
    case 'default-access':
      return 'defaultAccess';
    case 'sharing-rules':
      return 'sharingRules';
    case 'restriction-rules':
      return 'restrictionRules';
    case 'key-scope':
      return 'keyScope';
    default:
      return 'other';
  }
}

/**
 * A conditional decision's data scopes, each with its sources by layer: the four layers every time, even when empty,
 * then the key's own limit when an API key narrows the records.
 */
export function scopeLayers(detail: ScopeDetail): readonly {
  readonly layer: Exclude<ScopeLayer, 'other'>;
  readonly entries: ScopeDetail['selections'];
}[] {
  const layers = [
    'role',
    'defaultAccess',
    'sharingRules',
    'restrictionRules',
    'keyScope',
  ] as const;
  return layers
    .map((layer) => ({
      layer,
      entries: detail.selections.filter(
        (entry) =>
          scopeLayer(entry.source) === layer ||
          (layer === 'role' && scopeLayer(entry.source) === 'other'),
      ),
    }))
    .filter(({ layer, entries }) => layer !== 'keyScope' || entries.length);
}

// Configuration health

/** A page whose route declares no title: the role editor names it by its path. */
export interface UntitledPage {
  readonly page: string;
  readonly path: string;
}

/** Pages the role editor can only name by their path, because no route declares a title for them. */
export function untitledPages(
  routes: readonly AppClientRegisteredRoute[],
  titles: PagePermissionTitles,
): readonly UntitledPage[] {
  const named = new Set<string>();
  const unnamed = new Map<string, string>();
  const visit = (items: readonly AppClientRegisteredRoute[]): void => {
    for (const route of items) {
      for (const { resource } of routeChecks(route)) {
        if (resource.type !== 'page') continue;
        if (pagePermissionTitle(route, titles)) named.add(resource.id);
        else if (!unnamed.has(resource.id))
          unnamed.set(resource.id, route.path);
      }
      visit(route.children ?? []);
    }
  };
  visit(routes);
  return [...unnamed]
    .filter(([page]) => !named.has(page))
    .map(([page, path]) => ({ page, path }));
}

/**
 * Registered resources with actions that no tab of the role editor lists, so no role can be given them there: neither
 * the workspace's objects and settings pages nor an extension tab shows them.
 */
export function unexposedResources(
  catalog: AuthorizationOptionsResponse,
  workspace: PermissionWorkspace,
  owned: (resource: { readonly type: string; readonly id: string }) => boolean,
): readonly CheckTabResource[] {
  const shown = new Set(
    [...workspace.bindings.values()].map(
      (binding) => `${binding.resource.type}:${binding.resource.id}`,
    ),
  );
  const found = new Map<string, CheckTabResource>();
  for (const section of catalog.sections)
    for (const sub of section.subsections)
      for (const resource of sub.resources) {
        const key = `${resource.type}:${resource.id}`;
        if (
          resource.type === 'page' ||
          resource.type === 'database.collection' ||
          !resource.actions.length ||
          shown.has(key) ||
          found.has(key) ||
          owned(resource)
        )
          continue;
        found.set(key, {
          type: resource.type,
          id: resource.id,
          title: resource.title,
          actions: resource.actions.map(({ name, title }) => ({ name, title })),
        });
      }
  return [...found.values()];
}
