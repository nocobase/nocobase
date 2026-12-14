import { appResources } from './fixtures/i18n.js';
import { ChatProvider, useChatPanel } from '../../../client/chat.js';
import type {
  OnlineAgentResendOptions,
  ResendResult,
  SendInput,
} from '../../../client/chat.js';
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
import userEvent from '@testing-library/user-event';
import { useLayoutEffect } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { ChatPanel } from '../../../client/panel/chat-panel.js';
import enUS from '../../../client/locales/en-US.js';
import { resetChatDemo } from './fixtures/chat-client.js';

const control = vi.hoisted(() => ({
  result: null as ResendResult | Promise<ResendResult> | null,
  noSource: false,
  archived: false,
  splitAssistant: false,
  hideUser: false,
  noAnswerText: false,
  /** The reply saved a failed outcome while its started actions still need checking. */
  effectReview: false,
  stepLimit: false,
  /** The conversation can only be read: it takes no new message (`availability.online` false). */
  readOnly: false,
  streamError: false,
  resend: vi.fn<(options: OnlineAgentResendOptions) => void>(),
  send: vi.fn<(input: SendInput) => void>(),
}));
vi.mock('../../../client/chat.js', async () => {
  const demo = await import('./fixtures/chat-client.js');
  return {
    ...demo,
    noticeText: (await import('../../../client/chat/message-model.js'))
      .noticeText,
    useSendMessage: (options: Parameters<typeof demo.useSendMessage>[0]) => {
      const send = demo.useSendMessage(options);
      return (input: SendInput) => {
        control.send(input);
        return send(input);
      };
    },
    useResendMessage: (id: string | null) => {
      const original = demo.useResendMessage(id);
      return {
        ...original,
        resend: async (
          options: OnlineAgentResendOptions & { messageId: string },
        ) => {
          control.resend(options);
          return control.result ?? original.resend(options);
        },
      };
    },
    useConversationMessages: (id: string | null) => {
      const original = demo.useConversationMessages(id);
      return {
        ...original,
        items: original.items
          .filter((message) => !control.hideUser || message.role !== 'user')
          .map((message) => ({
            ...message,
            ...(control.noAnswerText && message.role === 'assistant'
              ? {
                  parts: [
                    {
                      type: 'reasoning' as const,
                      text: 'Still thinking',
                      state: 'done' as const,
                    },
                  ],
                }
              : {}),
            ...((control.effectReview || control.stepLimit) &&
            message.role === 'assistant'
              ? {
                  parts: [
                    ...message.parts,
                    {
                      type: 'data-notice' as const,
                      id: 'execution-status',
                      data: {
                        type: 'failed',
                        title: 'Interrupted',
                        ...(control.stepLimit
                          ? { params: { stepLimit: '1' } }
                          : {}),
                      },
                    },
                  ],
                }
              : {}),
            ...(control.splitAssistant && message.role === 'assistant'
              ? {
                  parts: [
                    {
                      type: 'reasoning' as const,
                      text: 'Private reasoning',
                      state: 'done' as const,
                    },
                    { type: 'text' as const, text: 'First segment' },
                    { type: 'text' as const, text: 'Second segment' },
                  ],
                }
              : {}),
            metadata: message.metadata
              ? {
                  ...message.metadata,
                  ...(control.noSource
                    ? { sourceUserMessageId: undefined }
                    : {}),
                  ...(control.splitAssistant && message.role === 'assistant'
                    ? {
                        sourceRecords: [
                          {
                            recordId: 'segment-one',
                            seq: 2,
                            partId: 'reasoning',
                            partIndex: 0,
                          },
                          {
                            recordId: 'segment-one',
                            seq: 2,
                            partId: 'first',
                            partIndex: 1,
                          },
                          {
                            recordId: 'segment-two',
                            seq: 3,
                            partId: 'second',
                            partIndex: 2,
                          },
                        ],
                      }
                    : {}),
                }
              : undefined,
          })),
      };
    },
    useChatStream: (id: string | null) => {
      const original = demo.useChatStream(id);
      return control.streamError
        ? { status: 'error' as const, error: new Error('Disconnected') }
        : original;
    },
    useConversation: (id: string | null) => {
      const original = demo.useConversation(id);
      if (control.effectReview && original.data)
        return {
          ...original,
          data: {
            ...original.data,
            execution: {
              status: 'idle' as const,
              outcome: 'failed' as const,
              requiresEffectReview: true,
            },
          },
        };
      if (control.readOnly && original.data)
        return {
          ...original,
          data: {
            ...original.data,
            availability: {
              ...original.data.availability,
              online: false,
            },
          },
        };
      return control.archived && original.data
        ? {
            ...original,
            data: { ...original.data, archivedAt: '2026-01-01T00:00:00Z' },
          }
        : original;
    },
  };
});
afterEach(() => {
  control.result = null;
  control.noSource = false;
  control.archived = false;
  control.splitAssistant = false;
  control.hideUser = false;
  control.noAnswerText = false;
  control.effectReview = false;
  control.stepLimit = false;
  control.readOnly = false;
  control.streamError = false;
  control.resend.mockClear();
  control.send.mockClear();
  resetChatDemo();
});
const runtime = await createTestI18nRuntime({
  application: { namespace: '@nocobase/test-app', resources: appResources },
  namespaces: { '@nocobase/app-plugin-agents': enUS },
});
function Open({ id }: { readonly id: string }) {
  const { openChat } = useChatPanel();
  useLayoutEffect(() => openChat({ conversationId: id }), [id, openChat]);
  return null;
}
function Panel({ id = 'release-plan' }: { readonly id?: string }) {
  return (
    <TestI18nProvider runtime={runtime}>
      <MemoryRouter>
        <ChatProvider>
          <Open id={id} />
          <ChatPanel />
        </ChatProvider>
      </MemoryRouter>
    </TestI18nProvider>
  );
}
function panel(id = 'release-plan') {
  return render(<Panel id={id} />);
}

