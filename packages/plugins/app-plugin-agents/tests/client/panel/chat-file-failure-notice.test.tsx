import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import { expect, it, vi } from 'vitest';
import type { AppUIMessage } from '../../../client/chat.js';
import { MessageItem } from '../../../client/panel/message-item.js';
import {
  RefreshHistoryAction,
  ReplyStatusCard,
  ResendAction,
} from '../../../client/panel/run-failure-card.js';
import enUS from '../../../client/locales/en-US.js';
import zhCN from '../../../client/locales/zh-CN.js';

const diagnostics = vi.hoisted(() => ({
  can: false,
  api: { modelFailureDetails: vi.fn() },
}));

vi.mock('@nocobase/app-plugin-authorization/client', async (original) => ({
  ...(await original<
    typeof import('@nocobase/app-plugin-authorization/client')
  >()),
  useCan: () => ({ can: diagnostics.can }),
}));

vi.mock('../../../client/chat.js', async (original) => ({
  ...(await original<typeof import('../../../client/chat.js')>()),
  useChatApi: () => diagnostics.api,
}));

it.each(['en-US', 'zh-CN'] as const)(
  'renders safe file guidance and language changes in the registry UI (%s)',
  async (locale) => {
    const runtime = await createTestI18nRuntime({
      namespaces: {
        '@nocobase/app-plugin-agents': {
          'en-US': () => Promise.resolve({ default: enUS }),
          'zh-CN': () => Promise.resolve({ default: zhCN }),
        },
      },
      locale,
    });
    render(
      <TestI18nProvider runtime={runtime}>
        <MessageItem
          agentName={() => 'Agent'}
          message={{
            id: 'failure',
            role: 'assistant',
            parts: [
              {
                type: 'data-notice',
                id: 'execution-status',
                data: {
                  type: 'failed',
                  title: 'private-provider-response',
                  params: { fileInputReason: 'imageCapability' },
                },
              },
            ],
          }}
        />
      </TestI18nProvider>,
    );
    // The reason is the failed reply's card's explanation, with the reminder after it.
    const card = screen.getByRole('alert');
    expect(card).toHaveAttribute('data-status', 'failed');
    const resources = locale === 'zh-CN' ? zhCN : enUS;
    expect(card).toHaveTextContent(resources.chat.failure.failed);
    expect(card).toHaveTextContent(
      `${resources.chat.fileInputFailures.imageCapability} ${resources.chat.failure.check}`,
    );
    expect(screen.queryByText(/private-provider-response/u)).toBeNull();
    await act(async () =>
      runtime.changeLanguage(locale === 'zh-CN' ? 'en-US' : 'zh-CN'),
    );
    expect(card).toHaveTextContent(
      locale === 'zh-CN'
        ? enUS.chat.fileInputFailures.imageCapability
        : zhCN.chat.fileInputFailures.imageCapability,
    );
  },
);

const runtime = await createTestI18nRuntime({
  namespaces: { '@nocobase/app-plugin-agents': enUS },
});
const reply = (id: string, type: 'failed' | 'cancelled'): AppUIMessage => ({
  id,
  role: 'assistant',
  parts: [
    {
      type: 'data-notice',
      id: 'execution-status',
      data: { type, title: type === 'failed' ? 'Interrupted' : 'Stopped' },
    },
  ],
});

it('says a reply that did not finish once, with buttons only on the latest turn', () => {
  const resend = vi.fn();
  render(
    <TestI18nProvider runtime={runtime}>
      <ul>
        <MessageItem
          agentName={() => 'Agent'}
          message={reply('earlier', 'failed')}
        />
        <MessageItem
          agentName={() => 'Agent'}
          message={reply('latest', 'cancelled')}
          statusActions={() => <ResendAction onClick={resend} />}
        />
      </ul>
    </TestI18nProvider>,
  );
  const [earlier, latest] = document.querySelectorAll<HTMLElement>(
    '[data-chat-part="reply-status"]',
  );
  // Without a reason: the title and the reminder alone, no details to open.
  expect(earlier).toHaveAttribute('data-status', 'failed');
  expect(earlier).toHaveTextContent(
    'Reply failedSome actions may have completed. Check them before sending again.',
  );
  expect(within(earlier!).queryByRole('button')).toBeNull();
  expect(latest).toHaveAttribute('data-status', 'cancelled');
  expect(latest).toHaveTextContent('Cancelled');
  fireEvent.click(within(latest!).getByRole('button', { name: 'Resend' }));
  expect(resend).toHaveBeenCalledOnce();
});

