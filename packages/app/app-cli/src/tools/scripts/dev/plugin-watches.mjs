import fs from 'node:fs';
import path from 'node:path';

import { listWorkspacePackages } from '../utils/workspace-packages.mjs';

// Read declarations without importing server code or starting providers.
export const resolvePluginWatchIncludes = async (rootDir) => {
  const file = path.join(rootDir, 'server/plugins.ts');
  if (!fs.existsSync(file)) return [];
  const text = fs.readFileSync(file, 'utf8');
  const workspacePackages = listWorkspacePackages(rootDir);
  // Installed applications have no local plugin sources to watch.
  if (![...workspacePackages.keys()].some((name) => text.includes(name)))
    return [];
  const { parse } = await import('@babel/parser');
  const { traverseFast } = await import('@babel/types');
  const { program } = parse(text, {
    sourceFilename: file,
    sourceType: 'module',
    plugins: ['typescript'],
  });
  const imports = new Map();
  for (const statement of program.body) {
    if (
      statement.type !== 'ImportDeclaration' ||
      statement.importKind === 'type'
    )
      continue;
    const binding = statement.specifiers.find(
      (item) => item.type === 'ImportDefaultSpecifier',
    );
    const match = /^(.*)\/server(?:\/plugin)?$/.exec(statement.source.value);
    if (binding && match) imports.set(binding.local.name, match[1]);
  }
  const packages = new Set();
  traverseFast(program, (node) => {
    if (node.type !== 'CallExpression') return;
    const [array] = node.arguments;
    if (
      node.callee.type !== 'Identifier' ||
      node.callee.name !== 'defineServerPlugins' ||
      array?.type !== 'ArrayExpression'
    )
      return;
    for (const element of array.elements) {
      const identifier =
        element?.type === 'CallExpression' ? element.callee : element;
      if (identifier?.type === 'Identifier' && imports.has(identifier.name))
        packages.add(imports.get(identifier.name));
    }
  });
  return [...packages].flatMap((packageName) => {
    const pluginDir = workspacePackages.get(packageName);
    if (!pluginDir) return [];
    const relative = path
      .relative(rootDir, pluginDir)
      .split(path.sep)
      .join('/');
    return [
      `${relative}/package.json`,
      `${relative}/database/**/*`,
      `${relative}/server/**/*`,
    ];
  });
};
