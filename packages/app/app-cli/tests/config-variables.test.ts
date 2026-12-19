import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import {
  AppConfig,
  defaultAppConfigs,
  defineAppConfig,
  defineConfigVariant,
  envString,
} from '@nocobase/app-server/config';

import AppConfigManifest from '../src/commands/config/manifest.ts';
import AppConfigVariables from '../src/commands/config/variables.ts';
import type { AppCommandRuntime } from '../src/context.ts';
import { runConfigVariables } from '../src/lib/config-variables.ts';
import { bindAppCommand } from './app-command.ts';
import { runAppCommand } from './command-output.ts';

const directories: string[] = [];

afterEach(async () => {
  for (const directory of directories.splice(0))
    await rm(directory, { recursive: true, force: true });
});

async function createRuntime(): Promise<{
  readonly runtime: AppCommandRuntime;
  readonly rootDir: string;
  readonly destroyed: () => boolean;
}> {
  const rootDir = await mkdtemp(path.join(os.tmpdir(), 'config-variables-'));
  directories.push(rootDir);
  await writeFile(
    path.join(rootDir, 'package.json'),
    JSON.stringify({ name: 'crm', version: '1.4.0' }),
  );
  await writeFile(
    path.join(rootDir, 'config.example.yml'),
    'users:\n  initialAdmin:\n    username: nocobase\n    password: admin123\nmail:\n  from: a@example.com\n',
  );
  const config = new AppConfig();
  await config.loadAll();
  const sections = defaultAppConfigs({
    mail: defineAppConfig({
      defaults: {
        retries: 3,
        password: 'default-password-fixture',
        label: 'default-password-fixture',
        url: 'redis://:connection-fixture@localhost',
        options: [{ password: 'nested-fixture' }],
      },
      fields: {
        retries: {
          description: 'Maximum send attempts.',
          enum: [1, 2, 3],
          examples: [2],
        },
      },
      writable: ['retries'],
      secret: ['password'],
      apply: 'live',
      env: {
        SMTP_PASSWORD: envString('smtpPassword', {
          description: 'SMTP password',
          secret: true,
        }),
        MAIL_FROM: envString('from'),
      },
    }),
    users: defineAppConfig({
      defaults: {},
      env: {
        INITIAL_ADMIN_USERNAME: envString('initialAdmin.username'),
        INITIAL_ADMIN_PASSWORD: envString('initialAdmin.password'),
      },
    }),
  });
  config.mergeDefaults(sections({} as never));
  config.defineSections(sections.sections!);
  let destroyed = false;
  const runtime = {
    config,
    env: { SMTP_PASSWORD: 'never-printed' },
    paths: { rootDir, deploymentRootDir: rootDir },
    scope: {
      destroy: async () => {
        destroyed = true;
      },
    },
  } as unknown as AppCommandRuntime;
  return { runtime, rootDir, destroyed: () => destroyed };
}

describe('runConfigVariables', () => {
  it('infers required variables from defaults and the example, ignoring placeholders', async () => {
    const { runtime, rootDir, destroyed } = await createRuntime();
    const out = path.join(rootDir, 'dist', 'variables.json');

    const { manifest, file } = await runConfigVariables({
      loadRuntime: async () => runtime,
      out,
    });

    expect(file).toBe(out);
    expect(JSON.parse(await readFile(out, 'utf8'))).toEqual(manifest);
    expect(manifest.app).toEqual({ name: 'crm', version: '1.4.0' });
    const byName = new Map(
      manifest.variables.map((entry) => [entry.name, entry]),
    );
    expect(byName.get('SMTP_PASSWORD')).toMatchObject({
      path: 'mail.smtpPassword',
      description: 'SMTP password',
      secret: true,
      required: true,
    });
    expect(byName.get('MAIL_FROM')).toMatchObject({
      required: false,
      exampleProvided: true,
    });
    expect(byName.get('INITIAL_ADMIN_USERNAME')?.required).toBe(false);
    expect(byName.get('INITIAL_ADMIN_PASSWORD')).toMatchObject({
      required: true,
      exampleProvided: false,
    });
    expect(byName.get('APP_BASE_PATH')?.runtime).toBe(true);
    expect(JSON.stringify(manifest)).not.toContain('never-printed');
    expect(destroyed()).toBe(true);
  });
});

