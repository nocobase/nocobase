/**
 * The side panel's redesigned parts on their own: the new conversation's introduction and its opening examples, the
 * failure card for who manages the model services and for anyone else, the history's segments, and the helpers that
 * group conversations by date and status and show how long a run has taken.
 */
import { appResources } from './fixtures/i18n.js';
import { ChatProvider } from '../../../client/chat.js';
import {
  TestI18nProvider,
  createTestI18nRuntime,
} from '@nocobase/i18n/testing';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { type ReactElement, type ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FailureCard } from '../../../client/panel/failure-card.js';
import {
  FailureActionsContext,
  isAnswerFailure,
} from '../../../client/panel/failure-actions.js';
import {
  conversationStatus,
  dateGroup,
} from '../../../client/panel/history-groups.js';
import { NewChatIntro } from '../../../client/panel/new-chat-intro.js';
import { PanelHistory } from '../../../client/panel/panel-history.js';
import { elapsedText } from '../../../client/panel/use-elapsed.js';
import enUS from '../../../client/locales/en-US.js';
import type { ChatAgent } from '../../../shared/conversations.js';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { resetChatDemo } from './fixtures/chat-client.js';

vi.mock('../../../client/chat.js', () => import('./fixtures/chat-client.js'));
vi.mock('@nocobase/app-plugin-authorization/client', () => ({
  useCan: vi.fn(() => ({
    can: false,
    isPending: false,
    error: undefined,
    retry: vi.fn(),
  })),
}));
afterEach(() => {
  resetChatDemo();
  vi.mocked(useCan).mockClear();
});

const runtime = await createTestI18nRuntime({
  application: { namespace: '@nocobase/test-app', resources: appResources },
  namespaces: { '@nocobase/app-plugin-agents': enUS },
});

function Shell({ children }: { readonly children: ReactNode }): ReactElement {
  return (
    <TestI18nProvider runtime={runtime}>
      <MemoryRouter>
        <ChatProvider conversationPath={(id) => `/chat/${id}`}>
          {children}
        </ChatProvider>
      </MemoryRouter>
    </TestI18nProvider>
  );
}

function manage(can: boolean): void {
  vi.mocked(useCan).mockReturnValue({
    can,
    isPending: false,
    error: undefined,
    retry: vi.fn(),
  });
}

const WRITER: ChatAgent = {
  id: 'online:writer',
  kind: 'online',
  name: 'Writer',
  description: 'Drafts release notes.',
  nameText: null,
  descriptionText: null,
  avatar: null,
  isSystemDefault: false,
  isMyDefault: false,
  runnerNames: [],
  availability: { online: true, reason: null, onlineRunners: 0 },
  personalOnly: false,
  model: 'mock-model',
  openers: ['Draft the notes for this release', 'List what changed'],
};

describe('NewChatIntro', () => {
  it('introduces the agent and puts an opening example into the composer', () => {
    const onOpener = vi.fn();
    render(
      <Shell>
        <NewChatIntro agent={WRITER} onOpener={onOpener}>
          <p>Application examples</p>
        </NewChatIntro>
      </Shell>,
    );
    const intro = screen.getByTestId('chat-intro');
    expect(intro).toHaveTextContent('Drafts release notes.');
    expect(within(intro).getByText('Application examples')).toBeVisible();
    const openers = within(intro).getAllByTestId('chat-opener');
    expect(openers.map((item) => item.textContent)).toEqual(WRITER.openers);
    fireEvent.click(openers[1]!);
    expect(onOpener).toHaveBeenCalledWith('List what changed');
  });

  it('shows no opening examples for an agent without them', () => {
    render(
      <Shell>
        <NewChatIntro agent={{ ...WRITER, openers: [] }} onOpener={vi.fn()} />
      </Shell>,
    );
    expect(screen.queryByTestId('chat-opener')).toBeNull();
  });
});

