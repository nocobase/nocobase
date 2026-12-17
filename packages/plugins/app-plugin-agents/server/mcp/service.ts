/**
 * The application's MCP Server (`/api/mcp`): three meta-tools over the application's command-line commands, so an AI
 * client discovers what it may do (`list_modules`, `list_actions`) and does it (`invoke_action`) without a tool per
 * route. Every call runs as the caller: the actions offered are the ones its CLI manifest offers, and each invocation
 * is an ordinary request to the route with the caller's own credential, which enforces its permissions again.
 */
import { randomUUID } from 'node:crypto';

import { createRedactor } from '@nocobase/agent-protocol';
import type {
  ApiDocument,
  CliCaller,
  CliCommand,
} from '@nocobase/app-server/router';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  type CallToolResult,
  type Tool,
} from '@modelcontextprotocol/sdk/types.js';

import type { CallerIdentity } from '../core/callers/index.js';
import {
  buildCatalog,
  isActionOpen,
  isModuleOpen,
  type McpAction,
  type McpCatalog,
} from './catalog.js';
import { mcpSettingsOf, type McpConfig, type McpSettings } from './config.js';
import { MAX_PAGE_SIZE, PAGE_SIZE_FIELDS } from './schema.js';

/** The most actions `list_actions` answers at once. */
export const MAX_LISTED_ACTIONS = 50;

/** The most characters of a response `invoke_action` passes on; the rest is cut with a notice. */
export const MAX_RESPONSE_CHARS: number = 64 * 1024;

export const MCP_SERVER_NAME = 'nocobase-app';

/** The three meta-tools. */
export const MCP_TOOLS: readonly [
  'list_modules',
  'list_actions',
  'invoke_action',
] = ['list_modules', 'list_actions', 'invoke_action'];

export interface McpServiceOptions {
  /** `agents.mcp` as configured now. */
  readonly config: () => McpConfig | undefined;
  readonly document: () => Promise<ApiDocument>;
  readonly commandsOf: (document: ApiDocument) => readonly CliCommand[];
  /** The commands `caller` is offered, the way its CLI manifest offers them. */
  readonly offeredTo: (
    document: ApiDocument,
    caller: CliCaller,
  ) => readonly CliCommand[];
  /** The manifest caller of a person, with the business actions it holds; undefined while the CLI is not bound. */
  readonly callerOf: (
    identity: CallerIdentity,
  ) => Promise<CliCaller | undefined>;
  /** Whether no credential may hold `action`. */
  readonly humanOnly: (action: string) => boolean;
  /** Sends a request to the application's own router; the path is below its base path. */
  readonly dispatch: (request: Request) => Promise<Response>;
  /**
   * Whether the route `request` names admits its credential, without running it (`Auth.admits`): false when the
   * route refuses scoped credentials, undefined when that cannot be told. Absent without authentication.
   */
  readonly admits?: (request: Request) => Promise<boolean | undefined>;
  /** The application's base path, such as `/main`, or `''`. */
  readonly basePath: string;
  readonly version?: string;
}

/** Who calls, and how its requests are sent again. */
export interface McpCall {
  readonly caller: CliCaller;
  /** The headers that carry the caller's credential and language, copied onto every invocation. */
  readonly headers: Readonly<Record<string, string>>;
  /** The origin the caller reached the application at; invocations go to it, so origin checks see the same site. */
  readonly origin: string;
  /**
   * Whether the API key carries its own permissions (a scoped key). Such a key is offered only the commands that name
   * the actions it holds: a command naming none would otherwise reach it whatever its scope.
   */
  readonly scoped?: boolean;
  /**
   * Whether authentication counts the credential as scoped (`Auth.isScopedSession`): a scoped key or a service
   * account's key. A route that does not take scoped credentials refuses it, so its actions are left out.
   */
  readonly scopedSession?: boolean;
  readonly signal?: AbortSignal;
}

export interface McpService {
  settings(): McpSettings;
  /** The manifest caller of `identity`; undefined while the application's CLI is not bound. */
  callerOf(identity: CallerIdentity): Promise<CliCaller | undefined>;
  /** Every action and module any person could be offered, for the settings page. */
  catalog(): Promise<McpCatalog>;
  /** Answers one Streamable HTTP request (stateless) for `call`. */
  handle(request: Request, call: McpCall): Promise<Response>;
  /** The tools as a fresh server for `call` describes and runs them; for tests and the handler. */
  server(call: McpCall): Server;
}

