// `approval-flows build` and its build hook (docs/approval/spec/agent-and-dev.md section 4.5, versioning.md section 2):
// the approvals are checked offline, an error stops the build, and a clean directory is copied into dist/approvals/
// with its manifest.
import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { bindAppCommand, runAppCommand } from '@nocobase/app-testing/cli';
import { ServiceContainer } from '@nocobase/service-provider';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import ApprovalFlowsVerify from '../../cli/verify.ts';
import ApprovalFlowsBuild from '../../cli/build.ts';
import cliPlugin from '../../cli/index.ts';
import { readApprovalPackage } from '../../server/definitions/directory.js';
import { contentHash, versionFiles } from '../../server/definitions/env.js';
import { approvalFunctionsToken } from '../../server/tokens.js';
import {
  withoutOptionalActions,
  approvalPackage,
  changedFlow,
} from '../fixtures/approval-package.js';
import {
  DEPARTMENT_ASSIGNEES,
  registrationsApp,
} from '../helpers/registrations.js';

let root: string;

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'approval-flows-build-'));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

function communityFlow(change?: (flow: any) => void) {
  return changedFlow((f) => {
    delete f.settings.dedupe;
    delete f.settings.onEmpty;
    delete f.nodes[2].mode;
    f.nodes[2].actions.return = ['applicant'];
    withoutOptionalActions(f);
    f.nodes[3].actions.return = ['applicant'];
    change?.(f);
  });
}

async function writePackage(
  key: string,
  overrides: Record<string, unknown> = {},
): Promise<string> {
  const directory = path.join(root, 'approvals', key);
  for (const [file, content] of approvalPackage(
    {
      'flow.json': communityFlow(),
      'steps/start.tsx': undefined,
      'steps/fin.tsx': undefined,
      ...overrides,
    },
    key,
  ).files) {
    await mkdir(path.dirname(path.join(directory, file)), { recursive: true });
    await writeFile(path.join(directory, file), content);
  }
  return directory;
}

function bindRegistrations(
  command: typeof ApprovalFlowsBuild | typeof ApprovalFlowsVerify,
  department: boolean,
) {
  return bindAppCommand(command, {
    id: 'approvals:command',
    rootDir: root,
    loadRuntime: async () =>
      ({ env: {}, scope: { destroy: async () => undefined } }) as never,
    createApp: () => registrationsApp({ department }) as never,
  });
}

function bindBuild(
  functions?: import('../../server/code/functions.js').ApprovalFunctions,
) {
  return bindAppCommand(ApprovalFlowsBuild, {
    id: `${cliPlugin.topic}:build`,
    rootDir: root,
    loadRuntime: async () =>
      ({ env: {}, scope: { destroy: async () => undefined } }) as never,
    createApp: () => {
      if (!functions)
        throw new Error('Packages without hooks need no application.');
      const container = new ServiceContainer();
      container.instance(approvalFunctionsToken, functions);
      return {
        registerProviders() {},
        container,
        shutdown: async () => undefined,
      } as never;
    },
  });
}

const exists = (file: string) =>
  stat(file).then(
    () => true,
    () => false,
  );

