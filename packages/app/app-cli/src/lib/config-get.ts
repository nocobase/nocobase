import type {
  AppConfigBaseSource,
  AppConfigItemStatus,
  AppConfigProvenance,
  AppConfigWarning,
} from '@nocobase/app-server/config';
import type { ConfigValue } from '@nocobase/config';
import { isConfigPath } from '@nocobase/config/yaml-editor';

import { nocobaseCommand } from '../command/invocation.ts';
import { explainPath, type ConfigExplanation } from './config-runtime.ts';
import {
  ConfigFileError,
  isMapping,
  readConfigFile,
  sensitivePath,
  valueAt,
  variableFor,
  type ConfigFileOptions,
  type ConfigSnapshot,
} from './config-edit.ts';

export interface ConfigGetItem {
  readonly path: string;
  readonly value: unknown;
  readonly source: 'defaults' | 'file' | 'env' | 'store' | 'runtime';
  readonly sourceName?: string;
  readonly provenance?: AppConfigProvenance;
  readonly variable?: string;
  readonly secret?: true;
  /** The value without the store, which `config unset --target store` returns to. */
  readonly baseValue?: unknown;
  readonly baseSource?: AppConfigBaseSource;
  readonly storeValue?: unknown;
  readonly shadowedBy?: string;
  readonly status?: AppConfigItemStatus;
}

export interface ConfigGetResult {
  readonly items: readonly ConfigGetItem[];
  readonly missing: readonly string[];
  /** With --explain: each requested leaf's value in every layer and the layer that wins. */
  readonly explain?: readonly ConfigExplanation[];
  readonly revision: string;
  readonly warnings?: readonly AppConfigWarning[];
}

export async function runConfigGet(
  options: ConfigFileOptions & {
    readonly paths: readonly string[];
    readonly explain?: boolean;
  },
): Promise<ConfigGetResult> {
  if (options.paths.some((key) => !isConfigPath(key))) {
    throw new ConfigFileError(
      'invalid-path',
      'Pass valid dotted configuration paths.',
    );
  }
  const { config, revision } = await readConfigFile(options, false);
  if (!config) {
    throw new ConfigFileError(
      'config-not-loadable',
      'The configuration could not be loaded.',
      {
        message: 'Check the configuration:',
        run: nocobaseCommand(['config', 'check']),
      },
      { revision },
    );
  }

  const { sensitiveValues, connections } = collectRedactions(config);
  const described = new Map(
    (config.items ?? []).map((item) => [item.path, item]),
  );
  const items = new Map<string, ConfigGetItem>();
  const missing = new Set<string>();
  const isSecret = (key: string, value: ConfigValue): boolean =>
    sensitivePath(key, config) ||
    (typeof value === 'string' &&
      (sensitiveValues.has(value) || connections.get(value) === REDACTED));
  const visit = (key: string, value: ConfigValue): void => {
    const secret = isSecret(key, value);
    if (isMapping(value) && !secret) {
      for (const [part, child] of Object.entries(value))
        visit(key ? `${key}.${part}` : part, child);
      return;
    }
    if (value === undefined || items.has(key)) return;
    const provenance = Object.hasOwn(config.provenance ?? {}, key)
      ? config.provenance?.[key]
      : undefined;
    const variable =
      provenance?.source === 'env'
        ? provenance.variable
        : variableFor(config, key);
    items.set(key, {
      path: key,
      value: jsonValue(key, value, isSecret, connections),
      source: variable
        ? 'env'
        : provenance
          ? provenance.source === 'deployment'
            ? 'file'
            : provenance.source
          : variable
            ? 'env'
            : valueAt(config.overrides, key) === undefined
              ? 'defaults'
              : 'file',
      ...(provenance?.source === 'deployment'
        ? { sourceName: provenance.sourceName }
        : {}),
      ...(provenance ? { provenance } : {}),
      ...(variable ? { variable } : {}),
      ...(secret ? { secret: true } : {}),
      ...describedFields(described.get(key), (shown) =>
        jsonValue(key, shown as ConfigValue, isSecret, connections),
      ),
    });
  };
  if (options.paths.length === 0) {
    visit('', config.effective);
  } else {
    for (const key of options.paths) {
      const value = valueAt(config.effective, key);
      if (value === undefined) missing.add(key);
      else visit(key, value);
    }
  }
  const explain =
    options.explain && config.layers
      ? [...items.keys()].flatMap((key) => {
          const item = described.get(key);
          if (!item) return [];
          const explained = explainPath(config.layers!, {
            ...item,
            secret: item.secret || Boolean(items.get(key)?.secret),
          });
          // Mask each layer the way values are masked, connection strings included.
          return [
            {
              ...explained,
              layers: explained.layers.map((layer) => ({
                ...layer,
                value: jsonValue(
                  key,
                  layer.value as ConfigValue,
                  isSecret,
                  connections,
                ),
              })),
              effective: {
                ...explained.effective,
                value: items.get(key)?.value,
              },
            },
          ];
        })
      : undefined;
  return {
    items: [...items.values()],
    missing: [...missing],
    ...(explain ? { explain } : {}),
    revision,
    ...(config.warnings?.length ? { warnings: config.warnings } : {}),
  };
}

