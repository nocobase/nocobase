import { z } from 'zod';
import { ModelError } from '../model-error.js';
import { modelFetch, type ModelConnection } from '../providers.js';
import { ByteLimitError, readBoundedBytes } from '../files/input.js';
import {
  OLLAMA_CLOUD_BASE_URL,
  officialSearchEndpoint,
} from './capabilities.js';
import { safeSearchSource, searchItem } from './results.js';
import {
  WEB_SEARCH_LIMITS,
  type WebSearchItem,
  type WebSearchSource,
} from '../../../shared/web-search.js';

const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const MAX_RESULTS = Math.min(WEB_SEARCH_LIMITS.sources, 10);
const MAX_CONTENT_CHARACTERS = 1500;
const SearchSchema = z.object({
  results: z
    .array(
      z.object({
        title: z.string().nullish(),
        url: z.string(),
        content: z.string().nullish(),
      }),
    )
    .max(MAX_RESULTS),
});

function errorCode(status: number): ModelError['code'] {
  if (status === 401 || status === 403) return 'auth';
  if (status === 402) return 'quota';
  if (status === 429) return 'rateLimit';
  if (status === 408 || status >= 500) return 'network';
  return 'badResponse';
}

async function request(
  apiKey: string,
  query: string,
  signal: AbortSignal,
): Promise<unknown> {
  try {
    const response = await modelFetch(`${OLLAMA_CLOUD_BASE_URL}/web_search`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, max_results: MAX_RESULTS }),
      signal,
      redirect: 'error',
    });
    if (response.status !== 200) {
      await response.body?.cancel();
      throw new ModelError(
        errorCode(response.status),
        `Ollama search request failed (HTTP ${response.status}).`,
        { status: response.status },
      );
    }
    if (!response.body)
      throw new ModelError('badResponse', 'Ollama returned no response body.');
    const bytes = await readBoundedBytes(
      response.body,
      signal,
      MAX_RESPONSE_BYTES,
    );
    try {
      return JSON.parse(
        new TextDecoder('utf-8', { fatal: true }).decode(bytes),
      );
    } catch {
      throw new ModelError('badResponse', 'Ollama returned invalid JSON.');
    }
  } catch (error) {
    signal.throwIfAborted();
    if (error instanceof ModelError) throw error;
    if (error instanceof ByteLimitError)
      throw new ModelError(
        'badResponse',
        'Ollama response exceeded its byte limit.',
      );
    // Transport errors can contain headers or upstream text.
    throw new ModelError(
      'network',
      'Ollama search could not reach the upstream service.',
    );
  }
}

export async function ollamaSearch(
  connection: ModelConnection,
  query: string,
  signal: AbortSignal,
): Promise<WebSearchItem> {
  signal.throwIfAborted();
  if (connection.provider !== 'ollama' || !officialSearchEndpoint(connection))
    throw new ModelError(
      'config',
      'Ollama search requires the official Cloud endpoint.',
    );
  const { apiKey } = connection;
  if (!apiKey) throw new ModelError('auth', 'The service has no API key.');

  const parsed = SearchSchema.safeParse(await request(apiKey, query, signal));
  if (!parsed.success)
    throw new ModelError(
      'badResponse',
      'Ollama returned an invalid search response.',
    );

  const sources: WebSearchSource[] = [];
  const findings: string[] = [];
  const seen = new Set<string>();
  const redact = (text: string) => text.replaceAll(apiKey, '[redacted]');
  for (const item of parsed.data.results) {
    if (item.url.includes(apiKey)) continue;
    const source = safeSearchSource({
      title: redact(item.title ?? ''),
      url: item.url,
    });
    if (!source || source.url.includes(apiKey) || seen.has(source.url))
      continue;
    sources.push(source);
    seen.add(source.url);
    const content = [...redact(item.content ?? '')]
      .slice(0, MAX_CONTENT_CHARACTERS)
      .join('');
    findings.push(`[${sources.length}] ${source.title}\n${content}`);
  }
  return searchItem(query, findings.join('\n\n'), sources, true);
}
