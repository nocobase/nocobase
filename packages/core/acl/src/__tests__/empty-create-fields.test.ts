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
import { ACL, mergeRole } from '..';

const action = { resourceName: 'notices', actionName: 'create' };
const state = { currentRoles: ['A', 'B'], currentRole: '__union__' };
const values = { title: 'Notice', body: 'Body', status: 'draft', notes: 'Notes' };
const allFields = Object.keys(values);
// null denotes a role without Create. An empty list grants Create with no writable fields.
const selections: (string[] | null)[] = [null, [], ['title'], ['body'], ['title', 'body'], allFields];
const cases = selections.flatMap((other) => [
  { a: [], b: other, expected: other ?? [] },
  { a: other, b: [], expected: other ?? [] },
]);

describe.each(cases)('empty create field selection / %#', ({ a, b, expected }) => {
  let acl: ACL;
  beforeEach(() => {
    acl = new ACL();
    acl.setAvailableAction('create', { onNewRecord: true, allowConfigureFields: true });
    acl.setStrategyResources([action.resourceName]);
    for (const [name, fields] of [
      ['A', a],
      ['B', b],
    ] as const) {
      const role = acl.define({ role: name });
      if (fields !== null) role.grantAction('notices:create', { fields: [...fields] });
    }
  });

  it('server writable values', async () => {
    const { mergedParams } = await acl.resolveActionParams({ state }, action);
    const guard = UpdateGuard.fromOptions(
      { associations: {} },
      { ...mergedParams, action: 'create', context: { action } },
    );
    expect(Object.keys(guard.sanitize(values)).sort()).toEqual([...expected].sort());
  });

  it('V2 create action and form fields from roles:check', async () => {
    const client = new ClientACL(undefined);
    client.setData(mergeRole(acl.getRoles(state.currentRoles)));
    const options = { ...action, dataSourceKey: 'main' };
    expect(await client.aclCheck(options)).toBeTruthy();
    const allowed = new Set<string>(expected);
    for (const field of allFields) {
      const fieldOptions = { ...options, fields: [field] };
      expect(await client.aclCheck(fieldOptions)).toBe(allowed.has(field));
      expect(client.can(fieldOptions)).toBe(allowed.has(field));
    }
  });
});

it('keeps an unrestricted grant when combined with an explicit empty selection', async () => {
  const acl = new ACL();
  const unrestricted = acl.define({ role: 'A', strategy: { actions: ['create'] } });
  const empty = acl.define({ role: 'B', actions: { 'notices:create': { fields: [] } } });
  for (const roles of [
    [unrestricted, empty],
    [empty, unrestricted],
  ]) {
    expect(mergeRole(roles).actions['notices:create']).toEqual({});
    const currentRoles = roles.map((role) => role.name);
    const result = await acl.resolveActionParams({ state: { ...state, currentRoles } }, action);
    expect(result.mergedParams.whitelist).toBeUndefined();
  }
});

it.each([
  { roleFields: [], requestFields: ['title'], expected: [] },
  { roleFields: ['title'], requestFields: [], expected: ['title'] },
  { roleFields: [], requestFields: [], expected: [] },
  { roleFields: ['title', 'body'], requestFields: ['body', 'status'], expected: ['body'] },
])(
  'resolves Create fields for role $roleFields and request $requestFields to $expected',
  async ({ roleFields, requestFields, expected }) => {
    const acl = new ACL();
    acl.define({ role: 'A', actions: { 'notices:create': { fields: roleFields } } });
    const result = await acl.resolveActionParams({ state }, { ...action, params: { whitelist: requestFields } });
    expect(result.mergedParams.whitelist).toEqual(expected);
  },
);
