import type { ComponentType, ReactNode } from 'react';

import type {
  AuthorizationRequirement,
  LocalizedText,
  PermissionGrant,
  PermissionSet,
} from '../authorization-client.js';
import {
  defaultPermissionPageCatalog,
  type PermissionPageCatalogSource,
} from './page-catalog.js';
import type { PagePermissionTitles } from './page-permissions.js';
import type { PermissionWorkspaceSelection } from './workspace-selection.js';

interface RegisteredTab {
  /** Stable within its registry: it names the tab in the page address. */
  readonly key: string;
  readonly title: LocalizedText;
  /** Lower first; tabs of the same order keep registration order. Defaults to 0. */
  readonly order?: number;
}

/**
 * A top tab of the Roles and permissions page. Each one is a System settings page of its own, which its package
 * registers with `defineSystemSettingsRoutes` under the `permissionManagement` module and renders inside
 * `AuthorizationPage`, so a link, Back and a reload keep the tab.
 */
export interface AuthorizationPageTab extends RegisteredTab {
  /** The page's path under the System settings, such as `/roles`. */
  readonly path: string;
  /** What the person needs to see the tab: the page's own `authz`. */
  readonly authz: AuthorizationRequirement;
}

/** What a permission tab edits: a role's permissions, or what an API key may do. */
export type AuthorizationTabTarget = 'role' | 'apiKey';

/** A tab rendered inside another page, loaded only while it is open. */
export interface AuthorizationContentTab<TProps> extends RegisteredTab {
  /** What the person needs to see the tab. Without one the tab shows wherever its page does. */
  readonly authz?: AuthorizationRequirement;
  /**
   * Role tabs only: what the tab shows for, roles unless it says otherwise. A tab for `apiKey` too shows in the
   * permission table of a key, and declares `resourceTypes`.
   */
  readonly targets?: readonly AuthorizationTabTarget[];
  /**
   * Role tabs only: the resource types whose grants the tab edits. It receives them as `value` and gives back their
   * new grants through `onChange`; a role saves them with the rest of its draft, a key holds them like any other.
   */
  readonly resourceTypes?: readonly string[];
  /** Restrict ownership within the declared types when several editors share a resource type. */
  readonly ownsResource?: (resource: PermissionGrant['resource']) => boolean;
  /**
   * The tab's own icon, such as a grid for Multi-portal and a plug for Multi-app, so extension tabs are told apart.
   * Without one the tab shows a generic blocks icon.
   */
  readonly icon?: ComponentType<{
    readonly className?: string;
    'aria-hidden'?: boolean;
  }>;
  /**
   * The authorization surfaces whose resources the tab owns, such as `['portal:*']`: a trailing `*` matches a prefix.
   * Resources of these surfaces are left to the tab and never listed under Business operations or System settings.
   */
  readonly surfaces?: readonly string[];
  readonly component: () => Promise<{
    readonly default: ComponentType<TProps>;
  }>;
}

/** Ordered tabs by key; adding a key twice is a mistake that names itself. */
export class AuthorizationTabRegistry<TTab extends RegisteredTab> {
  private readonly tabs = new Map<string, TTab>();
  private readonly listeners = new Set<() => void>();
  private snapshot: readonly TTab[] = [];

  public constructor(private readonly label: string) {}

  public add(tab: TTab): () => void {
    if (this.tabs.has(tab.key))
      throw new Error(`The ${this.label} tab "${tab.key}" is added twice.`);
    this.tabs.set(tab.key, tab);
    this.changed();
    return () => {
      if (this.tabs.get(tab.key) !== tab) return;
      this.tabs.delete(tab.key);
      this.changed();
    };
  }

  /** The tabs in display order; the same array until a tab is added or removed, for `useSyncExternalStore`. */
  public list = (): readonly TTab[] => this.snapshot;

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private changed(): void {
    // A stable sort keeps registration order among tabs of the same order.
    this.snapshot = Object.freeze(
      [...this.tabs.values()].sort(
        (left, right) => (left.order ?? 0) - (right.order ?? 0),
      ),
    );
    for (const listener of this.listeners) listener();
  }
}

/**
 * A kind of subject Permission check can check besides a member, such as an API key: the inspector's subject type it
 * stands for (`authz.inspector.identities`) and the picker that chooses one by id.
 */
export interface AuthorizationCheckSubject extends RegisteredTab {
  /** The inspector's subject type, such as `apiKey`. */
  readonly type: string;
  readonly picker: () => Promise<{
    readonly default: ComponentType<AuthorizationCheckSubjectPickerProps>;
  }>;
}

/** What a picker of a kind of subject receives: the chosen id, and a way to choose. */
export interface AuthorizationCheckSubjectPickerProps {
  readonly value: string;
  readonly onChange: (id: string | undefined) => void;
}

/** What a data rule tab receives; it renders one kind of rule, such as sharing rules. */
export type AuthorizationRuleTabProps = Record<string, never>;

