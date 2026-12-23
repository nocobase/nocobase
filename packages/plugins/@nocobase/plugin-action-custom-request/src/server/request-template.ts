/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Model } from '@nocobase/database';
import { parse } from '@nocobase/utils';
import { toPath } from 'lodash';
import axios from 'axios';

// Resolve only expressions in the stored template. Rendered user input remains a literal value.
type Resolve = (key: string) => unknown;

function renderString(template: string, resolve: Resolve): unknown {
  // Use the shared template grammar and defaults, but substitute each original match only once.
  const read = (match: string) => {
    const expression = parse(match);
    const [parameter] = expression.parameters;
    if (!parameter) return match;
    const { key } = parameter;
    return expression({ [key]: resolve(key) });
  };
  if (/^{{[^{}]+}}$/.test(template)) return read(template);
  return template.replace(/{{[^{}]+}}/g, (match) => {
    const value = read(match);
    return value instanceof Date ? value.toISOString() : String(value ?? '');
  });
}

export function renderRequestTemplate(template: unknown, resolve: Resolve): unknown {
  if (typeof template === 'string') return renderString(template, resolve);
  if (Array.isArray(template)) return template.map((value) => renderRequestTemplate(value, resolve));
  if (template && typeof template === 'object') {
    return Object.fromEntries(
      Object.entries(template).map(([key, value]) => [
        String(renderString(key, resolve)),
        renderRequestTemplate(value, resolve),
      ]),
    );
  }
  return template;
}

function readPath(value: unknown, path: string[]): unknown {
  if (value instanceof Model) return readPath(value.toJSON(), path);
  if (!path.length) return value;
  if (value == null) return undefined;
  const [key, ...rest] = path;
  if (Array.isArray(value) && !/^\d+$/.test(key) && key !== 'length') {
    return value.map((item) => readPath(item, path)).flat();
  }
  const source = Object(value);
  if (!Object.hasOwn(source, key)) return undefined;
  return readPath(Reflect.get(source, key), rest);
}

export function templateResolver(variables: Record<string, unknown>, vars?: Record<string, unknown>): Resolve {
  return (key) => {
    const path = toPath(key);
    if (!path.length || path.some((p) => ['__proto__', 'prototype', 'constructor'].includes(p))) return;
    if (path[0] !== 'ctx') return readPath(variables, path);
    if (path[1] === 'currentUser' || path[1] === 'currentTime') return readPath(variables, path.slice(1));
    if (path[1] === '$env' || path[1] === '$nToken') return;
    // Only look up the exact business inputs referenced by the stored V2 template.
    if (key.startsWith('ctx.') && vars && Object.hasOwn(vars, key)) return vars[key];
  };
}

// Keep the legacy comma-separated representation of selected IDs and existing path escapes.
function encodeUrlValue(value: unknown, inQuery: boolean) {
  const items = Array.isArray(value) ? value : [value];
  if (items.some((item) => item != null && !['string', 'number', 'boolean'].includes(typeof item))) {
    throw new TypeError('Invalid URL parameter');
  }
  const text = items.join(',');
  if (!inQuery && /(?:^|\/)(?:\.|%2e){1,2}(?:\/|$)/i.test(text)) throw new TypeError('Invalid path segment');
  return encodeURI(text)
    .replace(/[?#&=]/g, encodeURIComponent)
    .replace(/%25([\da-f]{2})/gi, '%$1');
}

// Only server-owned environment values may select an origin.
export function resolveRequestTarget(
  url: string,
  origin: string | undefined,
  env: Record<string, unknown>,
  resolve: Resolve,
  savedBaseURL?: string,
  allowAbsoluteUrls?: boolean,
) {
  if (savedBaseURL !== undefined && (!savedBaseURL || !/^https?:\/\//i.test(savedBaseURL))) {
    throw new TypeError('Invalid saved base URL');
  }
  const fromEnvironment = templateResolver({ $env: env });
  const parts = url.split(/({{[^{}]+}})/g);
  let rendered = parts[0];
  // Keep the fixed pieces between business inputs to check the configured origin independently.
  const fixed = [rendered];
  for (let i = 1; i < parts.length; i += 2) {
    const expression = parse(parts[i]);
    const [parameter] = expression.parameters;
    if (!parameter) throw new TypeError('Invalid URL template');
    const { key } = parameter;
    const isEnv = key.startsWith('$env.');
    const value = expression({ [key]: isEnv ? fromEnvironment(key) : resolve(key) });
    const suffix = parts[i + 1];
    if (isEnv) {
      if (typeof value !== 'string' || !value.trim()) throw new TypeError('Unknown URL environment variable');
      fixed[fixed.length - 1] += value + suffix;
      rendered += value + suffix;
      continue;
    }
    if (!rendered.trim()) {
      const path = String(value ?? '').trim();
      if (!savedBaseURL || !path || /^(?:[a-z][a-z0-9+.-]*:|[/\\]{2})/i.test(path)) {
        throw new TypeError('Expected a relative path under a saved base URL');
      }
    }
    fixed.push(suffix);
    rendered += encodeUrlValue(value, rendered.includes('?')) + suffix;
  }
  if (!rendered.trim() || /{{[^{}]*}}/.test(rendered)) throw new TypeError('Unresolved request URL');
  const baseURL = savedBaseURL ?? origin;
  // Axios joins relative URLs to the entire base path, including for a leading slash.
  const destination = (url: string) => new URL(axios.getUri({ url, baseURL, allowAbsoluteUrls }), baseURL);
  // A second marker distinguishes a dynamic hostname from a literal host containing the first marker.
  const reference = destination(fixed.join('nocobase-variable-slot'));
  const target = destination(rendered);
  if (
    !['http:', 'https:'].includes(target.protocol) ||
    target.username ||
    target.password ||
    (reference.origin.includes('nocobase-variable-slot') &&
      reference.origin !== destination(fixed.join('nocobase-slot-check')).origin) ||
    target.origin !== reference.origin
  ) {
    throw new TypeError('Invalid request origin');
  }
  // Preserve the local relative-URL allowlist exemption only after resolving the actual destination.
  const local =
    target.origin === origin &&
    !/^(?:[a-z][a-z0-9+.-]*:|[/\\]{2})/i.test(rendered.trim()) &&
    !target.pathname.startsWith('//');
  return { target, url: local ? target.pathname + target.search : target.href };
}
