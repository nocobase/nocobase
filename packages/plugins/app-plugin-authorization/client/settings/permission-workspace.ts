import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import type {
  AuthorizationOptionsResponse,
  LocalizedText,
} from '../authorization-client.js';
import type {
  PermissionAction,
  PermissionMenuNode,
  PermissionMenuUses,
  PermissionObject,
  PermissionScopeOption,
  PermissionScopeSlot,
  PermissionSettingsPage,
} from '../components/permission-editor-model.js';
import { resolveMenuTitle } from '@nocobase/app-client';
import {
  settingsMenuEntries,
  type PermissionMenuTitle,
  type PermissionNavigationItem,
  type PermissionPageCatalog,
} from './page-catalog.js';
import type { PermissionWorkspaceSelection } from './workspace-selection.js';
import {
  configurationResources,
  routeChecks,
  pagePermissionTitle,
  type PagePermissionTitles,
} from './page-permissions.js';
import {
  permissionRowId,
  type CatalogResource,
  type PermissionBinding,
  type PermissionWorkspace,
  NO_SCOPE,
} from './permissions-model.js';

/** Titles of the collections registered with `authz.database.collections.add`, by collection name. */
export function collectionTitles(
  source: Pick<AuthorizationOptionsResponse, 'sections' | 'collections'>,
): ReadonlyMap<string, LocalizedText> {
  const titles = new Map<string, LocalizedText>();
  for (const collection of source.collections ?? [])
    if (collection.title !== undefined)
      titles.set(collection.name, collection.title);
  for (const section of source.sections)
    for (const sub of section.subsections)
      for (const resource of sub.resources)
        if (resource.type === 'database.collection' && !titles.has(resource.id))
          titles.set(resource.id, resource.title);
  return titles;
}

/**
 * Share application-owned data captions across role and default-scope editors. A scope the server titles only with
 * its key or collection name uses the collection's registered title, so no raw table name is shown.
 */
export function permissionScopeTitle(
  resource: { readonly type: string; readonly id: string },
  scope: {
    readonly key?: string;
    readonly collection: string;
    readonly title: LocalizedText;
  },
  selection?: PermissionWorkspaceSelection,
  action?: string,
  registered?: ReadonlyMap<string, LocalizedText>,
): LocalizedText {
  const selected = selection?.business.find((entry) =>
    resource.type === 'database.collection'
      ? entry.scopeTitles?.[scope.collection] !== undefined
      : entry.type === resource.type && entry.id === resource.id,
  );
  const actionTitles = action
    ? selected?.actionScopeTitles?.[action]
    : undefined;
  return (
    (scope.key === undefined ? undefined : actionTitles?.[scope.key]) ??
    actionTitles?.[scope.collection] ??
    selected?.scopeTitles?.[scope.collection] ??
    (typeof scope.title === 'string' &&
    (scope.title === scope.key || scope.title === scope.collection)
      ? registered?.get(scope.collection)
      : undefined) ??
    scope.title
  );
}

export function permissionScopeVisible(
  resource: { readonly type: string; readonly id: string },
  action: string,
  scopeKey: string,
  selection?: PermissionWorkspaceSelection,
): boolean {
  return !selection?.business
    .find((entry) => entry.type === resource.type && entry.id === resource.id)
    ?.hiddenActionScopes?.[action]?.includes(scopeKey);
}

export function permissionFilterFieldLabel(
  collection: string,
  field: string,
  text: (key: string, fallback?: string) => string,
  selection?: PermissionWorkspaceSelection,
): string {
  const title = selection?.filterFieldTitles?.[collection]?.[field];
  return title
    ? typeof title === 'string'
      ? title
      : text(title.key, title.defaultValue ?? field)
    : field;
}

/**
 * The data rule pages' resources, named as the Data rules tabs name them rather than by the titles their packages
 * register for the API.
 */
const SETTINGS_TITLES: Readonly<Record<string, string>> = {
  'resource:authorization.defaultAccess': 'settings.defaultAccess.title',
  'resource:authorization.sharingRules': 'settings.sharingRules.title',
  'resource:authorization.restrictionRules': 'settings.restrictionRules.title',
};

