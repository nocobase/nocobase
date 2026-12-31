import { CHAT_AGENT_SCOPE } from './chat-agent-scope.js';
import { isDeepStrictEqual } from 'node:util';
import { WEB_SEARCH_TOOL } from '../../../shared/web-search.js';
import { registerSandboxTools } from '../sandbox/tools.js';
import type { Tool } from 'ai';
import type { ServiceResolver } from '@nocobase/service-provider';
import { invalid } from '../../kernel/errors.js';
import { isReasoningLevel, REASONING_LEVELS } from '../../../shared/models.js';
import { jsonSafe, strictJson } from './messages/json.js';
import type {
  OnlineAgentJson,
  OnlineAgentContext,
  OnlineAgentToolContext,
  OnlineAgentScope,
  OnlineAgentScopeProvider,
  OnlineAgentOptions,
  OnlineAgentConfig,
  OnlineAgentToolDefinition,
  OnlineAgentRegisteredTool,
} from './types.js';

/** Detect SDK result protocols without accidentally executing an accessor on a raw result. */
function resultMethod(value: unknown, key: string | symbol): boolean {
  if (
    value === null ||
    (typeof value !== 'object' && typeof value !== 'function')
  )
    return false;
  let current: object | null = value;
  while (current) {
    const descriptor = Object.getOwnPropertyDescriptor(current, key);
    if (descriptor) {
      if (!('value' in descriptor))
        throw invalid('Tool result protocols cannot use accessors.');
      return typeof descriptor.value === 'function';
    }
    current = Object.getPrototypeOf(current) as object | null;
  }
  return false;
}

const THINKING_INVALID = `thinking must be one of ${REASONING_LEVELS.join(', ')}.`;

/** A configuration about to run: one saved before the levels were these keeps another string, which never runs. */
export function assertRunnableThinking(config: OnlineAgentConfig): void {
  if (config.thinking !== undefined && !isReasoningLevel(config.thinking))
    throw invalid(`${THINKING_INVALID} Choose a thinking level again.`);
}

function supported(value: object) {
  if ('permissions' in value || 'toolApproval' in value)
    throw invalid(
      'Permission overrides and custom approval protocols are not supported.',
    );
}

/** Single effective selection for versioning, SDK binding, instructions and realtime projection. */
export function effectiveTools(config: OnlineAgentConfig): string[] {
  if (config.tool.includes(WEB_SEARCH_TOOL))
    throw invalid(
      'webSearch is reserved; enable it through webSearch configuration.',
    );
  return [
    ...new Set([
      ...config.tool,
      ...(config.webSearch ? [WEB_SEARCH_TOOL] : []),
    ]),
  ];
}
export class OnlineAgentConfigurator {
  private globals: (OnlineAgentScope | OnlineAgentScopeProvider)[] = [];
  private scopes = new Map<
    string,
    (OnlineAgentScope | OnlineAgentScopeProvider)[]
  >();
  private tools = new Map<string, OnlineAgentRegisteredTool>();

  constructor() {
    registerSandboxTools(this);
  }

  /**
   * Registers presets for every new conversation, for a prompt or tools the whole application shares. Runner
   * conversations read them too, so leave out tools only native conversations can use. Register once, at boot.
   *
   * A Scope only sets the initial configuration. It never protects a tool: every tool checks permission in `execute`.
   */
  registerOnlineAgentGlobalScope(
    ...scope: (OnlineAgentScope | OnlineAgentScopeProvider)[]
  ): void {
    scope.forEach((item) => {
      if (typeof item !== 'function') supported(item);
    });
    this.globals.push(...scope);
  }

  /**
   * Registers a named preset for new conversations: the prompt, tools, model and variables a business page, a
   * background job or a channel starts with. Register once, at boot.
   *
   * Any user of online chat can select any registered name. To limit who may, pass a function that checks permission
   * first and throws; a fixed object cannot. That stops creating a conversation with the Scope or switching to it, but
   * existing conversations keep their tools after a permission is revoked. A Scope never protects a tool: every tool
   * checks permission in `execute`.
   */
  registerOnlineAgentScope(
    name: string,
    ...scope: (OnlineAgentScope | OnlineAgentScopeProvider)[]
  ): void {
    if (this.scopes.has(name))
      throw invalid(`Scope ${name} is already registered.`);
    scope.forEach((item) => {
      if (typeof item !== 'function') supported(item);
    });
    this.scopes.set(name, scope);
  }