const TOOLS: readonly Tool[] = [
  {
    name: 'list_modules',
    title: 'List modules',
    description:
      'Lists the modules of this application you can use through MCP, with how many actions each has. Start here, then call list_actions for the modules you need.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description:
            'Only modules whose id, name or description contains this text.',
        },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'list_actions',
    title: 'List actions',
    description: `Lists the actions you can invoke, with each one's full input schema (JSON Schema). Give modules, a query, or both; at most ${MAX_LISTED_ACTIONS} actions are returned, so narrow the query when the result is truncated.`,
    inputSchema: {
      type: 'object',
      properties: {
        modules: {
          type: 'array',
          items: { type: 'string' },
          description: 'Module ids from list_modules.',
        },
        query: {
          type: 'string',
          description:
            'Only actions whose id, summary or description contains this text.',
        },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'invoke_action',
    title: 'Invoke an action',
    description:
      "Invokes one action from list_actions with your own permissions. input must match the action's inputSchema. Actions marked destructive remove or reset data: confirm with the user first.",
    inputSchema: {
      type: 'object',
      properties: {
        actionId: {
          type: 'string',
          description: 'The actionId from list_actions.',
        },
        input: {
          type: 'object',
          description: "The action's input, as its inputSchema describes.",
          additionalProperties: true,
        },
      },
      required: ['actionId'],
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
      openWorldHint: false,
    },
  },
];

const text = (value: unknown): CallToolResult => ({
  content: [
    {
      type: 'text',
      text: typeof value === 'string' ? value : JSON.stringify(value, null, 2),
    },
  ],
});

const failure = (
  code: string,
  message: string,
  status?: number,
): CallToolResult => ({
  ...text({ error: { code, message, ...(status ? { status } : {}) } }),
  isError: true,
});

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

const matches = (
  query: string | undefined,
  ...values: (string | undefined)[]
): boolean => {
  if (!query?.trim()) return true;
  const needle = query.trim().toLowerCase();
  return values.some((value) => value?.toLowerCase().includes(needle));
};

/** A path or query value as text: a string, a number or a boolean as such, anything else as JSON. */
const scalar = (value: unknown): string =>
  typeof value === 'string'
    ? value
    : typeof value === 'number' || typeof value === 'boolean'
      ? String(value)
      : JSON.stringify(value);

/**
 * `value` with page sizes above `MAX_PAGE_SIZE` lowered to it. A string counts as the number it reads as, the way the
 * route coerces it, so `"+500"`, `" 500 "` and `"5e2"` are lowered too.
 */
function capPageSize(name: string, value: unknown): unknown {
  if (!PAGE_SIZE_FIELDS.has(name)) return value;
  if (typeof value === 'number')
    return Number.isFinite(value)
      ? Math.min(value, MAX_PAGE_SIZE)
      : MAX_PAGE_SIZE;
  if (typeof value === 'string' && value.trim() !== '') {
    const number = Number(value);
    if (!Number.isNaN(number))
      return String(
        Number.isFinite(number)
          ? Math.min(number, MAX_PAGE_SIZE)
          : MAX_PAGE_SIZE,
      );
  }
  return value;
}

/**
 * A path parameter as one encoded segment; undefined for a value that would not stay one: empty, `.` or `..`, which a
 * URL resolves into another path, and so another route than the action's.
 */
function pathSegment(value: unknown): string | undefined {
  const raw = scalar(value);
  if (raw === '' || raw === '.' || raw === '..') return undefined;
  return encodeURIComponent(raw);
}

/**
 * The response body, read up to `MAX_RESPONSE_CHARS` and cut there with a notice; the rest is never read, so a large
 * or endless answer costs no more than the limit.
 */
async function readLimited(response: Response): Promise<string> {
  if (!response.body) return '';
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let body = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return body + decoder.decode();
    body += decoder.decode(value, { stream: true });
    if (body.length > MAX_RESPONSE_CHARS) {
      void reader.cancel().catch(() => undefined);
      return `${body.slice(0, MAX_RESPONSE_CHARS)}\n\n[Truncated: the response is longer than ${MAX_RESPONSE_CHARS} characters and only the first ${MAX_RESPONSE_CHARS} are shown. Ask for less, such as a smaller page or fewer fields.]`;
    }
  }
}

