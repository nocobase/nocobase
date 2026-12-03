/**
 * The model services and agents the application's configuration defines (`agents.modelServices` and
 * `agents.agents`, see `docs/agents-config.md`), read into what the plugin serves. Pure: it reads no database and
 * calls no provider. A problem in one item leaves that item out and is listed (`problems`), never thrown, so one
 * mistake does not stop the application.
 */
import {
  AGENT_TOOLS,
  TOOL_EFFORTS,
  type AgentTool,
} from '@nocobase/agent-protocol';

import { agentNameOf } from '../../../shared/model-catalog.js';
import {
  MODEL_KINDS,
  REASONING_LEVELS,
  type ModelKind,
} from '../../../shared/models.js';
import type { I18nText } from '../../../shared/i18n.js';
import { chatAgentId, runnerAgentId } from './agent.service.js';

/** Text the configuration gives as one string, or one per locale (`{ en-US: …, zh-CN: … }`). */
export type LocalizedInput = string | Readonly<Record<string, string>>;

export interface ServiceDefinitionInput {
  readonly provider?: string;
  readonly title?: LocalizedInput;
  readonly baseUrl?: string | null;
  readonly apiKey?: string | null;
  readonly apiKeyEnv?: string;
  readonly enabled?: boolean;
  readonly models?: readonly {
    readonly value?: string;
    readonly label?: string;
    readonly kind?: string;
    readonly dimensions?: number | null;
  }[];
}

export interface AgentDefinitionInput {
  readonly chat?: { readonly service?: string; readonly model?: string };
  readonly coding?: { readonly tool?: string; readonly model?: string };
  readonly name?: LocalizedInput;
  readonly nameText?: { readonly key?: string; readonly ns?: string };
  readonly description?: LocalizedInput;
  readonly descriptionText?: { readonly key?: string; readonly ns?: string };
  readonly effort?: string | null;
  readonly webSearch?: boolean;
  readonly permissionMode?: string;
  readonly chatRoles?: readonly string[] | null;
  readonly enabled?: boolean;
}

/** `agents.modelServices`: `false` or `true` as always, or the services the configuration defines. */
export type ModelServicesInput =
  | boolean
  | {
      readonly enabled?: boolean;
      readonly services?: Readonly<Record<string, ServiceDefinitionInput>>;
    };

export interface DefinitionsInput {
  readonly modelServices?: ModelServicesInput;
  readonly agents?: Readonly<Record<string, AgentDefinitionInput>>;
  readonly defaultAgent?: string;
  readonly legacyDatabase?: boolean;
}

export interface ConfiguredModel {
  readonly value: string;
  readonly label: string;
  readonly kind: ModelKind;
  readonly dimensions: number | null;
}

export interface ConfiguredService {
  readonly name: string;
  /** Its title in the fallback language; `titleText` carries each locale's. */
  readonly title: string;
  readonly titleText: I18nText | null;
  readonly provider: string;
  readonly baseUrl: string | null;
  /** The key read from `apiKeyEnv` or `apiKey`; null when neither gives one. */
  readonly apiKey: string | null;
  readonly enabled: boolean;
  readonly models: readonly ConfiguredModel[];
}

interface ConfiguredAgentBase {
  readonly key: string;
  readonly id: string;
  /** The name in the fallback language; `nameText` carries each locale's or a translation key. */
  readonly name: string | null;
  readonly nameText: I18nText | null;
  readonly description: string | null;
  readonly descriptionText: I18nText | null;
  readonly effort: string | null;
  readonly chatRoles: readonly string[] | null;
  readonly enabled: boolean;
}

export interface ConfiguredChatAgent extends ConfiguredAgentBase {
  readonly kind: 'chat';
  readonly modelService: string;
  readonly model: string;
  readonly webSearch: boolean;
}

export interface ConfiguredCodingAgent extends ConfiguredAgentBase {
  readonly kind: 'coding';
  readonly tool: AgentTool;
  readonly model: string;
  readonly permissionMode: 'plan' | 'acceptEdits' | 'bypass';
}

export type ConfiguredAgent = ConfiguredChatAgent | ConfiguredCodingAgent;

/** One thing wrong in the configuration: where (`agents.agents.daily.chat`) and what. */
export interface DefinitionProblem {
  readonly path: string;
  readonly message: string;
  /** `warning` keeps the item; `error` leaves it out. */
  readonly level: 'error' | 'warning';
}