it('shows safe model guidance in the single reply card and loads diagnostics only for an authorized viewer', async () => {
  diagnostics.api.modelFailureDetails.mockResolvedValue({ code: 'rate_limit' });
  const message: AppUIMessage = {
    ...reply('model-failure', 'failed'),
    metadata: {
      conversationId: 'conversation',
      createdAt: '2026-12-06T00:00:00Z',
      revision: 1,
    },
    parts: [
      {
        type: 'data-notice',
        id: 'execution-status',
        data: {
          type: 'failed',
          title: 'private provider response',
          params: {
            modelFailureReason: 'rateLimit',
            hasModelFailureDetails: 'true',
          },
        },
      },
    ],
  };
  const display = (unconfirmed?: string) => (
    <TestI18nProvider runtime={runtime}>
      <MessageItem
        agentName={() => 'Agent'}
        message={message}
        {...(unconfirmed ? { unconfirmed } : {})}
      />
    </TestI18nProvider>
  );
  const view = render(display());
  const card = screen.getByRole('alert');
  expect(card).toHaveAttribute('data-status', 'failed');
  expect(card).toHaveTextContent(enUS.chat.failure.model.rateLimit);
  expect(card).not.toHaveTextContent('private provider response');
  expect(within(card).queryByRole('button')).toBeNull();
  expect(diagnostics.api.modelFailureDetails).not.toHaveBeenCalled();

  diagnostics.can = true;
  try {
    view.rerender(display());
    const details = within(card).getByRole('button', { name: 'View details' });
    expect(diagnostics.api.modelFailureDetails).not.toHaveBeenCalled();
    fireEvent.click(details);
    expect(
      await within(card).findByText('Provider error code: rate_limit'),
    ).toBeVisible();
    expect(diagnostics.api.modelFailureDetails).toHaveBeenCalledWith(
      'conversation',
      'model-failure',
      expect.any(AbortSignal),
    );
    view.rerender(display('Refresh before sending again.'));
    expect(card).toHaveAttribute('data-status', 'unknown');
    expect(card).toHaveTextContent('Refresh before sending again.');
    expect(within(card).queryByRole('button')).toBeNull();
    expect(card).not.toHaveTextContent('rate_limit');
  } finally {
    diagnostics.can = false;
    diagnostics.api.modelFailureDetails.mockReset();
  }
});

it('keeps the original error behind View details, wrapped and copyable', async () => {
  const writeText = vi.fn(() => Promise.resolve());
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });
  const detail = `429 Too Many Requests · ${'x'.repeat(300)}`;
  render(
    <TestI18nProvider runtime={runtime}>
      <ReplyStatusCard
        status='failed'
        description='Too many requests.'
        detail={detail}
      />
      <ReplyStatusCard
        status='unknown'
        description='Refresh first.'
        actions={
          <>
            <RefreshHistoryAction onClick={() => {}} />
            <ResendAction variant='ghost' onClick={() => {}} />
          </>
        }
      />
    </TestI18nProvider>,
  );
  expect(screen.queryByText(detail)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'View details' }));
  expect(screen.getByText(detail)).toHaveClass(
    'whitespace-pre-wrap',
    'wrap-anywhere',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(detail));
  expect(await screen.findByRole('button', { name: 'Copied' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Hide details' }));
  expect(screen.queryByText(detail)).toBeNull();
  // A result not confirmed: refresh first, send again second.
  const unknown = document.querySelector<HTMLElement>(
    '[data-status="unknown"]',
  )!;
  expect(
    within(unknown)
      .getAllByRole('button')
      .map((button) => button.textContent),
  ).toEqual(['Refresh history', 'Resend']);
});

it('words the reply card in every language the plugin ships', async () => {
  const { default: locales } = await import('../../../client/locales/index.js');
  for (const [locale, load] of Object.entries(locales)) {
    if (locale === 'en-US') continue;
    const { chat } = (await load()).default as typeof enUS;
    for (const [key, english] of Object.entries(enUS.chat.failure))
      expect(
        chat.failure[key as keyof typeof chat.failure],
        `${locale} chat.failure.${key}`,
      ).not.toBe(english);
  }
});
