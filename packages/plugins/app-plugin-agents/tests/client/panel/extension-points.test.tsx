import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { useEffect, type ReactElement, type ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  ChatProvider,
  useChatPanel,
  type AIToolPart,
  type AppUIMessage,
} from '../../../client/chat.js';
import enUS from '../../../client/locales/en-US.js';
import { ChatPanel } from '../../../client/panel/chat-panel.js';
import {
  DefaultComposer,
  type ComposerProps,
} from '../../../client/panel/composer.js';
import {
  DefaultMessageItem,
  MessageItem,
  type MessageItemProps,
} from '../../../client/panel/message-item.js';
import {
  DefaultPanelHeader,
  DefaultPanelHistoryHeader,
  type PanelHeaderProps,
  type PanelHistoryHeaderProps,
} from '../../../client/panel/panel-header.js';
import {
  DefaultConfirmationCard,
  DefaultToolCard,
  type ConfirmationCardProps,
  type ToolCardProps,
} from '../../../client/panel/tool-card.js';
import { agentsUi, type AgentSlotProps } from '../../../client/ui-registry.js';
import { resetChatDemo } from './fixtures/chat-client.js';
import { appResources } from './fixtures/i18n.js';

// The plugin's chat hooks need a server; the tests' in-memory stand-in answers in their place.
vi.mock('../../../client/chat.js', () => import('./fixtures/chat-client.js'));
vi.mock('@nocobase/app-client', async (original) => ({
  ...(await original<typeof import('@nocobase/app-client')>()),
  resolveAppUrl: (x: string) => x,
  useApiClient: (await import('./fixtures/app-client.js')).useApiClient,
}));
vi.mock('../../../client/panel/use-conversation-usage.js', () => ({
  useConversationUsage: () => ({ data: undefined }),
}));
if (!('ResizeObserver' in globalThis))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe(): void {}
      disconnect(): void {}
    },
  );

const undos: (() => void)[] = [];
afterEach(() => {
  for (const undo of undos.splice(0)) undo();
  resetChatDemo();
});

const runtime = await createTestI18nRuntime({
  application: { namespace: '@nocobase/test-app', resources: appResources },
  namespaces: { '@nocobase/app-plugin-agents': enUS },
});

function Open({
  conversationId,
}: {
  readonly conversationId: string | null;
}): null {
  const { openChat } = useChatPanel();
  useEffect(() => openChat({ conversationId }), [openChat, conversationId]);
  return null;
}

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

function renderPanel(
  conversationId: string | null,
  width?: number,
): ReturnType<typeof render> {
  return render(
    <Shell>
      <Open conversationId={conversationId} />
      <div className='relative flex'>
        <main />
        <ChatPanel {...(width === undefined ? {} : { width })} />
      </div>
    </Shell>,
  );
}

describe('ChatPanel width', () => {
  it('docks at 420 pixels by default and at the width it is given', async () => {
    const first = renderPanel(null);
    const panel = await screen.findByTestId('chat-panel');
    expect(panel).toHaveAttribute('data-mode', 'docked');
    expect(panel.style.width).toBe('420px');
    first.unmount();
    renderPanel(null, 360);
    expect((await screen.findByTestId('chat-panel')).style.width).toBe('360px');
  });
});

