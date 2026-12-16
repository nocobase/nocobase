import {
  dataScopeTarget,
  type AccessCheck,
  type AuthorizationTitle,
  type ResourceActionRisk,
  type ResourceItemAction,
} from '@nocobase/authorization/core';
import { databaseHost } from './database/api.js';
import { PAGE_SECTION } from './pages-authorization.js';
import { databaseRecordAccessApplicable } from './database/record-access.js';
import type { AuthorizationExtensionHost } from './host.js';
import type { AuthorizationUiPlacement } from './ui.js';
import { optionText, type OptionText } from './i18n.js';

export interface AuthorizationOptionsAction {
  /** Former grants of this action, included only in the role editor. */
  readonly aliases?: readonly AccessCheck[];
  readonly name: string;
  readonly title: OptionText;
  readonly description?: OptionText;
  readonly agentDefault?: boolean;
  readonly requires?: readonly string[];
  readonly risk?: ResourceActionRisk;
  /** Why only a person may take it: no credential, nor an agent acting for a person, holds it. */
  readonly humanOnly?: OptionText;
  /** Composites only: page ids whose access a role editor turns this action on with. */
  readonly defaultFor?: readonly string[];
}

export interface AuthorizationOptionsDataScope {
  readonly key: string;
  readonly title: OptionText;
  readonly collection: string;
  readonly fields: readonly string[];
  /** Record access keys a grant or rule may choose here. */
  readonly recordAccess: readonly string[];
  readonly defaultValue?: string;
  readonly wideDefault?: boolean;
}

/** One grantable resource, listed on the right when its subsection is selected. */
export interface AuthorizationOptionsResource {
  readonly surface?: string;
  readonly pageLinks?: import('@nocobase/authorization/core').ResourceDefinition['usedOn'];
  readonly type: string;
  readonly id: string;
  readonly title: OptionText;
  readonly description?: OptionText;
  /** A name from `ui.groups`. */
  readonly group?: string;
  /** Composites only: page ids the actions are used on. */
  readonly usedOn?: readonly string[];
  readonly actions: readonly AuthorizationOptionsAction[];
  /** Composites only: the data scopes of each action. */
  readonly dataScopes?: Readonly<
    Record<string, readonly AuthorizationOptionsDataScope[]>
  >;
}

/** A left-side entry. */
export interface AuthorizationOptionsSubsection {
  readonly name: string;
  readonly title: OptionText;
  /**
   * Set when the client supplies the resources of a record type, such as
   * `page` from its route tree; the actions are the type's.
   */
  readonly recordType?: {
    readonly type: string;
    readonly actions: readonly AuthorizationOptionsAction[];
  };
  readonly resources: readonly AuthorizationOptionsResource[];
}

/** A left-side heading with its subsections, both in order. */
export interface AuthorizationOptionsSection {
  readonly name: string;
  readonly title: OptionText;
  readonly order: number;
  readonly subsections: readonly AuthorizationOptionsSubsection[];
}

/** A right-side heading; `parent` nests it. */
export interface AuthorizationOptionsResourceGroup {
  readonly name: string;
  readonly title: OptionText;
  readonly parent?: string;
  readonly order?: number;
}

export interface AuthorizationOptionsSubjectType {
  readonly type: string;
  readonly title: OptionText;
  readonly selection: { type: 'fixed'; id: string } | { type: 'collection' };
}

export interface AuthorizationOptionsRecordAccess {
  readonly key: string;
  readonly title: OptionText;
  readonly description?: OptionText;
  readonly collections: readonly string[];
}

/** What every `options` route answers. */
export interface AuthorizationOptions {
  readonly sections: readonly AuthorizationOptionsSection[];
  /** The resource groups the listed resources name, with their ancestors. */
  readonly resourceGroups?: readonly AuthorizationOptionsResourceGroup[];
  readonly subjectTypes: readonly AuthorizationOptionsSubjectType[];
  readonly recordAccess: readonly AuthorizationOptionsRecordAccess[];
  /** The registered collections, with the title they were registered with. */
  readonly collections: readonly {
    name: string;
    title: OptionText;
    fields: readonly string[];
  }[];
}

const title = (value: AuthorizationTitle | undefined, fallback: string) =>
  optionText(value, fallback);

/**
 * Where the catalogue lists one registered item: its placement, or the "Other" subsection of its surface or of its
 * type's default section. Undefined when it is listed nowhere: an item of a type without a default section that no
 * placement names.
 */
