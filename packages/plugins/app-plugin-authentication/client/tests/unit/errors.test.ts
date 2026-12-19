import { describe, expect, it, vi } from 'vitest';

import { resolveAuthenticationActionError } from '../../actions/errors.js';
import enUS from '../../locales/en-US.js';
import zhCN from '../../locales/zh-CN.js';

/** What Better Auth's client throws with `{ throw: true }`: a BetterFetchError carrying the JSON body. */
function fetchError(status: number, statusText: string, body: unknown) {
  return Object.assign(new Error(statusText), {
    status,
    statusText,
    error: body,
  });
}

const undefinedOrigin = '';

const chinese = (key: string, defaultValue: string) =>
  (zhCN.errors as Record<string, string>)[key] ?? defaultValue;

describe('resolveAuthenticationActionError', () => {
  it('loads none of the plugin’s locales, which each language loads on its own', async () => {
    vi.resetModules();
    vi.doMock('../../locales/en-US.js', () => {
      throw new Error('The English locale was loaded.');
    });
    try {
      const errors = await import('../../actions/errors.js');
      expect(
        errors.resolveAuthenticationActionError(
          fetchError(403, 'Forbidden', { code: 'SESSION_NOT_FRESH' }),
        )?.message,
      ).toBe(enUS.errors.SESSION_NOT_FRESH);
    } finally {
      vi.doUnmock('../../locales/en-US.js');
    }
  });

  it.each([
    'SESSION_EXPIRED',
    'SOCIAL_ACCOUNT_ALREADY_LINKED',
    'LINKED_ACCOUNT_ALREADY_EXISTS',
    'CREDENTIAL_ACCOUNT_NOT_FOUND',
  ] as const)('has its own message for Better Auth’s %s', (code) => {
    expect(
      resolveAuthenticationActionError(
        fetchError(400, 'Bad Request', { code }),
        chinese,
      ),
    ).toEqual({ code, message: zhCN.errors[code] });
  });

  it('returns nothing without an error', () => {
    expect(resolveAuthenticationActionError(undefined)).toBeUndefined();
  });

  it.each([
    ['INVALID_EMAIL_OR_PASSWORD', 401, '邮箱或密码不正确。'],
    ['INVALID_USERNAME_OR_PASSWORD', 401, '用户名或密码不正确。'],
    ['ACCOUNT_DISABLED', 403, '该账号已停用，请联系管理员。'],
    [
      'INVALID_ORIGIN',
      403,
      '当前访问地址未受信任。请检查 config.yml 中的 app.publicOrigin，重启应用后重试。',
    ],
    ['USERNAME_IS_ALREADY_TAKEN', 422, '这个用户名已被占用。'],
    ['SESSION_NOT_FRESH', 403, '为了账号安全，请退出后重新登录，再试一次。'],
    ['ACCOUNT_NOT_FOUND', 400, '找不到这个账号，请刷新页面后重试。'],
    ['APP_ACCESS_DENIED', 403, '你的账号没有访问这个应用的权限。'],
  ])('localizes the server code %s', (code, status, message) => {
    const error = fetchError(status, 'Unauthorized', {
      code,
      message: 'English from the server',
    });
    expect(
      resolveAuthenticationActionError(error, chinese, undefinedOrigin),
    ).toEqual({
      code,
      message,
    });
    expect(
      resolveAuthenticationActionError(error, undefined, undefinedOrigin)
        ?.message,
    ).toBe((enUS.errors as Record<string, string>)[code]);
  });

  it.each(['http://192.168.50.82:13000', 'https://app.example.com'])(
    'includes the browser origin %s in both languages',
    (origin) => {
      const error = { code: 'INVALID_ORIGIN', status: 403 };
      for (const translate of [undefined, chinese]) {
        const result = resolveAuthenticationActionError(
          error,
          translate,
          origin,
        );
        expect(result?.message).toContain(origin);
        expect(result?.message).toContain('app.publicOrigin');
        expect(result?.message).toContain('config.yml');
        expect(result?.message).not.toContain('{{origin}}');
      }
    },
  );

  it('uses the browser origin for both returned and thrown errors', () => {
    for (const error of [
      { code: 'INVALID_ORIGIN', status: 403 },
      fetchError(403, 'Forbidden', { code: 'INVALID_ORIGIN' }),
    ]) {
      expect(resolveAuthenticationActionError(error)?.message).toContain(
        window.location.origin,
      );
    }
  });

  it('reports a rate limit, which carries no code', () => {
    const error = fetchError(429, 'Too Many Requests', {
      message: 'Too many requests. Please try again later.',
    });
    expect(
      resolveAuthenticationActionError(error, chinese, undefinedOrigin),
    ).toEqual({
      code: 'RATE_LIMITED',
      message: '尝试次数过多，请稍后再试。',
    });
  });

  it('reports a request that never reached the server', () => {
    expect(
      resolveAuthenticationActionError(
        new TypeError('Failed to fetch'),
        chinese,
      ),
    ).toEqual({
      code: 'NETWORK_ERROR',
      message: '无法连接服务器，请检查网络后重试。',
    });
  });

  it('falls back to a generic message, never the status text or the server message', () => {
    const unknown = fetchError(500, 'Internal Server Error', {
      code: 'SOMETHING_NEW',
      message: 'Database exploded',
    });
    expect(resolveAuthenticationActionError(unknown, chinese)).toEqual({
      code: 'SOMETHING_NEW',
      message: '出了点问题，请重试。',
    });
    expect(
      resolveAuthenticationActionError(fetchError(401, 'Unauthorized', 'text'))
        ?.message,
    ).toBe(enUS.errors.generic);
  });

  it('has a Chinese message for every English one', () => {
    expect(Object.keys(zhCN.errors).sort()).toEqual(
      Object.keys(enUS.errors).sort(),
    );
  });
});