describe('replaceable components', () => {
  it('replaces the conversation list’s header, whose own opens the full-page list and closes the panel', async () => {
    undos.push(
      agentsUi.components.replace<PanelHistoryHeaderProps>(
        'PanelHistoryHeader',
        ({ Default, ...props }) => {
          expect(Default).toBe(DefaultPanelHistoryHeader);
          return (
            <div data-testid='custom-history-header'>
              <Default {...props} />
            </div>
          );
        },
      ),
    );
    renderPanel('release-plan');
    const panel = await screen.findByTestId('chat-panel');
    fireEvent.click(await within(panel).findByTestId('chat-history-button'));
    const custom = await within(panel).findByTestId('custom-history-header');
    expect(
      within(custom)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual([
      'Back to conversation',
      'New conversation',
      'Open full screen',
      'Close',
    ]);
    fireEvent.click(
      within(custom).getByRole('button', { name: 'Open full screen' }),
    );
    await waitFor(() => expect(panel).not.toBeVisible());
  });

  it('renders replacements of the header, the composer and the messages with their props and the plugin’s own', async () => {
    const header: PanelHeaderProps[] = [];
    const composer: ComposerProps[] = [];
    const messages: MessageItemProps[] = [];
    undos.push(
      agentsUi.components.replace<PanelHeaderProps>(
        'PanelHeader',
        ({ Default, ...props }) => {
          header.push(props);
          expect(Default).toBe(DefaultPanelHeader);
          return (
            <div data-testid='custom-header'>
              <Default {...props} />
            </div>
          );
        },
      ),
      agentsUi.components.replace<ComposerProps>(
        'Composer',
        ({ Default, ...props }) => {
          composer.push(props);
          expect(Default).toBe(DefaultComposer);
          return (
            <div data-testid='custom-composer'>
              <Default {...props} />
            </div>
          );
        },
      ),
      agentsUi.components.replace<MessageItemProps>(
        'MessageItem',
        ({ Default, ...props }) => {
          messages.push(props);
          expect(Default).toBe(DefaultMessageItem);
          return <Default {...props} extra={<span>custom extra</span>} />;
        },
      ),
    );
    renderPanel('release-plan');
    const panel = await screen.findByTestId('chat-panel');
    const customHeader = await within(panel).findByTestId('custom-header');
    // The header has no choices: they show once, in the composer's toolbar.
    expect(header.at(-1)).toEqual({});
    expect(within(customHeader).queryByTestId('chat-model-picker')).toBeNull();
    const customComposer = within(panel).getByTestId('custom-composer');
    expect(
      await within(customComposer).findByTestId('chat-model-picker'),
    ).toBeVisible();
    expect(within(panel).getAllByTestId('chat-model-picker')).toHaveLength(1);
    expect(
      within(customComposer).getByTestId('chat-composer'),
    ).toBeInTheDocument();
    expect(composer.at(-1)).toMatchObject({
      conversationId: 'release-plan',
      agentId: 'chat-fast',
      running: false,
    });
    expect(typeof composer.at(-1)?.onSend).toBe('function');
    expect(
      (await within(panel).findAllByText('custom extra')).length,
    ).toBeGreaterThan(0);
    expect(messages.some((props) => props.message.id.length > 0)).toBe(true);
    expect(typeof messages.at(-1)?.agentName).toBe('function');

    // Unregistering brings the plugin's own back.
    act(() => {
      for (const undo of undos.splice(0)) undo();
    });
    await waitFor(() =>
      expect(screen.queryByTestId('custom-header')).toBeNull(),
    );
    expect(screen.queryByTestId('custom-composer')).toBeNull();
    expect(screen.queryByText('custom extra')).toBeNull();
    expect(within(panel).getByTestId('chat-composer')).toBeInTheDocument();
    expect(
      within(panel).getByTestId('conversation-header'),
    ).toBeInTheDocument();
  });

  const approvalMessage: AppUIMessage = {
    id: 'reply',
    role: 'assistant',
    metadata: {
      conversationId: 'c',
      executionId: 'execution',
      revision: 1,
      createdAt: '2026-01-01T00:00:00Z',
    },
    parts: [
      {
        type: 'tool-propose',
        toolCallId: 'call',
        state: 'approval-requested',
        input: { amount: 3 },
        approval: { id: 'approval' },
      } as AIToolPart,
    ],
  };

  function renderMessage(
    onApproval: MessageItemProps['onApproval'],
  ): ReturnType<typeof render> {
    return render(
      <TestI18nProvider runtime={runtime}>
        <ol>
          <MessageItem
            message={approvalMessage}
            agentName={() => 'Agent'}
            onApproval={onApproval}
          />
        </ol>
      </TestI18nProvider>,
    );
  }

  it('renders a replacement of the generic tool card and of its confirmation', async () => {
    const approval = vi.fn().mockResolvedValue(undefined);
    const tools: ToolCardProps[] = [];
    const confirmations: ConfirmationCardProps[] = [];
    const undoTool = agentsUi.components.replace<ToolCardProps>(
      'ToolCard',
      ({ Default, ...props }) => {
        tools.push(props);
        expect(Default).toBe(DefaultToolCard);
        return (
          <div data-testid='custom-tool'>
            <Default {...props} />
          </div>
        );
      },
    );
    const undoConfirmation = agentsUi.components.replace<ConfirmationCardProps>(
      'ConfirmationCard',
      ({ Default, approval: choice, toolName }) => {
        confirmations.push({ approval: choice, toolName } as never);
        expect(Default).toBe(DefaultConfirmationCard);
        return (
          <button type='button' onClick={() => void choice.respond(true)}>
            {`Allow ${toolName}`}
          </button>
        );
      },
    );
    undos.push(undoTool, undoConfirmation);
    const view = renderMessage(approval);
    const tool = screen.getByTestId('custom-tool');
    expect(within(tool).getByText('propose')).toBeVisible();
    expect(tools.at(-1)).toMatchObject({
      toolName: 'propose',
      part: { toolCallId: 'call', state: 'approval-requested' },
      message: { id: 'reply' },
      context: { readOnly: false },
    });
    expect(confirmations.at(-1)?.approval.disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Allow propose' }));
    await waitFor(() =>
      expect(approval).toHaveBeenCalledWith({
        messageId: 'reply',
        executionId: 'execution',
        approval: { id: 'approval', approved: true },
      }),
    );

    act(() => {
      undoConfirmation();
      undoTool();
    });
    view.rerender(
      <TestI18nProvider runtime={runtime}>
        <ol>
          <MessageItem
            message={approvalMessage}
            agentName={() => 'Agent'}
            onApproval={approval}
          />
        </ol>
      </TestI18nProvider>,
    );
    expect(screen.queryByTestId('custom-tool')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Allow propose' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Approve' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Deny' })).toBeEnabled();
  });
});

describe('slots', () => {
  it('renders composer actions and the empty state with what they need, and inserts text into the composer', async () => {
    const composerProps: AgentSlotProps['composerActions'][] = [];
    const emptyProps: AgentSlotProps['emptyState'][] = [];
    undos.push(
      agentsUi.slots.composerActions.add({
        key: 'quote',
        component: (props) => {
          composerProps.push(props);
          return (
            <button type='button' onClick={() => props.insertText('Quote')}>
              Insert quote
            </button>
          );
        },
      }),
      agentsUi.slots.composerActions.add({
        key: 'first',
        order: -1,
        component: () => <span data-testid='first-action'>first</span>,
      }),
      agentsUi.slots.emptyState.add({
        key: 'suggestion',
        component: (props) => {
          emptyProps.push(props);
          return (
            <button
              type='button'
              onClick={() => props.insertText('Summarize this week')}
            >
              Suggest
            </button>
          );
        },
      }),
    );
    renderPanel(null);
    const composer = await screen.findByTestId('chat-composer');
    const insert = within(composer).getByRole('button', {
      name: 'Insert quote',
    });
    // Lower `order` first.
    expect(
      within(composer)
        .getByTestId('first-action')
        .compareDocumentPosition(insert) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(composerProps.at(-1)).toMatchObject({ conversationId: null });
    expect(typeof composerProps.at(-1)?.agentId).toBe('string');
    expect(emptyProps.at(-1)?.agentId).toBe(composerProps.at(-1)?.agentId);

    const box = screen.getByLabelText<HTMLTextAreaElement>(
      'Message to the agent',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Suggest' }));
    await waitFor(() => expect(box.value).toBe('Summarize this week'));
    fireEvent.click(insert);
    await waitFor(() => expect(box.value).toBe('Summarize this week\nQuote'));
  });

  it('shows a scope’s own empty state in place of the introduction, also when the introduction is hidden', async () => {
    const scopedProps: AgentSlotProps['emptyState'][] = [];
    undos.push(
      agentsUi.slots.emptyState.add({
        key: 'general',
        component: () => <p>General tip</p>,
      }),
      agentsUi.slots.emptyState.add({
        key: 'approvals',
        scope: 'approvals',
        component: (props) => {
          scopedProps.push(props);
          return (
            <button
              type='button'
              onClick={() => props.insertText('Draft a leave approval')}
            >
              Example
            </button>
          );
        },
      }),
    );
    function OpenScoped({ scope }: { readonly scope: string }): null {
      const { openScopedChat } = useChatPanel();
      useEffect(() => {
        void openScopedChat({ scope, subject: 'a1', hideEmptyIntro: true });
      }, [openScopedChat, scope]);
      return null;
    }
    const view = render(
      <Shell>
        <OpenScoped scope='approvals' />
        <ChatPanel />
      </Shell>,
    );
    const example = await screen.findByRole('button', { name: 'Example' });
    expect(screen.queryByText('General tip')).toBeNull();
    expect(scopedProps.at(-1)).toMatchObject({
      scope: 'approvals',
      subject: 'a1',
    });
    expect(scopedProps.at(-1)?.conversationId).toBeTruthy();
    fireEvent.click(example);
    const box = screen.getByLabelText<HTMLTextAreaElement>(
      'Message to the agent',
    );
    await waitFor(() => expect(box.value).toBe('Draft a leave approval'));
    view.unmount();
    resetChatDemo();

    // Another scope has none of its own: the introduction stays hidden, as asked.
    render(
      <Shell>
        <OpenScoped scope='orders' />
        <ChatPanel />
      </Shell>,
    );
    await screen.findByLabelText('Message to the agent');
    expect(screen.queryByRole('button', { name: 'Example' })).toBeNull();
    expect(screen.queryByText('General tip')).toBeNull();
  });

  it('adds message actions to a conversation’s messages', async () => {
    const seen: AgentSlotProps['messageActions'][] = [];
    undos.push(
      agentsUi.slots.messageActions.add({
        key: 'pin',
        component: (props) => {
          seen.push(props);
          return <button type='button'>{`Pin ${props.message.role}`}</button>;
        },
      }),
    );
    renderPanel('release-plan');
    const panel = await screen.findByTestId('chat-panel');
    const pin = (
      await within(panel).findAllByRole('button', {
        name: /^Pin /u,
      })
    )[0];
    expect(pin.closest('[data-chat-message-actions]')).not.toBeNull();
    expect(seen.at(-1)?.conversationId).toBe('release-plan');
    expect(seen.at(-1)?.message.id).toBeTruthy();
  });

  it('shows a scope’s footer under each reply once its turn has ended', async () => {
    const turns = new Set<string | undefined>();
    const footer = (label: string) => ({
      component: ({ message }: AgentSlotProps['messageFooter']) => {
        turns.add(message.metadata?.executionId);
        return <p>{`${label} footer`}</p>;
      },
    });
    undos.push(
      agentsUi.slots.messageFooter.add({ key: 'any', ...footer('Any') }),
      agentsUi.slots.messageFooter.add({
        key: 'approvals',
        scope: 'approvals',
        ...footer('Approvals'),
      }),
      agentsUi.slots.messageFooter.add({
        key: 'orders',
        scope: 'orders',
        ...footer('Orders'),
      }),
    );
    function OpenScoped(): null {
      const { openScopedChat } = useChatPanel();
      useEffect(() => {
        void openScopedChat({ scope: 'approvals', subject: 'a1' });
      }, [openScopedChat]);
      return null;
    }
    render(
      <Shell>
        <OpenScoped />
        <ChatPanel />
      </Shell>,
    );
    const send = async (text: string) => {
      const box = await screen.findByLabelText('Message to the agent');
      fireEvent.change(box, { target: { value: text } });
      fireEvent.keyDown(box, { key: 'Enter' });
    };
    await send('Add a step');
    await screen.findByText(/^Here is what/u);
    expect(screen.queryByText('Approvals footer')).toBeNull();
    await screen.findByText('Approvals footer', {}, { timeout: 5000 });
    expect(screen.getByText('Any footer')).toBeVisible();
    expect(screen.queryByText('Orders footer')).toBeNull();

    // The next turn leaves the first one's footer in place and adds its own when it ends.
    await send('Rename it');
    await waitFor(() =>
      expect(screen.getAllByText(/^Here is what/u)).toHaveLength(2),
    );
    expect(screen.getAllByText('Approvals footer')).toHaveLength(1);
    await waitFor(
      () => expect(screen.getAllByText('Approvals footer')).toHaveLength(2),
      { timeout: 5000 },
    );
    expect(turns.size).toBe(2);
  });
});
