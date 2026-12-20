/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

// These menus only group independently authorized tabs. Other menus can own actions or share a tab's permission.
const settingsGroups = new Set([
  'pm.users-permissions',
  'pm.auth',
  'pm.notification',
  'pm.security',
  'pm.app-supervisor',
  'pm.mail.setting',
]);

interface Setting {
  aclSnippet?: string | null;
  children?: readonly Setting[];
}

export function isPluginPermission(snippet: string | null | undefined): snippet is string {
  return !!snippet && snippet !== 'pm' && !settingsGroups.has(snippet);
}

function collectPermissions(item: Setting): string[] {
  const own = isPluginPermission(item.aclSnippet) ? [item.aclSnippet] : [];
  return own.concat((item.children ?? []).flatMap(collectPermissions));
}

export function getPluginPermissionSelection(item: Setting, snippets: readonly string[]) {
  const values = Array.from(new Set(collectPermissions(item)), (key) => '!' + key);
  // Ignore historical group exclusions in the editor. Leave them and unregistered tabs untouched on save.
  const checked = isPluginPermission(item.aclSnippet)
    ? !snippets.includes('!' + item.aclSnippet)
    : values.length > 0 && values.every((key) => !snippets.includes(key));
  return { checked, values };
}
