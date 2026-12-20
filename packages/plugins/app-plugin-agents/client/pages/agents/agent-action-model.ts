import type {
  PermissionAction,
  PermissionObject,
  PermissionSettingsPage,
  PermissionValue,
} from '@nocobase/app-plugin-authorization/client/permission-editor';
import type {
  PermissionSettingsMenuSlot,
  SettingsMenuResource,
} from '@nocobase/app-plugin-authorization/client/settings';

import type { AgentActionOption } from '../../../shared/agents.js';
import type { I18nText } from '../../../shared/i18n.js';

export type AgentActionTemplateId = 'businessReadOnly' | 'opsReadOnly';

export interface PortalSurfaceGroup {
  readonly surface: string;
  readonly objects: readonly PermissionObject[];
}

export interface AgentPermissionModel {
  readonly objects: readonly PermissionObject[];
  readonly settings: readonly PermissionSettingsPage[];
  readonly portals: readonly PortalSurfaceGroup[];
  readonly grantableKeys: ReadonlySet<string>;
}

type TranslateText = (text: I18nText | undefined, fallback: string) => string;

function surfaceOf(option: AgentActionOption): 'app' | 'settings' | 'portal' {
  const surface = option.surface ?? 'app';
  if (surface === 'app') return 'app';
  if (surface === 'settings') return 'settings';
  return 'portal';
}

function isReadActionKey(key: string): boolean {
  const verb = key.slice(key.lastIndexOf('/') + 1);
  return verb === 'view' || verb === 'read' || verb.startsWith('read-');
}

function toPermissionAction(
  item: AgentActionOption,
  translate: TranslateText,
  defaultHumanOnlyReason: string,
): PermissionAction {
  const fallbackName = item.key.split('/').pop() || item.key;
  const label = translate(item.title, item.title?.key || fallbackName);
  const description = item.description
    ? translate(item.description, item.description.key)
    : undefined;
  if (item.grantable === false) {
    const reason = item.reason
      ? translate(item.reason, item.reason.key || defaultHumanOnlyReason)
      : defaultHumanOnlyReason;
    return {
      id: item.key,
      label,
      ...(description ? { description } : {}),
      managed: true,
      humanOnly: reason,
    };
  }
  return {
    id: item.key,
    label,
    ...(description ? { description } : {}),
    ...(isReadActionKey(item.key) ? { view: true } : {}),
    // Agent action options carry no action-to-action dependency metadata; each action is checked independently.
    requires: [],
    ...(item.risk ? { risk: item.risk } : {}),
  };
}

function partitionConfigurable<T>(
  items: readonly T[],
  configurable: (item: T) => boolean,
): T[] {
  const active: T[] = [];
  const locked: T[] = [];
  for (const item of items) {
    if (configurable(item)) active.push(item);
    else locked.push(item);
  }
  return [...active, ...locked];
}

function groupIntoObjects(
  items: readonly AgentActionOption[],
  translate: TranslateText,
  defaultHumanOnlyReason: string,
): PermissionObject[] {
  const groups = new Map<
    string,
    { label: string; actions: PermissionAction[] }
  >();
  for (const item of items) {
    const groupLabel = translate(
      item.groupTitle,
      item.groupTitle?.key || item.group,
    );
    const existing = groups.get(item.group) ?? {
      label: groupLabel,
      actions: [],
    };
    existing.actions.push(
      toPermissionAction(item, translate, defaultHumanOnlyReason),
    );
    groups.set(item.group, existing);
  }
  return partitionConfigurable(
    [...groups.entries()].map(([id, group]) => ({
      id,
      label: group.label,
      actions: group.actions,
    })),
    (object) => object.actions.some((action) => !action.managed),
  );
}

/**
 * The System settings rows: one per row of the role editor's list (`menu`) that sets any of these groups, in its order
 * and under its parents, so the agent's list reads like the settings menu. Groups no row sets, or all of them while the
 * menu is unknown, follow one per row, those with anything to set first.
 */
