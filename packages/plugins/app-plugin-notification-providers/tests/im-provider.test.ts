import type {
  NotificationProviderContext,
  NotificationProviderSendInput,
} from '@nocobase/app-plugin-notification';
import { ServiceContainer } from '@nocobase/service-provider';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { PreparedImMessage } from '../server/im/channel.js';
import {
  createDingTalkWebhookProviderDefinition,
  createFeishuWebhookProviderDefinition,
  defineDingTalkWebhookProviderConfig,
  defineFeishuWebhookProviderConfig,
  WeComWebhookChannel,
} from '../server/im/providers/index.js';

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
        message: 'IM Provider authentication failed.',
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
        message: 'IM Provider rate-limited the message.',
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

  describe('a WeCom group bot', () => {
    const wecom = () =>
      new WeComWebhookChannel(
        { channelName: 'team', container: new ServiceContainer() },
        {
          type: 'wecom-webhook',
          webhookUrl:
            'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=example-key',
        },
      );
    const answer = (body: object) => {
      const fetchMock = vi.fn(async () => Response.json(body));
      vi.stubGlobal('fetch', fetchMock);
      return () =>
        JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as unknown;
    };

    it('posts text, Markdown under its title, or the payload written for WeCom', async () => {
      const text = answer({ errcode: 0, errmsg: 'ok' });
      await expect(wecom().send(sendInput())).resolves.toEqual({
        status: 'accepted',
      });
      expect(text()).toEqual({
        msgtype: 'text',
        text: {
          content: 'Approval\nReview it\nhttps://example.com/approvals/1',
        },
      });

      const formatted = answer({ errcode: 0 });
      await wecom().send(markdown());
      expect(formatted()).toEqual({
        msgtype: 'markdown',
        markdown: {
          content:
            '### Approval\n\n**Review** it\n\n[https://example.com/approvals/1](https://example.com/approvals/1)',
        },
      });

      const own = answer({ errcode: 0 });
      const input = sendInput();
      const card = { msgtype: 'template_card', template_card: {} };
      await wecom().send({
        ...input,
        message: {
          ...input.message,
          content: { ...input.message.content, payloads: { wecom: card } },
        },
      });
      expect(own()).toEqual(card);
    });

    it.each([
      [45009, 'api freq out of limit', 'rate_limit', 'same_provider'],
      [93000, 'invalid webhook url key=example-key', 'provider', 'never'],
    ] as const)(
      'reports the refusal %s without the key in the address',
      async (errcode, errmsg, category, disposition) => {
        answer({ errcode, errmsg });
        const result = await wecom().send(sendInput());
        expect(result).toMatchObject({
          status: 'failed',
          disposition,
          error: { code: String(errcode), category },
        });
        expect(JSON.stringify(result)).not.toContain('example-key');
      },
    );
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
        message: 'IM Provider rate-limited the message.',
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

  // Provider messages, including those earlier rounds of review found leaking through a pattern-based redactor. None
  // of their text is kept: the result has a fixed text by category, the provider's code and the category.
  const hostileMessages = [
    'POST /open-apis/bot/v2/hook/0f6b9c7e-1d2a-4c3b-9e8f-123456789abc returned 400',
    'POST //open.feishu.cn/open-apis/bot/v2/hook/0f6b9c7e-1d2a-4c3b-9e8f-123456789abc returned 400',
    'POST https://oapi.dingtalk.com/robot/send?access_token=abc123&timestamp=1&sign=xyz returned 400',
    '{"url":"https://hooks.example.com/services/T000/B000/XyZ123abcDEF456ghi"}',
    'code=401 password=first second',
    'code=401 password=first&second',
    'request failed: Authorization: Bearer sk-live-abcdef123456',
    'AccessKeyId=LTAI5tExample123 SecretId: AKIDexample456 signature=abc',
    '{"password":"a\\"b c","code":"E1"}',
    'code=19021 secret="unclosed value and more',
    '{"url":"https://open.feishu.cn/x?a=1","Authorization":"Bearer SECRET_TOKEN"}',
    '{"url":"https://open.feishu.cn/x?a=1","password":"first second"}',
    'code=99991663 app_secret=first second',
    "connect https://sender:one'two@smtp.example.test/submit failed",
    "connect https://sender:one'two@127.0.0.1/submit failed",
    'notify ops@example.test failed',
  ];

  const fixedRejection = (category: string) =>
    category === 'authentication'
      ? 'IM Provider authentication failed.'
      : 'IM Provider rejected the message.';

  it.each(hostileMessages)(
    'keeps none of a Feishu rejection message: %s',
    async (msg) => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => Response.json({ code: 19021, msg })),
      );
      const result = await (await feishu()).send(sendInput());
      expect(result).toMatchObject({
        status: 'failed',
        disposition: 'never',
        error: { code: '19021' },
      });
      const error = (result as { error: { category: string; message: string } })
        .error;
      expect(['provider', 'authentication']).toContain(error.category);
      expect(error.message).toBe(fixedRejection(error.category));
      expect(JSON.stringify(result)).not.toMatch(
        /hook|dingtalk|feishu|password|Bearer|first|SECRET|sender|example/u,
      );
    },
  );

  it.each(hostileMessages)(
    'keeps none of a DingTalk rejection message: %s',
    async (errmsg) => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => Response.json({ errcode: 310000, errmsg })),
      );
      const result = await (await dingtalk()).send(sendInput());
      expect(result).toMatchObject({
        status: 'failed',
        error: { code: '310000' },
      });
      const error = (result as { error: { category: string; message: string } })
        .error;
      expect(['provider', 'authentication']).toContain(error.category);
      expect(error.message).toBe(fixedRejection(error.category));
      expect(JSON.stringify(result)).not.toMatch(
        /hook|dingtalk|feishu|password|Bearer|first|SECRET|sender|example/u,
      );
    },
  );

  it.each([
    [
      'sign match fail or timestamp is not within one hour',
      'authentication',
      'IM Provider authentication failed.',
      'never',
    ],
    [
      'send too fast',
      'rate_limit',
      'IM Provider rate-limited the message.',
      'same_provider',
    ],
    [
      'keywords not in content',
      'content',
      'IM Provider requires a keyword in the message.',
      'never',
    ],
    [
      'ip 203.0.113.7 not in whitelist',
      'configuration',
      'IM Provider does not allow this server.',
      'never',
    ],
    [
      '机器人发送签名不匹配',
      'authentication',
      'IM Provider authentication failed.',
      'never',
    ],
    [
      'description of another refusal',
      'provider',
      'IM Provider rejected the message.',
      'never',
    ],
  ] as const)(
    'classifies a DingTalk rejection "%s" as %s with a fixed text',
    async (errmsg, category, message, disposition) => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => Response.json({ errcode: 310000, errmsg })),
      );
      expect(await (await dingtalk()).send(sendInput())).toEqual({
        status: 'failed',
        disposition,
        error: { code: '310000', category, message },
      });
    },
  );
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