  /** Whether a scope of that name is registered. */
  hasScope(name: string): boolean {
    return this.scopes.has(name);
  }

  async refreshModels(
    context: OnlineAgentContext,
    previous: OnlineAgentConfig,
  ): Promise<OnlineAgentConfig> {
    if (previous.modelFromScope !== true || !previous.model?.length)
      throw invalid(
        'Only a model list recorded as scope-derived can be refreshed.',
      );

    const layers = [
      ...this.globals,
      ...previous.scope.flatMap((name) => this.scopeLayers(name)),
    ];
    let models: string[] | undefined;
    for (const layer of layers) {
      const scope =
        typeof layer === 'function'
          ? await layer({
              ...context,
              systemPrompt: previous.systemPrompt,
              variable: structuredClone(previous.variable),
            })
          : layer;
      supported(scope);
      if (scope.model !== undefined) models = [...scope.model];
    }
    if (!models?.length)
      throw invalid('The conversation scopes returned no allowed models.');
    return { ...structuredClone(previous), model: models };
  }

  private scopeLayers(name: string) {
    const found = this.scopes.get(name);
    if (!found) throw invalid(`Scope ${name} is not registered.`);
    return found;
  }

  /**
   * Registers a tool: a business API endpoint exposed to the model. The framework checks no business permission before
   * running it, so `execute` must check the current user's permission with `context.authorization` on every call,
   * read-only tools included. No Scope, prompt, `needsApproval` or `public` projection replaces that check.
   */
  registerTool<I, O extends OnlineAgentJson, C = OnlineAgentToolContext>(
    name: string,
    options: {
      version: string;
      definition:
        | OnlineAgentToolDefinition<I, O, C>
        | ((resolver: ServiceResolver) => OnlineAgentToolDefinition<I, O, C>);
    },
  ): void {
    if (
      !/^[a-zA-Z0-9_-]{1,64}$/u.test(name) ||
      !options.version ||
      this.tools.has(name)
    )
      throw invalid(`Invalid or duplicate tool ${name}.`);
    if (typeof options.definition !== 'function') supported(options.definition);
    if (
      typeof options.definition !== 'function' &&
      options.definition.needsApproval !== undefined &&
      options.definition.needsApproval !== false &&
      !options.definition.public
    )
      throw invalid(`Approval tool ${name} needs explicit public projections.`);
    let resolved: OnlineAgentToolDefinition<I, O, C> | undefined;
    this.tools.set(name, {
      version: options.version,
      resolve: (resolver) => {
        if (!resolved) {
          if (typeof options.definition === 'function' && !resolver)
            throw invalid(
              'A tool factory requires the application service resolver.',
            );
          const definition =
            typeof options.definition === 'function'
              ? options.definition(resolver!)
              : options.definition;
          supported(definition);
          if (
            definition.needsApproval !== undefined &&
            definition.needsApproval !== false &&
            !definition.public
          )
            throw invalid(
              `Approval tool ${name} needs explicit public projections.`,
            );
          if (typeof definition.execute !== 'function')
            throw invalid(`Tool ${name} needs an execute function.`);
          resolved = definition;
          Object.freeze(resolved);
        }
        return resolved as unknown as OnlineAgentToolDefinition<
          unknown,
          OnlineAgentJson,
          OnlineAgentToolContext
        >;
      },
    });
  }

  async resolve(
    context: OnlineAgentContext,
    options: OnlineAgentOptions,
    previous?: OnlineAgentConfig,
    http: boolean = false,
  ): Promise<OnlineAgentConfig> {
    return (await this.resolveSelection(context, options, previous, http))
      .config;
  }

