import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import type { FoundationPluginView } from '@nocobase/app-plugin-foundation/server';
import { afterEach, describe, expect, it } from 'vitest';

import {
  INTEGRATION_FILE_LIMIT,
  IntegrationCatalog,
} from '../../server/services/catalog.js';

const roots: string[] = [];
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((root) => rm(root, { recursive: true, force: true })),
  );
});

const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"/>';

async function write(file: string, content: string): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
}

/** An application root with a chat plugin installed in its node_modules. */
async function application(
  manifest: Record<string, unknown> = {},
): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'integrations-catalog-'));
  roots.push(root);
  await write(path.join(root, 'package.json'), JSON.stringify(manifest));
  const chat = path.join(root, 'node_modules/@acme/app-plugin-chat');
  await write(
    path.join(chat, 'package.json'),
    JSON.stringify({
      name: '@acme/app-plugin-chat',
      nocobase: {
        integrations: [
          {
            id: 'chat',
            title: { 'en-US': 'Chat', 'zh-CN': '聊天' },
            description: 'Team chat',
            icon: './assets/chat.svg',
            purposes: ['messaging', 7],
            enable: {
              prompt: {
                'en-US': './prompts/enable.md',
                'zh-CN': '../../outside.md',
              },
            },
          },
          // Not an integration id, and a title missing: left out.
          { id: 'Bad Id', title: 'Bad' },
          { id: 'untitled' },
          {
            id: 'chat-big',
            title: 'Big',
            icon: './assets/big.svg',
          },
          { id: 'chat-text', title: 'Text', icon: './assets/not-svg.svg' },
        ],
      },
    }),
  );
  await write(path.join(chat, 'assets/chat.svg'), ICON);
  await write(
    path.join(chat, 'assets/big.svg'),
    `<svg>${'x'.repeat(INTEGRATION_FILE_LIMIT)}</svg>`,
  );
  await write(
    path.join(chat, 'assets/not-svg.svg'),
    '<script>alert(1)</script>',
  );
  await write(
    path.join(chat, 'prompts/enable.md'),
    'Run {{registerCommand}} in {{appName}}.',
  );
  await write(path.join(root, 'node_modules/outside.md'), 'outside');
  return root;
}

function plugin(
  packageName: string,
  changes: Partial<FoundationPluginView> = {},
): FoundationPluginView {
  return {
    packageName,
    name: packageName,
    enabled: false,
    state: 'available',
    skillsOnly: false,
    registrationUnknown: false,
    issues: [],
    requires: [],
    optionalRequires: [],
    missingRequires: [],
    ...changes,
  } as FoundationPluginView;
}

const catalogOf = (
  rootDir: string,
  plugins: readonly FoundationPluginView[],
  deployed = false,
) =>
  new IntegrationCatalog({
    rootDir,
    plugins: {
      list: () => Promise.resolve({ data: plugins, meta: { deployed } }),
    },
  });

describe('integration catalog', () => {
  it('reads the cards a plugin declares, only files inside its package within the size limit, and SVG as SVG', async () => {
    const root = await application();
    const { data } = await catalogOf(root, [
      plugin('@acme/app-plugin-chat', {
        missingRequires: ['@acme/app-plugin-messaging'],
      }),
      plugin('@acme/app-plugin-messaging', {
        missingRequires: ['@acme/app-plugin-base'],
      }),
      plugin('@acme/app-plugin-base'),
    ]).list();
    expect(data).toEqual([
      {
        id: 'chat',
        packageName: '@acme/app-plugin-chat',
        title: { 'en-US': 'Chat', 'zh-CN': '聊天' },
        description: 'Team chat',
        icon: ICON,
        purposes: ['messaging'],
        enabled: false,
        registrationUnknown: false,
        // What it needs, and what that needs, first.
        register: [
          '@acme/app-plugin-base',
          '@acme/app-plugin-messaging',
          '@acme/app-plugin-chat',
        ],
        prompt: { 'en-US': 'Run {{registerCommand}} in {{appName}}.' },
      },
      expect.objectContaining({ id: 'chat-big', icon: null }),
      expect.objectContaining({ id: 'chat-text', icon: null }),
    ]);
  });

  it('offers no command once the plugin is enabled', async () => {
    const root = await application();
    const { data } = await catalogOf(root, [
      plugin('@acme/app-plugin-chat', { enabled: true }),
    ]).list();
    expect(data[0]).toMatchObject({ enabled: true, register: [] });
  });

  it('reads a development plugin of a deployment from the snapshot the build kept', async () => {
    const root = await application({
      nocobase: {
        builtAt: '2026-12-01T00:00:00.000Z',
        developmentPlugins: {
          '@acme/app-plugin-chat': {
            nocobase: {
              integrations: [
                {
                  id: 'chat',
                  title: 'Chat (built)',
                  iconSvg: ICON,
                  enable: { promptText: { 'en-US': 'Built prompt' } },
                },
              ],
            },
          },
        },
      },
    });
    const { data, meta } = await catalogOf(
      root,
      [plugin('@acme/app-plugin-chat')],
      true,
    ).list();
    expect(meta).toEqual({ deployed: true });
    expect(data).toEqual([
      expect.objectContaining({
        title: 'Chat (built)',
        icon: ICON,
        prompt: { 'en-US': 'Built prompt' },
      }),
    ]);
  });
});