function arrangeSettings(
  objects: readonly PermissionObject[],
  menu: readonly PermissionSettingsMenuSlot[] | undefined,
): PermissionSettingsPage[] {
  const placed = new Set<string>();
  const pages: PermissionSettingsPage[] = [];
  for (const slot of menu ?? []) {
    const resources = new Set(slot.resources);
    const used = objects.filter(
      (object) => resources.has(object.id) && !placed.has(object.id),
    );
    if (!used.length) continue;
    used.forEach((object) => placed.add(object.id));
    pages.push({
      id: `menu:${slot.id}`,
      label: slot.label,
      ...(slot.parentPath ? { parentPath: slot.parentPath } : {}),
      objects: used,
    });
  }
  return [
    ...pages,
    ...partitionConfigurable(
      objects.filter((object) => !placed.has(object.id)),
      (object) => object.actions.some((action) => !action.managed),
    ).map((object) => ({
      id: object.id,
      label: object.label,
      objects: [object],
    })),
  ];
}

/** The settings resources the catalog lists, with their actions and the pages that use them, to place in the menu. */
export function settingsMenuResources(
  options: readonly AgentActionOption[],
): SettingsMenuResource[] {
  const resources = new Map<string, { actions: string[]; pages: string[] }>();
  for (const item of options) {
    if (surfaceOf(item) !== 'settings') continue;
    const resource = resources.get(item.group) ?? { actions: [], pages: [] };
    resource.actions.push(item.key.slice(item.key.lastIndexOf('/') + 1));
    for (const page of item.pages ?? [])
      if (!resource.pages.includes(page)) resource.pages.push(page);
    resources.set(item.group, resource);
  }
  return [...resources].map(([id, { actions, pages }]) => ({
    id,
    actions,
    ...(pages.length ? { pages } : {}),
  }));
}

/** Projects the plugin's `AgentActionOption[]` catalog into the shape `PermissionEditor` expects. */
export function buildAgentPermissionModel(
  options: readonly AgentActionOption[],
  translate: TranslateText,
  defaultHumanOnlyReason = '',
  /** The role editor's System settings rows (`useSettingsMenuSlots`), to list settings in the settings menu's order. */
  menu?: readonly PermissionSettingsMenuSlot[],
): AgentPermissionModel {
  const appItems: AgentActionOption[] = [];
  const settingsItems: AgentActionOption[] = [];
  const portalMap = new Map<string, AgentActionOption[]>();
  const grantableKeys = new Set<string>();

  for (const item of options) {
    if (item.grantable !== false) grantableKeys.add(item.key);
    const kind = surfaceOf(item);
    if (kind === 'app') {
      appItems.push(item);
    } else if (kind === 'settings') {
      settingsItems.push(item);
    } else {
      const surface = item.surface ?? 'portal';
      const list = portalMap.get(surface) ?? [];
      list.push(item);
      portalMap.set(surface, list);
    }
  }

  const objects = groupIntoObjects(appItems, translate, defaultHumanOnlyReason);
  const settingsObjects = groupIntoObjects(
    settingsItems,
    translate,
    defaultHumanOnlyReason,
  );
  const settings = arrangeSettings(settingsObjects, menu);
  const portals: PortalSurfaceGroup[] = [...portalMap.entries()].map(
    ([surface, items]) => ({
      surface,
      objects: groupIntoObjects(items, translate, defaultHumanOnlyReason),
    }),
  );

  return {
    objects,
    settings,
    portals,
    grantableKeys,
  };
}

export function permissionValueFromActions(
  actions: readonly string[],
): PermissionValue {
  return {
    menus: [],
    grants: Object.fromEntries(actions.map((key) => [key, {}])),
  };
}

export function actionsFromPermissionValue(
  value: PermissionValue,
  preserved: readonly string[] = [],
): string[] {
  const next = new Set<string>(preserved);
  for (const key of Object.keys(value.grants)) next.add(key);
  return [...next];
}

/** Applies a quick template to the agent's custom action selection. */
export function applyAgentActionTemplate(
  template: AgentActionTemplateId,
  options: readonly AgentActionOption[],
  current: readonly string[],
): string[] {
  const grantable = options.filter((item) => item.grantable !== false);
  if (template === 'businessReadOnly') {
    return grantable
      .filter(
        (item) =>
          surfaceOf(item) !== 'settings' &&
          !item.risk &&
          isReadActionKey(item.key),
      )
      .map((item) => item.key);
  }
  // opsReadOnly: keep non-settings selections and replace settings with non-risky read/view checks.
  const selected = new Set(current);
  return grantable
    .filter((item) =>
      surfaceOf(item) === 'settings'
        ? !item.risk && isReadActionKey(item.key)
        : selected.has(item.key),
    )
    .map((item) => item.key);
}
