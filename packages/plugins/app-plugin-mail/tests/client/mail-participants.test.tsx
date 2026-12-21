import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MailMessageList } from '../../client/components/mail-message-list.js';
import { MailConversationView } from '../../client/components/mail-conversation-view.js';
import type { MailMessage } from '../../client/mail-client.js';
import { mailMessageListRow } from '../../shared/message-rows.js';
import {
  mailAccountMarks,
  mailOwnAddresses,
} from '../../client/lib/mail-account-mark.js';

const labels = {
  empty: 'No messages',
  loadMore: 'Load more',
  noSubject: '(no subject)',
  unknownSender: 'Unknown sender',
  selectMessage: 'Select a message',
  attachmentCount: (count: number) => `${count} attachments`,
  conversation: (count: number) => `${count} messages`,
  labels: 'Labels',
  note: 'Note',
  notePlaceholder: 'Note',
  saveNote: 'Save',
  todo: 'To do',
};
const message: MailMessage = {
  id: 'message',
  accountId: 'account',
  providerMessageId: 'provider',
  folderIds: ['INBOX'],
  labelIds: [],
  subject: 'Participants',
  from: { name: ' Alice ', address: 'alice@example.com' },
  to: [{ name: 'Bob', address: 'bob@example.com' }],
  cc: [{ address: 'carol@example.com' }],
  bcc: [{ address: 'dave@example.com' }],
  read: false,
  starred: false,
  draft: false,
  hasAttachments: false,
  todo: false,
  replyTo: [],
  references: [],
  attachments: [],
  text: 'Body',
};

describe('mail participant display', () => {
  const accounts = [
    { id: 'account', address: 'alice@example.com', displayName: 'Alice' },
    { id: 'support', address: 'support@example.com' },
  ];

  it('names the sender on the first line and marks the account on the last in an all-accounts view', () => {
    render(
      <MailMessageList
        labels={labels}
        rows={[mailMessageListRow([{ ...message, preview: 'Hello Bob' }])]}
        onSelect={vi.fn()}
        showAccount
        accountMarks={mailAccountMarks(accounts)}
      />,
    );
    expect(screen.getByLabelText('From')).toHaveTextContent(/^Alice$/);
    expect(screen.queryByText('Bob')).not.toBeInTheDocument();
    const account = screen.getByTitle('alice@example.com');
    expect(account).toHaveAttribute('data-slot', 'mail-message-row-account');
    expect(account).toHaveTextContent(/^aliceAccount: alice@example.com$/);
    expect(account.nextElementSibling).toHaveTextContent('Hello Bob');
  });

  it('leaves the account out of a single-account view', () => {
    const { container } = render(
      <MailMessageList
        labels={labels}
        rows={[mailMessageListRow([message])]}
        onSelect={vi.fn()}
        accountMarks={mailAccountMarks(accounts)}
      />,
    );
    expect(
      container.querySelector('[data-slot="mail-message-row-account"]'),
    ).toBeNull();
  });

  it('falls back to email addresses when participant names are missing', () => {
    render(
      <MailMessageList
        labels={labels}
        rows={[
          mailMessageListRow([
            { ...message, from: { name: ' ', address: 'alice@example.com' } },
          ]),
        ]}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.getByLabelText('From')).toHaveTextContent(
      /^alice@example.com$/,
    );
  });

  it('names the recipients of mail sent from an own address, or from a Sent or Drafts folder', () => {
    const sent = {
      ...message,
      id: 'sent',
      from: { name: 'Alice', address: ' ALICE@example.com ' },
      to: [
        { address: 'bob@example.com' },
        { name: 'Carol', address: 'c@x.io' },
      ],
    };
    const { rerender } = render(
      <MailMessageList
        labels={labels}
        rows={[mailMessageListRow([sent])]}
        onSelect={vi.fn()}
        ownAddresses={mailOwnAddresses(accounts)}
      />,
    );
    expect(screen.getByText('To bob@example.com, Carol')).toHaveAttribute(
      'title',
      'bob@example.com, Carol <c@x.io>',
    );
    expect(screen.queryByLabelText('From')).not.toBeInTheDocument();

    rerender(
      <MailMessageList
        labels={labels}
        rows={[
          mailMessageListRow([
            { ...message, id: 'alias', to: [], cc: [], bcc: [] },
          ]),
        ]}
        onSelect={vi.fn()}
        showRecipients
      />,
    );
    expect(screen.getByText('No recipients')).toBeInTheDocument();
  });

  it('gives accounts listed together distinct colors that stay the same', () => {
    const many = ['a', 'b', 'c', 'd'].map((id) => ({
      id,
      address: `${id}@example.com`,
    }));
    const marks = mailAccountMarks(many);
    expect(
      new Set([...marks.values()].map((mark) => mark.dotClassName)).size,
    ).toBe(4);
    expect(mailAccountMarks(many)).toEqual(marks);
    expect(marks.get('a')).toMatchObject({
      address: 'a@example.com',
      alias: 'a',
    });
    expect(
      mailAccountMarks([{ id: 'x', address: 'no-at-sign' }]).get('x')?.alias,
    ).toBe('no-at-sign');
  });

  it('shows To, Cc, and Bcc in message details', () => {
    render(
      <MailConversationView
        labels={labels}
        messages={[message]}
        onLoadMore={vi.fn()}
      />,
    );
    expect(screen.getByLabelText('From')).toHaveTextContent('Alice');
    expect(screen.getByLabelText('To')).toHaveTextContent(
      'Bob <bob@example.com>',
    );
    expect(screen.getByLabelText('Cc')).toHaveTextContent('carol@example.com');
    expect(screen.getByLabelText('Bcc')).toHaveTextContent('dave@example.com');
  });

  it('names the account a message was received in or sent from', () => {
    const { container, rerender } = render(
      <MailConversationView
        labels={labels}
        messages={[
          {
            ...message,
            accountId: 'support',
            from: { name: 'Eve', address: 'eve@example.org' },
          },
        ]}
        onLoadMore={vi.fn()}
        accountMarks={mailAccountMarks(accounts)}
        ownAddresses={mailOwnAddresses(accounts)}
      />,
    );
    const account = (): Element | null =>
      container.querySelector('[data-slot="mail-message-account"]');
    expect(account()).toHaveTextContent('Received in:support@example.com');
    rerender(
      <MailConversationView
        labels={labels}
        messages={[message]}
        onLoadMore={vi.fn()}
        accountMarks={mailAccountMarks(accounts)}
        ownAddresses={mailOwnAddresses(accounts)}
      />,
    );
    expect(account()).toHaveTextContent('Sent from:Alice <alice@example.com>');
    rerender(
      <MailConversationView
        labels={labels}
        messages={[message]}
        onLoadMore={vi.fn()}
      />,
    );
    expect(account()).toBeNull();
  });

  it.each(['', '   ', ' ALICE@example.com '])(
    'does not repeat an address used as a sender name: %s',
    (name) => {
      render(
        <MailConversationView
          labels={labels}
          messages={[
            {
              ...message,
              from: { name, address: 'alice@example.com' },
              to: [],
            },
          ]}
          onLoadMore={vi.fn()}
        />,
      );
      expect(screen.getByLabelText('From')).toHaveTextContent(
        'alice@example.com',
      );
      expect(
        screen.getAllByText('alice@example.com', { exact: true }),
      ).toHaveLength(1);
      expect(screen.queryByText('Unknown sender')).not.toBeInTheDocument();
      expect(screen.queryByLabelText('To')).not.toBeInTheDocument();
    },
  );
});
