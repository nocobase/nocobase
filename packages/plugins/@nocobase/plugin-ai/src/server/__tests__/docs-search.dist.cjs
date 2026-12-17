/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

const assert = require('node:assert/strict');
const { existsSync, readdirSync, readFileSync } = require('node:fs');
const { createRequire } = require('node:module');
const path = require('node:path');
const { test } = require('node:test');

// Run from the built plugin directory with Node so workspace source aliases cannot mask packaging errors.
process.env.APP_ENV = 'production';
process.env.LOGGER_TRANSPORT = 'console';
delete process.env.NOCOBASE_AI_DOCS_DIR;
const dist = path.resolve('dist');
const docsEntry = path.join(dist, 'server/tools/docs.js');

test('loads the AI plugin with a self-contained just-bash runtime', () => {
  const plugin = require(process.cwd());
  assert.equal(typeof plugin.default, 'function');

  const dir = path.join(dist, 'node_modules/just-bash');
  assert.equal(createRequire(docsEntry).resolve('just-bash'), path.join(dir, 'index.cjs'));
  assert.ok(existsSync(path.join(dir, 'LICENSE')));
  assert.ok(existsSync(path.join(dir, 'dist/index.d.ts')));
  assert.equal(existsSync(path.join(dir, 'node_modules/typescript')), false);
  const scripts = readdirSync(dir, { recursive: true }).filter((file) => /\.[cm]?js$/.test(file));
  assert.deepEqual(scripts, ['index.cjs']);
});

test('checks the source and packaged just-bash declarations with the workspace TypeScript compiler', () => {
  const ts = require('typescript');
  const options = {
    noEmit: true,
    skipLibCheck: false,
    target: ts.ScriptTarget.ESNext,
    moduleResolution: ts.ModuleResolutionKind.NodeJs,
    types: ['node'],
  };
  const source = path.join(__dirname, '../tools/docs.ts');
  const { resolvedModule } = ts.resolveModuleName('just-bash', source, options, ts.sys);
  assert.ok(resolvedModule);
  const packaged = path.join(dist, 'node_modules/just-bash/dist/index.d.ts');
  // Separate programs prevent TypeScript from deduplicating packages with the same name and version.
  for (const entry of [resolvedModule.resolvedFileName, packaged]) {
    const program = ts.createProgram([entry], options);
    const errors = ts.getPreEmitDiagnostics(program).map(({ code, messageText }) => ({ code, messageText }));
    assert.deepEqual(errors, [], entry);
  }
});

test('searches and reads the documentation shipped with the plugin', async () => {
  const plugin = { docsFsCache: null };
  const tool = require(docsEntry).createDocsSearchTool(plugin);
  const docs = path.join(dist, 'ai/docs/nocobase');
  const search = await tool.invoke({}, { script: 'rg -il workflow workflow/index.md' });
  assert.equal(search.status, 'success', search.content);
  assert.equal(plugin.docsFsCache.docsDir, docs);
  const match = JSON.parse(search.content);
  assert.equal(match.exitCode, 0);
  assert.equal(match.stdout.trim(), 'workflow/index.md');

  const read = await tool.invoke({}, { script: 'cat workflow/index.md' });
  assert.equal(read.status, 'success', read.content);
  const result = JSON.parse(read.content);
  assert.equal(result.exitCode, 0);
  assert.equal(result.stdout, readFileSync(path.join(docs, 'workflow/index.md'), 'utf8'));
});
