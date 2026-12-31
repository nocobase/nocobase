import { existsSync, globSync, readdirSync, readFileSync } from 'node:fs';
import ts from 'typescript6';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CONFIG_ROOT_FILE,
  configTemplateFile,
  isForwardingConfigFile,
  listConfigSections,
  readPluginAppConfig,
} from '../packages/app/app-server/src/plugins/config-entries.ts';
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
// Remove the three legacy registerProvider bridges in phase 4C.
const notificationAllowlist = new Set([
  'plugins/app-plugin-notification-in-app/server/compatibility.ts',
  'plugins/app-plugin-notification-providers/server/compatibility.ts',
  'plugins/app-plugin-notification-web-push/server/compatibility.ts',
]);
const pluginExports = new Set([
  'default',
  'NotificationProvider',
  'NotificationProviderApplicationConfig',
  'notificationServerLocales',
  'notificationAccess',
  'NOTIFICATION_ACCESS',
]);
export function importsLegacyNotification(source, path) {
  if (
    notificationAllowlist.has(path) ||
    !source.includes('@nocobase/app-plugin-notification')
  )
    return false;
  const file = ts.createSourceFile('server.ts', source, ts.ScriptTarget.Latest);
  const legacy = (node) =>
    node &&
    ts.isStringLiteral(node) &&
    /^@nocobase\/app-plugin-notification(?:\/server)?$/u.test(node.text);
  function visit(node) {
    if (ts.isModuleDeclaration(node) && legacy(node.name)) return true;
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      if (!legacy(node.moduleSpecifier)) return false;
      const names = ts.isImportDeclaration(node)
        ? node.importClause?.namedBindings
        : node.exportClause;
      if (!names) return ts.isExportDeclaration(node);
      return (
        !names.elements ||
        names.elements.some(
          (item) => !pluginExports.has((item.propertyName ?? item.name).text),
        )
      );
    }
    if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        node.expression.getText(file) === 'require') &&
      legacy(node.arguments[0])
    )
      return true;
    if (ts.isImportTypeNode(node) && legacy(node.argument.literal)) return true;
    return ts.forEachChild(node, visit);
  }
  return !!visit(file);
}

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

/** The sections a source lists in `requiredConfigSections`, on a plugin declaration or a provider class. */
export function requiredConfigSections(source) {
  if (!source.includes('requiredConfigSections')) return [];
  const sections = [];
  const visit = (node) => {
    if (
      (ts.isPropertyAssignment(node) || ts.isPropertyDeclaration(node)) &&
      node.name.getText(file) === 'requiredConfigSections' &&
      node.initializer
    ) {
      const list = ts.isAsExpression(node.initializer)
        ? node.initializer.expression
        : node.initializer;
      if (ts.isArrayLiteralExpression(list))
        for (const item of list.elements)
          if (ts.isStringLiteralLike(item)) sections.push(item.text);
    }
    ts.forEachChild(node, visit);
  };
  const file = ts.createSourceFile('source.ts', source, ts.ScriptTarget.Latest);
  visit(file);
  return sections;
}

function unwrapExpression(node) {
  let current = node;
  while (
    ts.isParenthesizedExpression(current) ||
    ts.isAsExpression(current) ||
    ts.isSatisfiesExpression(current)
  ) {
    current = current.expression;
  }
  return current;
}

/** The name of an object member, written as an identifier or a string; undefined for a computed one. */
function memberName({ name }) {
  return name && (ts.isIdentifier(name) || ts.isStringLiteralLike(name))
    ? name.text
    : undefined;
}

/** The section names in the `config` object of a `defineServerPlugin()` argument. */
function configSectionNames(argument) {
  const definition = unwrapExpression(argument);
  if (!ts.isObjectLiteralExpression(definition)) return [];
  return definition.properties
    .filter(
      (property) =>
        ts.isPropertyAssignment(property) && memberName(property) === 'config',
    )
    .map((property) => unwrapExpression(property.initializer))
    .filter(ts.isObjectLiteralExpression)
    .flatMap((config) => config.properties)
    .filter(
      (property) =>
        ts.isPropertyAssignment(property) ||
        ts.isShorthandPropertyAssignment(property) ||
        ts.isMethodDeclaration(property),
    )
    .map(memberName)
    .filter((name) => name !== undefined);
}

/** The sections a source declares in `defineServerPlugin({ config: { <section>: ... } })`. */
export function declaredPluginConfigSections(source) {
  if (!source.includes('defineServerPlugin') || !source.includes('config'))
    return [];
  const sections = [];
  const visit = (node) => {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'defineServerPlugin' &&
      node.arguments.length > 0
    )
      sections.push(...configSectionNames(node.arguments[0]));
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile('source.ts', source, ts.ScriptTarget.Latest));
  return sections;
}