function inlineEditor() {
  return within(
    screen
      .getByRole('textbox', { name: 'Edit', exact: true })
      .closest('[data-chat-message-editor]')!,
  );
}
it('edits inline, preserves context and bottom draft, and cancels editing without a write', async () => {
  panel();
  const draft = await screen.findByLabelText('Message to the agent');
  fireEvent.change(draft, { target: { value: 'Keep this unsent draft' } });
  fireEvent.click(screen.getByRole('button', { name: 'Edit', exact: true }));
  const editor = screen.getByRole('textbox', { name: 'Edit', exact: true });
  expect(editor).toHaveClass('bg-background', 'min-h-20', 'resize-none');
  const editing = editor.closest('[data-chat-message-editor]')!;
  expect(editing.parentElement).not.toHaveClass('bg-primary/10');
  expect(editing).not.toHaveTextContent(
    'Original attachments and context will be kept.',
  );
  expect(
    editor.closest('li')!.querySelector('[data-chat-message-actions]'),
  ).toBeNull();
  expect(editor.nextElementSibling).toContainElement(
    inlineEditor().getByRole('button', { name: 'Send', exact: true }),
  );
  fireEvent.change(editor, { target: { value: '修改第一段\nSecond line' } });
  fireEvent.keyDown(editor, { key: 'Enter', isComposing: true });
  expect(control.resend).not.toHaveBeenCalled();
  expect(screen.getByText('Onboarding')).toBeVisible();
  expect(draft).toHaveValue('Keep this unsent draft');
  expect(control.resend).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel', exact: true }));
  expect(
    screen.queryByRole('textbox', { name: 'Edit', exact: true }),
  ).toBeNull();
  expect(draft).toHaveValue('Keep this unsent draft');
});

