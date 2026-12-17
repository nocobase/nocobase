/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { Context } from '@nocobase/actions';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type PluginAIServer from '../plugin';
import { createDocsSearchTool } from '../tools/docs';

describe('searchDocs', () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'nocobase-docs-'));
    vi.stubEnv('NOCOBASE_AI_DOCS_DIR', root);
    await mkdir(join(root, 'workflow'));
    await writeFile(join(root, 'workflow', 'intro.md'), '# Workflows\nConfigure a trigger\n');
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(root, { recursive: true, force: true });
  });

  it('searches and reads a document from the same mounted directory', async () => {
    const tool = createDocsSearchTool({ docsFsCache: null } as PluginAIServer);
    const runtime = { toolCallId: 'docs', writer: vi.fn() };
    const search = await tool.invoke({} as Context, { script: 'rg -n trigger workflow/' }, runtime);
    expect(search.status).toBe('success');
    expect(JSON.parse(search.content)).toMatchObject({
      exitCode: 0,
      stdout: 'workflow/intro.md:2:Configure a trigger\n',
    });

    const read = await tool.invoke({} as Context, { script: 'cat workflow/intro.md | head -1' }, runtime);
    expect(JSON.parse(read.content)).toMatchObject({ exitCode: 0, stdout: '# Workflows\n' });
  });

  it('reports a nonzero exit code when no document matches', async () => {
    const tool = createDocsSearchTool({ docsFsCache: null } as PluginAIServer);
    const result = await tool.invoke(
      {} as Context,
      { script: 'rg absent workflow/' },
      { toolCallId: 'docs', writer: vi.fn() },
    );
    expect(JSON.parse(result.content)).toMatchObject({ exitCode: 1, stdout: '' });
  });
});
