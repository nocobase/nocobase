import type {
  PermissionAction,
  PermissionObject,
  PermissionSettingsPage,
  PermissionValue,
} from '@nocobase/app-plugin-authorization/client/permission-editor';
import type { KeyHiddenObject } from '@nocobase/app-plugin-authorization/client/settings';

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
  readonly hidden: readonly KeyHiddenObject[];
  readonly hiddenCount: number;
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
): PermissionAction {
  const fallbackName = item.key.split('/').pop() || item.key;
  const label = translate(item.title, item.title?.key || fallbackName);
  const description = item.description
    ? translate(item.description, item.description.key)
    : undefined;
  return {
    id: item.key,
    label,
    ...(description ? { description } : {}),
    ...(isReadActionKey(item.key) ? { view: true } : {}),
    ...(item.risk ? { risk: item.risk } : {}),
  };
}

function groupIntoObjects(
  items: readonly AgentActionOption[],
  translate: TranslateText,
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
    existing.actions.push(toPermissionAction(item, translate));
    groups.set(item.group, existing);
  }
  return [...groups.entries()].map(([id, group]) => ({
    id,
    label: group.label,
    actions: group.actions,
  }));
}

/** Projects the plugin's `AgentActionOption[]` catalog into the shape `PermissionEditor` expects. */
export function buildAgentPermissionModel(
  options: readonly AgentActionOption[],
  translate: TranslateText,
): AgentPermissionModel {
  const appItems: AgentActionOption[] = [];
  const settingsItems: AgentActionOption[] = [];
  const portalMap = new Map<string, AgentActionOption[]>();
  const hiddenGroups = new Map<string, string[]>();
  const grantableKeys = new Set<string>();
  let hiddenCount = 0;

  for (const item of options) {
    if (item.grantable === false) {
      hiddenCount += 1;
      const groupLabel = translate(
        item.groupTitle,
        item.groupTitle?.key || item.group,
      );
      const fallbackName = item.key.split('/').pop() || item.key;
      const actionLabel = translate(
        item.title,
        item.title?.key || fallbackName,
      );
      hiddenGroups.set(groupLabel, [
        ...(hiddenGroups.get(groupLabel) ?? []),
        actionLabel,
      ]);
      continue;
    }
    grantableKeys.add(item.key);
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

  const objects = groupIntoObjects(appItems, translate);
  const settingsObjects = groupIntoObjects(settingsItems, translate);
  const settings: PermissionSettingsPage[] = settingsObjects.map((object) => ({
    id: object.id,
    label: object.label,
    objects: [object],
  }));
  const portals: PortalSurfaceGroup[] = [...portalMap.entries()].map(
    ([surface, items]) => ({
      surface,
      objects: groupIntoObjects(items, translate),
    }),
  );
  const hidden: KeyHiddenObject[] = [...hiddenGroups.entries()].map(
    ([label, actions]) => ({ label, actions }),
  );

  return {
    objects,
    settings,
    portals,
    hidden,
    hiddenCount,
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