  async resolveSelection(
    context: OnlineAgentContext,
    options: OnlineAgentOptions,
    previous?: OnlineAgentConfig,
    http: boolean = false,
  ): Promise<{ config: OnlineAgentConfig; hasModel: boolean }> {
    let hasModel = previous?.model !== undefined;
    let hasTools = previous !== undefined;
    supported(options);
    if (
      http &&
      (options.tool !== undefined ||
        options.skill !== undefined ||
        options.maxSteps !== undefined ||
        options.model !== undefined ||
        options.systemPromptTemplate !== undefined ||
        options.context?.systemPrompt !== undefined)
    )
      throw invalid(
        'HTTP configuration cannot override tools, models, step limits or system prompts.',
      );
    const supplied = http ? options.context?.variable : undefined;
    if (
      supplied !== undefined &&
      (!supplied || typeof supplied !== 'object' || Array.isArray(supplied))
    )
      throw invalid(
        'Business variables must be an object declared by a selected scope.',
      );
    const declared = new Set<string>();
    const resolved: OnlineAgentScope[] = [];
    let hasSelectedSchema = false;
    const result: OnlineAgentConfig = previous
      ? structuredClone(previous)
      : {
          scope: [],
          systemPrompt: '',
          tool: [],
          skill: [],
          toolVersions: {},
        };
    result.skill ??= [];
    const changedScopes =
      options.scope !== undefined &&
      !isDeepStrictEqual(options.scope, previous?.scope);
    // A retained list no longer belongs to the selected scopes when they change without supplying models.
    if (result.model?.length && changedScopes) result.modelFromScope = false;
    const layers: {
      value: OnlineAgentScope | OnlineAgentScopeProvider;
      selected: boolean;
      name?: string;
      /** A scope the configuration already had, visited again: its level does not replace the saved one. */
      revisited?: boolean;
    }[] = previous
      ? []
      : this.globals.map((value) => ({ value, selected: false }));
    // Only explicit HTTP variable changes revisit the selected scope declarations.
    const selectedScopes =
      options.scope ?? (supplied !== undefined ? previous?.scope : undefined);
    for (const name of selectedScopes ?? []) {
      const revisited =
        previous?.thinking !== undefined && previous.scope.includes(name);
      layers.push(
        ...this.scopeLayers(name).map((value) => ({
          value,
          selected: true,
          name,
          revisited,
        })),
      );
    }
    layers.push({ value: options, selected: false });
    const enteringPrompt = result.systemPrompt;
    // A variable update revisits the selected providers, but global configuration is a conversation snapshot.
    let globalSkills = previous?.skillSources?.global ?? [];
    let selectedSkills: string[] | undefined;
    let teamSkills: string[] = [];
    const addedScopes = options.scope?.filter(
      (name) => !previous?.scope.includes(name),
    );
    let switchSelectsSkills = false;
    for (const { value: layer, selected, revisited, name } of layers) {
      const current: OnlineAgentContext = {
        ...context,
        variable: result.variable,
        systemPrompt: enteringPrompt,
      };
      const scope = typeof layer === 'function' ? await layer(current) : layer;
      supported(scope);
      resolved.push(scope);
      const template = scope.systemPromptTemplate;
      if (
        selected &&
        template &&
        typeof template !== 'string' &&
        template.variableSchema
      ) {
        hasSelectedSchema = true;
        for (const key of Object.keys(template.variableSchema.shape))
          declared.add(key);
      }
      if (scope.context?.variable !== undefined && !(http && layer === options))
        result.variable = jsonSafe(scope.context.variable);
      if (scope.agentId !== undefined) {
        if (typeof scope.agentId !== 'string' || !scope.agentId.trim())
          throw invalid('Select a valid agentId.');
        result.agentId = scope.agentId;
      }
      if (scope.tool !== undefined) {
        result.tool = [...scope.tool];
        hasTools = true;
      }
      if (scope.skill !== undefined && layer !== options) {
        // A shared scope may be revisited along with a newly added page. Only the new
        // scopes replace an explicit selection; on removal or reordering, consider the remaining scopes.
        if (
          name !== undefined &&
          changedScopes &&
          (!addedScopes?.length || addedScopes.includes(name))
        )
          switchSelectsSkills = true;
        if (name === CHAT_AGENT_SCOPE) teamSkills = scope.skill;
        else if (selected) selectedSkills = scope.skill;
        else globalSkills = scope.skill;
      }
      if (scope.maxSteps !== undefined) {
        if (!Number.isSafeInteger(scope.maxSteps) || scope.maxSteps < 1)
          throw invalid('maxSteps must be a positive safe integer.');
        result.maxSteps = scope.maxSteps;
      }
      if (scope.model !== undefined) {
        result.model = [...scope.model];
        if (result.model.length) result.modelFromScope = layer !== options;
        else delete result.modelFromScope;
        hasModel = true;
      }
      if (layer === options) {
        // The caller's own choice, validated by its HTTP schema or typed in code, always applies.
        if (options.thinking !== undefined) result.thinking = options.thinking;
      } else if (scope.thinking !== undefined) {
        // A registered scope comes from code, possibly JavaScript or a provider function: checked once, here.
        if (!isReasoningLevel(scope.thinking)) throw invalid(THINKING_INVALID);
        // A scope sets the Agent's default; revisiting it for a later update keeps the level already saved.
        if (!revisited) result.thinking = scope.thinking;
      }
      if (scope.webSearch !== undefined) {
        if (typeof scope.webSearch !== 'boolean')
          throw invalid('webSearch must be a boolean.');
        result.webSearch = scope.webSearch;
      }
    }
    if (
      supplied !== undefined &&
      (!hasSelectedSchema ||
        Object.keys(supplied).some((key) => !declared.has(key)))
    )
      throw invalid(
        'Business variables must be declared by the selected scopes.',
      );
    const schemas = resolved.flatMap((scope) => {
      const template = scope.systemPromptTemplate;
      return template && typeof template !== 'string' && template.variableSchema
        ? [template.variableSchema]
        : [];
    });
    const raw = result.variable;
    if (supplied !== undefined || schemas.length) {
      if (
        raw !== undefined &&
        (raw === null || typeof raw !== 'object' || Array.isArray(raw))
      )
        throw invalid(
          'Business variables must be an object for template schemas.',
        );
      const candidate = { ...(raw ?? {}), ...(supplied ?? {}) };
      const normalized = new Map<string, OnlineAgentJson | undefined>();
      for (const schema of schemas) {
        const keys = Object.keys(schema.shape);
        const projected = Object.fromEntries(
          keys
            .filter((key) => Object.hasOwn(candidate, key))
            .map((key) => [key, candidate[key]]),
        );
        const parsed = schema.safeParse(projected);
        if (!parsed.success) {
          if (http)
            throw invalid(
              'Business variables do not match the selected scope schema.',
            );
          throw parsed.error;
        }
        for (const key of keys) {
          const value =
            parsed.data[key] === undefined
              ? undefined
              : jsonSafe(parsed.data[key]);
          if (
            normalized.has(key) &&
            !isDeepStrictEqual(normalized.get(key), value)
          )
            throw invalid(
              'Template schemas normalize the same business variable inconsistently.',
            );
          normalized.set(key, value);
        }
      }
      for (const [key, value] of normalized) {
        if (value === undefined) delete candidate[key];
        else candidate[key] = value;
      }
      result.variable = jsonSafe(candidate);
    }
    // Every template sees the same final variables, but its own detached copy.
    result.systemPrompt = enteringPrompt;
    for (const scope of resolved) {
      if (scope.context?.systemPrompt !== undefined)
        result.systemPrompt = scope.context.systemPrompt;
      const template = scope.systemPromptTemplate;
      if (typeof template === 'string') result.systemPrompt = template;
      else if (template)
        result.systemPrompt = template.template({
          ...context,
          variable:
            result.variable === undefined
              ? undefined
              : structuredClone(result.variable),
          systemPrompt: result.systemPrompt,
        });
    }
    const native = !result.agentId || result.agentId === 'online';
    // A legacy native snapshot only has the effective list. Keep it, including an empty
    // selection, until the caller explicitly sets skills; scope refreshes cannot recover its origin.
    if (
      !previous ||
      options.skill !== undefined ||
      (selectedScopes && (!native || previous.skillSources))
    ) {
      const explicitSkills =
        options.skill ??
        (switchSelectsSkills ? undefined : previous?.skillSources?.explicit);
      result.skill = [
        ...new Set(
          explicitSkills ?? [
            ...(selectedSkills ?? globalSkills),
            ...teamSkills,
          ],
        ),
      ];
      if (native)
        result.skillSources = {
          global: [...globalSkills],
          ...(explicitSkills ? { explicit: [...explicitSkills] } : {}),
        };
    }
    if (options.scope !== undefined) result.scope = [...options.scope];
    if (!hasTools && native) result.tool = ['bash', 'skill'];
    if (
      result.skill.length &&
      (!result.tool.includes('bash') || !result.tool.includes('skill'))
    )
      throw invalid('Selected skills require both bash and skill tools.');
    if (
      result.agentId &&
      result.agentId !== 'online' &&
      (result.skill.length ||
        result.tool.includes('bash') ||
        result.tool.includes('skill'))
    )
      throw invalid('Sandbox tools are only supported by the native backend.');
    if (result.webSearch && result.agentId && result.agentId !== 'online')
      throw invalid('Web search is only supported by the native backend.');
    result.toolVersions = Object.fromEntries(
      effectiveTools(result).map((name) => {
        const registered = this.tools.get(name);
        if (!registered) throw invalid(`Tool ${name} is not registered.`);
        return [name, registered.version];
      }),
    );
    jsonSafe(result);
    return { config: result, hasModel };
  }

