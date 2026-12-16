import { describe, expect, it } from 'vitest';
import {
  isNotificationTarget,
  validateNotificationTarget,
} from '../shared/target.js';

import { resolveNotificationTargetUrl } from '../server/index.js';

describe('public notification links', () => {
  const config = {
    publicOrigin: 'https://example.test',
    publicBasePath: '/main/',
  };
  it('resolves a route with its query and fragment only on a public origin', () => {
    const target = { type: 'route', path: '/tasks/42?q=a%20b#notes' } as const;
    expect(resolveNotificationTargetUrl(target, config)).toBe(
      'https://example.test/main/tasks/42?q=a%20b#notes',
    );
    for (const publicOrigin of [
      undefined,
      'http://localhost:13000',
      'https://app.localhost.',
      'ftp://example.test',
    ]) {
      expect(
        resolveNotificationTargetUrl(target, { publicOrigin }),
      ).toBeUndefined();
    }
  });
  it('uses a validated external URL independently of the app origin', () => {
    const url = 'http://docs.example.test/item?one=1&two=2#notes';
    expect(resolveNotificationTargetUrl({ type: 'url', url }, {})).toBe(url);
    for (const unsafe of [
      'http://localhost:13000/task',
      'javascript:alert(1)',
      'https://user@other.example.test',
    ]) {
      expect(
        resolveNotificationTargetUrl({ type: 'url', url: unsafe }, config),
      ).toBeUndefined();
    }
  });
  it.each(['/../other', '/%2E.%2Fother', '/%5cother', '/%ZZ'])(
    'omits unsafe paths in routes and URLs: %s',
    (path) => {
      expect(
        resolveNotificationTargetUrl({ type: 'route', path }, config),
      ).toBeUndefined();
      expect(
        resolveNotificationTargetUrl(
          { type: 'url', url: config.publicOrigin + path },
          config,
        ),
      ).toBeUndefined();
    },
  );
});

describe('notification targets', () => {
  it.each(['/topics/123', '/topics/123?q=hello%20world#reply', '/'])(
    'accepts internal route %s',
    (path) => {
      expect(validateNotificationTarget({ type: 'route', path })).toEqual({
        type: 'route',
        path,
      });
    },
  );
  it.each([
    'https://example.com/main/topics/123',
    'http://localhost:13000/main/topics/123?q=1#reply',
  ])('accepts complete URL %s', (url) => {
    expect(validateNotificationTarget({ type: 'url', url })).toEqual({
      type: 'url',
      url,
    });
  });
  it.each([
    { type: 'route', path: '//example.com' },
    { type: 'route', path: 'topics/123' },
    { type: 'route', path: '/\\example.com' },
    { type: 'route', path: '/topic\n/123' },
    { type: 'url', url: '/main/topics/123' },
    { type: 'url', url: '//example.com' },
    { type: 'url', url: 'javascript:alert(1)' },
    { type: 'url', url: 'data:text/html,test' },
    { type: 'url', url: 'https://' },
    { type: 'url', url: 'https://user:pass@example.com' },
    { type: 'url', url: 'https://example.com\\other' },
    { type: 'unknown', path: '/' },
    '',
    {},
  ])('rejects invalid target %j', (target) => {
    expect(isNotificationTarget(target)).toBe(false);
    expect(() => validateNotificationTarget(target)).toThrow(
      'Invalid notification target',
    );
  });
  it('allows an absent target', () => {
    expect(validateNotificationTarget(undefined)).toBeUndefined();
    expect(validateNotificationTarget(null)).toBeUndefined();
  });
});