/** Whether `url`'s path is `path` as written: no segment was resolved away. */
const keepsPath = (url: string, path: string): boolean =>
  new URL(url).pathname === path;

const badPath = (): { error: CallToolResult } => ({
  error: failure(
    'INVALID_ARGUMENT',
    'A path input cannot be empty, "." or "..".',
  ),
});

/** A path parameter's stand-in for an admission probe, which only needs the route the path matches. */
const PROBE_SEGMENT = '0';

export function createMcpService(options: McpServiceOptions): McpService {
  const catalogs = new WeakMap<ApiDocument, McpCatalog>();
  /**
   * Whether each action's route admits a scoped credential, by action id, per catalog: every scoped credential meets
   * the same route guards, so each route is probed once.
   */
  const admissions = new WeakMap<
    McpCatalog,
    Map<string, Promise<boolean | undefined>>
  >();
  const redactor = createRedactor();
  const base = options.basePath.replace(/\/+$/u, '');

  const settings = () => mcpSettingsOf(options.config());

  async function catalog(): Promise<McpCatalog> {
    const document = await options.document();
    let built = catalogs.get(document);
    if (!built) {
      built = buildCatalog(
        document,
        options.commandsOf(document),
        options.humanOnly,
      );
      catalogs.set(document, built);
    }
    return built;
  }

  /**
   * The actions `call`'s caller may invoke now: offered to it, open under the current settings, and, for a scoped
   * credential, served by a route that takes one.
   */
  async function available(call: McpCall): Promise<McpAction[]> {
    const document = await options.document();
    const built = await catalog();
    const current = settings();
    const result: McpAction[] = [];
    for (const command of options.offeredTo(document, call.caller)) {
      if (call.scoped && !command.action && !command.requiresAny?.length)
        continue;
      const action = built.actions.get(command.id);
      if (action && isActionOpen(current, action)) result.push(action);
    }
    if (!call.scopedSession || !options.admits) return result;
    const admitted = await Promise.all(
      result.map((action) => admitsScoped(built, action, call)),
    );
    return result.filter((_, index) => admitted[index] !== false);
  }

  /** Whether `action`'s route takes a scoped credential such as `call`'s; undefined when it cannot be told. */
  function admitsScoped(
    built: McpCatalog,
    action: McpAction,
    call: McpCall,
  ): Promise<boolean | undefined> {
    if (action.anonymous || !options.admits) return Promise.resolve(true);
    let known = admissions.get(built);
    if (!known) {
      known = new Map();
      admissions.set(built, known);
    }
    let answer = known.get(action.actionId);
    if (!answer) {
      let path = action.command.path.replace(/\{[^}]+\}/gu, PROBE_SEGMENT);
      if (base && path.startsWith(`${base}/`)) path = path.slice(base.length);
      answer = options
        .admits(
          new Request(`${call.origin}${path}`, {
            method: action.command.method,
            headers: call.headers,
          }),
        )
        .catch(() => undefined);
      known.set(action.actionId, answer);
      // Only a route's own answer is kept; one that could not be told is asked again next time.
      const cache = known;
      void answer.then((value) => {
        if (value === undefined) cache.delete(action.actionId);
      });
    }
    return answer;
  }

  function listModules(
    actions: readonly McpAction[],
    built: McpCatalog,
    args: Record<string, unknown>,
  ) {
    const query = typeof args.query === 'string' ? args.query : undefined;
    const counts = new Map<string, number>();
    for (const action of actions)
      counts.set(action.module, (counts.get(action.module) ?? 0) + 1);
    const modules = [...counts]
      .map(([id, actionCount]) => ({ ...built.modules.get(id)!, actionCount }))
      .filter((module) =>
        matches(query, module.module, module.name, module.description),
      )
      .sort((a, b) =>
        a.category === b.category
          ? a.module.localeCompare(b.module)
          : a.category === 'business'
            ? -1
            : 1,
      );
    return { modules, readOnly: settings().readOnly };
  }

  function listActions(
    actions: readonly McpAction[],
    args: Record<string, unknown>,
  ): CallToolResult {
    const modules = Array.isArray(args.modules)
      ? args.modules.filter(
          (module): module is string => typeof module === 'string',
        )
      : undefined;
    const query =
      typeof args.query === 'string' && args.query.trim()
        ? args.query
        : undefined;
    if (!modules?.length && !query)
      return failure(
        'INVALID_ARGUMENT',
        'Give modules (from list_modules), a query, or both.',
      );
    const found = actions.filter(
      (action) =>
        (!modules?.length || modules.includes(action.module)) &&
        matches(query, action.actionId, action.summary, action.description),
    );
    return text({
      total: found.length,
      truncated: found.length > MAX_LISTED_ACTIONS,
      actions: found.slice(0, MAX_LISTED_ACTIONS).map((action) => ({
        actionId: action.actionId,
        module: action.module,
        summary: action.summary,
        ...(action.description ? { description: action.description } : {}),
        method: action.method,
        readOnly: action.readOnly,
        destructive: action.destructive,
        inputSchema: action.input.schema,
      })),
    });
  }

  async function invoke(
    call: McpCall,
    args: Record<string, unknown>,
  ): Promise<CallToolResult> {
    const actionId = typeof args.actionId === 'string' ? args.actionId : '';
    if (args.input !== undefined && !isObject(args.input))
      return failure('INVALID_ARGUMENT', 'input must be an object.');
    const input: Record<string, unknown> = isObject(args.input)
      ? args.input
      : {};
    // Settings may have changed since list_actions: check again, for this call.
    const current = settings();
    if (!current.enabled)
      return failure('MCP_DISABLED', 'The MCP Server is disabled.', 404);
    const built = await catalog();
    const action = built.actions.get(actionId);
    if (!action)
      return failure(
        'MCP_ACTION_NOT_FOUND',
        `No action ${JSON.stringify(actionId)}; call list_actions to find one.`,
        404,
      );
    if (!isModuleOpen(current, action.module))
      return failure(
        'MCP_MODULE_CLOSED',
        `The module ${action.module} is not open to MCP clients.`,
        403,
      );
    if (current.readOnly && !action.readOnly)
      return failure(
        'MCP_READ_ONLY',
        'The MCP Server only runs actions that read; this one changes data.',
        403,
      );
    const offered = (await available(call)).some(
      (item) => item.actionId === actionId,
    );
    if (!offered)
      return failure(
        'MCP_ACTION_FORBIDDEN',
        'You may not perform this action.',
        403,
      );
    const request = await requestOf(call, action, input);
    if ('error' in request) return request.error;
    const response = await options.dispatch(request.request);
    const body = redactor.text(await readLimited(response));
    const result = text(
      body || `${response.status} ${response.statusText}`.trim(),
    );
    return response.status >= 400 ? { ...result, isError: true } : result;
  }

  async function requestOf(
    call: McpCall,
    action: McpAction,
    input: Record<string, unknown>,
  ): Promise<{ request: Request } | { error: CallToolResult }> {
    const { command } = action;
    const { fields, wholeBody } = action.input;
    let path = command.path;
    if (base && path.startsWith(`${base}/`)) path = path.slice(base.length);
    const query = new URLSearchParams();
    let body: unknown = wholeBody ? input.body : undefined;
    const spread: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(input)) {
      const location = fields[name];
      if (value === undefined) continue;
      if (location === 'path') {
        const segment = pathSegment(value);
        if (segment === undefined) return badPath();
        path = path.replace(`{${name}}`, segment);
      } else if (location === 'query') {
        const capped = capPageSize(name, value);
        for (const item of Array.isArray(capped) ? capped : [capped])
          query.append(name, scalar(item));
      } else if (location === 'body') {
        spread[name] = capPageSize(name, value);
      } else if (!(wholeBody && name === 'body')) {
        return {
          error: failure(
            'INVALID_ARGUMENT',
            `Unknown input ${JSON.stringify(name)}; see the action's inputSchema.`,
          ),
        };
      }
    }
    // A page size left out is sent at the cap, unless the operation's own default is already within it.
    for (const name of action.input.pageSizes) {
      if (input[name] !== undefined) continue;
      if (fields[name] === 'query') query.set(name, String(MAX_PAGE_SIZE));
      else if (fields[name] === 'body') spread[name] = MAX_PAGE_SIZE;
    }
    const missing = path.match(/\{([^}]+)\}/u);
    if (missing)
      return {
        error: failure(
          'INVALID_ARGUMENT',
          `Missing input ${JSON.stringify(missing[1])}.`,
        ),
      };
    if (!wholeBody && (Object.keys(spread).length > 0 || command.body))
      body = spread;
    if (isObject(body))
      for (const name of PAGE_SIZE_FIELDS)
        if (name in body) body[name] = capPageSize(name, body[name]);
    const headers: Record<string, string> = {
      ...call.headers,
      accept: 'application/json',
      'x-nocobase-client': 'mcp',
    };
    // A body field filled from a read of the resource first, such as its current revision.
    const binding = command.readBinding;
    if (binding && isObject(body) && body[binding.bodyField] === undefined) {
      let readPath = binding.path;
      if (base && readPath.startsWith(`${base}/`))
        readPath = readPath.slice(base.length);
      for (const [param, from] of Object.entries(binding.params)) {
        const segment = pathSegment(input[from] ?? '');
        if (segment === undefined) return badPath();
        readPath = readPath.replace(`{${param}}`, segment);
      }
      if (!keepsPath(`${call.origin}${readPath}`, readPath)) return badPath();
      const read = await options.dispatch(
        new Request(`${call.origin}${readPath}`, {
          method: 'GET',
          headers,
          signal: call.signal,
        }),
      );
      if (read.ok) {
        const answer = (await read.json().catch(() => undefined)) as
          Record<string, unknown> | undefined;
        const data = isObject(answer?.data) ? answer.data : answer;
        if (isObject(data) && data[binding.responseField] !== undefined)
          body[binding.bodyField] = data[binding.responseField];
      }
    }
    const operationKey =
      command.idempotency?.header ?? action.input.operationKeyHeader;
    if (operationKey)
      headers[operationKey.toLowerCase()] = `${Date.now()}.${randomUUID()}`;
    const send = body !== undefined && command.method !== 'GET';
    if (send) headers['content-type'] = 'application/json';
    const search = query.toString();
    if (!keepsPath(`${call.origin}${path}`, path)) return badPath();
    return {
      request: new Request(
        `${call.origin}${path}${search ? `?${search}` : ''}`,
        {
          method: command.method,
          headers,
          ...(send ? { body: JSON.stringify(body) } : {}),
          signal: call.signal,
        },
      ),
    };
  }

  function server(call: McpCall): Server {
    const mcp = new Server(
      {
        name: MCP_SERVER_NAME,
        title: 'NocoBase',
        version: options.version ?? '1.0.0',
      },
      {
        capabilities: { tools: {} },
        instructions:
          'Use list_modules to see what this NocoBase application offers, list_actions to read the input schema of the actions you need, then invoke_action. Every call runs with the permissions of the API key you connected with.',
      },
    );
    mcp.setRequestHandler(ListToolsRequestSchema, () => ({
      tools: settings().readOnly
        ? TOOLS.map((tool) =>
            tool.name === 'invoke_action'
              ? {
                  ...tool,
                  annotations: {
                    ...tool.annotations,
                    readOnlyHint: true,
                    destructiveHint: false,
                  },
                }
              : tool,
          )
        : [...TOOLS],
    }));
    mcp.setRequestHandler(
      CallToolRequestSchema,
      async (request): Promise<CallToolResult> => {
        const args: Record<string, unknown> = request.params.arguments ?? {};
        switch (request.params.name) {
          case 'list_modules':
            return text(
              listModules(await available(call), await catalog(), args),
            );
          case 'list_actions':
            return listActions(await available(call), args);
          case 'invoke_action':
            return invoke(call, args);
          default:
            return failure(
              'INVALID_ARGUMENT',
              `Unknown tool ${JSON.stringify(request.params.name)}.`,
            );
        }
      },
    );
    return mcp;
  }

  async function handle(request: Request, call: McpCall): Promise<Response> {
    const mcp = server(call);
    const transport = new WebStandardStreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
    await mcp.connect(transport);
    try {
      return await transport.handleRequest(request);
    } finally {
      void mcp.close();
    }
  }

  return { settings, callerOf: options.callerOf, catalog, handle, server };
}