  bind(
    config: OnlineAgentConfig,
    context: OnlineAgentToolContext,
    resolver: ServiceResolver | undefined,
    track: (task: Promise<unknown>) => void = () => {},
  ): Record<string, Tool<unknown, OnlineAgentJson, OnlineAgentToolContext>> {
    return Object.fromEntries(
      effectiveTools(config).map((name) => {
        const registered = this.tools.get(name);
        if (!registered || registered.version !== config.toolVersions[name])
          throw invalid(`Tool ${name} has changed or is unavailable.`);
        const definition = registered.resolve(resolver);
        const execute = definition.execute;
        const { public: _public, ...sdkDefinition } = definition;
        const bound = {
          ...sdkDefinition,
          ...(definition.toModelOutput
            ? {
                toModelOutput: (
                  options: Parameters<
                    NonNullable<typeof definition.toModelOutput>
                  >[0],
                ) =>
                  definition.toModelOutput!({
                    ...options,
                    input: structuredClone(options.input),
                    output: strictJson(options.output),
                  }),
              }
            : {}),
          execute: (input: unknown, options: Parameters<typeof execute>[1]) => {
            context.signal.throwIfAborted();
            const result = execute(input, options);
            if (resultMethod(result, Symbol.asyncIterator)) {
              const iterable = result as AsyncIterable<unknown>;
              let done!: () => void;
              track(
                new Promise<void>((resolve) => {
                  done = resolve;
                }),
              );
              return (async function* () {
                let yielded = false;
                try {
                  for await (const value of iterable) {
                    yield strictJson(
                      resultMethod(value, 'then') ? await value : value,
                    );
                    yielded = true;
                  }
                  if (!yielded)
                    throw invalid(
                      'A tool result stream must yield a JSON value.',
                    );
                } finally {
                  done();
                }
              })();
            }
            // Validate synchronous values before any caller can mutate them; await only SDK promises.
            const task = resultMethod(result, 'then')
              ? Promise.resolve(result).then(strictJson)
              : Promise.resolve(strictJson(result));
            track(task);
            return task;
          },
        } as Tool<unknown, OnlineAgentJson, OnlineAgentToolContext>;
        return [name, bound];
      }),
    );
  }

  toolDefinition(
    name: string,
    resolver?: ServiceResolver,
  ):
    | OnlineAgentToolDefinition<
        unknown,
        OnlineAgentJson,
        OnlineAgentToolContext
      >
    | undefined {
    return this.tools.get(name)?.resolve(resolver);
  }

  publicProjection(
    name: string,
    resolver?: ServiceResolver,
  ):
    | {
        input(value: unknown): OnlineAgentJson;
        output(value: unknown): OnlineAgentJson;
      }
    | undefined {
    return this.tools.get(name)?.resolve(resolver).public;
  }
}