/** Objects whose actions change what others may do: their notice explains why, once any action is on. */
const ESCALATION_NOTICES: Readonly<Record<string, string>> = {
  'resource:authorization.roles': 'settings.escalation.roles',
};

/**
 * High-risk actions whose risk is their own rather than their object's: each warning shows under its action while it is
 * on and in the confirmation before turning it on, so viewing users never reads as assigning roles.
 */
const ACTION_WARNINGS: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = {
  'resource:users': {
    assignRole: 'settings.escalation.users',
    delete: 'settings.escalation.deleteUsers',
  },
};

const BASIC_ACTIONS = new Set([
  'view',
  'read',
  'create',
  'edit',
  'update',
  'delete',
  'destroy',
  'export',
  'import',
  'access',
]);

export interface PermissionWorkspaceText {
  readonly text: (value: LocalizedText) => string;
  readonly t: (key: string, options?: Record<string, unknown>) => string;
  /** The interface language, for a menu title given in several languages. */
  readonly language?: string;
}

/** A business object's id in the editor: its stored resource. */
export const permissionObjectId = (resource: {
  type: string;
  id: string;
}): string => `${resource.type}:${resource.id}`;

const resourceKey = permissionObjectId;

/** The workspace section plugins place their businesses in. */
const BUSINESS_SECTION = 'business';
/**
 * A registered resource as the editor lists it: every action, and for unified resources the actions each one needs
 * (a composite's `requires` names pages instead, so it is left to `defaultFor`).
 */
function catalogEntry(
  resource: CatalogResource,
): PermissionWorkspaceSelection['business'][number] {
  const requires = Object.fromEntries(
    resource.type === 'resource'
      ? resource.actions.flatMap((action) =>
          action.requires?.length ? [[action.name, action.requires]] : [],
        )
      : [],
  );
  return {
    type: resource.type,
    id: resource.id,
    actions: resource.actions.map((action) => action.name),
    ...(Object.keys(requires).length ? { requires } : {}),
  };
}

function routeResources(
  route: AppClientRegisteredRoute,
  skipNavigation: boolean,
): { type: string; id: string; action: string }[] {
  const found = new Map<string, { type: string; id: string; action: string }>();
  const visit = (item: AppClientRegisteredRoute, root: boolean): void => {
    if (!root && skipNavigation && item.navigation && item.componentLoader)
      return;
    for (const { resource, action } of routeChecks(item)) {
      const key = resourceKey(resource);
      if (!found.has(key)) found.set(key, { ...resource, action });
    }
    for (const child of item.children ?? []) visit(child, false);
  };
  visit(route, true);
  return [...found.values()];
}

/** The menu's route and the descendants it reaches without opening another menu entry. */
function menuRoutes(
  route: AppClientRegisteredRoute,
): AppClientRegisteredRoute[] {
  return [
    route,
    ...(route.children ?? [])
      .filter((child) => !child.navigation || !child.componentLoader)
      .flatMap(menuRoutes),
  ];
}

function navigationTitle(
  route: AppClientRegisteredRoute,
  titles: PagePermissionTitles,
): LocalizedText | undefined {
  return route.navigation?.title
    ? { key: route.navigation.title, ns: route.packageName }
    : pagePermissionTitle(route, titles);
}

/**
 * Menus lists the complete application navigation and stores page access. Business objects lists the selected
 * resources and their catalog actions once for every menu that uses them. System settings lists the settings pages
 * and the resources and actions those pages actually use.
 */
