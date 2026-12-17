/**
 * What the MCP Server can offer: the application's command-line commands (`CliService.commandsOf`) a person may run,
 * grouped into modules by their first word (`issue:comment:add` is in `issue`), each with the input schema of the
 * operation it calls. A command that needs a local file, answers a download, is offered to runs only or performs an
 * action no credential may hold (`humanOnly`) is never an MCP action.
 */
import type { ApiDocument, CliCommand } from '@nocobase/app-server/router';

import type { McpSettings } from './config.js';
import { actionInputOf, operationOf, type ActionInput } from './schema.js';

/**
 * Modules that run the application rather than its business. They are open like any other module, since the caller's
 * permissions and the API key's scope decide what they reach; the settings page only lists them apart.
 */
export const SYSTEM_MODULES: ReadonlySet<string> = new Set([
  'agent',
  'api-key',
  'app',
  'auth',
  'authentication',
  'authorization',
  'cli',
  'config',
  'conversation',
  'database-explorer',
  'file',
  'foundation',
  'mcp',
  'model',
  'notification',
  'plugin',
  'run',
  'runner',
  'runtime',
  'scheduler',
  'service',
  'skill',
  'user',
  'variable',
  'web-push',
]);

export type ModuleCategory = 'business' | 'system';

export const moduleCategoryOf = (module: string): ModuleCategory =>
  SYSTEM_MODULES.has(module) ? 'system' : 'business';

/** One action of the MCP Server: a command, with the operation's input schema. */
export interface McpAction {
  /** The command's id, such as `issue:comment:add`. */
  readonly actionId: string;
  readonly module: string;
  readonly summary: string;
  readonly description?: string;
  readonly method: CliCommand['method'];
  readonly readOnly: boolean;
  readonly destructive: boolean;
  /** Whether its operation takes no credential at all, so no route guard can refuse a key. */
  readonly anonymous: boolean;
  readonly command: CliCommand;
  readonly input: ActionInput;
}

/** One module: what its actions are about. */
export interface McpModule {
  readonly module: string;
  readonly name: string;
  readonly description: string;
  readonly category: ModuleCategory;
}

export interface McpCatalog {
  readonly actions: ReadonlyMap<string, McpAction>;
  readonly modules: ReadonlyMap<string, McpModule>;
}

/** Repository reads travel as `POST` (`findMany`, `findOne`, `count`, `aggregate`, …) and still only read. */
const REPOSITORY_READS = new Set([
  'findMany',
  'findOne',
  'count',
  'aggregate',
  'groupBy',
  'exists',
]);

const DESTRUCTIVE_WORDS = new Set([
  'delete',
  'remove',
  'destroy',
  'revoke',
  'reset',
  'purge',
  'clear',
]);

/**
 * Whether `command` only reads: a `GET` or a repository read. The action it needs does not decide: a `POST` that needs
 * only `…/read`, such as checking a model, still does something.
 */
export function isReadOnlyCommand(command: CliCommand): boolean {
  if (command.method === 'GET') return true;
  const last = command.path.split('/').at(-1) ?? '';
  return (
    command.method === 'POST' &&
    REPOSITORY_READS.has(last.split(':').at(-1) ?? last)
  );
}

/** Whether `command` removes or resets something: a `DELETE`, one that asks first, or one whose last word says so. */
export function isDestructiveCommand(command: CliCommand): boolean {
  if (isReadOnlyCommand(command)) return false;
  if (command.method === 'DELETE' || command.confirm) return true;
  return DESTRUCTIVE_WORDS.has(command.id.split(':').at(-1) ?? '');
}

/** The security scheme an API key satisfies (`@nocobase/app-plugin-api-keys`). */
export const API_KEY_SCHEME = 'apiKeyAuth';

type SecurityRequirements = readonly Readonly<Record<string, unknown>>[];

/** Whether `security` lets a request without any credential in: no requirement, or an empty one. */
const takesNoCredential = (security: SecurityRequirements | undefined) =>
  !security ||
  security.length === 0 ||
  security.some((requirement) => Object.keys(requirement).length === 0);

/**
 * Whether an API key can authenticate a request with `security`, the operation's requirements or else the document's:
 * a public operation (no requirement, or an empty one) or one that lists the API key scheme. A route only a signed-in
 * session reaches, such as `[{ cookieAuth: [] }]`, cannot run over MCP, which only takes API keys.
 */
