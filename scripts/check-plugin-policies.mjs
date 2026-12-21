import { existsSync, globSync, readdirSync, readFileSync } from 'node:fs';
import ts from 'typescript6';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCliPluginsEditor } from '../packages/app/app-cli/src/lib/cli-plugins.ts';
import { createClientPluginsEditor } from '../packages/app/app-cli/src/lib/client-plugins.ts';
import { createServerPluginsEditor } from '../packages/app/app-cli/src/lib/server-plugins.ts';

const expectedSection = new Map([
  ['preinstall-and-enable', 'dependencies'],
  ['preinstall-only', 'devDependencies'],
  ['do-not-preinstall', null],
  ['deprecated', null],
]);

const scheduler = '@nocobase/app-plugin-scheduler';

export function importsSchedulerTokens(source) {
  return (
    source.includes(scheduler) &&
    ts
      .preProcessFile(source, true, true)
      .importedFiles.some(
        ({ fileName }) => fileName === scheduler + '/server/tokens',
      )
  );
}

export function policyErrors(plugin, template, registrations) {
  const errors = [];
  for (const field of ['title', 'description']) {
    for (const locale of ['en-US', 'zh-CN']) {
      const value = plugin.nocobase?.[field]?.[locale];
      if (typeof value !== 'string' || !value.trim())
        errors.push(`nocobase.${field}.${locale} must be a non-empty string`);
    }
  }
  const policy = plugin.nocobase?.pluginPolicy;
  if (!expectedSection.has(policy))
    return [
      ...errors,
      `nocobase.pluginPolicy must be one of: ${[...expectedSection.keys()].join(', ')}`,
    ];

  const expected = expectedSection.get(policy);
  const sections = ['dependencies', 'devDependencies'].filter((key) =>
    Object.hasOwn(template[key] ?? {}, plugin.name),
  );
  if (
    sections.length !== Number(expected !== null) ||
    (expected && !sections.includes(expected))
  ) {
    errors.push(
      `${policy}: expected ${expected ?? 'no direct dependency'} in Default, found ${sections.join(' and ') || 'no direct dependency'}`,
    );
  }
  const enabled = policy === 'preinstall-and-enable';
  const deprecated = Array.isArray(plugin.nocobase?.deprecatedEntries)
    ? plugin.nocobase.deprecatedEntries
    : [];
  let hasEntry = false;
  for (const [side, packages] of Object.entries(registrations)) {
    // A deprecated entry remains exported only for older applications that still register it.
    const providesEntry =
      !deprecated.includes(side) &&
      Object.hasOwn(plugin.exports ?? {}, './' + side);
    hasEntry ||= providesEntry;
    const required = enabled && providesEntry;
    if (packages.has(plugin.name) !== required)
      errors.push(
        `${policy}: ${required ? 'missing' : 'unexpected'} registration in Default ${side}/plugins.ts`,
      );
  }
  if (enabled && !hasEntry)
    errors.push(`${policy}: no client, server or CLI plugin entry to enable`);
  return errors;
}

if (process.argv[1] === import.meta.filename) {
  const root = fileURLToPath(new URL('../packages/', import.meta.url));
  const templateRoot = join(root, 'templates/app-template-default');
  const template = JSON.parse(
    readFileSync(join(templateRoot, 'package.json'), 'utf8'),
  );
  const registrations = {};
  for (const [side, createEditor] of Object.entries({
    client: createClientPluginsEditor,
    server: createServerPluginsEditor,
    cli: createCliPluginsEditor,
  })) {
    const editor = await createEditor(templateRoot);
    const source = readFileSync(join(templateRoot, side, 'plugins.ts'), 'utf8');
    registrations[side] = new Set(
      editor.list(source).map((entry) => entry.packageName),
    );
  }

  for (const entry of readdirSync(join(root, 'plugins'), {
    withFileTypes: true,
  })) {
    if (!entry.isDirectory()) continue;
    const manifest = join('plugins', entry.name, 'package.json');
    const path = join(root, manifest);
    if (!existsSync(path)) continue;
    const cwd = join(root, 'plugins', entry.name);
    for (const file of globSync('**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs}', {
      cwd,
      exclude: [
        '**/node_modules/**',
        '**/dist/**',
        '**/coverage/**',
        '.agents/**',
      ],
    })) {
      if (importsSchedulerTokens(readFileSync(join(cwd, file), 'utf8'))) {
        console.error(
          `packages/plugins/${entry.name}/${file}: register schedules through @nocobase/app-server/jobs instead of Scheduler tokens`,
        );
        process.exitCode = 1;
      }
    }
    for (const error of policyErrors(
      JSON.parse(readFileSync(path, 'utf8')),
      template,
      registrations,
    )) {
      console.error(`packages/${manifest}: ${error}`);
      process.exitCode = 1;
    }
  }
}
