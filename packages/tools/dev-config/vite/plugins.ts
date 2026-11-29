import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolve } from 'import-meta-resolve';
import {
  parseSync,
  Visitor,
  type Expression,
  type ObjectExpression,
} from 'oxc-parser';
import { runnerImport, type ConfigEnv, type PluginOption } from 'vite';
import { fileURLToPath } from 'node:url';

export type { Plugin as AppVitePlugin } from 'vite';

export interface AppVitePluginRegistration {
  readonly packageName: string;
  /**
   * The options the application passed to the plugin's factory call.
   *
   * Only statically writable values are readable here: the declaration is
   * parsed, never executed, so an argument that is not a literal object of
   * literal values leaves this undefined rather than half-populated.
   */
  readonly config?: Readonly<Record<string, unknown>>;
}
export interface AppVitePluginContext {
  readonly appRoot: string;
  readonly environment: ConfigEnv;
  readonly registration: AppVitePluginRegistration;
}
export type AppVitePluginFactory = (
  context: AppVitePluginContext,
) => PluginOption | Promise<PluginOption>;
export interface LoadAppVitePluginsOptions {
  readonly appRoot: string;
  readonly environment: ConfigEnv;
}

// Read declarations without importing browser code into the Vite config process.
async function registrations(
  appRoot: string,
): Promise<AppVitePluginRegistration[]> {
  const file = path.join(appRoot, 'client/plugins.ts');
  let text: string;
  try {
    text = await fs.readFile(file, 'utf8');
  } catch (error) {
    // An application that registers no client plugins contributes none. This
    // runs while Vite is resolving its config, so throwing here would fail the
    // whole build rather than the feature nothing asked for.
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
  const { program } = parseSync(file, text);
  const factories = new Map<string, string>();
  const definers = new Set<string>();
  for (const statement of program.body) {
    if (
      statement.type !== 'ImportDeclaration' ||
      statement.importKind === 'type'
    )
      continue;
    const specifier = statement.source.value;
    for (const binding of statement.specifiers) {
      if (
        binding.type === 'ImportDefaultSpecifier' &&
        /^(?:@[^/]+\/)?[^./][^/]*\/client(?:\/plugin)?$/.test(specifier)
      )
        factories.set(
          binding.local.name,
          specifier.replace(/\/client(?:\/plugin)?$/, ''),
        );
      if (
        specifier === '@nocobase/app-client/plugins' &&
        binding.type === 'ImportSpecifier' &&
        (binding.imported.type === 'Identifier'
          ? binding.imported.name
          : binding.imported.value) === 'defineClientPlugins'
      )
        definers.add(binding.local.name);
    }
  }
  const result: AppVitePluginRegistration[] = [];
  new Visitor({
    CallExpression(node) {
      if (node.callee.type !== 'Identifier' || !definers.has(node.callee.name))
        return;
      const [array] = node.arguments;
      if (array?.type !== 'ArrayExpression')
        throw new Error(
          `${file}: Vite contributions require a static defineClientPlugins array`,
        );
      for (const item of array.elements) {
        if (
          item?.type !== 'CallExpression' ||
          item.callee.type !== 'Identifier'
        )
          throw new Error(
            `${file}: Vite contributions require explicit plugin factory calls`,
          );
        const packageName = factories.get(item.callee.name);
        if (!packageName) continue;
        const [options] = item.arguments;
        const config =
          options?.type === 'ObjectExpression' ? literalObject(options) : null;
        result.push({
          packageName,
          ...(config === null ? {} : { config: Object.freeze(config) }),
        });
      }
    },
  }).visit(program);
  return result;
}

/**
 * Read a JSON-compatible literal, or report that it is not one.
 *
 * Factory arguments can hold runtime expressions. The Vite config process
 * only reads static values and never evaluates application code.
 */
function literalValue(node: Expression): { value: unknown } | null {
  if (
    node.type === 'Literal' &&
    (node.value === null ||
      typeof node.value === 'string' ||
      typeof node.value === 'number' ||
      typeof node.value === 'boolean')
  )
    return { value: node.value };
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0)
    return { value: node.quasis[0].value.cooked };
  if (
    node.type === 'UnaryExpression' &&
    node.operator === '-' &&
    node.argument.type === 'Literal' &&
    typeof node.argument.value === 'number'
  )
    return { value: -node.argument.value };
  if (node.type === 'ArrayExpression') {
    const items: unknown[] = [];
    for (const element of node.elements) {
      if (!element || element.type === 'SpreadElement') return null;
      const item = literalValue(element);
      if (!item) return null;
      items.push(item.value);
    }
    return { value: items };
  }
  if (node.type === 'ObjectExpression') {
    const record = literalObject(node);
    return record === null ? null : { value: record };
  }
  return null;
}

function literalObject(node: ObjectExpression): Record<string, unknown> | null {
  const entries: [string, unknown][] = [];
  for (const property of node.properties) {
    if (
      property.type !== 'Property' ||
      property.computed ||
      property.method ||
      property.shorthand ||
      property.kind !== 'init'
    )
      return null;
    const name = property.key;
    const key =
      name.type === 'Identifier'
        ? name.name
        : name.type === 'Literal' && typeof name.value === 'string'
          ? name.value
          : null;
    if (key === null) return null;
    const value = literalValue(property.value);
    if (!value) return null;
    entries.push([key, value.value]);
  }
  return Object.fromEntries(entries);
}

/**
 * Locate a registered package's manifest the way Node locates the package.
 *
 * Resolving `<name>/package.json` would go through the package's `exports`,
 * and a package is free not to export its manifest. Whether it offers a Vite
 * contribution is only a question about that map, so read the file directly
 * rather than letting one such package fail the application's Vite config.
 */
async function findPackageJson(
  appRoot: string,
  packageName: string,
): Promise<string> {
  for (let directory = path.resolve(appRoot); ;) {
    const candidate = path.join(
      directory,
      'node_modules',
      packageName,
      'package.json',
    );
    try {
      await fs.access(candidate);
      return candidate;
    } catch {
      // Keep walking up, as Node does for an unresolved bare specifier.
    }
    const parentDirectory = path.dirname(directory);
    if (parentDirectory === directory)
      throw new Error(
        `${packageName} is registered in client/plugins.ts but is not installed`,
      );
    directory = parentDirectory;
  }
}

export async function loadAppVitePlugins(
  options: LoadAppVitePluginsOptions,
): Promise<readonly PluginOption[]> {
  const parent = pathToFileURL(path.join(options.appRoot, 'package.json')).href;
  const result: PluginOption[] = [];
  for (const registration of await registrations(options.appRoot)) {
    const packageJson = JSON.parse(
      await fs.readFile(
        await findPackageJson(options.appRoot, registration.packageName),
        'utf8',
      ),
    ) as { exports?: Record<string, unknown> };
    if (!packageJson.exports || !Object.hasOwn(packageJson.exports, './vite'))
      continue;
    const entryUrl = resolve(`${registration.packageName}/vite`, parent);
    // Workspace exports can point to TypeScript with .js source specifiers.
    const entry = entryUrl.endsWith('.ts')
      ? (
          await runnerImport<{ default?: AppVitePluginFactory }>(
            fileURLToPath(entryUrl),
            { root: options.appRoot, configFile: false },
          )
        ).module
      : ((await import(entryUrl)) as { default?: AppVitePluginFactory });
    if (typeof entry.default !== 'function')
      throw new Error(
        `Vite contribution for ${registration.packageName} must default-export a factory`,
      );
    result.push(
      await entry.default({
        appRoot: options.appRoot,
        environment: options.environment,
        registration,
      }),
    );
  }
  return result;
}
