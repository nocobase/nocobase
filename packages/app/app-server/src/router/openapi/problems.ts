import type { OpenAPIV3_1 } from 'openapi-types';
import type { Application } from '../../application/index.js';
import { deriveCommandWords, kebabCase } from '../cli/derive.js';
import {
  findApiRoutesMissingAgentAccess,
  httpMethods,
  inspectApiRoutes,
  toOpenApiPath,
  type ApiDocument,
  type ApiRouteDeclaration,
} from './document.js';
import { findApiDocumentSchemaProblems } from './schema.js';
import { apiDocsToken } from './service.js';

export interface ApiDocumentProblem {
  readonly message: string;
  readonly fix: string;
}

export interface FindApiDocumentProblemsOptions {
  /** Check only endpoints owned or overridden by the application and the schemas they use. */
  readonly applicationOnly?: boolean;
  /** Use an already generated document, such as when also exporting it. */
  readonly document?: ApiDocument;
}

function operationKey({
  method,
  path,
}: Pick<ApiRouteDeclaration, 'method' | 'path'>): string {
  return `${method} ${toOpenApiPath(path)}`;
}

const RUN_ACTION_EXEMPT = new Set(['cliGetManifest', 'cliGetReference']);

const openApiFixes = Object.freeze({
  undeclared:
    'Add describeRoute({ tags, summary, operationId, responses }) to the route, after its authentication and ' +
    'permission middleware and before its apiValidator(...) calls, with tags the plugin name in PascalCase and an ' +
    'operationId of namespace + verb + resource. Only a route the specification lets you hide (the application ' +
    'shell, a browser-only flow, the docs routes, a transport endpoint, an unconfigured fallback) takes ' +
    'describeRoute({ hide: true }) instead, with a comment saying why.',
  forwarded:
    'A runtime dispatcher forwards this path to something the document cannot describe. Register a Hono router ' +
    'whose routes declare describeRoute(...) instead: through authz.routes.add(path, createRouteHandler(router)) ' +
    "for the authorization plugin, or apiDocs.addApiRouter({ owner, prefix, scope, router }) for a plugin's own " +
    'dispatcher. A route declared outside the forwarded path is never reached: move it under that path or delete it.',
  missing:
    'Complete its describeRoute(...): tags is the plugin name in PascalCase, summary an English verb phrase, and ' +
    'operationId namespace + verb + resource in camelCase, such as ordersListOrders.',
  duplicate:
    'Rename one of the two operationIds. They are unique across the application, so start each with the namespace ' +
    'of the plugin that owns the route.',
  runAction:
    "Declare the route’s business action in describeRoute(...), for example ...cliRoute({ action: 'orders/read' }). " +
    'Use the registered resource ID and action name. Include the action in the ' +
    'configuration of each agent whose runs should be allowed to call the route. ' +
    'Check that permission in the route’s guard or handler. ' +
    'If the route only acts on the calling run itself, such as its own context, conversation, or attachments, ' +
    "use the agents plugin's RUN_SELF_ACTION ('agents.runs/self'), which every run holds. " +
    'Never use it for a route that reads or changes business data.',
  agentRead:
    'For an application-owned read route, declare runToken in its own security, accept scoped credentials, and ' +
    "map its CLI action to the route's permission. To keep it closed to agents, set 'x-agent-read-opt-out' " +
    "to a reason in the GET's own describeRoute(...), including when it is hidden.",
  schema:
    'A $ref points nowhere or a component has a generated name. Give a schema that several routes share a unique ' +
    ".meta({ ref: '<PluginName><Thing>' }) and do not reuse a ref for two different schemas; run " +
    'nocobase openapi check to see the same list.',
});

/** Checks the document served by the started application, with a remedy for every problem. */
export async function findApiDocumentProblems(
  app: Application,
  options: FindApiDocumentProblemsOptions = {},
): Promise<ApiDocumentProblem[]> {
  const document =
    options.document ??
    (await app.container.resolve(apiDocsToken).getDocument());
  const owned = options.applicationOnly
    ? new Set([
        ...app.ownApiRouters.flatMap((router) =>
          inspectApiRoutes(router).map(operationKey),
        ),
        ...app.overriddenApiRoutes.map(({ method, path }) =>
          operationKey({ method, path: path === '/' ? '/api' : `/api${path}` }),
        ),
      ])
    : undefined;
  const problems: ApiDocumentProblem[] = [];
  const declarations = new Map<string, ApiRouteDeclaration>();
  for (const route of inspectApiRoutes(app)) {
    const key = operationKey(route);
    if (route.declared) {
      if (!route.hidden) declarations.set(key, route);
      continue;
    }
    if (owned && !owned.has(key)) continue;
    problems.push(
      route.reason
        ? {
            message: `${route.method} ${route.path}: ${route.reason}`,
            fix: openApiFixes.forwarded,
          }
        : {
            message: `${route.method} ${route.path}: declares neither describeRoute({...}) nor describeRoute({ hide: true }).`,
            fix: openApiFixes.undeclared,
          },
    );
  }
  for (const { method, path } of findApiRoutesMissingAgentAccess(app)) {
    problems.push({
      message: `${method} ${path}: must declare runToken or an explicit agent read opt-out.`,
      fix: openApiFixes.agentRead,
    });
  }

  const seen = new Map<string, string>();
  const schemaPaths = owned ? new Map<string, Set<string>>() : undefined;
  for (const [path, item] of Object.entries(document.paths ?? {})) {
    for (const method of httpMethods) {
      const operation = item?.[method];
      if (!operation || typeof operation !== 'object') continue;
      const name = `${method.toUpperCase()} ${path}`;
      const selected = !owned || owned.has(name);
      if (selected) {
        if (schemaPaths) {
          const methods = schemaPaths.get(path) ?? new Set<string>();
          methods.add(method);
          schemaPaths.set(path, methods);
        }
        checkOperation(name, operation, declarations.get(name), problems);
      }
      const { operationId } = operation;
      if (typeof operationId !== 'string' || !operationId) continue;
      const first = seen.get(operationId);
      if (first) {
        if (selected || owned?.has(first)) {
          problems.push({
            message: `${name}: operationId ${operationId} is already used by ${first}.`,
            fix: openApiFixes.duplicate,
          });
        }
      } else {
        seen.set(operationId, name);
      }
    }
  }
  problems.push(
    ...findCliGroupProblems(document, (name) => !owned || owned.has(name)),
  );
  for (const problem of findApiDocumentSchemaProblems(document, schemaPaths)) {
    problems.push({ message: `schema: ${problem}`, fix: openApiFixes.schema });
  }
  return problems;
}