describe('config variables --json', () => {
  it('returns the manifest under result', async () => {
    const { runtime, rootDir } = await createRuntime();

    const output = await runAppCommand(
      bindAppCommand(AppConfigVariables, {
        rootDir,
        loadRuntime: async () => runtime,
      }),
      ['--json'],
      rootDir,
    );

    expect(output.json()).toMatchObject({
      ok: true,
      result: { manifest: { schemaVersion: 1, app: { name: 'crm' } } },
    });
  });
});

describe('config manifest --json', () => {
  it('exports the named entry contract without instance state or secret examples', async () => {
    const { runtime, rootDir } = await createRuntime();
    runtime.config.defineSections(
      defaultAppConfigs({
        mail: defineAppConfig({
          defaults: {},
          variants: { 'providers.*': { by: 'type', fields: {} } },
          dynamicEntries: { 'providers.*': { keyPattern: '^[a-z]+$' } },
          writable: ['providers.*.type'],
        }),
      }).sections!,
    );
    runtime.config.registerConfigVariants([
      defineConfigVariant({
        section: 'mail',
        group: 'providers.*',
        variant: 'custom',
        fields: {
          pin: {
            secret: true,
            required: true,
            writable: true,
            examples: ['never-shown'],
          },
          token: {
            secret: false,
            enum: ['one', 'two'],
            description: 'Public slot',
          },
        },
      }),
    ]);
    const output = await runAppCommand(
      bindAppCommand(AppConfigManifest, {
        rootDir,
        loadRuntime: async () => runtime,
      }),
      ['--json', '--section', 'mail'],
      rootDir,
    );
    expect(output.stdout).not.toContain('never-shown');
    expect(output.stdout).not.toContain('storeDisabled');
    expect(output.json()).toMatchObject({
      result: {
        manifest: {
          schemaVersion: 1,
          sections: {
            mail: {
              namedEntries: [
                {
                  path: 'mail.providers',
                  discriminator: 'type',
                  variants: {
                    custom: {
                      fields: [
                        {
                          path: 'pin',
                          secret: true,
                          required: true,
                          writable: true,
                        },
                        {
                          path: 'token',
                          secret: false,
                          enum: ['one', 'two'],
                          description: 'Public slot',
                        },
                      ],
                    },
                  },
                },
              ],
            },
          },
        },
      },
    });
  });
  it('writes field metadata and non-sensitive defaults without starting providers', async () => {
    const { runtime, rootDir, destroyed } = await createRuntime();
    await runtime.config.loadSectionEnvironment(runtime.env);
    const file = path.join(rootDir, 'nested', 'config-manifest.json');
    const output = await runAppCommand(
      bindAppCommand(AppConfigManifest, {
        rootDir,
        loadRuntime: async () => runtime,
      }),
      ['--json', '--out', file, '--section', 'mail'],
      rootDir,
    );
    const contents = await readFile(file, 'utf8');
    const manifest: unknown = JSON.parse(contents);
    expect(output.json()).toMatchObject({
      ok: true,
      result: { file, manifest },
    });
    expect(manifest).toMatchObject({
      schemaVersion: 1,
      sections: {
        mail: {
          bootstrap: false,
          writable: ['retries'],
          apply: [{ '*': 'live' }],
          secret: ['password', 'smtpPassword'],
          variants: {},
          knownPaths: expect.arrayContaining([
            { path: 'from', type: 'string', env: [{ name: 'MAIL_FROM' }] },
            {
              path: 'retries',
              type: 'number',
              default: 3,
              description: 'Maximum send attempts.',
              enum: [1, 2, 3],
              examples: [2],
            },
            {
              path: 'smtpPassword',
              type: 'unknown',
              env: [{ name: 'SMTP_PASSWORD', description: 'SMTP password' }],
            },
          ]),
        },
      },
    });
    expect(Object.keys((manifest as { sections: object }).sections)).toEqual([
      'mail',
    ]);
    expect(contents).not.toMatch(
      /never-printed|a@example\.com|admin123|default-password-fixture|connection-fixture|nested-fixture|"value"/u,
    );
    expect(destroyed()).toBe(true);
  });
});