/**
 * What a role tab receives. Every tab gets whether it may edit and, when it declares `resourceTypes`, their grants
 * (`value`) and a way to change them (`onChange`): for a role they join its draft and are saved with it; for an API key
 * they are part of what it may do, bounded by `ceiling`, what the person giving the key holds of those types.
 */
export interface AuthorizationRoleTabProps {
  readonly target: AuthorizationTabTarget;
  /** The role being edited; only for a role. */
  readonly permissionSet?: PermissionSet;
  /** Whether the person may change it. */
  readonly editable: boolean;
  /**
   * The role grants unrestricted access, such as the system administrator's: the tab is read-only and should show what
   * such a role reaches, which its stored grants do not list. Absent from hosts and targets that predate it.
   */
  readonly unrestricted?: boolean;
  /** The grants of the tab's `resourceTypes`. */
  readonly value: readonly PermissionGrant[];
  readonly onChange: (
    next: readonly PermissionGrant[],
    label?: (resource: PermissionGrant['resource']) => string,
  ) => void;
  /** For an API key, what the person giving it holds of the tab's types: the tab lists no more. Null for a role. */
  readonly ceiling: readonly PermissionGrant[] | null;
  /**
   * Grants of the tab's types that name something no longer declared, such as a removed portal page. Draw them struck
   * through (`LapsedGrantChip`) with a way to remove them through `onChange`. Absent from hosts that predate it.
   */
  readonly lapsed?: readonly PermissionGrant[];
  /**
   * Report what the tab shows, whenever it changes: the host counts `risky`, the high-risk actions it has on, with the
   * role's other high-risk changes before saving. Tabs show no count, so `enabled` and `total` are accepted and not
   * shown. Optional, so a tab written before it keeps working.
   */
  readonly onSummary?: (summary: AuthorizationRoleTabSummary) => void;
  /**
   * Report how many high-risk actions the tab has on; the host counts them with the role's other high-risk changes and
   * lists them before saving. Kept beside `onSummary` for tabs that report only their risk.
   */
  readonly onRisky?: (count: number) => void;
}

/** What a role tab reports to its host through `onSummary`. */
export interface AuthorizationRoleTabSummary {
  /** @deprecated Tabs show no count; accepted and not shown. */
  readonly enabled: number;
  /** @deprecated Tabs show no count; accepted and not shown. */
  readonly total?: number;
  /** High-risk actions the tab has on. */
  readonly risky?: number;
  /** A line under the tab title, such as how many portals are open. */
  readonly description?: ReactNode;
}

/** Whether a resource of `surface` belongs to a tab declaring `surfaces`; a trailing `*` matches a prefix. */
export function tabOwnsSurface(
  surfaces: readonly string[] | undefined,
  surface: string | undefined,
): boolean {
  if (!surfaces?.length || surface === undefined) return false;
  return surfaces.some((pattern) =>
    pattern.endsWith('*')
      ? surface.startsWith(pattern.slice(0, -1))
      : surface === pattern,
  );
}

export interface AuthorizationSettingsOptions {
  /** How the role editor lists the application's pages; the registered routes are read directly without one. */
  readonly pageCatalog?: PermissionPageCatalogSource;
  /**
   * @deprecated The role editor lists what the server registers (`authz.resources.define`) and needs no selection.
   * A selection given here still decides the businesses it names, until applications stop passing it.
   */
  readonly workspace?: PermissionWorkspaceSelection;
  /** Titles of application pages that declare no navigation or breadcrumb title, by route name. */
  readonly pageTitles?: PagePermissionTitles;
}

/**
 * The Roles and permissions page and its extension points. `pageTabs` are the page's top tabs, `ruleTabs` the kinds
 * of data rules, one per rule plugin, and `roleTabs` the tabs of a role's detail.
 */
export class AuthorizationSettings {
  public readonly pageTabs: AuthorizationTabRegistry<AuthorizationPageTab> =
    new AuthorizationTabRegistry('page');
  public readonly ruleTabs: AuthorizationTabRegistry<
    AuthorizationContentTab<AuthorizationRuleTabProps>
  > = new AuthorizationTabRegistry('data rule');
  public readonly roleTabs: AuthorizationTabRegistry<
    AuthorizationContentTab<AuthorizationRoleTabProps>
  > = new AuthorizationTabRegistry('role');
  /** Kinds of subject Permission check offers besides members, such as API keys. */
  public readonly checkSubjects: AuthorizationTabRegistry<AuthorizationCheckSubject> =
    new AuthorizationTabRegistry('permission check subject');
  public readonly pageCatalog: PermissionPageCatalogSource;
  public readonly workspace: PermissionWorkspaceSelection;
  public readonly pageTitles: PagePermissionTitles;

  public constructor(options: AuthorizationSettingsOptions = {}) {
    this.pageCatalog = options.pageCatalog ?? defaultPermissionPageCatalog;
    this.workspace = options.workspace ?? { business: [] };
    this.pageTitles = options.pageTitles ?? {};
  }
}
