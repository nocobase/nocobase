import type {
  NotificationProviderContext,
  NotificationProviderSendInput,
} from '@nocobase/app-plugin-notification';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { PreparedImMessage } from '../server/im/channel.js';
import {
  createDingTalkWebhookProviderDefinition,
  createFeishuWebhookProviderDefinition,
  defineDingTalkWebhookProviderConfig,
  defineFeishuWebhookProviderConfig,
} from '../server/im/providers/index.js';
import { sanitizeProviderErrorMessage } from '../server/error.js';

describe('IM webhook Providers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends DingTalk text payloads', async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ errcode: 0, errmsg: 'ok' }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const provider =
      await createDingTalkWebhookProviderDefinition().createProvider(
        providerContext(),
        defineDingTalkWebhookProviderConfig({
          webhookUrl:
            'https://oapi.dingtalk.com/robot/send?access_token=example-token',
        }),
      );

    expect(provider.capabilities).toBeUndefined();
    await expect(provider.send(sendInput())).resolves.toEqual({
      status: 'accepted',
    });
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({
      msgtype: 'text',
      text: { content: 'Approval\nReview it\nhttps://example.com/approvals/1' },
    });
  });

  it('maps a Feishu application-level rejection', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({
          code: 19021,
          msg: 'sign match fail or timestamp is not within one hour',
        }),
      ),
    );
    const provider =
      await createFeishuWebhookProviderDefinition().createProvider(
        providerContext(),
        defineFeishuWebhookProviderConfig({
          webhookUrl:
            'https://open.feishu.cn/open-apis/bot/v2/hook/example-token',
        }),
      );

    await expect(provider.send(sendInput())).resolves.toEqual({
      status: 'failed',
      disposition: 'never',
      error: {
        code: '19021',
        category: 'authentication',
        message: 'sign match fail or timestamp is not within one hour',
      },
    });
  });

  it('accepts the Feishu v2 success response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({
          Extra: null,
          StatusCode: 0,
          StatusMessage: 'success',
        }),
      ),
    );
    const provider =
      await createFeishuWebhookProviderDefinition().createProvider(
        providerContext(),
        defineFeishuWebhookProviderConfig({
          webhookUrl:
            'https://open.feishu.cn/open-apis/bot/v2/hook/example-token',
        }),
      );

    await expect(provider.send(sendInput())).resolves.toEqual({
      status: 'accepted',
    });
  });

  it('retries provider rate limits returned with HTTP 200', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ code: 429, msg: 'rate limit' })),
    );
    const provider =
      await createFeishuWebhookProviderDefinition().createProvider(
        providerContext(),
        defineFeishuWebhookProviderConfig({
          webhookUrl:
            'https://open.feishu.cn/open-apis/bot/v2/hook/example-token',
        }),
      );

    await expect(provider.send(sendInput())).resolves.toEqual({
      status: 'failed',
      disposition: 'same_provider',
      error: {
        code: '429',
        category: 'rate_limit',
        message: 'rate limit',
      },
    });
  });

  it('retries webhook failures that happen before submission', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw Object.assign(
          new TypeError(
            'fetch failed: POST https://open.feishu.cn/open-apis/bot/v2/hook/example-token',
          ),
          {
            cause: Object.assign(new Error('getaddrinfo ENOTFOUND'), {
              code: 'ENOTFOUND',
            }),
          },
        );
      }),
    );
    const provider =
      await createFeishuWebhookProviderDefinition().createProvider(
        providerContext(),
        defineFeishuWebhookProviderConfig({
          webhookUrl:
            'https://open.feishu.cn/open-apis/bot/v2/hook/example-token',
        }),
      );

    const result = await provider.send(sendInput());
    // Only the error code and a fixed text: the underlying error can quote the webhook URL.
    expect(result).toEqual({
      status: 'failed',
      disposition: 'same_provider',
      error: {
        code: 'ENOTFOUND',
        category: 'network',
        message: 'Provider network request failed.',
      },
    });
    expect(JSON.stringify(result)).not.toMatch(/example-token|fetch failed/u);
  });

  it('classifies a malformed successful response as a Provider failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response('{"access_token":"SECRET_TOKEN", not json', {
            status: 200,
          }),
      ),
    );
    const provider =
      await createFeishuWebhookProviderDefinition().createProvider(
        providerContext(),
        defineFeishuWebhookProviderConfig({
          webhookUrl:
            'https://open.feishu.cn/open-apis/bot/v2/hook/example-token',
        }),
      );

    await expect(provider.send(sendInput())).resolves.toEqual({
      status: 'failed',
      disposition: 'never',
      error: {
        code: 'INVALID_PROVIDER_RESPONSE',
        category: 'provider',
        message: 'Provider returned an invalid response.',
      },
    });
  });

  it.each([
    [404, 'configuration'],
    [422, 'content'],
  ] as const)(
    'maps HTTP %i webhook responses to the %s category',
    async (status, category) => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => new Response('rejected', { status })),
      );
      const provider =
        await createDingTalkWebhookProviderDefinition().createProvider(
          providerContext(),
          defineDingTalkWebhookProviderConfig({
            webhookUrl:
              'https://oapi.dingtalk.com/robot/send?access_token=example-token',
          }),
        );

      await expect(provider.send(sendInput())).resolves.toEqual({
        status: 'failed',
        disposition: 'never',
        error: {
          code: String(status),
          category,
          message: `Provider request failed with HTTP ${status}.`,
        },
      });
    },
  );

  it('does not persist an HTTP response body that may contain secrets', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            'access_token=secret-value recipient=alice@example.com',
            { status: 500 },
          ),
      ),
    );
    const provider =
      await createDingTalkWebhookProviderDefinition().createProvider(
        providerContext(),
        defineDingTalkWebhookProviderConfig({
          webhookUrl:
            'https://oapi.dingtalk.com/robot/send?access_token=example-token',
        }),
      );

    const result = await provider.send(sendInput());
    expect(result).toEqual({
      status: 'submission_unknown',
      error: {
        code: '500',
        category: 'provider',
        message: 'Provider request failed with HTTP 500.',
      },
    });
    expect(JSON.stringify(result)).not.toContain('secret-value');
    expect(JSON.stringify(result)).not.toContain('alice@example.com');
  });
});