const REDACTED = '[redacted]';

/** Adds the item's default, stored value and state, masked the same way as its value. */
function describedFields(
  item: NonNullable<ConfigSnapshot['items']>[number] | undefined,
  shown: (value: unknown) => unknown,
): Partial<ConfigGetItem> {
  if (!item) return {};
  return {
    ...(item.baseValue !== undefined
      ? { baseValue: shown(item.baseValue), baseSource: item.baseSource }
      : {}),
    ...(item.storeValue !== undefined
      ? { storeValue: shown(item.storeValue), shadowedBy: item.shadowedBy }
      : {}),
    status: item.status,
  };
}

function collectRedactions(config: ConfigSnapshot) {
  const sensitiveValues = new Set<string>();
  const connections = new Map<string, string>();
  const remember = (value: string): void => {
    if (value !== '') sensitiveValues.add(value);
  };
  const scan = (key: string, value: ConfigValue): void => {
    if (Array.isArray(value) || isMapping(value)) {
      for (const [part, child] of Object.entries<ConfigValue>(value)) {
        scan(key ? key + '.' + part : part, child);
      }
      return;
    }
    if (typeof value !== 'string') return;
    if (sensitivePath(key, config)) remember(value);
    if (connections.has(value)) return;
    const redacted = redactConnection(value, remember);
    if (redacted !== value) connections.set(value, redacted);
  };
  // Include masked layers so a value overridden by the environment is still protected if copied elsewhere.
  scan('', config.defaults);
  scan('', config.overrides);
  scan('', config.effective);
  return { sensitiveValues, connections };
}

function sensitiveProperty(key: string): boolean {
  return /^auth$/iu.test(key) || sensitivePath(key, undefined);
}

function decodeUrlPassword(password: string): string {
  try {
    return decodeURIComponent(password);
  } catch {
    return password;
  }
}

