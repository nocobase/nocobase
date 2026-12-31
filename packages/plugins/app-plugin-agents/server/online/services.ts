import { resolveModelCapabilities } from './search/capabilities.js';
import type { ModelCapabilities } from '../../shared/models.js';
/**
 * The model services online agents call (`agModelServices`): listing, adding, editing, switching off and deleting
 * them, fetching a provider's models and checking a model over a connection being edited, and what the gateway reads
 * of them (the catalog of one kind of model and a service's connection). A model is a chat, embedding or rerank model
 * (`ModelKind`), of a kind its provider serves (`MODEL_PROVIDERS[].kinds`); an embedding model may ask for vectors of
 * a size (`dimensions`). The routes (`routes.ts`) serve the management behind
 * `agents.services`; nothing here knows HTTP.
 *
 * A provider may have any number of services. Keys are sealed with the application's secrets keys, as variables are
 * (`kernel/secrets.ts`), and never answered: a view says whether one is set. Deleting a service deletes its model
 * prices.
 */
import type { DatabaseConnection } from '@nocobase/db';
import { z } from 'zod';

import {
  MODEL_KINDS,
  guessModelKind,
  type CreateModelServiceRequest,
  type DefaultChatModel,
  type DefaultModels,
  type ModelCatalog,
  type ModelCheck,
  type ModelConnectionCheckRequest,
  type ModelConnectionRequest,
  type ModelInput,
  type ModelKind,
  type ModelOption,
  type ModelProviderName,
  type ModelRef,
  type ModelServiceView,
  type ProviderModels,
  type UpdateModelServiceRequest,
} from '../../shared/models.js';
import { settingsRepo } from '../core/conversations/conversation.store.js';
import type { Clock } from '../kernel/clock.js';
import type { Sealer } from '../kernel/secrets.js';
import { invalid, notFound } from '../kernel/errors.js';
import type { TxRunner } from '../kernel/tx.js';
import { asJson, jsonObject } from '../kernel/values.js';
import {
  answered,
  checkEmbedding,
  checkModel,
  checkRerank,
  CHECK_TIMEOUT_MS,
  failedConnection,
  type CheckResult,
  type ModelErrorCode,
  ModelError,
  type ModelEndpoint,
  type ModelSource,
} from './gateway.js';
import { listModels, type ModelConnection } from './providers.js';
import { isModelProvider, modelProviderOf } from './provider-registry.js';

const SERVICES = 'agModelServices';
/** The failures a model of another kind answers with, rather than a connection, key or quota problem. */
const WRONG_KIND_CODES: ReadonlySet<ModelErrorCode> = new Set([
  'config',
  'badResponse',
  'unknown',
]);

/** The `agSettings` key of the default models. */
const DEFAULTS_KEY = 'models';