describe('approval-flows build', () => {
  it.each([
    ['throw new Error("bad input")', 'HOOKS_EMPTY_RUN'],
    ['while(true){}', 'HOOKS_EMPTY_RUN_TIMEOUT'],
    ['await new Promise<void>(()=>{});', 'HOOKS_EMPTY_RUN'],
  ])('rejects a broken interceptor during build: %s', async (body, code) => {
    const { ApprovalFunctions } =
      await import('../../server/code/functions.js');
    await writePackage('purchase', {
      'hooks/beforeStart.ts': `import {defineHook} from '@nocobase/app-plugin-approvals/hooks';
    import type {Values} from '../approval-env';
    export default defineHook<Values,'beforeStart'>({id:'limit',title:'Limit',description:'Check limit',kind:'custom',async run(){${body}}});`,
    });
    const result = await runAppCommand(bindBuild(new ApprovalFunctions()), [
      '--json',
    ]);
    expect(JSON.stringify(result.json())).toContain(JSON.stringify(code));
    if (code === 'HOOKS_EMPTY_RUN_TIMEOUT')
      expect(JSON.stringify(result.json())).toContain('CPU timeout after');
  });

  it('checks ctx.fn against registered signatures and verifies the compiled script', async () => {
    const { ApprovalFunctions } =
      await import('../../server/code/functions.js');
    const { z } = await import('zod');
    const functions = new ApprovalFunctions();
    functions.register({
      name: 'travel.limit',
      title: 'Limit',
      readOnly: true,
      args: z.object({ amount: z.number() }),
      result: z.boolean(),
      run: () => true,
    });
    const hook = (
      amount: string,
    ) => `import {defineHook} from '@nocobase/app-plugin-approvals/hooks';
import type {Values} from '../approval-env';
export default defineHook<Values,'beforeStart'>({id:'limit',title:'Limit',description:'Check limit',kind:'custom',
async run(ctx){await ctx.fn('travel.limit',{amount:${amount}});return {set:{}};}});`;
    await writePackage('purchase', { 'hooks/beforeStart.ts': hook("'wrong'") });
    const rejected = await runAppCommand(bindBuild(functions), ['--json']);
    expect(JSON.stringify(rejected.json())).toContain('HOOKS_TYPE');
    const directory = await writePackage('purchase', {
      'hooks/beforeStart.ts': hook('42'),
    });
    const built = await runAppCommand(bindBuild(functions), ['--json']);
    expect(built.json()).toMatchObject({ ok: true });
    const { readBuildManifest } =
      await import('../../server/definitions/manifest.js');
    const manifest = await readBuildManifest(
      path.join(root, 'dist', 'approvals'),
    );
    const artifact = manifest?.approvals?.[0]?.compiledHooks;
    const { restoreHooks } = await import('../../server/code/hooks.js');
    const pkg = await readApprovalPackage(directory);
    expect(restoreHooks(pkg.files, artifact)).toBe(true);
    expect(
      restoreHooks(
        new Map(pkg.files).set('lib/helper.ts', 'export {}'),
        artifact,
      ),
    ).toBe(false);
    expect(restoreHooks(new Map(pkg.files), artifact + '!')).toBe(false);
  });

  it.each(DEPARTMENT_ASSIGNEES)(
    'checks $assignee.type $assignee.params against the department plugin without starting the application',
    async ({ assignee, field }) => {
      await writePackage('purchase', {
        'flow.json': communityFlow((f) => {
          f.nodes[0].assignee = assignee;
        }),
      });
      const build = async (department: boolean) =>
        (
          await runAppCommand(
            bindRegistrations(ApprovalFlowsBuild, department),
            ['--json'],
          )
        ).json();
      const refused = (problem: object) => ({
        error: {
          code: 'APPROVALS_CHECK_FAILED',
          details: { approvals: [{ problems: [problem] }] },
        },
      });
      expect(await build(false)).toMatchObject(
        refused({
          code: 'FEATURE_UNAVAILABLE',
          path: '/nodes/0/assignee/type',
        }),
      );
      expect(await build(true)).toMatchObject(
        field
          ? refused({ code: 'SCHEMA', path: '/nodes/0/assignee' + field })
          : { ok: true },
      );
      if (field) return;
      const verified = await runAppCommand(
        bindRegistrations(ApprovalFlowsVerify, true),
        [path.join(root, 'dist/approvals'), '--json'],
      );
      expect(verified.json()).toMatchObject({ ok: true });
    },
  );

  it('runs after the server build of an application that registers the plugin', () => {
    expect(cliPlugin.buildHooks?.afterServerBuild).toEqual([
      {
        label: 'Check and copy the approvals',
        command: ['pnpm', 'nocobase', 'approvals', 'build'],
      },
    ]);
  });

  it("dev.build: checks the locale keys in the application's default language from config.yml", async () => {
    // Only Chinese texts, in an application whose default language is Chinese.
    const english = approvalPackage({}, 'purchase').files.get(
      'locales/en-US.json',
    )!;
    await writePackage('purchase', {
      'locales/en-US.json': undefined,
      'locales/zh-CN.json': english,
    });
    expect((await runAppCommand(bindBuild(), ['--json'])).exitCode).toBe(1);
    await writeFile(
      path.join(root, 'config.yml'),
      'i18n:\n  defaultLocale: zh-CN\n',
    );
    const built = await runAppCommand(bindBuild(), ['--json']);
    expect((built.json() as { ok: boolean }).ok).toBe(true);
  });

  it('dev.build: copies the approvals into dist/approvals with each content hash', async () => {
    const directory = await writePackage('purchase');
    await writeFile(path.join(root, 'approvals', '.sync.json'), '{}\n');

    const run = await runAppCommand(bindBuild(), ['--json']);

    const document = run.json() as {
      ok: boolean;
      result: { approvals: { key: string; hash: string }[] };
    };
    expect(document.ok).toBe(true);
    const out = path.join(root, 'dist', 'approvals');
    const hash = contentHash(
      versionFiles((await readApprovalPackage(directory)).files),
    );
    expect(document.result.approvals).toEqual([{ key: 'purchase', hash }]);
    expect(
      await readFile(path.join(out, 'purchase', 'flow.json'), 'utf8'),
    ).toBe(await readFile(path.join(directory, 'flow.json'), 'utf8'));
    // Environment files travel with the build; the developer's sync record does not.
    expect(await exists(path.join(out, 'purchase', 'env.json'))).toBe(true);
    expect(await exists(path.join(out, '.sync.json'))).toBe(false);
    const manifest = JSON.parse(
      await readFile(path.join(out, 'manifest.json'), 'utf8'),
    ) as { approvals: unknown; builtAt: string };
    expect(manifest.approvals).toEqual([{ key: 'purchase', hash }]);
    expect(typeof manifest.builtAt).toBe('string');
  });

  it('rejects Pro-only features with FEATURE_UNAVAILABLE before copying any approvals', async () => {
    await writePackage('purchase', {
      'steps/start.tsx':
        "import { useT } from '@nocobase/approval-ui'; export default function Start() { return <div>{useT()('title')}</div>; }",
    });
    const result = await runAppCommand(bindBuild(), ['--json']);
    expect(result.exitCode).toBe(1);
    expect(result.json()).toMatchObject({
      error: {
        code: 'APPROVALS_CHECK_FAILED',
        details: {
          approvals: [
            {
              key: 'purchase',
              problems: expect.arrayContaining([
                expect.objectContaining({
                  file: 'steps/start.tsx',
                  code: 'FEATURE_UNAVAILABLE',
                }),
              ]),
            },
          ],
        },
      },
    });
    expect(await exists(path.join(root, 'dist', 'approvals'))).toBe(false);
  });

  it('dev.build.fail: an error in an approval stops the build before anything is copied', async () => {
    await writePackage('purchase', {
      'flow.json': communityFlow((f) => {
        f.nodes[1].branches[0].when = 'values.amount >';
      }),
    });

    const run = await runAppCommand(bindBuild(), ['--json']);

    expect(run.exitCode).toBe(1);
    const document = run.json() as {
      error: { code: string; details: { errors: number } };
    };
    expect(document.error.code).toBe('APPROVALS_CHECK_FAILED');
    expect(document.error.details.errors).toBeGreaterThan(0);
    expect(await exists(path.join(root, 'dist', 'approvals'))).toBe(false);
  });

  it('checks the extracted release against the source and manifest independently', async () => {
    const source = await writePackage('purchase');
    const out = path.join(root, 'dist/approvals');
    const command = bindAppCommand(ApprovalFlowsVerify, {
      id: 'approval-flows:verify',
      rootDir: root,
    });
    const verify = async () =>
      (await runAppCommand(command, [out, '--json'])).json();
    expect(await verify()).toMatchObject({
      error: { code: 'APPROVALS_MANIFEST_INVALID' },
    });
    expect((await runAppCommand(bindBuild(), ['--json'])).json().ok).toBe(true);
    expect(await verify()).toMatchObject({
      ok: true,
      result: { approvals: [{ key: 'purchase' }] },
    });
    const extraEnv = path.join(out, 'purchase/env.prod.json');
    await writeFile(extraEnv, '{}');
    expect(await verify()).toMatchObject({
      error: {
        code: 'APPROVALS_CHECK_FAILED',
        details: {
          approvals: [
            {
              problems: [
                { code: 'FEATURE_UNAVAILABLE', file: 'env.prod.json' },
              ],
            },
          ],
        },
      },
    });
    await rm(extraEnv);
    const file = path.join(out, 'manifest.json');
    const manifest = JSON.parse(await readFile(file, 'utf8'));
    const mismatch = { error: { code: 'APPROVALS_BUILD_MISMATCH' } };
    for (const entries of [
      [],
      [...manifest.approvals, ...manifest.approvals],
      [{ key: 'purchase', hash: '0'.repeat(64) }],
    ]) {
      await writeFile(
        file,
        JSON.stringify({ ...manifest, approvals: entries }),
      );
      expect(await verify()).toMatchObject(mismatch);
    }
    await writeFile(file, JSON.stringify(manifest));
    await writeFile(path.join(out, 'purchase/note.md'), 'changed');
    expect(await verify()).toMatchObject(mismatch);
    await writeFile(path.join(source, 'note.md'), 'changed');
    expect(await verify()).toMatchObject(mismatch);
    await rm(path.join(out, 'purchase'), { recursive: true });
    expect(await verify()).toMatchObject(mismatch);
  });

  it('does nothing without an approvals directory', async () => {
    const run = await runAppCommand(bindBuild(), ['--json']);
    const document = run.json() as {
      ok: boolean;
      result: { out: string | null };
    };
    expect(document.ok).toBe(true);
    expect(document.result.out).toBeNull();
  });
});