function checkOperation(
  name: string,
  operation: OpenAPIV3_1.OperationObject,
  declaration: ApiRouteDeclaration | undefined,
  problems: ApiDocumentProblem[],
): void {
  const { operationId, security, summary, tags } = operation;
  const cli = (
    operation as typeof operation & {
      'x-cli'?: false | { identities?: unknown; action?: unknown };
    }
  )['x-cli'];
  // The shared runToken transport also carries native OnlineAgent credentials. Only an explicit person-only
  // command excludes real Runs; its route guard still enforces that boundary at request time.
  const identities = cli ? cli.identities : undefined;
  const personOnly =
    Array.isArray(identities) &&
    identities.length === 1 &&
    identities[0] === 'person';
  if (
    (security ?? []).some((requirement) => 'runToken' in (requirement ?? {})) &&
    !personOnly &&
    !RUN_ACTION_EXEMPT.has(operationId ?? '') &&
    !(cli && cli.action)
  ) {
    problems.push({
      message: `${name}: accepts a run token but declares no business action.`,
      fix: openApiFixes.runAction,
    });
  }
  // Hono fills in an ID when the route omits it. An ID generated from the path is not a declaration.
  const declaredId = declaration ? declaration.operationId : operationId;
  const missing = [
    ...(Array.isArray(tags) && tags.length > 0 ? [] : ['tags']),
    ...(typeof summary === 'string' && summary.trim() ? [] : ['summary']),
    ...(typeof declaredId === 'string' && declaredId.trim() && operationId
      ? []
      : ['operationId']),
  ];
  if (missing.length > 0) {
    problems.push({
      message: `${name}: is documented without ${missing.join(', ')}.`,
      fix: openApiFixes.missing,
    });
  }
}

const CLI_METHODS = ['get', 'post', 'put', 'patch', 'delete'] as const;

/** `users` and `user` name the same resource. */
const sameNoun = (word: string, group: string): boolean =>
  word === group || word === `${group}s` || `${word}s` === group;

/**
 * A route that leaves its CLI command to be derived is named after its tag (`GET /api/users/{userId}` → `users get`).
 * Beside routes of the same tag that name theirs (`user list`), it forms a group of its own in the CLI and MCP.
 */
function findCliGroupProblems(
  document: ApiDocument,
  selected: (name: string) => boolean,
): ApiDocumentProblem[] {
  const collections = new Set(
    Object.entries(document.paths ?? {})
      .filter(([, item]) => item?.get)
      .map(([path]) => path),
  );
  const tags = new Map<
    string,
    { groups: Set<string>; derived: { name: string; words: string[] }[] }
  >();
  for (const [path, item] of Object.entries(document.paths ?? {})) {
    for (const method of CLI_METHODS) {
      const operation = item?.[method];
      if (!operation || typeof operation !== 'object') continue;
      const cli = (
        operation as typeof operation & {
          'x-cli'?: false | { command?: string; hidden?: boolean };
        }
      )['x-cli'];
      const tag = operation.tags?.[0];
      if (cli === false || cli?.hidden || !tag) continue;
      const entry = tags.get(tag) ?? { groups: new Set(), derived: [] };
      tags.set(tag, entry);
      const group = cli?.command?.trim().split(/\s+/u)[0];
      if (group) entry.groups.add(kebabCase(group));
      else
        entry.derived.push({
          name: `${method.toUpperCase()} ${path}`,
          words: deriveCommandWords(method, path, tag, collections),
        });
    }
  }
  const problems: ApiDocumentProblem[] = [];
  for (const [tag, { groups, derived }] of tags) {
    if (groups.size === 0) continue;
    const named = [...groups].sort();
    const listed = named.map((group) => `\`${group}\``).join(', ');
    for (const { name, words } of derived) {
      if (!selected(name)) continue;
      const [noun = '', ...rest] = words;
      // The group a sibling uses for the same resource, else the tag's first one: `users get` → `user get`.
      const group =
        named.find((candidate) => sameNoun(noun, candidate)) ?? named[0];
      if (rest[0] !== undefined && sameNoun(rest[0], group)) rest.shift();
      const command = [group, ...rest].join(' ');
      problems.push({
        message:
          `${name}: the other ${tag} routes name their CLI commands under ${listed}, but this one names none, ` +
          `so the CLI and MCP derive \`${words.join(' ')}\` from the tag and list it as a separate \`${noun}\` group.`,
        fix:
          `Add ...cliRoute({ command: '${command}' }) to this route's describeRoute(...), adjusting the words if ` +
          `another name under ${listed} fits better, so it is listed beside the other ${tag} commands. If the route ` +
          'should not be a CLI or MCP command, add ...cliRoute(false) instead. Within one tag, every route names its ' +
          'command or none does.',
      });
    }
  }
  return problems;
}
