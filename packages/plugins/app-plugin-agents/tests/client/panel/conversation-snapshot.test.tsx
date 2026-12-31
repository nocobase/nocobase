import { QueryClient } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import type { ConversationDetail } from '../../../shared/conversations.js';
import { afterEach, expect, it, vi } from 'vitest';
import { SnapshotView } from '../../../client/panel/snapshot-view.js';
import enUS from '../../../client/locales/en-US.js';
import zhCN from '../../../client/locales/zh-CN.js';

// What the shared snapshot holds; a test may replace it.
const snapshot = vi.hoisted(() => ({
  items: [
    {
      id: 'reply',
      role: 'assistant',
      parts: [{ type: 'text', text: 'Saved answer' }],
    },
  ] as unknown[],
}));
const queries = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});
vi.mock('../../../client/chat.js', async (original) => ({
  ...(await original<typeof import('../../../client/chat.js')>()),
  agentsQueryClient: () => queries,
  useChatApi: () => ({
    messages: async () => ({ items: snapshot.items }),
    conversationLinks: async () => [],
  }),
}));
afterEach(() => queries.clear());

it.each([
  ['en-US', enUS],
  ['zh-CN', zhCN],
] as const)(
  'shows the %s cutoff and the conversation agent, whether it is still available, and its deleted fallback',
  async (locale, resources) => {
    const runtime = await createTestI18nRuntime({
      locale,
      namespaces: { '@nocobase/app-plugin-agents': resources },
    });
    const snapshotAt = '2026-11-04T14:35:00.000Z';
    const conversation = {
      id: 'snapshot',
      updatedAt: snapshotAt,
      snapshot: { cutoffSeq: 2, snapshotAt },
      agent: {
        id: 'actual-agent',
        name: 'Research assistant',
        nameText: null,
        avatar: null,
        archived: false,
      },
    } as ConversationDetail;
    const view = render(
      <TestI18nProvider runtime={runtime}>
        <SnapshotView conversation={conversation} />
      </TestI18nProvider>,
    );
    const cutoff = new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(snapshotAt));
    expect(
      screen.getByText(resources.chat.sharing.asOf.replace('{{time}}', cutoff)),
    ).toBeVisible();
    const log = screen.getByRole('log');
    expect(await within(log).findByText('Research assistant')).toBeVisible();
    expect(within(log).getByText('Saved answer')).toBeVisible();
    expect(
      within(log).queryByText(resources.chat.title),
    ).not.toBeInTheDocument();
    // An available agent: no notice.
    expect(
      screen.queryByTestId('snapshot-agent-unavailable'),
    ).not.toBeInTheDocument();
    // Disabled or removed since: the recipient reads it once, beside the cutoff, still by its name.
    view.rerender(
      <TestI18nProvider runtime={runtime}>
        <SnapshotView
          conversation={{
            ...conversation,
            agent: { ...conversation.agent, archived: true },
          }}
        />
      </TestI18nProvider>,
    );
    expect(screen.getByTestId('snapshot-agent-unavailable')).toHaveTextContent(
      resources.chat.sharing.agentUnavailable.replace(
        '{{name}}',
        'Research assistant',
      ),
    );
    expect(screen.getAllByText(/Research assistant/u)).toHaveLength(2);
    view.rerender(
      <TestI18nProvider runtime={runtime}>
        <SnapshotView
          conversation={{
            ...conversation,
            agent: { ...conversation.agent, name: null },
          }}
        />
      </TestI18nProvider>,
    );
    expect(within(log).getByText(resources.chat.agentGone)).toBeVisible();
    expect(
      within(log).queryByText('Research assistant'),
    ).not.toBeInTheDocument();
  },
);

it('folds an earlier long answer for a recipient who opens the snapshot again, and shows the last one whole', async () => {
  const runtime = await createTestI18nRuntime({
    namespaces: { '@nocobase/app-plugin-agents': enUS },
  });
  const original = snapshot.items;
  snapshot.items = [
    { id: 'ask-1', role: 'user', parts: [{ type: 'text', text: 'First' }] },
    {
      id: 'answer-1',
      role: 'assistant',
      parts: [{ type: 'text', text: 'Earlier long answer' }],
    },
    { id: 'ask-2', role: 'user', parts: [{ type: 'text', text: 'Second' }] },
    {
      id: 'answer-2',
      role: 'assistant',
      parts: [{ type: 'text', text: 'Latest long answer' }],
    },
  ];
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(900);
  const conversation = {
    id: 'shared',
    updatedAt: '2026-11-04T14:35:00.000Z',
    snapshot: { cutoffSeq: 4, snapshotAt: '2026-11-04T14:35:00.000Z' },
    agent: {
      id: 'agent',
      name: 'Research assistant',
      nameText: null,
      avatar: null,
      archived: false,
    },
  } as ConversationDetail;
  const open = () =>
    render(
      <TestI18nProvider runtime={runtime}>
        <SnapshotView conversation={conversation} />
      </TestI18nProvider>,
    );
  try {
    // Opened, closed, and opened again by the recipient: each time only the earlier answer folds.
    for (let opened = 0; opened < 2; opened += 1) {
      const view = open();
      await screen.findByText('Latest long answer');
      const earlier = screen
        .getByText('Earlier long answer')
        .closest<HTMLElement>('[data-chat-message]')!;
      const latest = screen
        .getByText('Latest long answer')
        .closest<HTMLElement>('[data-chat-message]')!;
      const more = await within(earlier).findByRole('button', {
        name: enUS.chat.clamp.more,
      });
      expect(latest.querySelector('[data-slot="clamped"]')).toBeNull();
      fireEvent.click(more);
      expect(
        within(earlier).getByRole('button', { name: enUS.chat.clamp.less }),
      ).toHaveAttribute('aria-expanded', 'true');
      fireEvent.click(
        within(earlier).getByRole('button', { name: enUS.chat.clamp.less }),
      );
      expect(
        within(earlier).getByRole('button', { name: enUS.chat.clamp.more }),
      ).toBeVisible();
      view.unmount();
      queries.clear();
    }
  } finally {
    snapshot.items = original;
    vi.restoreAllMocks();
  }
});
