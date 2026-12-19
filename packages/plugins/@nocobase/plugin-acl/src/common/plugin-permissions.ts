/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { ReactNode } from 'react';
import { menuTabs, settingAliases, settingName, sharedMenuTabs } from './settings-snippets';

export interface Setting {
  key: string;
  title?: ReactNode;
  aclSnippet?: string | null;
  aclSnippetAliases?: readonly string[];
  isTopLevel?: boolean;
  showTabs?: boolean;
  hidden?: boolean;
  children?: readonly Setting[];
}

export interface PermissionRow {
  key: string;
  title?: ReactNode;
  checked: boolean;
  disabled: boolean;
  indeterminate: boolean;
  children?: PermissionRow[];
  toggle: () => { add: string[]; remove: string[] };
}

interface MobileSetting {
  title: ReactNode;
  available: boolean;
}

interface PermissionNode {
  item: Setting;
  names: string[];
  aliases: string[];
  children: PermissionNode[];
}

// Older bulk edits saved the hidden configure route as well as the public forms menu.
const legacyFormDetails = ['pm.public-forms/:name', ...settingAliases('pm.public-forms/:name')];

// A group sharing its old key with one of several tabs has no separate gate.
// A bare pm.backups exclusion, for example, still means the list alone.
function permissionNode(item: Setting): PermissionNode {
  const name = item.aclSnippet ? settingName(item.aclSnippet) : '';
  const children = (item.children ?? [])
    .filter((child) => child.aclSnippet || child.children?.length)
    .map(permissionNode);
  const shared =
    children.some((child) => child.names.includes(name)) && children.some((child) => !child.names.includes(name));
  const names = name && !shared ? [name] : [];
  const aliases = name && !shared ? [...settingAliases(name), ...(item.aclSnippetAliases ?? [])] : [];
  if (name === 'pm.data-source-manager*') {
    // A narrow historical exclusion must not turn into a wildcard on read.
    aliases.push('pm.data-source-manager');
  }
  return { item, names, aliases, children };
}

function pluginMenus(settings: readonly Setting[], mobile?: MobileSetting) {
  const menus: Setting[] = [];
  let hasMobile = false;
  for (const setting of settings) {
    if (setting.isTopLevel === false || setting.key === 'mobile-client') continue;
    // Keep the old and new mobile links in their own sidebars, with just one role setting.
    if (setting.aclSnippet === 'pm.mobile') {
      if (!hasMobile) {
        hasMobile = true;
        menus.push({ key: 'mobile', title: mobile?.title ?? setting.title, aclSnippet: 'pm.mobile' });
      }
      continue;
    }
    if (
      sharedMenuTabs[setting.aclSnippet] ||
      ['pm.data-source-manager*', 'pm.public-forms'].includes(setting.aclSnippet)
    ) {
      menus.push({ ...setting, children: [] });
      continue;
    }
    // These classic-only entries have independent permissions. Editing the common
    // templates must not reset them when switching between clients.
    const children = setting.children ?? [];
    const separate = children.filter(
      (child) => child.key === 'ui-templates.reference-v1' || child.key === 'ui-templates.inherited-v1',
    );
    const common = children.filter((child) => !separate.includes(child) && child.key !== 'ai.datasource');
    menus.push({ ...setting, children: common }, ...separate);
  }
  if (mobile?.available && !hasMobile) {
    menus.push({ key: 'mobile', title: mobile.title, aclSnippet: 'pm.mobile' });
  }
  return menus.map(permissionNode);
}