export function displayedPlacement(
  host: Pick<AuthorizationExtensionHost, 'ui' | 'resources'>,
  type: string,
  id: string,
): {
  readonly placement: AuthorizationUiPlacement | undefined;
  readonly section: string | undefined;
} {
  // A placement production startup only warned about falls back to "Other".
  const found = host.ui.placementOf({ type, id });
  const placement =
    found && host.ui.sections.isSubsection(found.section) ? found : undefined;
  const unified = type === 'resource' ? host.resources?.get(id) : undefined;
  const defaultSection = host.ui.defaultSectionOf(type);
  const section =
    placement?.section ??
    (unified
      ? host.ui.sections.other(
          unified.surface === 'settings' ? 'administration' : 'business',
        )
      : undefined) ??
    (defaultSection === undefined
      ? undefined
      : host.ui.sections.other(defaultSection));
  return { placement, section };
}

function actionOption(action: ResourceItemAction): AuthorizationOptionsAction {
  return {
    name: action.name,
    title: title(action.title, action.name),
    ...(action.risk ? { risk: action.risk } : {}),
    ...(action.humanOnly === undefined
      ? {}
      : { humanOnly: title(action.humanOnly, '') }),
    ...(action.description === undefined
      ? {}
      : { description: title(action.description, '') }),
  };
}

/**
 * The workspace catalogue: sections, their subsections and each
 * subsection's resources, placed by `authz.ui`. `rules` narrows it to
 * unified resources and legacy composites with data scopes.
 */
export async function authorizationOptions(
  host: AuthorizationExtensionHost,
  options: { rules?: boolean; roleEditor?: boolean } = {},
): Promise<AuthorizationOptions> {
  const database = databaseHost(host.database);
  const described = await Promise.all(
    host.database.collections.list().map(async (definition) => {
      const collection = await database?.describe(definition.name);
      return (
        collection && {
          name: definition.name,
          title: title(definition.title, definition.name),
          fields: collection.fields,
        }
      );
    }),
  );
  const collections = described.filter((item) => item !== undefined);
  const fields = new Map(collections.map((item) => [item.name, item.fields]));
  // Role editors need the effect of defaults, never their keys, filters or selected records.
  const defaults = options.roleEditor
    ? await (
        host as Partial<
          import('@nocobase/authorization/default-access').DefaultAccessAuthorizationApi
        >
      ).defaultAccess?.list()
    : undefined;
  const wide = new Set(
    defaults?.flatMap((rule) =>
      rule.actions.flatMap((entry) =>
        entry.selection.type === 'all' ||
        (entry.selection.type === 'recordAccess' &&
          entry.selection.key === 'allRecords')
          ? [
              JSON.stringify([
                rule.resource.type,
                rule.resource.id,
                entry.action,
                entry.scopeKey,
              ]),
            ]
          : [],
      ),
    ),
  );
  const available = await host.recordAccess.listAvailable();
  const visible = new Set(available.map(({ key }) => key));
  const placed = new Map<
    string,
    { order: number; resource: AuthorizationOptionsResource }[]
  >();
  for (const type of host.resourceTypes.list()) {
    if (options.rules && type.type !== 'composite' && type.type !== 'resource')
      continue;
    if (!type.items) continue;
    for (const item of type.items.list()) {
      const { placement, section } = displayedPlacement(
        host,
        type.type,
        item.id,
      );
      if (section === undefined) continue;
      const unified =
        type.type === 'resource' ? host.resources?.get(item.id) : undefined;
      const composite = unified
        ? host.resources?.projection(item.id)
        : type.type === 'composite'
          ? host.compositeResources
              .list()
              .find((entry) => entry.name === item.id)
          : undefined;
      const dataScopes = composite
        ? compositeDataScopes(
            host,
            composite,
            fields,
            visible,
            (action, slot, collection, operation) =>
              wide.has(JSON.stringify([type.type, item.id, action, slot])) ||
              wide.has(
                JSON.stringify([
                  'database.collection',
                  collection,
                  operation,
                  undefined,
                ]),
              ),
          )
        : undefined;
      if (options.rules && !Object.keys(dataScopes ?? {}).length) continue;
      const group =
        placement?.group !== undefined && host.ui.groups.has(placement.group)
          ? placement.group
          : undefined;
      placed.set(section, [
        ...(placed.get(section) ?? []),
        {
          order: placement?.order ?? Number.POSITIVE_INFINITY,
          resource: {
            ...(unified
              ? { surface: unified.surface, pageLinks: unified.usedOn }
              : {}),
            type: type.type,
            id: item.id,
            title: title(item.title, item.id),
            ...(item.description === undefined
              ? {}
              : { description: title(item.description, '') }),
            ...(group === undefined ? {} : { group }),
            ...(composite?.usedOn?.length
              ? { usedOn: [...composite.usedOn] }
              : {}),
            actions: item.actions.map((action) => {
              const defaultFor = composite?.actions.find(
                (entry) => entry.name === action.name,
              )?.defaultFor;
              if (unified) {
                const { requires, agentDefault } = unified.actions[action.name];
                const aliases = options.roleEditor
                  ? host.resources?.aliasesFor({
                      resource: { type: 'resource', id: item.id },
                      action: action.name,
                    })
                  : undefined;
                return {
                  ...actionOption(action),
                  ...(aliases?.length ? { aliases } : {}),
                  defaultFor,
                  requires,
                  agentDefault,
                };
              }
              return defaultFor?.length
                ? { ...actionOption(action), defaultFor: [...defaultFor] }
                : actionOption(action);
            }),
            ...(dataScopes && Object.keys(dataScopes).length
              ? { dataScopes }
              : {}),
          },
        },
      ]);
    }
  }
  // Array.prototype.sort is stable, so unordered resources keep registration order.
  const resources = new Map(
    [...placed].map(([section, entries]) => [
      section,
      [...entries]
        .sort((left, right) =>
          left.order === right.order ? 0 : left.order < right.order ? -1 : 1,
        )
        .map((entry) => entry.resource),
    ]),
  );
  const sections = host.ui.sections.tree().map((section) => ({
    name: section.name,
    title: title(section.title, section.name),
    order: section.order,
    subsections: section.subsections.flatMap(
      (subsection): AuthorizationOptionsSubsection[] => {
        const registered =
          subsection.name === PAGE_SECTION && host.resourceTypes.has('page')
            ? host.resourceTypes.get('page')
            : undefined;
        // The client fills the page subsection from its route tree.
        if (registered)
          return options.rules
            ? []
            : [
                {
                  name: subsection.name,
                  title: title(subsection.title, subsection.name),
                  recordType: {
                    type: registered.type,
                    actions: registered.actions.map(actionOption),
                  },
                  resources: [],
                },
              ];
        const listed = resources.get(subsection.name) ?? [];
        return listed.length
          ? [
              {
                name: subsection.name,
                title: title(subsection.title, subsection.name),
                resources: listed,
              },
            ]
          : [];
      },
    ),
  }));
  const resourceGroups = referencedGroups(host, [...resources.values()].flat());
  return {
    sections,
    ...(resourceGroups.length ? { resourceGroups } : {}),
    subjectTypes: host.subjects.list().flatMap((type) => {
      const administration = host.subjects.get(type)?.administration;
      if (!administration) return [];
      return [
        {
          type,
          title: optionText(administration.title, type),
          selection:
            administration.selection.type === 'fixed'
              ? { type: 'fixed' as const, id: administration.selection.id }
              : { type: 'collection' as const },
        },
      ];
    }),
    recordAccess: available.map((definition) => ({
      key: definition.key,
      title: title(definition.title, definition.key),
      ...(definition.description === undefined
        ? {}
        : { description: title(definition.description, '') }),
      collections: definition.collections,
    })),
    collections,
  };
}

