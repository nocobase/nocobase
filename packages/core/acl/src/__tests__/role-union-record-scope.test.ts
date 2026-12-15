/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */
import { filterMatch } from '@nocobase/database';
import { ACL as ClientACL } from '../../../flow-engine/src/acl/Acl';
import { ACL, ACLAvailableStrategy, ACLResource, mergeRole, NoPermissionError, parseJsonTemplate, predicate } from '..';

// A and B use the same numbered configurations. Expected results are copied from the reviewed 225-row table.
const configs = [
  { global: 'all', table: 'global' },
  { global: 'own', table: 'global' },
  { global: 'none', table: 'all' },
  { global: 'none', table: 'own' },
  { global: 'none', table: 'draft' },
  { global: 'all', table: 'all' },
  { global: 'all', table: 'own' },
  { global: 'all', table: 'draft' },
  { global: 'own', table: 'all' },
  { global: 'own', table: 'own' },
  { global: 'own', table: 'draft' },
  { global: 'none', table: 'global' },
  { global: 'none', table: 'none' },
  { global: 'all', table: 'none' },
  { global: 'own', table: 'none' },
] as const;

const expectedRows = [
  'all all all all all all all all all all all all all all all',
  'all own all own either all own either all own either own own own own',
  'all all all all all all all all all all all all all all all',
  'all own all own either all own either all own either own own own own',
  'all either all either draft all either draft all either draft draft draft draft draft',
  'all all all all all all all all all all all all all all all',
  'all own all own either all own either all own either own own own own',
  'all either all either draft all either draft all either draft draft draft draft draft',
  'all all all all all all all all all all all all all all all',
  'all own all own either all own either all own either own own own own',
  'all either all either draft all either draft all either draft draft draft draft draft',
  'all own all own draft all own draft all own draft none none none none',
  'all own all own draft all own draft all own draft none none none none',
  'all own all own draft all own draft all own draft none none none none',
  'all own all own draft all own draft all own draft none none none none',
];

const records = [
  { id: 1, createdById: 10, status: 'draft' },
  { id: 2, createdById: 10, status: 'published' },
  { id: 3, createdById: 20, status: 'draft' },
  { id: 4, createdById: 20, status: 'published' },
];

const expectedIds = { all: [1, 2, 3, 4], own: [1, 2], draft: [1, 3], either: [1, 2, 3], none: [] };
const state = { currentUser: { id: 10 }, currentRoles: ['A', 'B'], currentRole: '__union__' };
const resourceName = 'notices';
const cases = configs.flatMap((a, i) =>
  configs.map((b, j) => ({
    id: String(i * configs.length + j + 1).padStart(3, '0'),
    a,
    b,
    expected: expectedIds[expectedRows[i].split(' ')[j] as keyof typeof expectedIds],
  })),
);

function defineRole(acl: ACL, name: string, actionName: string, { global, table }: (typeof configs)[number]) {
  const actions = global === 'none' ? [] : [global === 'own' ? `${actionName}:own` : actionName];
  const role = acl.define({ role: name, strategy: { actions } });
  if (table === 'global') {
    return role;
  }
  // An individual collection configuration exists even when its only action is unchecked.
  role.resources.set(resourceName, new ACLResource({ role, name: resourceName }));
  if (table !== 'none') {
    const filter = { all: {}, own: predicate.own.filter, draft: { status: 'draft' } }[table];
    role.grantAction(`${resourceName}:${actionName}`, {
      ...(actionName === 'destroy' ? {} : { fields: ['title'] }),
      own: table === 'own',
      filter,
    });
  }
  return role;
}

function idsMatching(filter: Record<string, unknown> = {}) {
  return records.filter((record) => filterMatch(record, filter)).map(({ id }) => id);
}

async function serverIds(acl: ACL, actionName: string) {
  const collection = { getField: (name: string) => name === 'createdById' };
  try {
    const result = await acl.resolveActionParams(
      { state, db: { getCollection: () => collection } },
      { resourceName, actionName },
    );
    return idsMatching(result.mergedParams.filter);
  } catch (e) {
    if (e instanceof NoPermissionError) return [];
    throw e;
  }
}

async function serializedIds(acl: ACL, actionName: string) {
  const merged = mergeRole(acl.getRoles(state.currentRoles));
  if (merged.resources.includes(resourceName)) {
    const params = merged.actions[`${resourceName}:${actionName}`];
    return params ? idsMatching(await parseJsonTemplate(params.filter, { state })) : [];
  }
  // For a collection without overrides, roles:check carries the grants as strategy tokens.
  const ids = new Set<number>();
  for (const token of merged.strategy.actions) {
    const grant = new ACLAvailableStrategy(acl, { actions: [token] }).matchAction(actionName);
    if (grant) {
      const filter = typeof grant === 'object' ? grant.filter : undefined;
      idsMatching(await parseJsonTemplate(filter, { state })).forEach((id) => ids.add(id));
    }
  }
  return [...ids].sort();
}

describe.each(['view', 'update', 'destroy', 'export'])('%s role union', (actionName) => {
  describe.each(cases)('combination $id', ({ a, b, expected }) => {
    let acl: ACL;
    beforeEach(() => {
      acl = new ACL();
      acl.setAvailableAction('view', { aliases: ['get', 'list'] });
      acl.setAvailableAction('export', { aliases: ['exportAttachments'] });
      acl.setStrategyResources([resourceName]);
      defineRole(acl, 'A', actionName, a);
      defineRole(acl, 'B', actionName, b);
    });

    it('server record scope', async () => {
      expect(await serverIds(acl, actionName)).toEqual(expected);
      if (actionName === 'view') {
        for (const alias of ['get', 'list']) expect(await serverIds(acl, alias)).toEqual(expected);
      }
    });

    it('roles:check serialized scope', async () => {
      expect(await serializedIds(acl, actionName)).toEqual(expected);
    });

    if (actionName === 'view' || actionName === 'update') {
      it('V2 form field permissions from roles:check', async () => {
        const client = new ClientACL(undefined);
        client.setData(mergeRole(acl.getRoles(state.currentRoles)));
        const options = { resourceName, actionName, dataSourceKey: 'main' };
        // Every individual grant includes title. Only an inherited general grant includes body as well.
        const inheritsAllFields = [a, b].some((role) => role.table === 'global' && role.global !== 'none');
        expect(await client.aclCheck({ ...options, fields: ['title'] })).toBe(expected.length > 0);
        expect(await client.aclCheck({ ...options, fields: ['body'] })).toBe(inheritsAllFields);
      });
    }

    if (actionName === 'export') {
      it('V2 collection export action', async () => {
        const client = new ClientACL(undefined);
        client.setData(mergeRole(acl.getRoles(state.currentRoles)));
        // Export is a collection action. The server applies its record filter to the export query.
        expect(Boolean(await client.aclCheck({ resourceName, actionName, dataSourceKey: 'main' }))).toBe(
          expected.length > 0,
        );
      });
    } else {
      it('V2 record permission with allowedActions', async () => {
        const client = new ClientACL(undefined);
        client.setData(mergeRole(acl.getRoles(state.currentRoles)));
        const allowedActions = { [actionName]: await serverIds(acl, actionName) };
        const ids = records
          .filter(({ id }) =>
            client.can({ resourceName, actionName, dataSourceKey: 'main', recordPkValue: id, allowedActions }),
          )
          .map(({ id }) => id);
        expect(ids).toEqual(expected);
      });
    }
  });
});
