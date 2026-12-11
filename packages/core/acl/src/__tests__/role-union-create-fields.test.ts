/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */
import { UpdateGuard } from '@nocobase/database';
import { ACL as ClientACL } from '../../../flow-engine/src/acl/Acl';
import { ACL, ACLResource, mergeRole, NoPermissionError } from '..';

const action = { resourceName: 'notices', actionName: 'create' };
const state = { currentRoles: ['A', 'B'], currentRole: '__union__' };
const values = { title: 'Notice', body: 'Body', status: 'draft', notes: 'Notes' };
const allFields = Object.keys(values);
const selections = [
  'inherit',
  'disabled',
  [],
  ['title'],
  ['body'],
  ['title', 'body'],
  ['body', 'status'],
  allFields,
] as const;
const configs = [false, true].flatMap((global) =>
  selections.map((table) => ({
    global,
    table,
    fields: table === 'inherit' ? (global ? allFields : null) : table === 'disabled' ? null : table,
  })),
);
const cases = configs.flatMap((a, i) =>
  configs.map((b, j) => ({
    a,
    b,
    id: i * configs.length + j + 1,
    expected:
      a.fields === null && b.fields === null ? null : [...new Set([...(a.fields ?? []), ...(b.fields ?? [])])].sort(),
  })),
);

function defineRole(acl: ACL, name: string, { global, table }: (typeof configs)[number]) {
  const role = acl.define({ role: name, strategy: { actions: global ? ['create'] : [] } });
  if (table === 'inherit') return;
  role.resources.set(action.resourceName, new ACLResource({ role, name: action.resourceName }));
  if (table !== 'disabled') role.grantAction('notices:create', { fields: [...table] });
}

describe.each(cases)('create field union / $id', ({ a, b, expected }) => {
  let acl: ACL;
  beforeEach(() => {
    acl = new ACL();
    acl.setAvailableAction('create', { onNewRecord: true, allowConfigureFields: true });
    acl.setStrategyResources([action.resourceName]);
    defineRole(acl, 'A', a);
    defineRole(acl, 'B', b);
  });

  it('server writable values', async () => {
    const result = acl.resolveActionParams({ state }, action);
    if (expected === null) {
      await expect(result).rejects.toBeInstanceOf(NoPermissionError);
      return;
    }
    const { mergedParams } = await result;
    const guard = UpdateGuard.fromOptions(
      { associations: {} },
      { ...mergedParams, action: 'create', context: { action } },
    );
    expect(Object.keys(guard.sanitize(values)).sort()).toEqual(expected);
  });

  it('V2 create action and form fields from roles:check', async () => {
    const client = new ClientACL(undefined);
    client.setData(mergeRole(acl.getRoles(state.currentRoles)));
    const options = { ...action, dataSourceKey: 'main' };
    expect(Boolean(await client.aclCheck(options))).toBe(expected !== null);
    for (const field of allFields) {
      const fieldOptions = { ...options, fields: [field] };
      expect(await client.aclCheck(fieldOptions)).toBe(expected?.includes(field) ?? false);
      expect(client.can(fieldOptions)).toBe(expected?.includes(field) ?? false);
    }
  });
});

it.each([
  { roleFields: [], requestFields: ['title'] },
  { roleFields: ['title'], requestFields: [] },
])(
  'should retain the empty intersection of role and action whitelists ($roleFields, $requestFields)',
  async ({ roleFields, requestFields }) => {
    const acl = new ACL();
    acl.define({ role: 'A', actions: { 'notices:create': { fields: roleFields } } });
    const result = await acl.resolveActionParams({ state }, { ...action, params: { whitelist: requestFields } });
    expect(result.mergedParams.whitelist).toEqual([]);
  },
);