export function acceptsApiKey(
  security: SecurityRequirements | undefined,
): boolean {
  return (
    takesNoCredential(security) ||
    (security ?? []).some((requirement) => API_KEY_SCHEME in requirement)
  );
}

/** Whether `command` can run over MCP at all, whoever calls. */
export function isMcpEligible(
  command: CliCommand,
  humanOnly: (action: string) => boolean,
  security?: SecurityRequirements,
): boolean {
  if (!command.identities.includes('person')) return false;
  if (!acceptsApiKey(security)) return false;
  if (command.action && humanOnly(command.action)) return false;
  // Offered to holders of any of these actions: when no credential may hold any of them, no API key may run it.
  if (command.requiresAny?.length && command.requiresAny.every(humanOnly))
    return false;
  if (command.output.kind === 'download') return false;
  if (command.body?.media === 'multipart/form-data') return false;
  // A required local file (an upload, a ticket's file, changed files) cannot travel as JSON.
  return !command.parameters.some(
    (parameter) =>
      parameter.in === 'file' &&
      parameter.required &&
      !parameter.ticket?.optional,
  );
}

/** Words a module id spells that read as acronyms. */
const ACRONYMS = new Set(['ai', 'api', 'cli', 'id', 'mcp', 'sso', 'url']);

const humanize = (module: string): string =>
  module
    .split('-')
    .map((word) =>
      ACRONYMS.has(word)
        ? word.toUpperCase()
        : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(' ');

interface DocumentTag {
  readonly name: string;
  readonly description?: string;
}

/** The modules and actions `commands` give, for `document`. */
export function buildCatalog(
  document: ApiDocument,
  commands: readonly CliCommand[],
  humanOnly: (action: string) => boolean,
): McpCatalog {
  const actions = new Map<string, McpAction>();
  const tagsOf = new Map<string, Map<string, number>>();
  const summariesOf = new Map<string, string[]>();
  const documentSecurity = (document as { security?: SecurityRequirements })
    .security;
  for (const command of commands) {
    const operation = operationOf(document, command) as
      { security?: SecurityRequirements; tags?: string[] } | undefined;
    if (
      !isMcpEligible(
        command,
        humanOnly,
        operation?.security ?? documentSecurity,
      )
    )
      continue;
    const [module = command.id] = command.id.split(':');
    const readOnly = isReadOnlyCommand(command);
    const security = operation?.security ?? documentSecurity;
    actions.set(command.id, {
      actionId: command.id,
      module,
      summary: command.summary,
      ...(command.description ? { description: command.description } : {}),
      method: command.method,
      readOnly,
      destructive: isDestructiveCommand(command),
      anonymous: takesNoCredential(security),
      command,
      input: actionInputOf(document, command),
    });
    const tag = operation?.tags?.[0];
    if (tag) {
      const counts = tagsOf.get(module) ?? new Map<string, number>();
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
      tagsOf.set(module, counts);
    }
    const summaries = summariesOf.get(module) ?? [];
    summaries.push(command.summary);
    summariesOf.set(module, summaries);
  }
  const tags = new Map(
    ((document.tags ?? []) as DocumentTag[]).map((tag) => [tag.name, tag]),
  );
  const modules = new Map<string, McpModule>();
  for (const module of [...summariesOf.keys()].sort()) {
    const counts = [...(tagsOf.get(module) ?? new Map<string, number>())].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    );
    const tag = counts[0] ? tags.get(counts[0][0]) : undefined;
    const summaries = summariesOf.get(module) ?? [];
    const description =
      tag?.description?.trim().split('\n')[0] ||
      summaries.slice(0, 3).join('; ') + (summaries.length > 3 ? '; …' : '');
    modules.set(module, {
      module,
      name: humanize(module),
      description,
      category: moduleCategoryOf(module),
    });
  }
  return { actions, modules };
}

/** Whether the settings expose `module`: every module, business or system, unless a manager switched it off. */
export function isModuleOpen(settings: McpSettings, module: string): boolean {
  return !settings.excludedModules.includes(module);
}

/** Whether `action` is offered under `settings`: its module open, and only reads in read-only mode. */
export function isActionOpen(
  settings: McpSettings,
  action: McpAction,
): boolean {
  return (
    isModuleOpen(settings, action.module) &&
    (!settings.readOnly || action.readOnly)
  );
}
