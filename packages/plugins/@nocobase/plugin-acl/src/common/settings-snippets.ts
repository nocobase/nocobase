/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export const systemSnippets = ['ui.*', 'pm', 'pm.*', 'app'];
export function enabledSystemSnippets(rules: readonly string[] = []) {
  return systemSnippets.filter((key) => rules.includes(key) && !rules.includes('!' + key));
}

// Aliases only propagate exclusions. Old page grants must never gain server actions.
// For menus that shared the server key with their list, the bare exclusion
// still restricts just that list. The group state follows its children.
const formerNames: Record<string, string[]> = {
  'pm.ai.ai-employees': ['pm.ai.employees'],
  'pm.ai.ai-settings': ['pm.ai.settings'],
  'pm.api-keys.configuration': ['pm.api-keys.index'],
  'pm.backups.list': ['pm.backups'],
  'pm.environment-variables': ['pm.environment', 'pm.environment.index'],
  'pm.file-manager.storages': ['pm.file-manager.index'],
  'pm.locale-tester': ['pm.locale-tester.index'],
  'pm.localization.localization': ['pm.localization.index'],
  'pm.logger.logger': ['pm.logger', 'pm.logger.index'],
  'pm.map.configuration': ['pm.map.index'],
  'pm.public-forms': ['pm.public-forms.index'],
  'pm.public-forms/:name': ['pm.public-forms.:name'],
  'pm.verification.verifiers': ['pm.verification'],
  'pm.version-control.list': ['pm.version-control'],
};

const canonical = new Map<string, string>();
for (const [name, aliases] of Object.entries(formerNames)) {
  for (const alias of aliases) canonical.set(alias, name);
}

export const settingName = (name: string) => canonical.get(name) ?? name;
export const settingAliases = (name: string): readonly string[] => formerNames[name] ?? [];

// These tabs share one permission in the role editor. Old exclusions still apply per tab.
export const sharedMenuTabs: Record<string, readonly string[]> = {
  'pm.routes': ['pm.routes.desktop', 'pm.routes.mobile'],
  'pm.migration-manager': ['pm.migration-manager.list', 'pm.migration-manager.settings', 'pm.migration-manager.logs'],
};

// Only genuine menu exclusions cascade. For example pm.backups is the list
// permission, so excluding it must leave pm.backups.settings untouched.
export const menuTabs: Record<string, readonly string[]> = {
  'pm.ai': [
    'pm.ai.ai-employees',
    'pm.ai.ai-settings',
    'pm.ai.llm-services',
    'pm.ai.mcp-settings',
    'pm.ai.knowledgeBase',
    'pm.ai.vectorStore',
  ],
  'pm.app-supervisor': ['pm.app-supervisor.apps', 'pm.app-supervisor.environments'],
  'pm.mail.setting': ['pm.email-manager.general', 'pm.email-manager.services'],
  'pm.mobile-client': ['pm.mobile-client.app', 'pm.mobile-client.interface'],
  'pm.auth': ['pm.auth.authenticators', 'pm.two-factor-authentication'],
  'pm.notification': ['pm.notification.channels', 'pm.notification.logs', 'pm.notification.templates'],
  'pm.security': [
    'pm.security.token-policy',
    'pm.ip-restriction.ip-restriction-config',
    'pm.password-policy.locked-users',
    'pm.password-policy.password-policy',
  ],
  'pm.users-permissions': [
    'pm.users',
    'pm.acl.roles',
    'pm.user-data-sync',
    'pm.departments',
    'pm.spaces.configuration',
  ],
};

// Hidden details follow their parent but are not independently selectable tabs.
export const menuPages: Record<string, readonly string[]> = {
  ...menuTabs,
  ...sharedMenuTabs,
  'pm.ai': [...menuTabs['pm.ai'], 'pm.ai.datasource'],
  'pm.data-source-manager*': ['pm.data-source-manager'],
  'pm.public-forms': ['pm.public-forms/:name'],
};

// Resolve each role before union. Never persist this expanded set in place of
// the role's original snippets, which are also used by both permission editors.
export function resolveSettingsSnippets(snippets: readonly string[] = []) {
  const rules = new Set(snippets);
  // Older bulk writes could leave the installation switch and its exclusion together.
  if (rules.has('!pm')) rules.delete('pm');
  if (rules.has('!pm.*')) rules.delete('pm.*');
  for (const rule of rules) {
    if (!rule.startsWith('!pm.')) continue;
    const name = settingName(rule.slice(1));
    rules.add('!' + name);
    for (const alias of settingAliases(name)) rules.add('!' + alias);
    for (const page of menuPages[name] ?? []) rules.add('!' + page);
  }
  // The old list used the shared server grant. Apply its exclusion after expanding
  // whole menus so a list-only restriction keeps the old rules and log tabs intact.
  if (rules.has('!pm.migration-manager.list')) rules.add('!pm.migration-manager');
  return rules;
}