export interface AgentDefinitions {
  /** Whether model services are on at all (`modelServices: false` turns them off). */
  readonly servicesEnabled: boolean;
  readonly services: readonly ConfiguredService[];
  readonly agents: readonly ConfiguredAgent[];
  /** The id of the team default Agent the configuration names; null when it names none. */
  readonly defaultAgentId: string | null;
  /** Whether the services and agents stored before are still read. */
  readonly legacyDatabase: boolean;
  /** Whether the configuration defines any agent: runtimes' reports then create none. */
  readonly agentsConfigured: boolean;
  /** Whether the configuration defines any service. */
  readonly servicesConfigured: boolean;
  readonly problems: readonly DefinitionProblem[];
}

export interface DefinitionsEnvironment {
  /** Whether a provider type is registered, and whether it needs a key. */
  readonly provider: (type: string) => {
    readonly keyRequired: boolean;
    readonly kinds: readonly ModelKind[];
  } | null;
  /** An environment variable. */
  readonly env: (name: string) => string | undefined;
}

const PERMISSION_MODES = ['plan', 'acceptEdits', 'bypass'] as const;
const CHAT_EFFORTS: readonly string[] = REASONING_LEVELS.filter(
  (level) => level !== 'provider-default',
);
const KEY = /^[A-Za-z0-9][\w.-]{0,63}$/u;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

/**
 * A localized text: the fallback (`en-US`, else the first written) and, with more than one locale, each locale's as
 * an `I18nText` whose `ns` is empty (plain text, shown as its key by clients that know no `values`).
 */
export function localized(value: unknown): {
  readonly text: string | null;
  readonly i18n: I18nText | null;
} {
  if (typeof value === 'string') return { text: text(value), i18n: null };
  if (!isRecord(value)) return { text: null, i18n: null };
  const values: Record<string, string> = {};
  for (const [locale, item] of Object.entries(value)) {
    const entry = text(item);
    if (entry) values[locale] = entry;
  }
  const entries = Object.values(values);
  const fallback = values['en-US'] ?? entries[0];
  if (fallback === undefined) return { text: null, i18n: null };
  return {
    text: fallback,
    i18n: entries.length > 1 ? { key: fallback, ns: '', values } : null,
  };
}

function translationKey(value: unknown): I18nText | null {
  if (!isRecord(value)) return null;
  const key = text(value.key);
  const ns = typeof value.ns === 'string' ? value.ns : null;
  return key && ns !== null ? { key, ns } : null;
}

/** Reads `agents.modelServices` and `agents.agents`; see the file's comment. */
/** What is assumed of a provider not registered yet: any kind, and no key required. */
const ANY_PROVIDER: {
  readonly keyRequired: boolean;
  readonly kinds: readonly ModelKind[];
} = {
  keyRequired: false,
  kinds: MODEL_KINDS,
};

/**
 * The configured services whose provider is still not registered, as problems: read when asked, after every plugin
 * had the chance to register its provider. Such a service fails when called.
 */
export function unregisteredProviders(
  definitions: Pick<AgentDefinitions, 'services'>,
  provider: DefinitionsEnvironment['provider'],
): DefinitionProblem[] {
  return definitions.services
    .filter((service) => !provider(service.provider))
    .map((service) => ({
      path: `agents.modelServices.services.${service.name}.provider`,
      message: `No model provider "${service.provider}" is registered.`,
      level: 'error' as const,
    }));
}