/** The groups the resources name, with every ancestor, in registration order. */
function referencedGroups(
  host: AuthorizationExtensionHost,
  resources: readonly AuthorizationOptionsResource[],
): AuthorizationOptionsResourceGroup[] {
  const wanted = new Set<string>();
  for (const resource of resources) {
    let name = resource.group;
    while (name !== undefined && !wanted.has(name)) {
      wanted.add(name);
      name = host.ui.groups.get(name)?.parent;
    }
  }
  return host.ui.groups
    .list()
    .filter((group) => wanted.has(group.name))
    .map((group) => ({
      name: group.name,
      title: title(group.title, group.name),
      ...(group.parent === undefined ? {} : { parent: group.parent }),
      ...(group.order === undefined ? {} : { order: group.order }),
    }));
}

function compositeDataScopes(
  host: AuthorizationExtensionHost,
  resource: import('@nocobase/authorization/core').CompositeResource,
  fields: ReadonlyMap<string, readonly string[]>,
  visible: ReadonlySet<string>,
  wide: (
    action: string,
    slot: string,
    collection: string,
    operation: string | undefined,
  ) => boolean,
): Record<string, readonly AuthorizationOptionsDataScope[]> {
  const result: Record<string, readonly AuthorizationOptionsDataScope[]> = {};
  for (const action of resource?.actions ?? []) {
    const scopes = (action.dataScopes ?? []).map((scope) => {
      const collection = dataScopeTarget(action, scope.key).id;
      const collectionFields = fields.get(collection) ?? [];
      return {
        key: scope.key,
        title: title(scope.title, scope.key),
        collection,
        fields: collectionFields,
        ...(wide(
          action.name,
          scope.key,
          collection,
          action.grants
            .flatMap((grant) => grant.actions)
            .find((op) => op.scopeKey === scope.key)?.action,
        )
          ? { wideDefault: true }
          : {}),
        recordAccess: host.recordAccess
          .listFor(collection)
          .filter(({ key }) => visible.has(key))
          .filter((definition) =>
            databaseRecordAccessApplicable(definition, collectionFields),
          )
          .filter(
            (definition) =>
              !scope.options || scope.options.includes(definition.key),
          )
          .map((definition) => definition.key),
        ...(scope.defaultValue === undefined
          ? {}
          : { defaultValue: scope.defaultValue }),
      };
    });
    if (scopes.length) result[action.name] = scopes;
  }
  return result;
}