describe('IM webhook Markdown and limits', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const feishu = () =>
    createFeishuWebhookProviderDefinition().createProvider(
      providerContext(),
      defineFeishuWebhookProviderConfig({
        webhookUrl:
          'https://open.feishu.cn/open-apis/bot/v2/hook/example-token',
      }),
    );
  const dingtalk = () =>
    createDingTalkWebhookProviderDefinition().createProvider(
      providerContext(),
      defineDingTalkWebhookProviderConfig({
        webhookUrl:
          'https://oapi.dingtalk.com/robot/send?access_token=example-token',
      }),
    );
  const markdown = (): NotificationProviderSendInput<PreparedImMessage> => {
    const input = sendInput();
    return {
      ...input,
      message: {
        ...input.message,
        content: {
          ...input.message.content,
          text: '**Review** it',
          format: 'markdown',
        },
      },
    };
  };

  it('sends Feishu Markdown as a message card titled by the notification', async () => {
    const fetchMock = vi.fn(async () => Response.json({ code: 0 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect((await feishu()).send(markdown())).resolves.toEqual({
      status: 'accepted',
    });
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({
      msg_type: 'interactive',
      card: {
        header: { title: { tag: 'plain_text', content: 'Approval' } },
        elements: [
          {
            tag: 'markdown',
            content:
              '**Review** it\n\n[https://example.com/approvals/1](https://example.com/approvals/1)',
          },
        ],
      },
    });
  });

  it('sends DingTalk Markdown with the title as its heading', async () => {
    const fetchMock = vi.fn(async () => Response.json({ errcode: 0 }));
    vi.stubGlobal('fetch', fetchMock);
    await expect((await dingtalk()).send(markdown())).resolves.toEqual({
      status: 'accepted',
    });
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({
      msgtype: 'markdown',
      markdown: {
        title: 'Approval',
        text: '### Approval\n\n**Review** it\n\n[https://example.com/approvals/1](https://example.com/approvals/1)',
      },
    });
  });

  it('retries the DingTalk robot rate limit 130101', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({ errcode: 130101, errmsg: 'send too fast' }),
      ),
    );
    await expect((await dingtalk()).send(sendInput())).resolves.toEqual({
      status: 'failed',
      disposition: 'same_provider',
      error: {
        code: '130101',
        category: 'rate_limit',
        message: 'send too fast',
      },
    });
  });

  it('treats a redirecting webhook as a configuration problem', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(null, {
            status: 302,
            headers: { location: 'https://example.com/' },
          }),
      ),
    );
    await expect((await feishu()).send(sendInput())).resolves.toMatchObject({
      status: 'failed',
      disposition: 'never',
      error: { code: '302', category: 'configuration' },
    });
  });

  it('reports an unknown submission when cancelled while reading a successful answer', async () => {
    const cancel = new AbortController();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        const body = new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('{"code":'));
            cancel.signal.addEventListener('abort', () =>
              controller.error(cancel.signal.reason),
            );
          },
        });
        setTimeout(() => cancel.abort(), 10);
        return new Response(body);
      }),
    );
    await expect(
      (await feishu()).send({ ...sendInput(), signal: cancel.signal }),
    ).resolves.toEqual({
      status: 'submission_unknown',
      error: {
        code: 'HTTP_ABORTED',
        category: 'timeout',
        message: 'Provider network request failed.',
      },
    });
  });

  it('stops reading an answer longer than a provider API answer', async () => {
    const chunk = new TextEncoder().encode(' '.repeat(16 * 1024));
    let pulled = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 1;
        controller.enqueue(chunk);
      },
    });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(body)),
    );
    await expect((await feishu()).send(sendInput())).resolves.toEqual({
      status: 'failed',
      disposition: 'never',
      error: {
        code: 'INVALID_PROVIDER_RESPONSE',
        category: 'provider',
        message: 'Provider returned an invalid response.',
      },
    });
    expect(pulled).toBeLessThan(10);
  });

  it.each([
    [
      'POST /open-apis/bot/v2/hook/0f6b9c7e-1d2a-4c3b-9e8f-123456789abc returned 400',
      'POST /open-apis/bot/v2/hook/[redacted] returned 400',
    ],
    [
      'path:/open-apis/bot/v2/hook/0f6b9c7e-1d2a-4c3b-9e8f-123456789abc',
      'path:/open-apis/bot/v2/hook/[redacted]',
    ],
    [
      'POST //open.feishu.cn/open-apis/bot/v2/hook/0f6b9c7e-1d2a-4c3b-9e8f-123456789abc returned 400',
      'POST //open.feishu.cn/open-apis/bot/v2/hook/[redacted] returned 400',
    ],
    [
      'POST https://open.feishu.cn/open-apis/bot/v2/hook/0f6b9c7e-1d2a-4c3b-9e8f-123456789abc?a=1 returned 400',
      'POST https://open.feishu.cn/open-apis/bot/v2/hook/[redacted]?[redacted] returned 400',
    ],
    // A query ends at a JSON delimiter, so the fields after it are kept.
    [
      '{"url":"https://open.feishu.cn/x?a=1","code":"E1"}',
      '{"url":"https://open.feishu.cn/x?[redacted]","code":"E1"}',
    ],
    [
      'sign match fail or timestamp is not within one hour',
      'sign match fail or timestamp is not within one hour',
    ],
  ])('redacts webhook tokens in a request path: %s', (input, expected) => {
    expect(sanitizeProviderErrorMessage(input, 'fallback')).toBe(expected);
  });

  // Where a credential ends cannot be told, so no text around it is kept: the result's error code remains.
  it.each([
    'code=401 password=first second',
    'code=401 password=first&second',
    'request failed: Authorization: Bearer sk-live-abcdef123456',
    '{"authorization":"Basic dXNlcjpwYXNz"}',
    'AccessKeyId=LTAI5tExample123 SecretId: AKIDexample456 signature=abc',
    'upstream said Bearer abc.def.ghi',
    '{"secret":"first second"}',
    `password="first'second" code=401`,
    '{"password":"a\\"b c","code":"E1"}',
    'code=19021 secret="unclosed value and more',
    'code=401 token=first)second tail',
    'code=401 password="first"second tail',
    'before POST //open.feishu.cn/open-apis/bot/v2/hook/0f6b9c7e-1d2a-4c3b-9e8f-123456789abc api_key: k1 k2 after',
    'POST https://oapi.dingtalk.com/robot/send?access_token=abc123&timestamp=1&sign=xyz returned 400',
    // A URL right before an authorization field or a password with a space, in compact JSON.
    '{"url":"https://open.feishu.cn/x?a=1","Authorization":"Bearer SECRET_TOKEN"}',
    '{"url":"https://oapi.dingtalk.com/robot/send?access_token=example","Authorization":"Bearer sample-value"}',
    '{"url":"https://open.feishu.cn/x?a=1","password":"first second"}',
    // A key with a prefix joined by an underscore.
    'code=99991663 app_secret=first second',
    '{"bot_token":"first second"}',
  ])('drops a message carrying a credential whole: %s', (input) => {
    expect(sanitizeProviderErrorMessage(input, 'fallback')).toBe('fallback');
  });

  it('keeps only the error code of a Feishu rejection whose message carries a credential', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({
          code: 19021,
          msg: 'before password=first second after',
        }),
      ),
    );
    const result = await (await feishu()).send(sendInput());
    expect(result).toMatchObject({
      status: 'failed',
      error: { code: '19021', message: 'IM Provider rejected the message.' },
    });
    expect(JSON.stringify(result)).not.toMatch(/first|second|before|after/u);
  });

  it('keeps only the error code of a DingTalk rejection whose message puts a URL next to a credential', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({
          errcode: 310000,
          errmsg:
            '{"url":"https://oapi.dingtalk.com/robot/send?access_token=example","Authorization":"Bearer sample-value","password":"first second"}',
        }),
      ),
    );
    const result = await (await dingtalk()).send(sendInput());
    expect(result).toMatchObject({
      status: 'failed',
      error: { code: '310000', message: 'IM Provider rejected the message.' },
    });
    expect(JSON.stringify(result)).not.toMatch(
      /example|sample-value|first|second|dingtalk/u,
    );
  });

  it('redacts webhook tokens in a URL path or query from error messages', () => {
    const message = sanitizeProviderErrorMessage(
      new Error(
        'POST https://open.feishu.cn/open-apis/bot/v2/hook/0f6b9c7e-1d2a-4c3b-9e8f-123456789abc failed; ' +
          'POST https://hooks.example.com/services/T000/B000/XyZ123abcDEF456ghi failed',
      ),
      'fallback',
    );
    expect(message).toBe(
      'POST https://open.feishu.cn/open-apis/bot/v2/hook/[redacted] failed; ' +
        'POST https://hooks.example.com/services/T000/B000/[redacted] failed',
    );
  });

  it.each([
    [
      '{"url":"https://hooks.example.com/services/T000/B000/XyZ123abcDEF456ghi"}',
      '{"url":"https://hooks.example.com/services/T000/B000/[redacted]"}',
    ],
    [
      "url='https://hooks.example.com/services/T000/B000/XyZ123abcDEF456ghi' failed",
      "url='https://hooks.example.com/services/T000/B000/[redacted]' failed",
    ],
    [
      '(https://hooks.example.com/services/T000/B000/XyZ123abcDEF456ghi)',
      '(https://hooks.example.com/services/T000/B000/[redacted])',
    ],
    [
      '[https://hooks.example.com/services/T000/B000/XyZ123abcDEF456ghi], retry later',
      '[https://hooks.example.com/services/T000/B000/[redacted]], retry later',
    ],
    [
      '{"path":"/services/T000/B000/XyZ123abcDEF456ghi"}',
      '{"path":"/services/T000/B000/[redacted]"}',
    ],
    [
      'connect https://sender:first-second@smtp.example.test/submit failed',
      'connect https://smtp.example.test/submit failed',
    ],
    [
      '{"url":"https://open.feishu.cn/x","from":"ops@example.test"}',
      '{"url":"https://open.feishu.cn/x","from":"[redacted-email]"}',
    ],
  ])(
    'ends a URL at its closing delimiter and removes embedded credentials: %s',
    (input, expected) => {
      expect(sanitizeProviderErrorMessage(input, 'fallback')).toBe(expected);
    },
  );

  it.each(['a.', 'a-'])('scans a long run of %s in linear time', (unit) => {
    const input = unit.repeat(32 * 1024);
    const started = performance.now();
    sanitizeProviderErrorMessage(input, 'fallback');
    // An unbounded scheme took about a second on this input.
    expect(performance.now() - started).toBeLessThan(200);
  });
});

function providerContext(): NotificationProviderContext {
  return {
    logger: {} as NotificationProviderContext['logger'],
    async now(): Promise<string> {
      return '2026-08-27T00:00:00.000Z';
    },
  };
}

function sendInput(): NotificationProviderSendInput<PreparedImMessage> {
  return {
    notificationId: 'notification-1',
    deliveryId: 'delivery-1',
    attemptId: 'attempt-1',
    deadline: '2026-08-27T00:01:00.000Z',
    signal: new AbortController().signal,
    message: {
      recipient: { webhook: true },
      content: {
        title: 'Approval',
        text: 'Review it',
        target: { type: 'url', url: 'https://example.com/approvals/1' },
      },
    },
  };
}