it.each(['rejected', 'unknown'] as const)(
  'keeps the edit and does not automatically retry %s admission',
  async (outcome) => {
    control.result = { outcome, error: new Error('fixture') };
    panel();
    await screen.findByRole('button', { name: 'Edit', exact: true });
    fireEvent.click(screen.getByRole('button', { name: 'Edit', exact: true }));
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Edit', exact: true }),
      { target: { value: 'Retained edit' } },
    );
    fireEvent.click(
      inlineEditor().getByRole('button', { name: 'Send', exact: true }),
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        enUS.chat.resend[outcome],
      ),
    );
    expect(
      screen.getByRole('textbox', { name: 'Edit', exact: true }),
    ).toHaveValue('Retained edit');
    expect(control.resend).toHaveBeenCalledExactlyOnceWith({
      messageId: 'release-plan-1',
      input: { text: 'Retained edit' },
    });
  },
);

it('closes an accepted edit even when history needs synchronization, without clearing the composer', async () => {
  control.result = { outcome: 'accepted', needsSync: true };
  panel();
  const draft = await screen.findByLabelText('Message to the agent');
  fireEvent.change(draft, { target: { value: 'Unsent' } });
  fireEvent.click(screen.getByRole('button', { name: 'Edit', exact: true }));
  fireEvent.click(
    inlineEditor().getByRole('button', { name: 'Send', exact: true }),
  );
  expect(screen.queryByRole('dialog')).toBeNull();
  await waitFor(() =>
    expect(
      screen.queryByRole('textbox', { name: 'Edit', exact: true }),
    ).toBeNull(),
  );
  expect(screen.getByRole('alert')).toHaveTextContent(
    enUS.chat.resend.needsSync,
  );
  expect(draft).toHaveValue('Unsent');
});

it('refreshes only its explicit source user, without resubmitting text or context', async () => {
  control.result = { outcome: 'accepted' };
  panel();
  fireEvent.click(
    await screen.findByRole('button', { name: 'Regenerate', exact: true }),
  );
  expect(screen.queryByRole('dialog')).toBeNull();
  await waitFor(() =>
    expect(control.resend).toHaveBeenCalledExactlyOnceWith({
      messageId: 'release-plan-1',
    }),
  );
});

it('hides refresh without source metadata and offers Runner copy only', async () => {
  control.noSource = true;
  const view = panel();
  await screen.findByRole('button', { name: 'Edit', exact: true });
  expect(
    screen.queryByRole('button', { name: 'Regenerate', exact: true }),
  ).toBeNull();
  view.unmount();
  panel('flaky-test');
  await screen.findByRole('button', { name: 'Copy', exact: true });
  expect(
    screen.queryByRole('button', { name: 'Edit', exact: true }),
  ).toBeNull();
  expect(
    screen.queryByRole('button', { name: 'Regenerate', exact: true }),
  ).toBeNull();
});

it('disables mutation on archived conversations but still copies public body only', async () => {
  const user = userEvent.setup();
  const copy = vi.spyOn(navigator.clipboard, 'writeText');
  control.archived = true;
  panel();
  const edit = await screen.findByRole('button', { name: 'Edit', exact: true });
  expect(edit).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'Regenerate', exact: true }),
  ).toBeDisabled();
  const userMessage = edit.closest('li')!;
  await user.click(
    within(userMessage).getByRole('button', { name: 'Copy', exact: true }),
  );
  expect(copy).toHaveBeenCalledExactlyOnceWith(
    'What is left before we can ship the onboarding release?',
  );
});

