import {
  providerOf,
  type ModelCapabilities,
  type ModelKind,
  type BuiltinModelProviderName,
  type ProviderCapabilitiesDefinition,
} from '../../../shared/models.js';
import type { ModelConnection } from '../providers.js';

export const OLLAMA_CLOUD_BASE_URL = 'https://ollama.com/api';

/** Admission is code-owned, never a user-editable service setting or a model-name heuristic. */
const definitions: Partial<
  Record<BuiltinModelProviderName, ProviderCapabilitiesDefinition>
> = {
  alibaba: {
    defaults: { webSearch: true },
    models: {},
  },
  anthropic: {
    defaults: { webSearch: true },
    models: {},
  },
  deepseek: {
    defaults: { webSearch: true },
    models: {
      // Verified against https://api-docs.deepseek.com/zh-cn/guides/vision on 2026-10-23.
      'deepseek-flash': {
        imageMediaTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      },
    },
  },
  google: {
    defaults: { webSearch: true },
    models: {},
  },
  ollama: {
    defaults: { webSearch: true },
    models: {},
  },
  openai: {
    defaults: { webSearch: true },
    models: {},
  },
};

export function mergeModelCapabilities(
  definition: ProviderCapabilitiesDefinition,
  model: string,
): ModelCapabilities {
  const capabilities = {
    ...definition.defaults,
    ...(Object.hasOwn(definition.models, model)
      ? definition.models[model]
      : {}),
  };
  return capabilities.imageMediaTypes
    ? { ...capabilities, imageMediaTypes: [...capabilities.imageMediaTypes] }
    : capabilities;
}

export function officialSearchEndpoint(
  connection: Pick<ModelConnection, 'provider' | 'baseUrl'>,
): boolean {
  if (connection.provider === 'ollama') {
    // Parsing would normalize away explicit default ports and some path variants.
    return (
      connection.baseUrl === OLLAMA_CLOUD_BASE_URL ||
      connection.baseUrl === `${OLLAMA_CLOUD_BASE_URL}/`
    );
  }
  const official = providerOf(connection.provider)?.defaultBaseUrl;
  if (!official) return false;
  if (!connection.baseUrl) return true;
  try {
    const url = new URL(connection.baseUrl);
    if (connection.provider === 'alibaba') {
      const host = url.hostname;
      const officialHost =
        [
          'dashscope.aliyuncs.com',
          'dashscope-intl.aliyuncs.com',
          'cn-hongkong.dashscope.aliyuncs.com',
        ].includes(host) ||
        /^[a-z0-9-]+\.(?:cn-beijing|ap-southeast-1|cn-hongkong)\.maas\.aliyuncs\.com$/u.test(
          host,
        );
      return (
        officialHost &&
        url.protocol === 'https:' &&
        !url.port &&
        url.pathname.replace(/\/+$/u, '') === '/compatible-mode/v1' &&
        !url.username &&
        !url.password &&
        !url.search &&
        !url.hash
      );
    }
    const expected = new URL(official);
    return (
      url.origin === expected.origin &&
      (url.pathname.replace(/\/+$/u, '') ===
        expected.pathname.replace(/\/+$/u, '') ||
        (connection.provider === 'deepseek' &&
          url.pathname.replace(/\/+$/u, '') === '/v1')) &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
}

export function resolveModelCapabilities(
  connection: Pick<ModelConnection, 'provider' | 'baseUrl'>,
  model: string,
  kind: ModelKind = 'chat',
): ModelCapabilities {
  const definition = Object.hasOwn(definitions, connection.provider)
    ? definitions[connection.provider as BuiltinModelProviderName]
    : undefined;
  if (kind !== 'chat' || !definition || !officialSearchEndpoint(connection)) {
    return { webSearch: false };
  }
  const capabilities = mergeModelCapabilities(definition, model);
  // Search's documented /v1 alias does not expand separately verified image admission.
  if (
    connection.provider === 'deepseek' &&
    connection.baseUrl &&
    new URL(connection.baseUrl).pathname.replace(/\/+$/u, '') === '/v1'
  )
    return { webSearch: capabilities.webSearch };
  return capabilities;
}

export function supportsOpenAISearch(
  connection: Pick<ModelConnection, 'provider' | 'baseUrl'>,
  model: string,
): boolean {
  return (
    connection.provider === 'openai' &&
    resolveModelCapabilities(connection, model).webSearch
  );
}