interface ServiceRecord {
  readonly name: string;
  readonly title: string;
  readonly provider: string;
  readonly baseUrl: string | null;
  readonly apiKeyEncrypted: string | null;
  readonly enabled: boolean | number;
  readonly models: unknown;
  readonly sort: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

const KindSchema = z.enum(MODEL_KINDS as [ModelKind, ...ModelKind[]]);
const DimensionsSchema = z.number().int().min(1).max(8192).nullable();

const ModelsSchema = z
  .array(
    z
      .strictObject({
        value: z.string().trim().min(1).max(200),
        label: z.string().trim().max(200).optional(),
        kind: KindSchema.optional(),
        dimensions: DimensionsSchema.optional(),
      })
      .refine(
        (model) => !model.dimensions || model.kind === 'embedding',
        'Only an embedding model has dimensions.',
      ),
  )
  .max(500);

/** A provider someone provides now: built in, or registered by another plugin (`provider-registry.ts`). */
const ProviderSchema = z
  .string()
  .min(1)
  .max(64)
  .refine(isModelProvider, 'No model provider of this type is registered.')
  .describe(
    'The provider type: a built-in one or one another plugin registered (`GET /api/agents/modelProviders`).',
  );

const AddChatAgentsSchema = z
  .boolean()
  .optional()
  .describe(
    'Add a Chat Agent for each chat model this save makes the service offer, unless it has one already, enabled or not. Needs `agents.agents` manage and a service saved on; otherwise the service is saved without agents. The answer reports each model in `chatAgents`.',
  );

export const CreateServiceSchema: z.ZodType<CreateModelServiceRequest> =
  z.strictObject({
    title: z.string().trim().min(1).max(100).describe('The display title.'),
    provider: ProviderSchema.describe('The provider implementation to use.'),
    baseUrl: z
      .string()
      .trim()
      .max(500)
      .nullable()
      .optional()
      .describe('The provider’s API base URL.'),
    apiKey: z
      .string()
      .max(4000)
      .nullable()
      .optional()
      .describe('The provider API key.'),
    models: ModelsSchema.optional().describe('The models this service offers.'),
    enabled: z.boolean().optional().describe('Whether the service is enabled.'),
    addChatAgents: AddChatAgentsSchema,
  });

export const UpdateServiceSchema: z.ZodType<UpdateModelServiceRequest> =
  z.strictObject({
    title: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .optional()
      .describe('The display title.'),
    baseUrl: z
      .string()
      .trim()
      .max(500)
      .nullable()
      .optional()
      .describe('The provider’s API base URL.'),
    apiKey: z
      .string()
      .max(4000)
      .nullable()
      .optional()
      .describe('The provider API key.'),
    models: ModelsSchema.optional().describe('The models this service offers.'),
    addModels: ModelsSchema.optional().describe(
      'Models to add to those the service offers when the update is made, after `models` when both are given; one it already offers keeps its stored settings. Unlike sending the whole list, this keeps models someone else added meanwhile.',
    ),
    enabled: z.boolean().optional().describe('Whether the service is enabled.'),
    addChatAgents: AddChatAgentsSchema,
  });

export const ModelRefSchema: z.ZodType<ModelRef> = z.strictObject({
  modelService: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .describe('The model service to use.'),
  model: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .describe('The provider’s model identifier.'),
});

const connectionFields = {
  service: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .optional()
    .describe('The configured model service name.'),
  provider: ProviderSchema.optional().describe(
    'The provider implementation to use.',
  ),
  baseUrl: z
    .string()
    .trim()
    .max(500)
    .nullable()
    .optional()
    .describe('The provider’s API base URL.'),
  apiKey: z
    .string()
    .max(4000)
    .nullable()
    .optional()
    .describe('The provider API key.'),
};

export const ConnectionSchema: z.ZodType<ModelConnectionRequest> =
  z.strictObject({
    ...connectionFields,
  });

export const ConnectionCheckSchema: z.ZodType<ModelConnectionCheckRequest> =
  z.strictObject({
    ...connectionFields,
    model: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .describe('The provider’s model identifier.'),
    kind: KindSchema.optional().describe(
      'The model capability: chat, embedding, or rerank.',
    ),
    dimensions: DimensionsSchema.optional().describe(
      'The embedding vector dimensions.',
    ),
  });

export interface ModelServices extends ModelSource {
  capabilities(ref: ModelRef): Promise<ModelCapabilities>;
  list(): Promise<ModelServiceView[]>;
  create(input: CreateModelServiceRequest): Promise<ModelServiceView>;
  update(
    name: string,
    input: UpdateModelServiceRequest,
  ): Promise<ModelServiceView>;
  /**
   * `update`, also answering the models the update made the service offer: compared with what it offered when its
   * row was locked, so a model another update added meanwhile is not counted.
   */
  updateAdding(
    name: string,
    input: UpdateModelServiceRequest,
  ): Promise<{
    readonly service: ModelServiceView;
    readonly added: readonly ModelOption[];
  }>;
  remove(name: string): Promise<void>;
  /** The models the provider lists over the connection, or what it said instead. */
  models(request: ModelConnectionRequest): Promise<ProviderModels>;
  /**
   * Whether the model answers over the connection as its kind says; never throws for the provider's sake. When it
   * does not but answers as another kind its provider serves, `looksLike` says which.
   */
  check(request: ModelConnectionCheckRequest): Promise<ModelCheck>;
  /** The default models, as set and as used now; read on `conn` inside a transaction. */
  defaults(conn?: DatabaseConnection): Promise<DefaultModels>;
  /** Sets the default chat model, which must be one an enabled service offers. */
  setDefaultChat(
    ref: ModelRef,
    byUserId: string | null,
  ): Promise<DefaultModels>;
}

const kindOf = (value: unknown): ModelKind =>
  typeof value === 'string' &&
  (MODEL_KINDS as readonly string[]).includes(value)
    ? (value as ModelKind)
    : 'chat';

const dimensionsOf = (kind: ModelKind, value: unknown): number | null =>
  kind === 'embedding' &&
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value > 0
    ? value
    : null;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

/** The models a stored list offers, in order and each once; a model without a kind is a chat model. */
function modelsOf(stored: unknown): ModelOption[] {
  const seen = new Set<string>();
  const models: ModelOption[] = [];
  for (const item of Array.isArray(stored) ? (stored as unknown[]) : []) {
    if (!isRecord(item)) continue;
    const value = text(item.value);
    const kind = kindOf(item.kind);
    if (!value || seen.has(value)) continue;
    seen.add(value);
    models.push({
      value,
      label: text(item.label) ?? value,
      kind,
      dimensions: dimensionsOf(kind, item.dimensions),
    });
  }
  return models;
}

/** The models as stored, refused when one is of a kind the provider does not serve. */
function cleanModels(
  provider: ModelProviderName,
  models: readonly ModelInput[],
): ModelOption[] {
  const kinds = modelProviderOf(provider)?.kinds ?? ['chat'];
  for (const model of models) {
    if (model.dimensions && (model.kind ?? 'chat') !== 'embedding')
      throw invalid(
        `${model.value} is not an embedding model: it has no dimensions.`,
      );
    if (!kinds.includes(model.kind ?? 'chat'))
      throw invalid(
        `${modelProviderOf(provider)?.title ?? provider} serves no ${model.kind ?? 'chat'} models.`,
      );
  }
  return modelsOf(models.map((model) => ({ ...model })));
}

/** A name from the title: lower-case ASCII letters, digits and dashes; the provider's when the title has none. */
export function nameFrom(title: string, provider: string): string {
  const slug = title
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .slice(0, 48);
  return slug || provider;
}

function modelOrigin(provider: string, baseUrl: string | null): string | null {
  const url = baseUrl ?? modelProviderOf(provider)?.defaultBaseUrl;
  return url ? new URL(url).origin : null;
}

function normalizeBaseUrl(value: string | null | undefined): string | null {
  const url = text(value);
  if (!url) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw invalid('The base URL is not a URL.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')
    throw invalid('The base URL must start with http:// or https://.');
  return url.replace(/\/+$/u, '');
}

/** The stored provider type, kept as it is even when nobody provides it any more (calling it then fails clearly). */
const providerName = (record: ServiceRecord): ModelProviderName =>
  String(record.provider);

/** Derived output only; never written back into agModelServices.models. */
function outputModels(record: ServiceRecord): ModelOption[] {
  return modelsOf(record.models).map((model) => ({
    ...model,
    capabilities: resolveModelCapabilities(
      { provider: providerName(record), baseUrl: record.baseUrl },
      model.value,
      model.kind,
    ),
  }));
}
function view(record: ServiceRecord): ModelServiceView {
  return {
    name: record.name,
    title: record.title,
    provider: providerName(record),
    baseUrl: record.baseUrl,
    apiKeySet: record.apiKeyEncrypted !== null,
    enabled: Boolean(record.enabled),
    models: outputModels(record),
  };
}

/** The enabled services with their models of `kind`, those offering none left out. */
function offeredOf(
  records: readonly ServiceRecord[],
  kind: ModelKind,
): ModelCatalog['services'][number][] {
  return records
    .filter((record) => Boolean(record.enabled))
    .map((record) => ({
      name: record.name,
      title: record.title,
      provider: record.provider,
      models: outputModels(record).filter((model) => model.kind === kind),
    }))
    .filter((service) => service.models.length > 0);
}

/** `ref` as a chat model an enabled service offers, with its titles; null when none offers it. */
function offeredRef(
  records: readonly ServiceRecord[],
  ref: ModelRef,
): DefaultChatModel | null {
  const service = offeredOf(records, 'chat').find(
    (item) => item.name === ref.modelService,
  );
  const model = service?.models.find((item) => item.value === ref.model);
  return service && model
    ? {
        modelService: service.name,
        model: model.value,
        serviceTitle: service.title,
        modelLabel: model.label,
      }
    : null;
}

/** The default chat model used now: `set` while it is offered, else the first chat model offered. */
function effectiveChat(
  records: readonly ServiceRecord[],
  set: ModelRef | null,
): DefaultChatModel | null {
  const chosen = set ? offeredRef(records, set) : null;
  if (chosen) return chosen;
  const first = offeredOf(records, 'chat').at(0);
  const model = first?.models.at(0);
  return first && model
    ? {
        modelService: first.name,
        model: model.value,
        serviceTitle: first.title,
        modelLabel: model.label,
      }
    : null;
}

function defaultsOf(
  records: readonly ServiceRecord[],
  set: ModelRef | null,
): DefaultModels {
  return { chat: set, effectiveChat: effectiveChat(records, set) };
}

export function createModelServices(deps: {
  readonly enabled?: boolean;
  readonly tx: TxRunner;
  readonly clock: Clock;
  readonly box: Sealer;
}): ModelServices {
  if (deps.enabled === false) {
    const unavailable = () =>
      Promise.reject(new ModelError('config', 'Model services are disabled.'));
    return {
      list: () => Promise.resolve([]),
      catalog: () => Promise.resolve({ services: [] }),
      defaults: () => Promise.resolve({ chat: null, effectiveChat: null }),
      capabilities: () => Promise.resolve({ webSearch: false }),
      create: unavailable,
      update: unavailable,
      updateAdding: unavailable,
      remove: unavailable,
      check: unavailable,
      models: unavailable,
      setDefaultChat: unavailable,
      connectionFor: unavailable,
      endpointFor: unavailable,
    };
  }
  const repo = (conn: DatabaseConnection) =>
    conn.repository<ServiceRecord>(SERVICES);

  const all = (conn: DatabaseConnection) =>
    repo(conn).findMany({
      sort: (sort) => [sort.field('sort').asc(), sort.field('name').asc()],
    });

  /**
   * Locks the service's row until the transaction ends, changing nothing: an update of its name to itself, which every
   * dialect turns into a row lock (SQLite, the whole database).
   */
  async function lockServiceRow(
    conn: DatabaseConnection,
    name: string,
  ): Promise<void> {
    await conn.query
      .updateTable(SERVICES)
      .set({ name })
      .where('name', '=', name)
      .execute();
  }

  async function stored(
    conn: DatabaseConnection,
    name: string,
  ): Promise<ServiceRecord> {
    const record = (await repo(conn).findMany({ filter: { name } })).at(0);
    if (!record) throw notFound('Model service');
    return record;
  }

  function keyOf(record: ServiceRecord): string | null {
    if (record.apiKeyEncrypted === null) return null;
    return deps.box.open(record.apiKeyEncrypted, [record.name]);
  }

  /** A key is bound to its service's name, which never changes. */
  function sealed(
    name: string,
    apiKey: string | null,
  ): { apiKeyEncrypted: string | null } {
    return { apiKeyEncrypted: apiKey ? deps.box.seal(apiKey, [name]) : null };
  }

  const connectionOf = (record: ServiceRecord): ModelConnection => ({
    provider: providerName(record),
    baseUrl: record.baseUrl,
    apiKey: keyOf(record),
  });

  /** The connection being tried: the edited values over the saved service's. */
  async function tried(
    request: ModelConnectionRequest,
  ): Promise<ModelConnection> {
    const saved = request.service
      ? connectionOf(await stored(deps.tx.read(), request.service))
      : null;
    const provider = request.provider ?? saved?.provider;
    if (!provider) throw invalid('Choose a provider.');
    const baseUrl =
      request.baseUrl === undefined
        ? (saved?.baseUrl ?? null)
        : normalizeBaseUrl(request.baseUrl);
    if (
      saved?.apiKey &&
      !text(request.apiKey) &&
      (provider !== saved.provider ||
        modelOrigin(provider, baseUrl) !== modelOrigin(provider, saved.baseUrl))
    )
      throw invalid(
        'Enter the API key again after changing the provider, protocol, host, or port.',
        { reason: 'MODEL_KEY_REQUIRED' },
      );
    return {
      provider,
      baseUrl,
      apiKey:
        request.apiKey === undefined
          ? (saved?.apiKey ?? null)
          : text(request.apiKey),
    };
  }

  /** Adds a service under `name`, after the others. */
  async function insert(
    conn: DatabaseConnection,
    name: string,
    input: CreateModelServiceRequest,
  ): Promise<void> {
    const baseUrl = normalizeBaseUrl(input.baseUrl);
    if (!baseUrl && !modelProviderOf(input.provider)?.defaultBaseUrl)
      throw invalid('This provider needs a base URL.');
    const services = await all(conn);
    const now = deps.clock.now().toISOString();
    await repo(conn).createOne({
      values: {
        name,
        title: input.title.trim(),
        provider: input.provider,
        baseUrl,
        ...sealed(name, text(input.apiKey)),
        enabled: input.enabled !== false,
        models: cleanModels(input.provider, input.models ?? []),
        sort: services.reduce((top, row) => Math.max(top, row.sort), 0) + 1,
        createdAt: now,
        updatedAt: now,
      },
    });
  }

  async function storedDefault(
    conn: DatabaseConnection,
  ): Promise<ModelRef | null> {
    const row = await settingsRepo(conn).findOne({
      filter: { key: DEFAULTS_KEY },
    });
    const chat = jsonObject(jsonObject(row?.value).chat);
    const modelService = text(chat.modelService);
    const model = text(chat.model);
    return modelService && model ? { modelService, model } : null;
  }

  async function writeDefault(
    conn: DatabaseConnection,
    chat: ModelRef | null,
    byUserId: string | null,
  ): Promise<void> {
    const values = {
      value: asJson({
        chat: chat
          ? { modelService: chat.modelService, model: chat.model }
          : null,
      }),
      updatedById: byUserId,
      updatedAt: deps.clock.now().toISOString(),
    };
    const filter = { key: DEFAULTS_KEY };
    if (await settingsRepo(conn).findOne({ filter }))
      await settingsRepo(conn).updateMany({ filter, values });
    else
      await settingsRepo(conn).createOne({
        values: { key: DEFAULTS_KEY, ...values },
      });
  }

  /** With no default chat model set, the first chat model offered becomes it. */
  async function ensureDefault(conn: DatabaseConnection): Promise<void> {
    if (await storedDefault(conn)) return;
    const first = effectiveChat(await all(conn), null);
    if (first)
      await writeDefault(
        conn,
        { modelService: first.modelService, model: first.model },
        null,
      );
  }

  const names = async (conn: DatabaseConnection) =>
    new Set((await all(conn)).map((service) => service.name));

  const updateAdding: ModelServices['updateAdding'] = (name, input) => {
    return deps.tx.run(async ({ conn }) => {
      // Lock the service's row before reading it: two updates adding models at once would otherwise both merge
      // into the same list they read, and the later write would drop what the earlier one added.
      await lockServiceRow(conn, name);
      const current = await stored(conn, name);
      const baseUrl =
        input.baseUrl === undefined
          ? undefined
          : normalizeBaseUrl(input.baseUrl);
      if (
        current.apiKeyEncrypted &&
        !text(input.apiKey) &&
        baseUrl !== undefined &&
        modelOrigin(current.provider, baseUrl) !==
          modelOrigin(current.provider, current.baseUrl)
      )
        throw invalid(
          'Enter the API key again after changing the provider, protocol, host, or port.',
          { reason: 'MODEL_KEY_REQUIRED' },
        );
      if (
        baseUrl === null &&
        !modelProviderOf(current.provider)?.defaultBaseUrl
      )
        throw invalid('This provider needs a base URL.');
      await repo(conn).updateMany({
        filter: { name },
        values: {
          ...(input.title === undefined ? {} : { title: input.title.trim() }),
          ...(baseUrl === undefined ? {} : { baseUrl }),
          ...(input.apiKey === undefined
            ? {}
            : sealed(name, text(input.apiKey))),
          ...(input.models === undefined && input.addModels === undefined
            ? {}
            : {
                // Read inside the transaction, so a model added meanwhile is kept; the first of an id wins.
                models: cleanModels(providerName(current), [
                  ...(input.models ?? modelsOf(current.models)),
                  ...(input.addModels ?? []),
                ]),
              }),
          ...(input.enabled === undefined ? {} : { enabled: input.enabled }),
          updatedAt: deps.clock.now().toISOString(),
        },
      });
      await ensureDefault(conn);
      const service = view(await stored(conn, name));
      const before = new Set(view(current).models.map((m) => m.value));
      return {
        service,
        added: service.models.filter((model) => !before.has(model.value)),
      };
    });
  };

  return {
    async list() {
      return (await all(deps.tx.read())).map(view);
    },

    create(input) {
      return deps.tx.run(async ({ conn }) => {
        const taken = await names(conn);
        const base = nameFrom(input.title.trim(), input.provider);
        let name = base;
        for (let suffix = 2; taken.has(name); suffix += 1)
          name = `${base}-${suffix}`;
        await insert(conn, name, input);
        await ensureDefault(conn);
        return view(await stored(conn, name));
      });
    },

    async update(name, input) {
      return (await updateAdding(name, input)).service;
    },

    updateAdding,

    remove(name) {
      return deps.tx.run(async ({ conn }) => {
        await stored(conn, name);
        // Its model prices stay: the usage it served keeps its cost, and the prices page lists the service as deleted.
        await repo(conn).deleteMany({ filter: { name } });
      });
    },

    async models(request) {
      const connection = await tried(request);
      const signal = AbortSignal.timeout(CHECK_TIMEOUT_MS);
      try {
        const kinds = modelProviderOf(connection.provider)?.kinds ?? ['chat'];
        return {
          ok: true,
          items: (await listModels(connection, signal)).map((id) => ({
            id,
            kind: guessModelKind(id, kinds),
          })),
        };
      } catch (error) {
        // Its code is for the server alone.
        const { code: _code, ...answer } = failedConnection(
          error,
          signal,
          connection.provider,
        );
        return answer;
      }
    },

    async check(request) {
      const connection = await tried(request);
      const kind = request.kind ?? 'chat';
      if (!modelProviderOf(connection.provider))
        return {
          ok: false,
          message: `The model provider "${connection.provider}" is not available: the plugin that provided it is not registered.`,
          failure: {
            reason: 'providerUnavailable',
            provider: connection.provider,
          },
        };
      if (!(modelProviderOf(connection.provider)?.kinds ?? []).includes(kind)) {
        const provider =
          modelProviderOf(connection.provider)?.title ?? connection.provider;
        return {
          ok: false,
          message: `${provider} serves no ${kind} models.`,
          failure: { reason: 'kindUnsupported', provider },
        };
      }
      const model = request.model.trim();
      const as = (other: ModelKind): Promise<CheckResult> => {
        switch (other) {
          case 'embedding':
            return checkEmbedding(
              connection,
              model,
              other === kind ? (request.dimensions ?? null) : null,
            );
          case 'rerank':
            return checkRerank(connection, model);
          default:
            return checkModel(connection, model);
        }
      };
      const checked = await as(kind);
      // A model that answers as another kind its provider serves was given the wrong kind; tried at once, unless the
      // failure is the connection's or the account's rather than the model's.
      if (checked.ok || !WRONG_KIND_CODES.has(checked.code ?? 'unknown'))
        return answered(checked);
      const others = (modelProviderOf(connection.provider)?.kinds ?? []).filter(
        (other) => other !== kind,
      );
      const answers = await Promise.all(others.map((other) => as(other)));
      const looksLike = others.find((_, index) => answers[index]?.ok) ?? null;
      return answered(looksLike ? { ...checked, looksLike } : checked);
    },

    async capabilities(ref: ModelRef): Promise<ModelCapabilities> {
      const record = (await all(deps.tx.read())).find(
        (item) => item.name === ref.modelService,
      );
      if (!record?.enabled) return { webSearch: false };
      return (
        outputModels(record).find((model) => model.value === ref.model)
          ?.capabilities ?? { webSearch: false }
      );
    },
    async catalog(kind: ModelKind = 'chat'): Promise<ModelCatalog> {
      const conn = deps.tx.read();
      const records = await all(conn);
      const services = offeredOf(records, kind);
      if (kind !== 'chat') return { services };
      const chosen = effectiveChat(records, await storedDefault(conn));
      return {
        services,
        defaultModel: chosen
          ? { modelService: chosen.modelService, model: chosen.model }
          : null,
      };
    },

    async defaults(on) {
      const conn = on ?? deps.tx.read();
      return defaultsOf(await all(conn), await storedDefault(conn));
    },

    setDefaultChat(ref, byUserId) {
      return deps.tx.run(async ({ conn }) => {
        const records = await all(conn);
        if (!offeredRef(records, ref))
          throw invalid(
            `No enabled model service offers the chat model ${ref.model} of ${ref.modelService}.`,
            { field: 'model' },
          );
        await writeDefault(conn, ref, byUserId);
        return defaultsOf(records, ref);
      });
    },

    async connectionFor(ref: ModelRef, kind: ModelKind = 'chat') {
      return (await endpoint(ref, kind)).connection;
    },

    endpointFor: (ref, kind, options) => endpoint(ref, kind, options),
  };

  async function endpoint(
    ref: ModelRef,
    kind: ModelKind,
    options?: { readonly allowUnlistedModel?: boolean },
  ): Promise<ModelEndpoint> {
    const record = (
      await repo(deps.tx.read()).findMany({
        filter: { name: ref.modelService },
      })
    ).at(0);
    if (!record?.enabled)
      throw new ModelError(
        'config',
        `The model service ${ref.modelService} is not there or is off.`,
      );
    const configured = modelsOf(record.models).find(
      (model) => model.value === ref.model,
    );
    const offered = modelsOf(record.models).find(
      (model) => model.value === ref.model && model.kind === kind,
    );
    const unlistedEmbedding =
      options?.allowUnlistedModel === true &&
      kind === 'embedding' &&
      !configured &&
      modelProviderOf(record.provider)?.kinds.includes('embedding') === true &&
      ModelRefSchema.safeParse(ref).success;
    if (!offered && !unlistedEmbedding)
      throw new ModelError(
        'config',
        `The model service ${ref.modelService} does not offer the ${kind} model ${ref.model}.`,
      );
    let connection: ModelConnection;
    try {
      connection = connectionOf(record);
    } catch (error) {
      throw new ModelError(
        'auth',
        'The service’s API key cannot be read with this application’s secrets keys; set it again.',
        { cause: error },
      );
    }
    if (!connection.apiKey && modelProviderOf(connection.provider)?.keyRequired)
      throw new ModelError(
        'auth',
        `The model service ${ref.modelService} has no API key.`,
      );
    return { connection, dimensions: offered?.dimensions ?? null };
  }
}