function redactConnection(
  value: string,
  remember: (value: string) => void,
): string {
  const url = /^\s*[a-z][a-z0-9+.-]*:\/\/[^?#]*(?:\?([^#]*))?/iu.exec(value);
  // Driver-specific authorities, such as PostgreSQL host lists with ports, can fail WHATWG URL parsing.
  const password =
    URL.parse(value)?.password ||
    /^\s*[a-z][a-z0-9+.-]*:\/\/[^:/?#]*:([^/?#]+)@/iu.exec(value)?.[1];
  if (password) {
    remember(password);
    remember(decodeUrlPassword(password));
  }
  if (url) {
    const query = url[1];
    if (query === undefined) return password ? REDACTED : value;
    const redacted = query
      .split('&')
      .map((parameter) => {
        const equals = parameter.indexOf('=');
        if (equals < 0) return parameter;
        // Decode each component independently so encoded separators remain part of the key or value.
        const rawKey = parameter.slice(0, equals);
        const key = new URLSearchParams('key=' + rawKey).get('key')!;
        if (!sensitiveProperty(key)) return parameter;
        const rawValue = parameter.slice(equals + 1);
        remember(rawValue);
        remember(new URLSearchParams('value=' + rawValue).get('value')!);
        return rawKey + '=' + REDACTED;
      })
      .join('&');
    return password
      ? REDACTED
      : value.slice(0, url[0].length - query.length) +
          redacted +
          value.slice(url[0].length);
  }
  return password ? REDACTED : redactAssignments(value, remember);
}

// ADO/ODBC accepts quoted or braced values. libpq accepts single quotes and backslash escapes.
const SEMICOLON_PROPERTY =
  /((?:\s*;)*\s*([\w.-]+(?:[ \t]+[\w.-]+)*)\s*=\s*)("(?:[^"]|"")*"|'(?:[^']|'')*'|\{(?:[^}]|\}\})*\}|[^;"'{][^;]*|)\s*(?=;|$)/uy;
const SPACE_PROPERTY =
  /(\s*([\w.-]+)\s*=\s*)('(?:[^'\\]|\\[\s\S])*'|(?:[^\s'\\]|\\[\s\S])*)(?=\s|$)/uy;

function redactAssignments(
  value: string,
  remember: (value: string) => void,
): string {
  if (!value.includes('=')) return value;
  const patterns = value.includes(';')
    ? [SEMICOLON_PROPERTY, SPACE_PROPERTY]
    : [SPACE_PROPERTY, SEMICOLON_PROPERTY];
  for (const pattern of patterns) {
    const semicolon = pattern === SEMICOLON_PROPERTY;
    const replacements: { start: number; secret: string }[] = [];
    let rest = 0;
    while (rest < value.length) {
      pattern.lastIndex = rest;
      const match = pattern.exec(value);
      if (!match) break;
      const [assignment, prefix, key, raw] = match;
      if (sensitiveProperty(key)) {
        replacements.push({
          start: rest + prefix.length,
          secret: semicolon ? raw.trimEnd() : raw,
        });
      }
      rest += assignment.length;
    }
    const trailing = semicolon ? /^[;\s]*$/u : /^\s*$/u;
    if (!trailing.test(value.slice(rest))) continue;
    let result = '';
    let end = 0;
    for (const { start, secret } of replacements) {
      remember(secret);
      if (!semicolon) {
        const content = secret.startsWith("'") ? secret.slice(1, -1) : secret;
        remember(content.replace(/\\([\s\S])/gu, '$1'));
      } else if (/^["'{]/u.test(secret)) {
        const quote = secret.startsWith('{') ? '}' : secret[0];
        remember(secret.slice(1, -1).replaceAll(quote + quote, quote));
      }
      result += value.slice(end, start) + REDACTED;
      end = start + secret.length;
    }
    return result + value.slice(end);
  }
  return value;
}

// Lists are returned as a single leaf. Redact their members too, without invoking a custom object's toJSON.
function jsonValue(
  key: string,
  value: ConfigValue,
  isSecret: (key: string, value: ConfigValue) => boolean,
  connections: ReadonlyMap<string, string>,
): unknown {
  if (isSecret(key, value)) return REDACTED;
  if (typeof value === 'string') return connections.get(value) ?? value;
  if (Array.isArray(value)) {
    return (value as readonly ConfigValue[]).map((child, index) =>
      jsonValue(`${key}.${index}`, child, isSecret, connections),
    );
  }
  if (isMapping(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([part, child]) => [
        part,
        jsonValue(`${key}.${part}`, child, isSecret, connections),
      ]),
    );
  }
  return value !== undefined &&
    typeof value !== 'object' &&
    typeof value !== 'function'
    ? value
    : null;
}
