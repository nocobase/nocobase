/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Model } from '@nocobase/database';
import { toPath } from 'lodash';
import axios from 'axios';

// Resolve only expressions in the stored template. Rendered user input remains a literal value.
const expression = /{{([^{}]+)}}/g;
type Resolve = (key: string, fallback?: string) => unknown;

function renderString(template: string, resolve: Resolve): unknown {
  const read = (expr: string) => {
    const value = expr.trim();
    const i = value.indexOf(':');
    return i < 0 ? resolve(value) : resolve(value.slice(0, i), value.slice(i + 1));
  };
  const single = /^{{([^{}]+)}}$/.exec(template);
  if (single) return read(single[1]);
  return template.replace(expression, (_, expr: string) => {
    const value = read(expr);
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
  if (!Object.prototype.hasOwnProperty.call(value, key)) return undefined;
  return readPath(Reflect.get(Object(value), key), rest);
}

export function templateResolver(variables: Record<string, unknown>, vars?: Record<string, unknown>): Resolve {
  return (key, fallback) => {
    const path = toPath(key);
    if (!path.length || path.some((p) => ['__proto__', 'prototype', 'constructor'].includes(p))) return fallback;
    // v2 sends one flat entry for each ctx expression. Only a lookup from a saved template can consume it.
    let value: unknown;
    if (path[0] === 'ctx' && path[1] === 'currentUser') {
      value = readPath(variables.currentUser, path.slice(2));
    } else if (path[0] === 'ctx' && key.startsWith('ctx.') && vars && Object.prototype.hasOwnProperty.call(vars, key)) {
      value = vars[key];
    } else {
      value = readPath(variables, path);
    }
    return value === undefined ? fallback : value;
  };
}

// Only server-owned environment values may select an origin. Business values occupy individual URL components.
export function resolveRequestTarget(
  url: string,
  origin: string | undefined,
  env: Record<string, unknown>,
  resolve: Resolve,
  savedBaseURL?: string,
  allowAbsoluteUrls?: boolean,
) {
  // Compare two substitutions so even a dynamic host that happens to match the first marker is rejected.
  const fromEnvironment = templateResolver({ $env: env });
  const interpolate = (marker?: string) =>
    String(
      renderString(url, (key, fallback) => {
        if (key.startsWith('$env.')) {
          const value = fromEnvironment(key, fallback);
          if (typeof value !== 'string') throw new TypeError('Unknown URL environment variable');
          return value;
        }
        if (marker) return marker;
        const value = resolve(key, fallback) ?? '';
        if (!['string', 'number', 'boolean'].includes(typeof value) || value === '.' || value === '..') {
          throw new TypeError('Invalid URL parameter');
        }
        return encodeURIComponent(String(value));
      }),
    );
  if (savedBaseURL !== undefined && (!savedBaseURL || !/^https?:\/\//i.test(savedBaseURL))) {
    throw new TypeError('Invalid saved base URL');
  }
  const baseURL = savedBaseURL ?? origin;
  // Axios joins relative URLs to the entire base path, including for a leading slash.
  const destination = (url: string) => new URL(axios.getUri({ url, baseURL, allowAbsoluteUrls }), baseURL);
  const reference = destination(interpolate('nocobase-variable-slot'));
  const rendered = interpolate();
  const target = destination(rendered);
  if (
    !['http:', 'https:'].includes(target.protocol) ||
    target.username ||
    target.password ||
    (reference.origin.includes('nocobase-variable-slot') &&
      reference.origin !== destination(interpolate('nocobase-slot-check')).origin) ||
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