export function resolveAgentDefinitions(
  input: DefinitionsInput | undefined,
  environment: DefinitionsEnvironment,
): AgentDefinitions {
  const problems: DefinitionProblem[] = [];
  const error = (path: string, message: string) =>
    problems.push({ path, message, level: 'error' });
  const warning = (path: string, message: string) =>
    problems.push({ path, message, level: 'warning' });

  const servicesInput = input?.modelServices;
  const servicesEnabled =
    typeof servicesInput === 'boolean'
      ? servicesInput
      : servicesInput?.enabled !== false;
  const rawServices =
    typeof servicesInput === 'object' && isRecord(servicesInput.services)
      ? servicesInput.services
      : {};
  const rawAgents = isRecord(input?.agents) ? input.agents : {};

  // Services first, each with its listed models; the models Chat Agents name are added after.
  const services = new Map<
    string,
    Omit<ConfiguredService, 'models'> & { models: ConfiguredModel[] }
  >();
  for (const [name, raw] of Object.entries(rawServices)) {
    const path = `agents.modelServices.services.${name}`;
    if (!KEY.test(name)) {
      error(path, 'A service name has letters, digits, ".", "_" or "-" only.');
      continue;
    }
    if (!isRecord(raw)) {
      error(path, 'Expected the service’s settings.');
      continue;
    }
    const provider = text(raw.provider);
    if (!provider) {
      error(
        `${path}.provider`,
        'Name the provider type, such as deepseek or openai.',
      );
      continue;
    }
    // Another plugin may register its provider after this is read: one not registered yet is taken as it is written,
    // and `unregisteredProviders` says so while it stays unregistered.
    const providerInfo = environment.provider(provider) ?? ANY_PROVIDER;
    const envName = text(raw.apiKeyEnv);
    const apiKey = envName ? text(environment.env(envName)) : text(raw.apiKey);
    if (envName && !apiKey)
      warning(
        `${path}.apiKeyEnv`,
        `The environment variable ${envName} is not set: the service has no API key.`,
      );
    const title = localized(raw.title);
    const models: ConfiguredModel[] = [];
    const listed = Array.isArray(raw.models) ? raw.models : [];
    listed.forEach((item, index) => {
      const modelPath = `${path}.models.${index}`;
      const value = isRecord(item) ? text(item.value) : null;
      if (!value) {
        error(modelPath, 'Each model needs a value, the provider’s model id.');
        return;
      }
      const kind = (isRecord(item) && text(item.kind)) || 'chat';
      if (!(MODEL_KINDS as readonly string[]).includes(kind)) {
        error(`${modelPath}.kind`, `No model kind "${kind}".`);
        return;
      }
      if (!providerInfo.kinds.includes(kind as ModelKind)) {
        error(`${modelPath}.kind`, `${provider} serves no ${kind} models.`);
        return;
      }
      if (models.some((model) => model.value === value)) {
        error(modelPath, `The model ${value} is listed twice.`);
        return;
      }
      const dimensions =
        isRecord(item) &&
        typeof item.dimensions === 'number' &&
        Number.isInteger(item.dimensions) &&
        item.dimensions > 0
          ? item.dimensions
          : null;
      models.push({
        value,
        label: (isRecord(item) && text(item.label)) || value,
        kind: kind as ModelKind,
        dimensions: kind === 'embedding' ? dimensions : null,
      });
    });
    if (!apiKey && !envName && providerInfo.keyRequired)
      warning(path, 'No API key: set apiKeyEnv (or apiKey in config.yml).');
    services.set(name, {
      name,
      title: title.text ?? name,
      titleText: title.i18n,
      provider,
      baseUrl: text(raw.baseUrl),
      apiKey,
      enabled: raw.enabled !== false,
      models,
    });
  }

  const agents: ConfiguredAgent[] = [];
  const ids = new Map<string, string>();
  for (const [key, raw] of Object.entries(rawAgents)) {
    const path = `agents.agents.${key}`;
    if (!KEY.test(key)) {
      error(path, 'An agent key has letters, digits, ".", "_" or "-" only.');
      continue;
    }
    if (!isRecord(raw)) {
      error(path, 'Expected the agent’s settings.');
      continue;
    }
    const hasChat = raw.chat !== undefined;
    const hasCoding = raw.coding !== undefined;
    if (hasChat === hasCoding) {
      error(
        path,
        hasChat
          ? 'Set chat (a model service’s model) or coding (a runtime’s tool), not both.'
          : 'Set chat: { service, model } for a Chat Agent or coding: { tool, model } for a Coding Agent.',
      );
      continue;
    }
    const name = localized(raw.name);
    const description = localized(raw.description);
    const nameText = translationKey(raw.nameText) ?? name.i18n;
    const descriptionText =
      translationKey(raw.descriptionText) ?? description.i18n;
    const effort = text(raw.effort);
    const enabled = raw.enabled !== false;
    let chatRoles: string[] | null = null;
    if (raw.chatRoles !== undefined && raw.chatRoles !== null) {
      if (
        !Array.isArray(raw.chatRoles) ||
        raw.chatRoles.some((role) => typeof role !== 'string' || !role.trim())
      ) {
        error(`${path}.chatRoles`, 'Expected a list of role keys.');
        continue;
      }
      chatRoles = raw.chatRoles.length
        ? [...new Set(raw.chatRoles.map((role) => String(role).trim()))]
        : null;
    }
    const base = {
      key,
      name: name.text,
      nameText,
      description: description.text,
      descriptionText,
      chatRoles,
      enabled,
    };

    if (hasChat) {
      const chat = isRecord(raw.chat) ? raw.chat : {};
      const serviceName = text(chat.service);
      const model = text(chat.model);
      if (!serviceName || !model) {
        error(`${path}.chat`, 'Set both service and model.');
        continue;
      }
      if (raw.permissionMode !== undefined) {
        error(
          `${path}.permissionMode`,
          'A Chat Agent has no coding permissions.',
        );
        continue;
      }
      if (effort && !CHAT_EFFORTS.includes(effort)) {
        error(
          `${path}.effort`,
          `A Chat Agent takes one of ${CHAT_EFFORTS.join(', ')}.`,
        );
        continue;
      }
      const service = services.get(serviceName);
      if (!service) {
        error(
          `${path}.chat.service`,
          `No model service "${serviceName}" is configured.`,
        );
        continue;
      }
      const listed = service.models.find((item) => item.value === model);
      if (listed && listed.kind !== 'chat') {
        error(
          `${path}.chat.model`,
          `${serviceName} lists ${model} as a ${listed.kind} model, not a chat model.`,
        );
        continue;
      }
      const id = chatAgentId(serviceName, model);
      if (ids.has(id)) {
        error(
          `${path}.chat`,
          `agents.agents.${ids.get(id)} already uses ${serviceName}’s ${model}.`,
        );
        continue;
      }
      ids.set(id, key);
      if (!listed)
        service.models.push({
          value: model,
          label: model,
          kind: 'chat',
          dimensions: null,
        });
      agents.push({
        ...base,
        kind: 'chat',
        id,
        effort,
        modelService: serviceName,
        model,
        webSearch: raw.webSearch !== false,
      });
      continue;
    }

    const coding = isRecord(raw.coding) ? raw.coding : {};
    const tool = text(coding.tool);
    const model = text(coding.model);
    if (!tool || !model) {
      error(`${path}.coding`, 'Set both tool and model.');
      continue;
    }
    if (!(AGENT_TOOLS as readonly string[]).includes(tool)) {
      error(
        `${path}.coding.tool`,
        `No coding tool "${tool}"; one of ${AGENT_TOOLS.join(', ')}.`,
      );
      continue;
    }
    if (raw.webSearch !== undefined) {
      error(
        `${path}.webSearch`,
        'A Coding Agent searches the web through its tool.',
      );
      continue;
    }
    const efforts: readonly string[] = TOOL_EFFORTS[tool as AgentTool] ?? [];
    if (effort && !efforts.includes(effort)) {
      error(
        `${path}.effort`,
        efforts.length
          ? `${tool} takes one of ${efforts.join(', ')}.`
          : `${tool} takes no reasoning effort.`,
      );
      continue;
    }
    const permissionMode = text(raw.permissionMode) ?? 'acceptEdits';
    if (!(PERMISSION_MODES as readonly string[]).includes(permissionMode)) {
      error(`${path}.permissionMode`, `One of ${PERMISSION_MODES.join(', ')}.`);
      continue;
    }
    if (enabled && !description.text && !descriptionText) {
      error(
        `${path}.description`,
        'Say what the Coding Agent is good at: work is handed to it by this.',
      );
      continue;
    }
    const id = runnerAgentId(tool as AgentTool, model);
    if (ids.has(id)) {
      error(
        `${path}.coding`,
        `agents.agents.${ids.get(id)} already uses ${tool} with ${model}.`,
      );
      continue;
    }
    ids.set(id, key);
    agents.push({
      ...base,
      name: base.name ?? agentNameOf(tool as AgentTool, model),
      kind: 'coding',
      id,
      effort,
      tool: tool as AgentTool,
      model,
      permissionMode: permissionMode as ConfiguredCodingAgent['permissionMode'],
    });
  }

  const defaultKey = text(input?.defaultAgent);
  let defaultAgentId: string | null = null;
  if (defaultKey) {
    const agent = agents.find((item) => item.key === defaultKey);
    if (agent) defaultAgentId = agent.id;
    else
      error(
        'agents.defaultAgent',
        `No agent "${defaultKey}" is configured (or it has a problem).`,
      );
  }

  return {
    servicesEnabled,
    services: [...services.values()],
    agents,
    defaultAgentId,
    legacyDatabase: input?.legacyDatabase !== false,
    agentsConfigured: Object.keys(rawAgents).length > 0,
    servicesConfigured: Object.keys(rawServices).length > 0,
    problems,
  };
}