/** Whether `files` publishes a path, by naming it or a directory above it. */
function isPublished(files, path) {
  return (files ?? []).some((entry) => {
    const listed = entry.replace(/^\.\//u, '').replace(/\/(?:\*\*?)?$/u, '');
    return path === listed || path.startsWith(`${listed}/`);
  });
}

/**
 * Checks `nocobase.appConfig`, from which `plugin register` creates the plugin's file under `server/config/`.
 *
 * `readTemplate` returns the text of a file in the plugin's package, `manifestOf` another plugin's manifest, and
 * `templateSections` are the sections the Default template registers itself.
 */
export function appConfigErrors(
  plugin,
  {
    required = [],
    declaredConfigSections = [],
    templateSections = new Set(),
    readTemplate,
    manifestOf,
  },
) {
  let config;
  try {
    config = readPluginAppConfig(plugin);
  } catch (error) {
    return [error.message];
  }
  const errors = [];
  const declared = new Set(declaredConfigSections);
  for (const section of new Set(required))
    if (
      !templateSections.has(section) &&
      !declared.has(section) &&
      config?.namespace !== section
    )
      errors.push(
        `requiredConfigSections names "${section}", which Default does not register: declare it in defineServerPlugin({ config }) or nocobase.appConfig`,
      );
  if (!config) return errors;

  const file = configTemplateFile(config);
  const source = readTemplate(file);
  if (source === undefined)
    errors.push(`nocobase.appConfig: ${file} does not exist`);
  // Customizing belongs to the application: a template with logic of its own drifts from the plugin once copied.
  else if (
    !isForwardingConfigFile(source, plugin.name, { allowComments: true })
  )
    errors.push(
      `${file} must only export the plugin's own configuration factory by default, without arguments or other code`,
    );
  if (!isPublished(plugin.files, file))
    errors.push(`files must publish ${file}, for example with "templates"`);
  if (config.replaces !== undefined) {
    let replaced;
    try {
      replaced = readPluginAppConfig(manifestOf(config.replaces));
    } catch {
      // Reported for that plugin.
    }
    if (replaced?.namespace !== config.namespace)
      errors.push(
        `nocobase.appConfig.replaces: ${config.replaces} does not declare the "${config.namespace}" section`,
      );
  }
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

  const templateSections = new Set(
    listConfigSections(
      readFileSync(join(templateRoot, CONFIG_ROOT_FILE), 'utf8'),
    ),
  );
  if (templateSections.size === 0)
    throw new Error(`Cannot read the sections of ${CONFIG_ROOT_FILE}.`);
  const manifestOf = (name) => {
    const file = join(root, 'plugins', basename(name), 'package.json');
    return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  };

  for (const file of globSync(
    '{plugins,examples}/*/server/**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs}',
    {
      cwd: root,
      exclude: ['**/node_modules/**', '**/dist/**', '**/coverage/**'],
    },
  )) {
    const path = file.replaceAll('\\', '/');
    if (
      importsLegacyNotification(readFileSync(join(root, file), 'utf8'), path)
    ) {
      console.error(
        `packages/${path}: import notification services and contracts from @nocobase/notification`,
      );
      process.exitCode = 1;
    }
  }

  for (const entry of readdirSync(join(root, 'plugins'), {
    withFileTypes: true,
  })) {
    if (!entry.isDirectory()) continue;
    const manifest = join('plugins', entry.name, 'package.json');
    const path = join(root, manifest);
    if (!existsSync(path)) continue;
    const cwd = join(root, 'plugins', entry.name);
    const required = [];
    const declaredConfigSections = [];
    for (const file of globSync('**/*.{ts,tsx,js,jsx,mts,cts,mjs,cjs}', {
      cwd,
      exclude: [
        '**/node_modules/**',
        '**/dist/**',
        '**/coverage/**',
        '.agents/**',
      ],
    })) {
      const source = readFileSync(join(cwd, file), 'utf8');
      if (file.startsWith('server/') && !/(?:^|\/)tests\//u.test(file)) {
        required.push(...requiredConfigSections(source));
        declaredConfigSections.push(...declaredPluginConfigSections(source));
      }
      if (importsSchedulerTokens(source)) {
        console.error(
          `packages/plugins/${entry.name}/${file}: register schedules through @nocobase/app-server/jobs instead of Scheduler tokens`,
        );
        process.exitCode = 1;
      }
    }
    const plugin = JSON.parse(readFileSync(path, 'utf8'));
    for (const error of [
      ...policyErrors(plugin, template, registrations),
      ...appConfigErrors(plugin, {
        required,
        declaredConfigSections,
        templateSections,
        readTemplate: (file) =>
          existsSync(join(cwd, file))
            ? readFileSync(join(cwd, file), 'utf8')
            : undefined,
        manifestOf,
      }),
    ]) {
      console.error(`packages/${manifest}: ${error}`);
      process.exitCode = 1;
    }
  }
}
