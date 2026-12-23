/**
 * What external CLI access can offer: every command (`CliService.commandsOf`) offered to a person, grouped into
 * modules by its first word (`issue:comment:add` -> `issue`). Unlike MCP, the CLI supports file uploads, downloads and
 * signed-in session routes, so every person command is included.
 */
import type { ApiDocument, CliCommand } from '@nocobase/app-server/router';

import {
  isDestructiveCommand,
  isReadOnlyCommand,
  moduleCategoryOf,
  type ModuleCategory,
} from '../mcp/catalog.js';
import { operationOf } from '../mcp/schema.js';
import type { CliAccessSettings } from './config.js';

export interface CliCatalogCommand {
  readonly commandId: string;
  readonly command: string;
  readonly module: string;
  readonly summary: string;
  readonly description?: string;
  readonly method: CliCommand['method'];
  readonly path: string;
  readonly readOnly: boolean;
  readonly destructive: boolean;
  readonly source: CliCommand;
}

export interface CliCatalogModule {
  readonly module: string;
  readonly name: string;
  readonly description: string;
  readonly category: ModuleCategory;
}

export interface CliCatalogRouteMatcher {
  readonly method: CliCommand['method'];
  /** Path without base path, e.g. `/api/users/{id}`. */
  readonly pattern: RegExp;
  readonly staticSegments: number;
  readonly totalSegments: number;
  readonly command: CliCatalogCommand;
}

export interface CliCatalog {
  readonly commands: ReadonlyMap<string, CliCatalogCommand>;
  readonly modules: ReadonlyMap<string, CliCatalogModule>;
  readonly matchers: readonly CliCatalogRouteMatcher[];
}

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

/** The module id of a command id (`issue:comment:add` -> `issue`). */
export function cliModuleOf(commandId: string): string {
  const index = commandId.indexOf(':');
  return index >= 0 ? commandId.slice(0, index) : commandId;
}

/** Whether `command` can be offered to external CLI callers (any person-facing command). */
export function isCliEligible(command: CliCommand): boolean {
  return command.identities.includes('person');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
}

function compilePathPattern(
  commandPath: string,
  basePath: string,
): {
  readonly pattern: RegExp;
  readonly staticSegments: number;
  readonly totalSegments: number;
} {
  const base = basePath.replace(/\/+$/u, '');
  const stripped =
    base && commandPath.startsWith(`${base}/`)
      ? commandPath.slice(base.length)
      : commandPath;
  const normalized = stripped.replace(/\/+$/u, '') || '/';
  const segments = normalized.split('/').filter(Boolean);
  let staticSegments = 0;
  const regexParts = segments.map((segment) => {
    if (segment.startsWith('{') && segment.endsWith('}')) {
      return '[^/]+';
    }
    staticSegments += 1;
    return escapeRegExp(segment);
  });
  return {
    pattern: new RegExp(`^/${regexParts.join('/')}/?$`, 'u'),
    staticSegments,
    totalSegments: segments.length,
  };
}

/** Builds the CLI module/command catalog and HTTP route matchers from `document` and `commands`. */
export function buildCliCatalog(
  document: ApiDocument,
  commands: readonly CliCommand[],
  basePath: string = '',
): CliCatalog {
  const entries = new Map<string, CliCatalogCommand>();
  const tagsOf = new Map<string, Map<string, number>>();
  const summariesOf = new Map<string, string[]>();
  const matchers: CliCatalogRouteMatcher[] = [];

  for (const source of commands) {
    if (!isCliEligible(source)) continue;
    const module = cliModuleOf(source.id);
    const readOnly = isReadOnlyCommand(source);
    const entry: CliCatalogCommand = {
      commandId: source.id,
      command: source.id.split(':').join(' '),
      module,
      summary: source.summary,
      ...(source.description ? { description: source.description } : {}),
      method: source.method,
      path: source.path,
      readOnly,
      destructive: isDestructiveCommand(source),
      source,
    };
    entries.set(source.id, entry);
    const compiled = compilePathPattern(source.path, basePath);
    matchers.push({
      method: source.method,
      pattern: compiled.pattern,
      staticSegments: compiled.staticSegments,
      totalSegments: compiled.totalSegments,
      command: entry,
    });
    const operation = operationOf(document, source) as
      { tags?: string[] } | undefined;
    const tag = operation?.tags?.[0];
    if (tag) {
      const counts = tagsOf.get(module) ?? new Map<string, number>();
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
      tagsOf.set(module, counts);
    }
    const summaries = summariesOf.get(module) ?? [];
    summaries.push(source.summary);
    summariesOf.set(module, summaries);
  }

  // Prefer more specific static routes over parameterized siblings.
  matchers.sort(
    (a, b) =>
      b.staticSegments - a.staticSegments || b.totalSegments - a.totalSegments,
  );

  const tags = new Map(
    ((document.tags ?? []) as DocumentTag[]).map((tag) => [tag.name, tag]),
  );
  const modules = new Map<string, CliCatalogModule>();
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
  return { commands: entries, modules, matchers };
}

/** Matches an incoming API request `(method, path)` against the CLI catalog. */
export function matchCliCatalogCommand(
  catalog: CliCatalog,
  method: string,
  requestPath: string,
  basePath: string = '',
): CliCatalogCommand | undefined {
  // Hono answers HEAD with the GET route.
  const upper = method.toUpperCase().replace(/^HEAD$/u, 'GET');
  const base = basePath.replace(/\/+$/u, '');
  const stripped =
    base && requestPath.startsWith(`${base}/`)
      ? requestPath.slice(base.length)
      : requestPath;
  for (const matcher of catalog.matchers) {
    if (matcher.method !== upper) continue;
    if (matcher.pattern.test(stripped)) return matcher.command;
  }
  return undefined;
}

/** Whether `settings` expose `module`. */
export function isCliModuleOpen(
  settings: Pick<CliAccessSettings, 'excludedModules'>,
  module: string,
): boolean {
  return !settings.excludedModules.includes(module);
}

/** Whether `command` is open under `settings`: module open, and only reads in read-only mode. */
export function isCliCommandOpen(
  settings: Pick<CliAccessSettings, 'readOnly' | 'excludedModules'>,
  command: Pick<CliCatalogCommand, 'module' | 'readOnly'>,
): boolean {
  return (
    isCliModuleOpen(settings, command.module) &&
    (!settings.readOnly || command.readOnly)
  );
}

/** Filters `CliCommand` entries for an external CLI manifest according to `settings`. */
export function filterCliCommandsBySettings(
  commands: readonly CliCommand[],
  settings: Pick<CliAccessSettings, 'readOnly' | 'excludedModules'>,
): readonly CliCommand[] {
  return commands.filter((command) => {
    if (!isCliModuleOpen(settings, cliModuleOf(command.id))) return false;
    if (settings.readOnly && !isReadOnlyCommand(command)) return false;
    return true;
  });
}
