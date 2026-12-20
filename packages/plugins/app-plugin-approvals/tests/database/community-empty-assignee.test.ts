import { afterEach, describe, expect, it } from 'vitest';

import { ApprovalFlowsError } from '../../server/errors.js';
import {
  USERS,
  createEngineHarness,
  flowPackage,
  requestId,
  type EngineHarness,
} from '../support/engine.js';

describe('Community empty-assignee behavior (NO_ASSIGNEE)', () => {
  const harnesses: EngineHarness[] = [];

  afterEach(async () => {
    while (harnesses.length > 0) {
      await harnesses.pop()!.destroy();
    }
  });

  it('throws NO_ASSIGNEE and rolls back the submission when an approval node resolves to no assignees', async () => {
    const pkg = flowPackage(
      {
        settings: {},
        nodes: [
          {
            key: 'empty_role_step',
            type: 'approve',
            name: 'node.mgr',
            assignee: { type: 'role', params: { roles: ['purchaser'] } },
            mode: 'any',
            actions: { return: ['applicant'] },
          },
        ],
      },
      {},
    );
    pkg.files.set(
      'locales/zh-CN.json',
      `${JSON.stringify({ 'node.mgr': '部门经理' })}\n`,
    );

    const harness = await createEngineHarness();
    harnesses.push(harness);
    await harness.install(pkg);
    const docId = await harness.draft({ title: 'Test Request' }, USERS.lin);

    let thrown: unknown;
    try {
      await harness.engine.submit({
        documentId: docId,
        actor: { id: USERS.lin, locale: 'zh-CN' },
        requestId: requestId(),
      });
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(ApprovalFlowsError);
    expect((thrown as ApprovalFlowsError).code).toBe('NO_ASSIGNEE');
    // The page names the step in the requester's language; the key stays for older callers.
    expect((thrown as ApprovalFlowsError).details).toEqual({
      nodeKey: 'empty_role_step',
      nodeName: 'node.mgr',
      stepName: '部门经理',
    });

    // Submission transaction must be rolled back: document stays draft and no runs exist
    expect(await harness.status(docId)).toBe('draft');
    expect(await harness.runs(docId)).toHaveLength(0);
  });

  /** The step's name the NO_ASSIGNEE error gives a requester in `locale`, for a version with `name` and `locales`. */
  async function stepNameFor(
    name: string | undefined,
    locales: Record<string, Record<string, string>>,
    locale: string,
    key = 'mgr',
  ): Promise<unknown> {
    const pkg = flowPackage({
      settings: {},
      nodes: [
        {
          key,
          type: 'approve',
          ...(name === undefined ? {} : { name }),
          assignee: { type: 'role', params: { roles: ['purchaser'] } },
          mode: 'any',
        },
      ],
    });
    for (const [language, messages] of Object.entries(locales)) {
      const file = `locales/${language}.json`;
      const current = JSON.parse(pkg.files.get(file) ?? '{}');
      pkg.files.set(file, `${JSON.stringify({ ...current, ...messages })}\n`);
    }
    const harness = await createEngineHarness();
    harnesses.push(harness);
    await harness.install(pkg);
    const docId = await harness.draft({ title: 'Test Request' }, USERS.lin);
    const thrown = await harness.engine
      .submit({
        documentId: docId,
        actor: { id: USERS.lin, locale },
        requestId: requestId(),
      })
      .then(
        () => undefined,
        (error: unknown) => error,
      );
    expect((thrown as ApprovalFlowsError).code).toBe('NO_ASSIGNEE');
    return (thrown as ApprovalFlowsError).details['stepName'];
  }

  it.each([
    {
      case: 'an untranslated unnamed step is named by its key, never by node.<key>',
      key: 'review',
      name: undefined,
      locales: {},
      locale: 'en-US',
      expected: 'review',
    },
    {
      case: 'a blank translation falls back to English',
      name: 'node.mgr',
      locales: { 'zh-CN': { 'node.mgr': ' ' } },
      locale: 'zh-CN',
      expected: 'Department manager',
    },
    {
      case: 'a blank English translation falls back to another language',
      name: 'node.mgr',
      locales: {
        'en-US': { 'node.mgr': '' },
        'zh-CN': { 'node.mgr': '部门经理' },
      },
      locale: 'en-US',
      expected: '部门经理',
    },
    {
      case: 'a literal name is shown as written',
      name: 'Line manager',
      locales: {},
      locale: 'zh-CN',
      expected: 'Line manager',
    },
  ])(
    'names the step readably: $case',
    async ({ key, name, locales, locale, expected }) => {
      expect(await stepNameFor(name, locales, locale, key)).toBe(expected);
    },
  );
});
