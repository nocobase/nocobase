// Which packages an application's CLI composition root registers.
//
// `plugin inspect`, the App Foundation plugins page and `pnpm build` all answer it here, so they never disagree. A
// source checkout's `cli/plugins.ts` is parsed without running the application's source: the members of the
// array passed to `defineCliPlugins([...])`, each traced to the `<package>/cli` default import it names. A deployment
// has no TypeScript and no `cli/plugins.ts`, so `pnpm build` writes the answer for the source into
// `dist/cli/plugins.json`, which a deployment reads instead.
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { ArrayExpression, Expression, Program } from 'oxc-parser';

/** The registration list `pnpm build` writes beside the compiled CLI, relative to the deployment's root. */
export const CLI_PLUGIN_REGISTRATIONS_FILE = 'cli/plugins.json';

/** What `cli/plugins.json` holds. */
export interface CliPluginRegistrationsManifest {
  /** The packages `cli/plugins.ts` registers, in registration order. */
  readonly plugins: readonly string[];
}

const CLI_SUFFIX = '/cli';
const REGISTER_CALL = 'defineCliPlugins';

/**
 * The packages `sourceText`, a `cli/plugins.ts`, passes to `defineCliPlugins([...])`, in array order. An import the array does not use registers nothing,
 * and neither does anything inside a comment, a string, a template literal or a regular expression.
 */
export async function listCliPluginRegistrations(
  sourceText: string,
  options: { readonly appRoot: string },
): Promise<string[]> {
  try {
    createRequire(path.join(options.appRoot, 'package.json')).resolve(
      'typescript/package.json',
    );
  } catch (cause) {
    throw new Error(
      `TypeScript is not installed in ${options.appRoot}, so cli/plugins.ts cannot be read.`,
      { cause },
    );
  }
  const { parseSync } = await import('oxc-parser');
  const { program } = parseSync('plugins.ts', sourceText);
  const imports = new Map<string, string>();
  for (const statement of program.body) {
    if (statement.type !== 'ImportDeclaration') continue;
    const binding = statement.specifiers.find(
      (item) => item.type === 'ImportDefaultSpecifier',
    );
    if (binding) imports.set(binding.local.name, statement.source.value);
  }
  const registered: string[] = [];
  for (const element of registrationArray(program)?.elements ?? []) {
    if (element?.type !== 'Identifier') continue;
    const specifier = imports.get(element.name);
    if (!specifier?.endsWith(CLI_SUFFIX)) continue;
    const packageName = specifier.slice(0, -CLI_SUFFIX.length);
    if (!registered.includes(packageName)) registered.push(packageName);
  }
  return registered;
}

/**
 * The packages the application at `appRoot` registers in its CLI: parsed from `cli/plugins.ts` in a source checkout,
 * read from the `cli/plugins.json` a build wrote in a deployment, and none when it has no CLI composition root at all.
 * `undefined` means it cannot be told: a deployment whose build predates `cli/plugins.json` has a compiled
 * `cli/plugins.js` but no list, and reading nothing there would report every CLI-only plugin as not enabled.
 */
export async function readCliPluginRegistrations(
  appRoot: string,
): Promise<string[] | undefined> {
  const source = path.join(appRoot, 'cli', 'plugins.ts');
  if (existsSync(source))
    return listCliPluginRegistrations(await readFile(source, 'utf8'), {
      appRoot,
    });
  const manifest = path.join(appRoot, CLI_PLUGIN_REGISTRATIONS_FILE);
  if (!existsSync(manifest))
    return existsSync(path.join(appRoot, 'cli', 'plugins.js')) ? undefined : [];
  const parsed: unknown = JSON.parse(await readFile(manifest, 'utf8'));
  const plugins = (parsed as Partial<CliPluginRegistrationsManifest> | null)
    ?.plugins;
  if (
    !Array.isArray(plugins) ||
    !plugins.every((name) => typeof name === 'string')
  )
    throw new Error(`${manifest} must hold { "plugins": [package names] }.`);
  return [...plugins];
}

/**
 * The array the module's default export is built from: `export default defineCliPlugins([...])`, or a top-level
 * `const` initialized with that call and exported as the default, as both templates write it. A call anywhere else —
 * inside a function, a branch or another variable — registers nothing, since it is not what the CLI loads.
 */
function registrationArray(program: Program): ArrayExpression | undefined {
  const exported = defaultExport(program);
  if (!exported) return undefined;
  const value = unwrap(exported);
  const expression =
    value.type === 'Identifier'
      ? topLevelInitializer(program, value.name)
      : value;
  const call = expression && unwrap(expression);
  if (
    call?.type !== 'CallExpression' ||
    call.callee.type !== 'Identifier' ||
    call.callee.name !== REGISTER_CALL ||
    call.arguments.length !== 1 ||
    call.arguments[0].type !== 'ArrayExpression'
  )
    return undefined;
  return call.arguments[0];
}

/** The expression or identifier exported as the module's default. */
function defaultExport(program: Program): Expression | undefined {
  for (const statement of program.body) {
    if (statement.type === 'ExportDefaultDeclaration') {
      const { declaration } = statement;
      if (
        declaration.type !== 'FunctionDeclaration' &&
        declaration.type !== 'ClassDeclaration' &&
        declaration.type !== 'TSInterfaceDeclaration'
      )
        return declaration;
    }
    if (statement.type === 'ExportNamedDeclaration' && !statement.source) {
      const specifier = statement.specifiers.find(
        ({ exported }) =>
          (exported.type === 'Identifier' ? exported.name : exported.value) ===
          'default',
      );
      if (specifier?.local.type === 'Identifier') return specifier.local;
    }
  }
  return undefined;
}

function topLevelInitializer(
  program: Program,
  name: string,
): Expression | undefined {
  for (const statement of program.body) {
    if (statement.type !== 'VariableDeclaration') continue;
    for (const { id, init } of statement.declarations) {
      if (id.type === 'Identifier' && id.name === name)
        return init ?? undefined;
    }
  }
  return undefined;
}

function unwrap(expression: Expression): Expression {
  while (
    expression.type === 'ParenthesizedExpression' ||
    expression.type === 'TSAsExpression' ||
    expression.type === 'TSSatisfiesExpression' ||
    expression.type === 'TSNonNullExpression'
  )
    expression = expression.expression;
  return expression;
}
