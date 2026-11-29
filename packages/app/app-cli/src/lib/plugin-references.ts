import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { parse } from '@babel/parser';
import { traverseFast } from '@babel/types';
import type { PluginUnregistrationPlan } from './plugin-registration.ts';
import { resolveRegisteredPluginNames } from './skills-sync.ts';

/** Check the sources as they would look after removing the three registration entries. */
export async function checkRetainedPluginReferences(
  appRoot: string,
  plan: PluginUnregistrationPlan,
): Promise<void> {
  const { packageName } = plan;
  const blocked: string[] = [];
  const rewritten = new Map([
    [plan.clientPluginsPath, plan.clientPluginsText],
    [plan.serverPluginsPath, plan.serverPluginsText],
    [plan.cliPluginsPath, plan.cliPluginsText],
  ]);
  for (const owner of await resolveRegisteredPluginNames(appRoot)) {
    if (owner === packageName) continue;
    const manifest = JSON.parse(
      await readFile(
        path.join(appRoot, 'node_modules', owner, 'package.json'),
        'utf8',
      ),
    ) as {
      dependencies?: Record<string, string>;
      peerDependencies?: Record<string, string>;
      peerDependenciesMeta?: Record<string, { optional?: boolean }>;
    };
    if (
      manifest.dependencies?.[packageName] ||
      (manifest.peerDependencies?.[packageName] &&
        !manifest.peerDependenciesMeta?.[packageName]?.optional)
    )
      blocked.push(owner);
  }
  for (const directory of ['client', 'server', 'cli', 'database']) {
    const root = path.join(appRoot, directory);
    if (!existsSync(root)) continue;
    for (const entry of await readdir(root, {
      recursive: true,
      withFileTypes: true,
    })) {
      if (
        !entry.isFile() ||
        !/\.[cm]?[jt]sx?$/.test(entry.name) ||
        entry.name.endsWith('.d.ts')
      )
        continue;
      const file = path.join(entry.parentPath, entry.name);
      const source = rewritten.get(file) ?? (await readFile(file, 'utf8'));
      if (!source.includes(packageName)) continue;
      if (hasRuntimeReference(file, source, packageName))
        blocked.push(path.relative(appRoot, file));
    }
  }
  if (blocked.length)
    throw new Error(
      `Cannot unregister ${packageName}: still referenced by ${blocked.join(', ')}.`,
    );
}

/** Type-only imports and exports disappear from emitted JavaScript. */
function hasRuntimeReference(
  file: string,
  source: string,
  name: string,
): boolean {
  const typescript = /\.[cm]?tsx?$/u.test(file);
  const jsx = !typescript || file.endsWith('.tsx');
  const { program } = parse(source, {
    sourceFilename: file,
    sourceType: 'unambiguous',
    createImportExpressions: true,
    plugins: [
      ...(typescript ? ['typescript' as const] : []),
      ...(jsx ? ['jsx' as const] : []),
    ],
  });
  const matches = (specifier: unknown): boolean =>
    typeof specifier === 'string' &&
    (specifier === name || specifier.startsWith(name + '/'));
  let referenced = false;
  traverseFast(program, (node) => {
    if (referenced) return;
    switch (node.type) {
      case 'ImportDeclaration':
        referenced = node.importKind !== 'type' && matches(node.source.value);
        break;
      case 'ExportNamedDeclaration':
      case 'ExportAllDeclaration':
        referenced = node.exportKind !== 'type' && matches(node.source?.value);
        break;
      case 'ImportExpression':
        referenced =
          node.source.type === 'StringLiteral' && matches(node.source.value);
        break;
      case 'TSImportEqualsDeclaration':
        referenced =
          node.importKind !== 'type' &&
          node.moduleReference.type === 'TSExternalModuleReference' &&
          matches(node.moduleReference.expression.value);
        break;
      case 'CallExpression': {
        const { callee, arguments: args } = node;
        referenced =
          callee.type === 'Identifier' &&
          callee.name === 'require' &&
          args[0]?.type === 'StringLiteral' &&
          matches(args[0].value);
        break;
      }
    }
  });
  return referenced;
}