/**
 * The workspace catalogue limited to what a caller holds today (`snapshot`), for an editor of what a credential of
 * theirs, such as an API key, may do: only resources with an action they hold, with only those actions, and only the
 * collections those resources read. Who may be assigned anything is not theirs to see, so subject types are left out.
 */
export function grantableAuthorizationOptions(
  options: AuthorizationOptions,
  snapshot: {
    readonly unrestricted: boolean;
    readonly permissions: readonly {
      readonly resource: { readonly type: string; readonly id: string };
      readonly actions: readonly string[];
    }[];
  },
  /**
   * Actions listed as well whatever is held, which the server derives itself, such as those a key of the caller still
   * names after the caller lost them. Never taken from a request.
   */
  also: readonly {
    readonly resource: { readonly type: string; readonly id: string };
    readonly actions: readonly string[];
  }[] = [],
): AuthorizationOptions {
  if (snapshot.unrestricted) return { ...options, subjectTypes: [] };
  const extra = new Map<string, Set<string>>();
  for (const entry of also) {
    const key = JSON.stringify([entry.resource.type, entry.resource.id]);
    extra.set(key, new Set([...(extra.get(key) ?? []), ...entry.actions]));
  }
  const held = new Map(
    snapshot.permissions.map((permission) => [
      JSON.stringify([permission.resource.type, permission.resource.id]),
      new Set(permission.actions),
    ]),
  );
  const read = new Set<string>();
  const sections = options.sections.flatMap((section) => {
    const subsections = section.subsections.flatMap((subsection) => {
      if (subsection.recordType) return [subsection];
      const resources = subsection.resources.flatMap((resource) => {
        const key = JSON.stringify([resource.type, resource.id]);
        const actions = held.get(key);
        const named = extra.get(key);
        const kept = resource.actions.filter(
          (action) =>
            actions?.has(action.name) ||
            named?.has(action.name) ||
            (resource.type === 'resource' &&
              resource.id === 'users' &&
              actions?.has('view') &&
              !!action.humanOnly),
        );
        if (!kept.length) return [];
        const dataScopes = resource.dataScopes
          ? Object.fromEntries(
              Object.entries(resource.dataScopes).filter(([action]) =>
                kept.some((entry) => entry.name === action),
              ),
            )
          : undefined;
        for (const scopes of Object.values(dataScopes ?? {}))
          for (const scope of scopes) read.add(scope.collection);
        return [
          {
            ...resource,
            actions: kept,
            ...(dataScopes ? { dataScopes } : {}),
          },
        ];
      });
      return resources.length ? [{ ...subsection, resources }] : [];
    });
    return subsections.length ? [{ ...section, subsections }] : [];
  });
  // Rebuilt from what is kept, so nothing about a resource the caller does not hold shows: the groups the kept
  // resources name with their ancestors, and the record access keys their data scopes offer, on the collections read.
  const kept = sections.flatMap((section) =>
    section.subsections.flatMap((subsection) => subsection.resources),
  );
  const offered = new Set(
    kept.flatMap((resource) =>
      Object.values(resource.dataScopes ?? {}).flatMap((scopes) =>
        scopes.flatMap((scope) => scope.recordAccess),
      ),
    ),
  );
  const groupsByName = new Map(
    (options.resourceGroups ?? []).map((group) => [group.name, group]),
  );
  const wanted = new Set<string>();
  for (const resource of kept) {
    let name = resource.group;
    while (name !== undefined && !wanted.has(name)) {
      wanted.add(name);
      name = groupsByName.get(name)?.parent;
    }
  }
  const resourceGroups = (options.resourceGroups ?? []).filter((group) =>
    wanted.has(group.name),
  );
  const { resourceGroups: _all, ...rest } = options;
  return {
    ...rest,
    sections,
    ...(resourceGroups.length ? { resourceGroups } : {}),
    subjectTypes: [],
    recordAccess: options.recordAccess.flatMap((definition) =>
      offered.has(definition.key)
        ? [
            {
              ...definition,
              collections: definition.collections.filter((name) =>
                read.has(name),
              ),
            },
          ]
        : [],
    ),
    collections: options.collections.filter((collection) =>
      read.has(collection.name),
    ),
  };
}
