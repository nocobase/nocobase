// The people of an environment over the defaults of flow.json: which position they replace, what an older version's
// `scopes` mean, and that the compiled version and the shown flow agree.
import { describe, expect, it } from 'vitest';

import {
  compileVersion,
  type StoredEnv,
} from '../../../server/compiler/index.js';
import {
  envHash,
  missingEnv,
  storedVersionEnv,
  versionEnv,
} from '../../../server/definitions/env.js';
import { normalizeEnv } from '../../../server/definitions/version-files.js';
import { applyEnv, modernEnv } from '../../../shared/definition/environment.js';
import type { Flow } from '../../../shared/definition/types.js';
import { userConditions } from '../../../shared/user-scope.js';
import { approvalPackage } from '../../fixtures/approval-package.js';

const role = (...roles: string[]) => ({
  type: 'role',
  params: { scope: 'app', roles },
});
const users = (...userIds: string[]) => ({
  type: 'users',
  params: { userIds },
});

const flowOf = (
  start: Flow['start'],
  assignee: unknown = { type: 'env' },
): Flow =>
  ({
    start,
    nodes: [
      { key: 'mgr', type: 'approve', name: 'Manager', assignee },
      {
        key: 'gate',
        type: 'branch',
        name: 'Gate',
        branches: [
          {
            key: 'else',
            else: true,
            nodes: [
              {
                key: 'pay',
                type: 'handle',
                name: 'Pay',
                assignee: role('fin'),
              },
            ],
          },
        ],
      },
      { key: 'copy', type: 'cc', name: 'Copy', to: [{ type: 'env' }] },
    ],
  }) as Flow;

function compiled(flow: Flow, env: StoredEnv) {
  const model = compileVersion({
    id: '1',
    key: 'purchase',
    hash: 'h',
    envHash: 'e',
    files: Object.fromEntries(approvalPackage({ 'flow.json': flow }).files),
    env,
  });
  const at = (key: string) => {
    const { node } = model.places.get(key)!;
    if (node.type !== 'approve' && node.type !== 'handle' && node.type !== 'cc')
      throw new Error(`"${key}" has no people.`);
    return {
      people: userConditions(
        node.type === 'cc' ? node.to : [node.assignee].flat(),
        node.users,
      ),
      lenient: node.type !== 'cc' && node.lenient === true,
    };
  };
  return {
    start: {
      allUsers: model.start.allUsers === true,
      people: userConditions(model.start.initiators, model.start.users),
    },
    at,
  };
}

describe('people of an environment', () => {
  it('replaces the defaults at each of the four positions, and an empty list restores them', () => {
    const flow = flowOf({ allUsers: true });
    const defaults = {
      nodes: { mgr: { users: ['1'] }, copy: { users: ['2'] } },
    };
    const model = compiled(flow, {
      start: { initiators: [role('staff')] },
      nodes: {
        mgr: { users: ['1'], assignee: [users('7')] },
        pay: { assignee: [role('cashier'), users('8')] },
        copy: { users: ['2'], to: [{ type: 'applicant' }] },
      },
    });
    expect(model.start).toEqual({ allUsers: false, people: [role('staff')] });
    expect(model.at('mgr').people).toEqual([users('7')]);
    expect(model.at('pay').people).toEqual([role('cashier'), users('8')]);
    expect(model.at('copy').people).toEqual([{ type: 'applicant' }]);

    const restored = compiled(flow, {
      start: { initiators: [] },
      nodes: {
        mgr: { users: ['1'], assignee: [] },
        pay: { assignee: [] },
        copy: { users: ['2'], to: [] },
      },
    });
    const untouched = compiled(flow, defaults);
    expect(restored.start).toEqual({ allUsers: true, people: [] });
    expect(restored.at('mgr').people).toEqual([users('1')]);
    expect(restored.at('pay').people).toEqual([role('fin')]);
    expect(restored.at('copy').people).toEqual([users('2')]);
    for (const key of ['mgr', 'pay', 'copy'])
      expect(restored.at(key)).toEqual(untouched.at(key));
  });

  it('needs nobody in users where the people are replaced', () => {
    const flow = flowOf({ initiators: [{ type: 'env' }] });
    expect(missingEnv(flow, {}, [])).toEqual([
      { node: 'start', field: 'users' },
      { node: 'mgr', field: 'users' },
      { node: 'copy', field: 'users' },
    ]);
    expect(
      missingEnv(
        flow,
        {
          start: { initiators: [role('staff')] },
          nodes: { mgr: { assignee: [role('gm')] }, copy: { to: [] } },
        },
        [],
      ),
    ).toEqual([{ node: 'copy', field: 'users' }]);
  });

  it('shows the flow with the people it runs with, and leaves flow.json as it is', () => {
    const flow = flowOf({ allUsers: true, draft: false });
    const before = structuredClone(flow);
    expect(applyEnv(flow, { nodes: { mgr: { users: ['1'] } } })).toBe(flow);
    const shown = applyEnv(flow, {
      start: { initiators: [role('staff')] },
      nodes: { pay: { assignee: [users('8')] } },
    });
    expect(shown.start).toEqual({ draft: false, initiators: [role('staff')] });
    expect(JSON.stringify(shown.nodes)).toContain('"userIds":["8"]');
    expect(flow).toEqual(before);
  });
});

