/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */
import { type ACLRole, mergeRole } from '@nocobase/acl';
import { menuPages, settingName, sharedMenuTabs } from '../../common/settings-snippets';
import { SystemRoleMode } from '../enum';

const map2obj = (map: Map<string, string>) => {
  const obj = {};
  for (const [key, value] of map) {
    obj[key] = value;
  }
  return obj;
};

// The wildcard intersection in mergeRole doesn't see a second role that grants
// just one settings page. Only its effective server grants may lift exclusions.
function mergeSettingsGrants(snippets: string[], roles: ACLRole[]) {
  if (roles.length < 2 || !snippets.includes('pm.*')) return snippets;
  const granted = new Set<string>();
  for (const role of roles) {
    if (role.snippets.has('pm.*')) continue;
    for (const name of role.effectiveSnippets().allowed) {
      if (!name.startsWith('pm.') || !role.snippets.has(name)) continue;
      granted.add(settingName(name));
      // These pages share a server grant. Keep only the granting role's
      // own page exclusions when lifting a menu-wide denial.
      if (sharedMenuTabs[name] || name === 'pm.public-forms') {
        for (const tab of menuPages[name]) {
          if (!role.snippets.has('!' + tab)) granted.add(tab);
        }
      }
    }
  }
  if (!granted.size) return snippets;
  return snippets.filter((rule) => {
    if (!rule.startsWith('!pm.')) return true;
    const name = settingName(rule.slice(1));
    return !granted.has(name) && !menuPages[name]?.some((tab) => granted.has(tab));
  });
}

export async function checkAction(ctx, next) {
  const currentRoles = ctx.state.currentRoles;

  const roleInstances = await ctx.db.getRepository('roles').find({
    filter: {
      name: currentRoles,
    },
    appends: ['menuUiSchemas'],
  });

  if (!roleInstances.length) {
    throw new Error(`Role ${currentRoles} not exists`);
  }

  const anonymous = await ctx.db.getRepository('roles').findOne({
    filter: {
      name: 'anonymous',
    },
  });

  let roles = ctx.app.acl.getRoles(currentRoles);

  if (!roles.length) {
    await Promise.all(roleInstances.map((x) => ctx.app.emitAsync('acl:writeRoleToACL', x)));
    roles = ctx.app.acl.getRoles(currentRoles);
  }

  const availableActions = ctx.app.acl.getAvailableActions();
  const role = mergeRole(roles);
  const allowMenuItemIds = roleInstances.flatMap((roleInstance) =>
    roleInstance.get('menuUiSchemas').map((uiSchema) => uiSchema.get('x-uid')),
  );
  let uiButtonSchemasBlacklist = [];
  const currentRole = ctx.state.currentRole;
  if (!currentRoles.includes('root')) {
    const eqCurrentRoleList = await ctx.db
      .getRepository('uiButtonSchemasRoles')
      .find({
        filter: { roleName: currentRoles },
      })
      .then((list) => list.map((v) => v.uid));

    const NECurrentRoleList = await ctx.db
      .getRepository('uiButtonSchemasRoles')
      .find({
        filter: { 'roleName.$notIn': currentRoles },
      })
      .then((list) => list.map((v) => v.uid));
    uiButtonSchemasBlacklist = NECurrentRoleList.filter((uid) => !eqCurrentRoleList.includes(uid));
  }
  const systemSettings = await ctx.db.getRepository('systemSettings').findOne();
  const roleMode = systemSettings?.get('roleMode') || SystemRoleMode.default;

  ctx.body = {
    ...role,
    snippets: mergeSettingsGrants(role.snippets, roles),
    role: currentRole,
    roleMode,
    availableActions: [...availableActions.keys()],
    actionAlias: map2obj(ctx.app.acl.actionAlias),
    allowAll: !!currentRoles.includes('root'),
    allowConfigure: !!roleInstances.find((x) => x.get('allowConfigure')),
    allowMenuItemIds: [...new Set(allowMenuItemIds)],
    allowAnonymous: !!anonymous,
    uiButtonSchemasBlacklist,
  };

  await next();
}