export function permissionWorkspace(
  source: AuthorizationOptionsResponse,
  pageCatalog: PermissionPageCatalog,
  titles: PagePermissionTitles,
  words: PermissionWorkspaceText,
  selection: PermissionWorkspaceSelection,
  // Kept for callers; credentials and roles read the same catalog, the key editor trims it afterwards.
  _target: 'role' | 'apiKey' = 'role',
  /** Surfaces an extension tab owns, such as a portal's: their resources are the tab's to list. */
  ownedSurface: (surface: string) => boolean = () => false,
): PermissionWorkspace {
  const { text, t } = words;
  const catalog = new Map<string, CatalogResource>();
  const subsectionTitles = new Map<string, LocalizedText>();
  for (const section of source.sections)
    for (const sub of section.subsections)
      for (const resource of sub.resources)
        if (
          !catalog.has(resourceKey(resource)) &&
          !(resource.surface !== undefined && ownedSurface(resource.surface))
        ) {
          catalog.set(resourceKey(resource), resource);
          subsectionTitles.set(resourceKey(resource), sub.title);
        }
  const registeredTitles = collectionTitles(source);
  const bindings = new Map<string, PermissionBinding>();
  const menuPages = new Map<string, readonly string[]>();
  const seenPages = new Set<string>();
  const { routes } = pageCatalog;
  const configuration = configurationResources(pageCatalog);

  const recordAccessTitle = (key: string): string =>
    text(source.recordAccess.find((entry) => entry.key === key)?.title ?? key);

  const actionDescription = (
    value: LocalizedText | undefined,
    risk: PermissionAction['risk'],
  ) => {
    if (!value) return {};
    const description = text(value);
    return risk === 'high'
      ? { description, warning: description }
      : { description };
  };

  const scopeOptions = (
    keys: readonly string[],
    order: readonly string[] | undefined,
    follower: boolean,
  ): PermissionScopeOption[] => {
    const rank = (key: string): number => {
      if (order?.includes(key)) return order.indexOf(key);
      // Undeclared, All records is the widest; a custom filter is only known to be narrower than it, so it follows
      // a declared order and otherwise comes right after All records.
      if (key === 'allRecords') return -2;
      if (key === 'customFilter') return order ? order.length : -1;
      return (order?.length ?? 0) + 1 + keys.indexOf(key);
    };
    return [
      ...[...keys]
        .filter((key) => !(follower && key === 'customFilter'))
        .sort((a, b) => rank(a) - rank(b))
        .map((key) => ({ value: key, label: recordAccessTitle(key) })),
      { value: NO_SCOPE, label: t('settings.noRecordScope') },
    ];
  };

  /** For each record access key, the keys provably inside it, so followers are offered only real subsets. */
  const narrowerScopes = (
    keys: readonly string[],
    subsets: Readonly<Record<string, readonly string[]>> | undefined,
  ): Record<string, readonly string[]> => {
    const all = [...keys, NO_SCOPE];
    return Object.fromEntries(
      all.map((key) => [
        key,
        all.filter(
          (inner) =>
            inner !== key &&
            (key === 'allRecords' ||
              inner === NO_SCOPE ||
              (subsets?.[key]?.includes(inner) ?? false)),
        ),
      ]),
    );
  };

  const viewNameOf = (
    entry: PermissionWorkspaceSelection['business'][number],
    resource: CatalogResource,
  ): string | undefined => {
    const selected = resource.actions;
    return (
      entry.view ??
      selected.find((action) => action.name === 'view')?.name ??
      selected.find((action) => action.name === 'read')?.name
    );
  };

  /** Each business object's View by the collection it reads, so a scope on that collection anywhere follows it. */
  const viewsByCollection = new Map<string, string>();
  for (const entry of selection.business) {
    const resource = catalog.get(resourceKey(entry));
    const viewName = resource ? viewNameOf(entry, resource) : undefined;
    const collection = viewName
      ? resource?.dataScopes?.[viewName]?.[0]?.collection
      : undefined;
    if (
      resource &&
      viewName &&
      collection &&
      !viewsByCollection.has(collection)
    )
      viewsByCollection.set(collection, permissionRowId(resource, viewName));
  }

  /**
   * One business object: View first. Every other scope on View's collection follows View, and a scope on another
   * object's records follows that object's View, so each object's data scope is set in one place.
   */
  const businessObject = (
    entry: PermissionWorkspaceSelection['business'][number],
    resource: CatalogResource,
  ): PermissionObject | undefined => {
    // The server decides which actions there are; a deprecated selection only adds descriptions, risks and scopes.
    const selected = resource.actions;
    if (!selected.length) return undefined;
    const viewName = viewNameOf(entry, resource);
    const viewId = viewName ? permissionRowId(resource, viewName) : undefined;
    const viewCollection = viewName
      ? resource.dataScopes?.[viewName]?.[0]?.collection
      : undefined;
    const ordered = [
      ...selected.filter((action) => action.name === viewName),
      ...selected.filter((action) => action.name !== viewName),
    ];
    const actions: PermissionAction[] = [];
    for (const action of ordered) {
      const id = permissionRowId(resource, action.name);
      const isView = action.name === viewName;
      const declared = resource.dataScopes?.[action.name] ?? [];
      const scopes = declared.filter((scope) =>
        permissionScopeVisible(resource, action.name, scope.key, selection),
      );
      // The View this scope follows: this object's, or the one of the object whose records it reads.
      const follows = (collection: string): string | undefined => {
        if (collection === viewCollection) return isView ? undefined : viewId;
        const other = viewsByCollection.get(collection);
        return other && other !== id ? other : undefined;
      };
      const slots: PermissionScopeSlot[] = scopes.map((scope) => {
        const leader = follows(scope.collection);
        return {
          id: scope.key,
          ...(scope.wideDefault
            ? { warning: t('settings.wideRoleDefault') }
            : {}),
          ...(scopes.length > 1
            ? {
                label: text(
                  permissionScopeTitle(
                    resource,
                    scope,
                    selection,
                    action.name,
                    registeredTitles,
                  ),
                ),
              }
            : {}),
          options: scopeOptions(
            scope.recordAccess,
            entry.scopeOrder,
            leader !== undefined,
          ),
          ...(leader !== undefined && leader === viewId
            ? { followsView: true }
            : {
                // Another object's View is followed only while it is on; otherwise this default applies.
                ...(leader ? { followsView: leader } : {}),
                defaultValue: scope.defaultValue
                  ? scope.defaultValue
                  : NO_SCOPE,
              }),
          ...(isView
            ? {
                narrower: narrowerScopes(
                  scope.recordAccess,
                  entry.scopeSubsets,
                ),
              }
            : {}),
        };
      });
      const description =
        entry.actionDescriptions?.[action.name] ?? action.description;
      const risk = entry.risks?.[action.name] ?? action.risk;
      const warning = ACTION_WARNINGS[resourceKey(resource)]?.[action.name];
      actions.push({
        id,
        label: text(action.title),
        ...actionDescription(description, risk),
        ...(warning ? { warning: t(warning) } : {}),
        ...(isView ? { view: true } : {}),
        ...(!BASIC_ACTIONS.has(action.name) ? { business: true } : {}),
        ...(slots.length ? { scopes: slots } : {}),
        ...(entry.requires?.[action.name]
          ? {
              requires: entry.requires[action.name].map((name) =>
                permissionRowId(resource, name),
              ),
            }
          : {}),
        ...(risk ? { risk } : {}),
        ...(action.humanOnly ? { humanOnly: text(action.humanOnly) } : {}),
      });
      bindings.set(id, {
        resource: { type: resource.type, id: resource.id },
        action: action.name,
        view: isView,
        scopes: declared.map((scope) => ({
          key: scope.key,
          collection: scope.collection,
          fields: scope.fields,
          visible: permissionScopeVisible(
            resource,
            action.name,
            scope.key,
            selection,
          ),
          follows: follows(scope.collection),
          defaultValue: scope.defaultValue ?? '',
        })),
      });
    }
    const key = resourceKey(resource);
    const group = entry.group ?? subsectionTitles.get(key);
    return {
      id: key,
      label: text(resource.title),
      code: key,
      ...(group ? { group: text(group) } : {}),
      actions,
    };
  };

  const objects: PermissionObject[] = [];
  const objectIds = new Set<string>();
  for (const entry of selection.business) {
    const resource = catalog.get(resourceKey(entry));
    if (!resource || objectIds.has(resourceKey(entry))) continue;
    const object = businessObject(entry, resource);
    if (!object) continue;
    objects.push(object);
    objectIds.add(object.id);
  }
  // Every business registered under Business is listed, as the server declares it: the application keeps no list of
  // the plugins' actions. A deprecated `workspace` selection still decides the businesses it names, even when its
  // entry shows no action, which is how it hides one.
  const selected = new Set(selection.business.map(resourceKey));
  for (const section of source.sections)
    if (section.name === BUSINESS_SECTION)
      for (const sub of section.subsections)
        for (const resource of sub.resources) {
          const key = resourceKey(resource);
          if (
            !catalog.has(key) ||
            selected.has(key) ||
            objectIds.has(key) ||
            !resource.actions.length
          )
            continue;
          const object = businessObject(catalogEntry(resource), resource);
          if (!object) continue;
          objects.push(object);
          objectIds.add(key);
        }

  /**
   * A settings resource as an object of its own, with the real actions the server registers for it. Settings objects
   * are set only in the System settings tab, never among the business objects.
   */
  const settingsObjects: PermissionObject[] = [];
  const settingsObject = (resource: {
    type: string;
    id: string;
    action?: string;
  }): PermissionObject | undefined => {
    const key = resourceKey(resource);
    const existing = settingsObjects.find((object) => object.id === key);
    if (existing) return existing;
    const catalogResource = catalog.get(key);
    // A child route (for example Create) must not turn its own action into
    // the directory's View. Keep the server's requirements and record scopes.
    if (
      catalogResource?.surface === 'settings' &&
      resource.type === 'resource'
    ) {
      const object = businessObject(
        catalogEntry(catalogResource),
        catalogResource,
      );
      if (!object) return undefined;
      const notice = ESCALATION_NOTICES[key];
      const titled = SETTINGS_TITLES[key]
        ? { ...object, label: t(SETTINGS_TITLES[key]) }
        : object;
      const settings = notice ? { ...titled, notice: t(notice) } : titled;
      settingsObjects.push(settings);
      return settings;
    }
    const available: CatalogResource['actions'] =
      catalogResource?.actions ?? [];
    if (!available.length) return undefined;
    const viewName =
      resource.action &&
      (available.some((action) => action.name === resource.action)
        ? resource.action
        : available[0]?.name);
    const actions: PermissionAction[] = [];
    for (const action of [
      ...available.filter((item) => item.name === viewName),
      ...available.filter((item) => item.name !== viewName),
    ]) {
      const id = permissionRowId(resource, action.name);
      const isView = action.name === viewName;
      const risk = action.risk;
      actions.push({
        id,
        label: text(action.title),
        ...actionDescription(action.description, risk),
        ...(isView ? { view: true } : {}),
        ...(risk ? { risk } : {}),
        ...(action.humanOnly ? { humanOnly: text(action.humanOnly) } : {}),
      });
      bindings.set(id, {
        resource: { type: resource.type, id: resource.id },
        action: action.name,
        view: isView,
        scopes: (catalogResource?.dataScopes?.[action.name] ?? []).map(
          (scope) => ({
            key: scope.key,
            collection: scope.collection,
            fields: scope.fields,
            visible: false,
            defaultValue: scope.defaultValue ?? '',
          }),
        ),
      });
    }
    const object: PermissionObject = {
      id: key,
      label: text(catalogResource?.title ?? resource.id),
      code: key,
      actions,
      ...(ESCALATION_NOTICES[key]
        ? { notice: t(ESCALATION_NOTICES[key]) }
        : {}),
    };
    settingsObjects.push(object);
    return object;
  };

  /** A settings page guarded by a page grant: one action that opens it, stored as that page's access. */
  const pageObject = (page: string, label: string): PermissionObject => {
    const id = permissionRowId({ type: 'page', id: page }, 'access');
    bindings.set(id, {
      resource: { type: 'page', id: page },
      action: 'access',
      view: true,
      scopes: [],
    });
    return {
      id: `page:${page}`,
      label,
      code: `page:${page}`,
      actions: [{ id, label: t('settings.openPage'), view: true }],
    };
  };

  const pageTitles = new Map<string, LocalizedText>();
  const collectTitles = (items: readonly AppClientRegisteredRoute[]): void => {
    for (const route of items) {
      for (const { resource } of routeChecks(route)) {
        const title = pagePermissionTitle(route, titles);
        if (resource.type === 'page' && title && !pageTitles.has(resource.id))
          pageTitles.set(resource.id, title);
      }
      collectTitles(route.children ?? []);
    }
  };
  collectTitles(routes);

  /** Listed objects whose composite declares `usedOn` with this page id. */
  const usedOnPage = (page: string): string[] =>
    [...objectIds].filter((key) => {
      const resource = catalog.get(key);
      return (
        resource?.usedOn?.includes(page) ||
        resource?.pageLinks?.some(
          (link) => (typeof link === 'string' ? link : link.page) === page,
        )
      );
    });

  const businessIds = (ids: readonly string[] | undefined): string[] =>
    (ids ?? []).flatMap((id) => {
      const entry = selection.business.find((item) => item.id === id);
      const key = entry ? resourceKey(entry) : undefined;
      return key && objectIds.has(key) ? [key] : [];
    });

  /** Use each page's explicit mapping, or infer its primary object once per page grant. */
  const usesOf = (
    routes: readonly AppClientRegisteredRoute[],
    pages: readonly string[],
  ): PermissionMenuUses | undefined => {
    const primary = new Set<string>();
    const related = new Set<string>();
    const remainingPages = new Set(pages);
    for (const route of routes) {
      const inferred = routeChecks(route).flatMap(({ resource }) =>
        resource.type === 'page' && remainingPages.delete(resource.id)
          ? [resource.id]
          : [],
      );
      const declared =
        selection.pages && Object.hasOwn(selection.pages, route.name)
          ? selection.pages[route.name]
          : undefined;
      businessIds(declared ? declared.primary : inferred).forEach((id) =>
        primary.add(id),
      );
      // Objects the server declares as used on this page, unless the application maps the page itself.
      if (!declared)
        inferred.flatMap(usedOnPage).forEach((id) => primary.add(id));
      businessIds(declared?.related).forEach((id) => related.add(id));
    }
    for (const id of primary) related.delete(id);
    if (!primary.size && !related.size) return undefined;
    return {
      ...(primary.size ? { primary: [...primary] } : {}),
      ...(related.size ? { related: [...related] } : {}),
    };
  };

  const menuFor = (
    route: AppClientRegisteredRoute,
  ): PermissionMenuNode | undefined => {
    const id = `menu:${route.packageName}:${route.name}`;
    const label = text(
      navigationTitle(route, titles) ??
        t('settings.unnamedPage', { path: route.path }),
    );
    if (route.authz === 'skip') return { id, label, public: true };
    if (typeof route.authz !== 'object') return undefined;
    const resources = routeResources(route, true);
    // A child with a distinct page grant and no menu entry belongs in Pages outside navigation.
    const pages = routeChecks(route)
      .map((check) => check.resource)
      .filter((resource) => resource.type === 'page')
      .map((resource) => resource.id)
      .filter((page) => !seenPages.has(page));
    const uses = usesOf(menuRoutes(route), pages);
    if (pages.length) {
      pages.forEach((page) => seenPages.add(page));
      menuPages.set(id, pages);
      return { id, label, code: pages.join(' · '), ...(uses ? { uses } : {}) };
    }
    // A page guarded by a business action opens with that object's View.
    const guard = resources[0];
    const object = guard
      ? objects.find((item) => item.id === resourceKey(guard))
      : undefined;
    const view = object?.actions.find((action) => action.view);
    return view
      ? { id, label, opensWith: view.id, ...(uses ? { uses } : {}) }
      : undefined;
  };

  // Preserve the sidebar hierarchy for business pages.
  const menus: PermissionMenuNode[] = [];
  const branch = (
    items: readonly PermissionNavigationItem[],
  ): PermissionMenuNode[] =>
    items.flatMap((item) => {
      const nodes: PermissionMenuNode[] = [];
      if (item.route.componentLoader) {
        const menu = menuFor(item.route);
        if (menu) nodes.push(menu);
        nodes.push(...branch(item.children));
        return nodes;
      }
      const children = branch(item.children);
      return children.length
        ? [
            {
              id: `group:${item.route.packageName}:${item.route.name}`,
              label: text(
                navigationTitle(item.route, titles) ?? item.route.name,
              ),
              children,
            },
          ]
        : [];
    });
  const businessNavigation = pageCatalog.navigation.filter(
    (item) =>
      !routeChecks(item.route).some(({ resource }) =>
        configuration.has(JSON.stringify([resource.type, resource.id])),
      ),
  );
  // Pages in the sidebar, as it shows them, under Menu pages; the pages no menu reaches follow under Other pages.
  const navigation = businessNavigation.flatMap((item) => branch([item]));
  if (navigation.length)
    menus.push({
      id: 'group:menu-pages',
      label: t('settings.menuPages'),
      children: navigation,
    });

  // System settings: one page per settings module, in the order of the settings menu, in their own tab. A page inside a
  // submenu names the submenus above it. A settings page has no menu checkbox: it shows in the sidebar while the action
  // that opens it is on.
  const settings: PermissionSettingsPage[] = [];
  const settingsByPage = new Map<string, CatalogResource[]>();
  /** Resources a page lists only for reference: they work without the page. */
  const unlinkedByPage = new Map<string, Set<string>>();
  for (const resource of catalog.values()) {
    if (resource.type !== 'resource' || resource.surface !== 'settings')
      continue;
    for (const link of resource.pageLinks ?? []) {
      const page = typeof link === 'string' ? link : link.page;
      const linked = settingsByPage.get(page) ?? [];
      linked.push(resource);
      settingsByPage.set(page, linked);
      if (typeof link !== 'string' && link.linkPage === false) {
        const unlinked = unlinkedByPage.get(page) ?? new Set<string>();
        unlinked.add(resourceKey(resource));
        unlinkedByPage.set(page, unlinked);
      }
    }
  }
  // A submenu title, such as AI, as the settings menu shows it.
  const menuTitle = ({ title, namespace }: PermissionMenuTitle): string =>
    typeof title === 'string'
      ? text({
          key: title,
          defaultValue: title,
          ...(namespace ? { ns: namespace } : {}),
        })
      : resolveMenuTitle(title, (key) => key, words.language ?? 'en-US');
  for (const entry of settingsMenuEntries(pageCatalog)) {
    const module = entry.route;
    const parents = (entry.parents ?? []).map(menuTitle);
    const moduleLabel = text(navigationTitle(module, titles) ?? module.name);
    // A module with pages of its own, such as Roles and Data rules under Roles & permissions, is one card per page,
    // so granting one page's actions never asks to open another. Pages with the same title share a card.
    const tabs = (module.children ?? []).filter(
      (child) => child.navigation && child.componentLoader,
    );
    const units = new Map<string, AppClientRegisteredRoute[]>();
    if (tabs.length > 1)
      for (const tab of tabs) {
        const title = text(navigationTitle(tab, titles) ?? tab.name);
        units.set(title, [...(units.get(title) ?? []), tab]);
      }
    else units.set(moduleLabel, [module]);
    for (const [label, routes] of units) {
      const [first] = routes as [AppClientRegisteredRoute];
      const resources = routes.flatMap((route) => routeResources(route, false));
      const pages = resources
        .filter((resource) => resource.type === 'page')
        .map((resource) => resource.id)
        .filter((page, index, all) => all.indexOf(page) === index)
        .filter((page) => !seenPages.has(page));
      pages.forEach((page) => seenPages.add(page));
      const pageObjects = pages.map((page, index) =>
        pageObject(
          page,
          index === 0 ? label : text(pageTitles.get(page) ?? page),
        ),
      );
      const linked = pages.flatMap((page) => settingsByPage.get(page) ?? []);
      const used = [...resources, ...linked]
        .filter(
          (resource) =>
            resource.type !== 'page' &&
            // Set under Business operations already, so listing it here would show one grant twice.
            !(
              objectIds.has(resourceKey(resource)) &&
              catalog.get(resourceKey(resource))?.surface !== 'settings'
            ),
        )
        .flatMap((resource) => {
          const object = settingsObject(resource);
          return object ? [object] : [];
        });
      const objectsUsed = [...pageObjects, ...used].filter(
        (object, index, all) =>
          all.findIndex((item) => item.id === object.id) === index,
      );
      if (!objectsUsed.length) continue;
      const unlinked = pages.flatMap((page) => [
        ...(unlinkedByPage.get(page) ?? []),
      ]);
      // The actions opening this page turns on, as each declares with `defaultFor`.
      const defaults = objectsUsed.flatMap((object) =>
        object.actions.flatMap((action) => {
          const binding = bindings.get(action.id);
          const declared = binding
            ? catalog
                .get(resourceKey(binding.resource))
                ?.actions.find((item) => item.name === binding.action)
                ?.defaultFor
            : undefined;
          return declared?.some((page) => pages.includes(page))
            ? [action.id]
            : [];
        }),
      );
      settings.push({
        id:
          units.size > 1
            ? `admin:${first.packageName}:${first.name}`
            : `admin:${module.packageName}:${module.name}`,
        label,
        // A tab of a module sits under the module, as a page of a submenu sits under the submenu.
        ...(units.size > 1
          ? { parentPath: [...parents, moduleLabel] }
          : parents.length
            ? { parentPath: parents }
            : {}),
        code: first.path,
        objects: objectsUsed,
        ...(unlinked.length ? { unlinked } : {}),
        ...(defaults.length ? { defaults } : {}),
      });
    }
  }
  // Group settings pages that share a multi-page parent menu or module so their header is shown once instead of
  // repeating on every row; single-page parents stay ungrouped.
  const parentCounts = new Map<string, number>();
  for (const page of settings) {
    const top = page.parentPath?.[0];
    if (top) parentCounts.set(top, (parentCounts.get(top) ?? 0) + 1);
  }
  for (let index = 0; index < settings.length; index += 1) {
    const page = settings[index];
    const top = page?.parentPath?.[0];
    if (page && top && (parentCounts.get(top) ?? 0) > 1)
      settings[index] = { ...page, group: top };
  }
  // Settings capabilities no settings page uses, such as an index rebuild run from elsewhere: listed last, with their
  // actions only, so every settings permission can be set and is counted.
  const onSettingsPages = new Set(
    settings.flatMap((page) => page.objects.map((object) => object.id)),
  );
  for (const resource of catalog.values()) {
    const settingsResource =
      resource.type === 'settings' ||
      (resource.type === 'resource' && resource.surface === 'settings');
    if (!settingsResource || onSettingsPages.has(resourceKey(resource)))
      continue;
    const object = settingsObject({ type: resource.type, id: resource.id });
    if (!object) continue;
    settings.push({
      id: `standalone:${resourceKey(resource)}`,
      label: object.label,
      objects: [object],
      standalone: true,
    });
  }

  // Pages no menu reaches, such as overlays with a grant of their own.
  const outside: PermissionMenuNode[] = [];
  const visitOutside = (items: readonly AppClientRegisteredRoute[]): void => {
    for (const route of items) {
      for (const { resource } of routeChecks(route)) {
        const page = resource.id;
        if (
          resource.type !== 'page' ||
          seenPages.has(page) ||
          configuration.has(JSON.stringify(['page', page]))
        )
          continue;
        const id = `page:${page}`;
        seenPages.add(page);
        menuPages.set(id, [page]);
        const uses = usesOf([route], [page]);
        outside.push({
          id,
          code: page,
          label: text(
            pageTitles.get(page) ??
              t('settings.unnamedPage', { path: route.path }),
          ),
          description: route.path,
          ...(uses ? { uses } : {}),
        });
      }
      visitOutside(route.children ?? []);
    }
  };
  visitOutside(routes);
  if (outside.length)
    menus.push({
      id: 'group:outside-navigation',
      label: t('settings.otherPages'),
      children: outside,
    });

  // Where each object is used, by the pages that list it, and which pages turn its actions on.
  const leaves = (nodes: readonly PermissionMenuNode[]): PermissionMenuNode[] =>
    nodes.flatMap((node) => (node.children ? leaves(node.children) : [node]));
  const pageMenus = leaves(menus);
  const placed = objects.map((object): PermissionObject => {
    const usedOn = pageMenus
      .filter(
        (menu) =>
          menu.uses?.primary?.includes(object.id) ||
          menu.uses?.related?.includes(object.id),
      )
      .map((menu) => menu.label);
    return { ...object, usedOn };
  });
  // Objects used on pages come first; the rest, which serve integrations, automations and scheduled tasks, follow.
  const ordered = [
    ...placed.filter((object) => object.usedOn?.length),
    ...placed.filter((object) => !object.usedOn?.length),
  ];
  const menuDefaults: Record<string, string[]> = {};
  for (const [menu, pages] of menuPages)
    for (const [id, binding] of bindings) {
      const action = catalog
        .get(resourceKey(binding.resource))
        ?.actions.find((item) => item.name === binding.action);
      if (
        action?.defaultFor?.some((page) => pages.includes(page)) &&
        ordered.some((object) => object.actions.some((item) => item.id === id))
      )
        (menuDefaults[menu] ??= []).push(id);
    }
  return {
    menus,
    objects: ordered,
    settings,
    bindings,
    menuPages,
    menuDefaults,
  };
}