describe('scopes of older versions', () => {
  it('keep a scope and the fixed conditions beside it, in their order', () => {
    const flow = flowOf({ initiators: [role('staff'), { type: 'envScope' }] }, [
      role('gm'),
      { type: 'envScope' },
      { type: 'env' },
    ]);
    const env: StoredEnv = {
      scopes: { start: [users('3')], mgr: [users('4'), role('hr')] },
      nodes: { mgr: { users: ['5'] }, copy: { users: ['2'] } },
    };
    const model = compiled(flow, env);
    expect(model.start.people).toEqual([role('staff'), users('3')]);
    expect(model.at('mgr')).toEqual({
      people: [role('gm'), users('4'), role('hr'), users('5')],
      lenient: false,
    });
    const modern = modernEnv(env, flow);
    expect(modern).not.toHaveProperty('scopes');
    expect(modern.nodes?.mgr).not.toHaveProperty('users');
    // Reading it twice, as after saving it, changes nobody.
    expect(modernEnv(modern, flow)).toEqual(modern);
    expect(compiled(flow, modern).at('mgr')).toEqual(model.at('mgr'));
  });

  it('stay tolerant of a missing role where the step named a single scope', () => {
    const flow = flowOf({}, { type: 'envScope' });
    const model = compiled(flow, { scopes: { mgr: [role('gone')] } });
    expect(model.at('mgr')).toEqual({ people: [role('gone')], lenient: true });
  });

  it('never narrow an approval everyone can start, nor apply where nothing used them', () => {
    const flow = flowOf({
      allUsers: true,
      initiators: [{ type: 'envScope' }],
    });
    const env: StoredEnv = {
      scopes: { start: [users('3')], pay: [users('4')], gone: [users('5')] },
    };
    expect(modernEnv(env, flow)).toEqual({});
    const model = compiled(flow, env);
    expect(model.start).toEqual({ allUsers: true, people: [] });
    expect(model.at('pay').people).toEqual([role('fin')]);
  });

  it('are compared in their stored form and written as people', () => {
    const flow = flowOf({}, { type: 'envScope' });
    const env: StoredEnv = {
      scopes: { mgr: [users('4')] },
      nodes: { copy: { users: ['2'] } },
    };
    const version = { files: { 'flow.json': JSON.stringify(flow) }, env };
    expect(envHash(storedVersionEnv(version, []))).toBe(envHash(env));
    expect(normalizeEnv(versionEnv(version, []))).toEqual({
      nodes: { copy: { users: ['2'] }, mgr: { assignee: [users('4')] } },
    });
  });
});