it('renders one bubble and action group for a multi-part logical assistant and copies its public text', async () => {
  control.splitAssistant = true;
  const user = userEvent.setup();
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockClear();
  panel();
  const first = await screen.findByText('First segment');
  const second = screen.getByText('Second segment');
  const bubble = first.closest('li')!;
  expect(bubble).toBe(second.closest('li'));
  const reasoning = bubble.querySelector('[data-chat-part="process"]')!;
  expect(reasoning).toBeInTheDocument();
  expect(
    reasoning.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(
    within(bubble).getAllByRole('button', { name: 'Copy', exact: true }),
  ).toHaveLength(1);
  expect(
    within(bubble).getAllByRole('button', { name: 'Regenerate', exact: true }),
  ).toHaveLength(1);
  expect(
    screen.getAllByRole('button', { name: 'Copy', exact: true }),
  ).toHaveLength(2);
  expect(
    screen.getAllByRole('button', { name: 'Regenerate', exact: true }),
  ).toHaveLength(1);
  await user.click(
    within(second.closest('li')!).getByRole('button', {
      name: 'Copy',
      exact: true,
    }),
  );
  expect(copy).toHaveBeenCalledTimes(1);
  expect(copy.mock.calls[0][0]).toContain('First segment');
  expect(copy.mock.calls[0][0]).toContain('Second segment');
  expect(copy.mock.calls[0][0]).toBe('First segment\nSecond segment');
  expect(copy.mock.calls[0][0]).not.toContain('Private reasoning');
});

it('closes an inline editor when authoritative history deletes the target', async () => {
  const view = panel();
  fireEvent.click(
    await screen.findByRole('button', { name: 'Edit', exact: true }),
  );
  control.hideUser = true;
  view.rerender(<Panel />);
  await waitFor(() =>
    expect(
      screen.queryByRole('textbox', { name: 'Edit', exact: true }),
    ).toBeNull(),
  );
  expect(screen.queryByRole('dialog', { name: 'Resend message?' })).toBeNull();
  expect(control.resend).not.toHaveBeenCalled();
});

it('does not apply an old unmounted admission result to a replacement editor', async () => {
  let resolve!: (result: ResendResult) => void;
  control.result = new Promise<ResendResult>((done) => {
    resolve = done;
  });
  const view = panel();
  fireEvent.click(
    await screen.findByRole('button', { name: 'Edit', exact: true }),
  );
  const send = inlineEditor().getByRole('button', {
    name: 'Send',
    exact: true,
  });
  act(() => {
    send.click();
    send.click();
  });
  expect(control.resend).toHaveBeenCalledTimes(1);
  view.unmount();
  panel();
  fireEvent.click(
    await screen.findByRole('button', { name: 'Edit', exact: true }),
  );
  fireEvent.change(screen.getByRole('textbox', { name: 'Edit', exact: true }), {
    target: { value: 'Replacement editor draft' },
  });
  await act(async () => {
    resolve({ outcome: 'accepted', needsSync: true });
  });
  await waitFor(() =>
    expect(
      screen.getByRole('textbox', { name: 'Edit', exact: true }),
    ).toHaveValue('Replacement editor draft'),
  );
  expect(screen.queryByText(enUS.chat.resend.needsSync)).toBeNull();
  expect(control.resend).toHaveBeenCalledTimes(1);
});

it('offers no actions on a reply with no text to copy yet', async () => {
  control.noAnswerText = true;
  panel();
  // Its thought is folded into the reply's process line.
  const reply = (
    await screen.findByRole('button', { name: 'Thought' })
  ).closest('li')!;
  expect(
    within(reply).queryByRole('button', { name: 'Copy', exact: true }),
  ).toBeNull();
  expect(reply.querySelector('[data-chat-hover-row]')).toBeNull();
});

it('puts the time and the actions on one row: time, copy, edit under a person; time, copy, regenerate under a reply', async () => {
  panel();
  await screen.findAllByRole('button', { name: 'Regenerate', exact: true });
  const order = (row: Element) =>
    [...row.querySelectorAll('time, button')].map((element) =>
      element.tagName === 'TIME'
        ? 'time'
        : (element.getAttribute('aria-label') ?? ''),
    );
  const person = [
    ...document.querySelectorAll('[data-chat-message="user"]'),
  ].at(-1)!;
  const reply = [
    ...document.querySelectorAll('[data-chat-message="assistant"]'),
  ].at(-1)!;
  expect(person.querySelectorAll('[data-chat-hover-row]')).toHaveLength(1);
  expect(reply.querySelectorAll('[data-chat-hover-row]')).toHaveLength(1);
  expect(
    order(person.querySelector('[data-chat-hover-row]')!).slice(0, 3),
  ).toEqual(['time', 'Copy', 'Edit']);
  expect(
    order(reply.querySelector('[data-chat-hover-row]')!).slice(0, 3),
  ).toEqual(['time', 'Copy', 'Regenerate']);
});

/** The reply cards in the log, each with its state and its buttons in order. */
function replyCards() {
  return [
    ...document.querySelectorAll<HTMLElement>(
      '[data-chat-part="reply-status"]',
    ),
  ].map((card) => ({
    status: card.dataset.status,
    text: card.textContent,
    buttons: within(card)
      .queryAllByRole('button')
      .map((button) => button.textContent),
  }));
}

it.each([false, true])(
  'pauses at the step limit with Continue instead of Resend, and keeps the composer (unconfirmed=%s)',
  async (unconfirmed) => {
    control.stepLimit = true;
    control.effectReview = unconfirmed;
    panel();
    await waitFor(() => expect(replyCards()).toHaveLength(1));
    const [card] = replyCards();
    expect(card).toMatchObject(
      unconfirmed
        ? { status: 'unknown', buttons: ['Refresh history'] }
        : { status: 'paused', buttons: ['Continue'] },
    );
    expect(screen.getByLabelText('Message to the agent')).toBeEnabled();
    if (unconfirmed) return;
    expect(card.text).toContain('Paused');
    expect(card.text).toContain('The conversation and tool results are kept');
    expect(card.text).not.toContain('Continue to');
    expect(card.text).not.toContain('Reply failed');
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    // The last message's page references go along to be authorized again; its titles and parameters do not.
    expect(control.send).toHaveBeenCalledExactlyOnceWith({
      content: 'Continue',
      context: {
        route: '/projects/onboarding',
        items: [{ kind: 'project', id: 'p1' }],
      },
    });
    expect(control.resend).not.toHaveBeenCalled();
  },
);

it('offers no working Continue on a paused turn of a conversation that can only be read', async () => {
  control.stepLimit = true;
  control.readOnly = true;
  panel();
  await waitFor(() => expect(replyCards()).toHaveLength(1));
  expect(replyCards()[0]).toMatchObject({
    status: 'paused',
    buttons: ['Continue'],
  });
  const action = screen.getByRole('button', { name: 'Continue' });
  expect(action).toBeDisabled();
  fireEvent.click(action);
  expect(control.send).not.toHaveBeenCalled();
});

it('says a failed reply whose actions still need checking is not confirmed, in the reply, with Refresh history first', async () => {
  control.effectReview = true;
  panel();
  await waitFor(() => expect(replyCards()).toHaveLength(1));
  const [card] = replyCards();
  expect(card).toMatchObject({
    status: 'unknown',
    buttons: ['Refresh history', 'Resend'],
  });
  expect(card!.text).toContain('Result not confirmed');
  expect(card!.text).toContain('Refresh history to check them');
  // In the reply, not after it, and nothing repeats it above the composer.
  expect(
    document
      .querySelector('[data-chat-part="reply-status"]')!
      .closest('[data-chat-message="assistant"]'),
  ).not.toBeNull();
  expect(document.querySelector('[data-chat-ended]')).toBeNull();
  expect(screen.queryByRole('alert', { name: /Some actions/u })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Resend' }));
  await waitFor(() => expect(control.resend).toHaveBeenCalledOnce());
});

it('offers Refresh history and Resend, and nothing else, when the connection drops', async () => {
  control.streamError = true;
  panel();
  await waitFor(() => expect(replyCards()).toHaveLength(1));
  expect(replyCards()[0]).toMatchObject({
    status: 'unknown',
    buttons: ['Refresh history', 'Resend'],
  });
  expect(replyCards()[0]!.text).toContain('The connection was interrupted');
});
