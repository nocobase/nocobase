/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { APIClient } from '@nocobase/sdk';
import { Outlet } from 'react-router-dom';

// These plugins enforce a parent exclusion on all their tabs in role:snippets.
const enforcedParents = new Set(['pm.ai', 'pm.backups', 'pm.version-control']);

interface Setting {
  key: string;
  aclSnippet?: string | null;
  children?: readonly Setting[];
  Component?: unknown;
  componentLoader?: unknown;
  link?: string;
  sharedPermission?: boolean;
}

export interface PluginPermissionSelection {
  checked: boolean;
  values: string[];
  restrict?: string[];
}

// Build both the header and the row operations from the same currently displayed tree.
export function getPluginPermissions(settings: readonly Setting[], snippets: readonly string[]) {
  const rules = new Set(snippets);
  const rows = new Map<string, PluginPermissionSelection>();
  const selection = (keys: string[]): PluginPermissionSelection => {
    const values = Array.from(new Set(keys));
    return { values, checked: values.length > 0 && values.every((key) => !rules.has(key)) };
  };

  function visit(item: Setting): string[] {
    const { aclSnippet, children = [] } = item;
    const tabs = children.flatMap(visit);
    const own = aclSnippet && aclSnippet !== 'pm' ? '!' + aclSnippet : undefined;
    const enforced = aclSnippet && enforcedParents.has(aclSnippet);
    // A menu with a page of its own or a folded tab still needs its own permission.
    const hasPage =
      item.sharedPermission || item.link || item.componentLoader || (item.Component && item.Component !== Outlet);
    const row = selection(own && (!children.length || hasPage || enforced) ? [own, ...tabs] : tabs);
    rows.set(item.key, row);

    if (enforced && own && rules.has(own)) {
      // An old role may only deny the parent. Opening one tab must not also grant its siblings.
      for (const child of children) {
        const tab = rows.get(child.key);
        if (!tab?.values.length) continue;
        tab.checked = false;
        tab.restrict = tabs.filter((key) => !rules.has(key) && !tab.values.includes(key));
        tab.values = Array.from(new Set([own, ...tab.values]));
      }
    }
    return row.values;
  }

  const all = selection(settings.flatMap(visit));
  all.checked = all.checked && rules.has('pm.*');
  return { all, rows };
}

export async function savePluginPermission(
  api: Pick<APIClient, 'resource'>,
  name: string,
  snippets: readonly string[],
  { checked, values, restrict }: PluginPermissionSelection,
) {
  if (restrict?.length) {
    // Replacing a group exclusion with individual exclusions must be one atomic, conditional update.
    const expected = snippets.filter((key) => key.startsWith('!pm.'));
    await api
      .resource('roles')
      .setPluginPermissions({ filterByTk: name, values: { expected, add: restrict, remove: values } });
    return;
  }
  const resource = api.resource('roles.snippets', name);
  if (checked) {
    await resource.add({ values });
  } else {
    await resource.remove({ values });
  }
}