export function getPluginPermissions(settings: readonly Setting[], snippets: string[], mobile?: MobileSetting) {
  const denied = new Set(snippets.filter((rule) => rule.startsWith('!')).map((rule) => rule.slice(1)));
  const isAllowed = (node: PermissionNode) => ![...node.names, ...node.aliases].some((key) => denied.has(key));
  const selectable = (node: PermissionNode) => !node.names.includes('pm');

  function toggle(node: PermissionNode, parents: PermissionNode[], checked: boolean) {
    const block = new Set<string>();
    const grant = new Set<string>();
    function change(current: PermissionNode, enabled: boolean, descendants = true) {
      if (!selectable(current)) return;
      if (enabled) {
        for (const key of [...current.names, ...current.aliases]) grant.add(key);
        for (const tab of sharedMenuTabs[current.names[0]] ?? []) grant.add(tab);
        if (current.names.includes('pm.public-forms')) {
          for (const key of legacyFormDetails) grant.add(key);
        }
      } else if (isAllowed(current)) {
        for (const key of current.names) block.add(key);
      }
      // A disabled plugin can register a sibling again later. Preserve its access
      // whether the original role relied on the parent or excluded the tab itself.
      const group = current.names[0];
      if (current.children.length) {
        for (const tab of menuTabs[group] ?? []) {
          if (current.children.some((child) => child.names.includes(tab))) continue;
          if (denied.has(tab) || settingAliases(tab).some((alias) => denied.has(alias))) continue;
          if (enabled && denied.has(group)) block.add(tab);
          if (!enabled) block.delete(group);
        }
      }
      if (descendants) current.children.forEach((child) => change(child, enabled));
    }
    change(node, !checked);
    if (checked) {
      const remainsSelected = (current: PermissionNode): boolean =>
        selectable(current) &&
        isAllowed(current) &&
        !current.names.some((key) => block.has(key)) &&
        (current.children.length ? current.children.some(remainsSelected) : !!current.names.length);
      for (const parent of [...parents].reverse()) {
        if (remainsSelected(parent)) break;
        change(parent, false);
      }
    } else {
      for (const parent of parents) {
        if (!isAllowed(parent)) change(parent, false);
        change(parent, true, false);
      }
    }
    return {
      add: [...block].filter((key) => !grant.has(key) && !denied.has(key)).map((key) => '!' + key),
      remove: [...grant].filter((key) => denied.has(key)).map((key) => '!' + key),
    };
  }

  function buildRow(node: PermissionNode, parents: PermissionNode[]): PermissionRow {
    const { item } = node;
    const allowed = parents.every(isAllowed) && isAllowed(node);
    const children = node.children.map((child) => buildRow(child, item.key ? [...parents, node] : parents));
    const active = children.filter((child) => !child.disabled);
    const disabled = !selectable(node) || (!node.names.length && !active.length);
    // Keep partial access visible until the administrator explicitly grants the whole feature.
    const tabs = sharedMenuTabs[node.names[0]] ?? [];
    const excluded = tabs.filter((key) => denied.has(key)).length;
    const detailDenied = node.names.includes('pm.public-forms') && legacyFormDetails.some((key) => denied.has(key));
    const checked = selectable(node)
      ? !disabled && allowed && !excluded && !detailDenied && active.every((child) => child.checked)
      : allowed && snippets.includes('pm');
    const hasDistinctTabs = node.children.some((child) => child.names.some((name) => !node.names.includes(name)));
    const visible = children.filter(
      (child, index) =>
        (!node.children[index].item.hidden || child.key === 'plugin-manager') &&
        child.title !== false &&
        child.key !== item.key &&
        (children.length > 1 || !item.title || child.title !== item.title),
    );
    // Collapse a single remaining tab only for the known built-in groups.
    const folded = visible.length === 1 && !!menuTabs[item.aclSnippet];
    return {
      key: item.key,
      title: item.title,
      checked,
      disabled,
      indeterminate:
        (allowed && (detailDenied || (excluded > 0 && excluded < tabs.length))) ||
        (!checked && active.some((child) => child.checked || child.indeterminate)),
      children:
        item.showTabs !== false && (!item.key || (hasDistinctTabs && !folded)) && visible.length ? visible : undefined,
      toggle: () => toggle(node, parents, checked),
    };
  }
  return buildRow({ item: { key: '' }, names: [], aliases: [], children: pluginMenus(settings, mobile) }, []);
}