describe('FailureCard', () => {
  const params = { detail: '401 invalid x-api-key', modelService: 'demo' };

  it.each([true, false])(
    'says what the service answered, and offers the model services to who manages them (%s)',
    (admin) => {
      manage(admin);
      const retry = vi.fn();
      const switchAgent = vi.fn();
      render(
        <Shell>
          <FailureActionsContext.Provider
            value={{ messageId: 'm2', retry, switchAgent }}
          >
            <FailureCard params={params} messageId='m2' />
          </FailureActionsContext.Provider>
        </Shell>,
      );
      const card = screen.getByTestId('chat-failure-card');
      expect(card).toHaveTextContent(
        'Demo models returned 401 invalid x-api-key',
      );
      fireEvent.click(within(card).getByRole('button', { name: 'Send again' }));
      expect(retry).toHaveBeenCalledOnce();
      fireEvent.click(
        within(card).getByRole('button', {
          name: 'Send again with another agent',
        }),
      );
      expect(switchAgent).toHaveBeenCalledOnce();
      const link = within(card).queryByRole('link', {
        name: 'Check the model service',
      });
      if (admin) {
        expect(link).toHaveAttribute('href', '/settings/models');
        expect(card).toHaveTextContent('Visible to administrators');
      } else {
        expect(link).toBeNull();
        expect(card).toHaveTextContent(
          'Ask an administrator to check the model service',
        );
      }
    },
  );

  it('offers nothing on an earlier answer and says a general line without a detail', () => {
    render(
      <Shell>
        <FailureActionsContext.Provider
          value={{ messageId: 'm9', retry: vi.fn(), switchAgent: vi.fn() }}
        >
          <FailureCard messageId='m2' />
        </FailureActionsContext.Provider>
      </Shell>,
    );
    const card = screen.getByTestId('chat-failure-card');
    expect(card).toHaveTextContent(
      'The model service stopped before answering',
    );
    expect(within(card).queryByRole('button')).toBeNull();
  });

  it('is shown only for an interrupted answer that is not about a file', () => {
    expect(isAnswerFailure({ type: 'failed', title: 'Interrupted' })).toBe(
      true,
    );
    expect(
      isAnswerFailure({
        type: 'failed',
        title: 'Interrupted',
        params: { fileInputReason: 'tooLarge' },
      }),
    ).toBe(false);
    expect(isAnswerFailure({ type: 'cancelled', title: 'Interrupted' })).toBe(
      false,
    );
  });
});

describe('PanelHistory', () => {
  it('counts the running conversations and narrows the list to them', async () => {
    const onOpen = vi.fn();
    render(
      <Shell>
        <PanelHistory activeId={null} onOpen={onOpen} />
      </Shell>,
    );
    const history = screen.getByTestId('chat-history');
    expect(
      await within(history).findByText('Plan the onboarding release'),
    ).toBeVisible();
    const running = within(history).getByTestId('chat-history-segment-running');
    expect(running).toHaveTextContent('1');
    fireEvent.click(running);
    expect(
      await within(history).findByText('Fix the flaky sign-in test'),
    ).toBeVisible();
    expect(
      within(history).queryByText('Plan the onboarding release'),
    ).toBeNull();
    // Today's conversations come under one heading; no link without a chat page.
    expect(within(history).getByRole('list', { name: 'Today' })).toBeVisible();
    expect(within(history).queryByTestId('chat-history-page-link')).toBeNull();
    fireEvent.click(within(history).getByText('Fix the flaky sign-in test'));
    expect(onOpen).toHaveBeenCalledWith('flaky-test');
  });
});

describe('history helpers', () => {
  const now = new Date(2026, 10, 29, 10, 0);

  it.each([
    [new Date(2026, 10, 29, 0, 5), 'today'],
    [new Date(2026, 10, 28, 23, 59), 'yesterday'],
    [new Date(2026, 10, 24, 12, 0), 'week'],
    [new Date(2026, 10, 22, 12, 0), 'earlier'],
  ] as const)('puts %s under %s', (at, group) => {
    expect(dateGroup(at.toISOString(), now)).toBe(group);
  });

  it('reads a status from what the conversation waits on', () => {
    expect(
      conversationStatus({
        needsYou: { reason: 'failed' } as never,
        execution: null,
        run: null,
      } as never),
    ).toBe('failed');
    expect(
      conversationStatus({
        needsYou: { reason: 'approval' } as never,
        run: null,
      } as never),
    ).toBe('waiting');
    expect(
      conversationStatus({
        execution: { status: 'idle', outcome: 'failed' },
        run: null,
      } as never),
    ).toBe('failed');
    expect(
      conversationStatus({ execution: { status: 'idle' }, run: null } as never),
    ).toBeNull();
  });

  it('shows how long a run took as minutes and seconds, then hours', () => {
    expect(elapsedText(-5)).toBe('0:00');
    expect(elapsedText(65_000)).toBe('1:05');
    expect(elapsedText(3_725_000)).toBe('1:02:05');
  });
});

describe('execution notices', () => {
  it('names a stopped answer and one waiting for approval in the viewer’s language', async () => {
    const { noticeText } = await vi.importActual<
      typeof import('../../../client/chat/message-model.js')
    >('../../../client/chat/message-model.js');
    const t = ((key: string) => key) as never;
    const text = (type: string, title: string) =>
      noticeText(t, { code: 'news', type, title } as never, title, () => '');
    expect(text('cancelled', 'Stopped')).toBe('chat.panel.run.stopped');
    expect(text('approval', 'Waiting for approval')).toBe(
      'chat.panel.run.waitingApproval',
    );
  });
});
