import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { useEffect, type ReactElement } from 'react';
import { useLocation } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';

import type { InboxItem } from '../client/api.js';
import notificationInApp, {
  InboxPage,
  inboxKeys,
  type InboxSource,
} from '../client/index.js';

const MESSAGES = 'notificationInApp/messages';

let inbox: InboxItem[];
/** The action the server refuses. */
let refused: string | undefined;
let queryClient: QueryClient;

function message(title: string, minutesAgo: number): InboxItem {
  return {
    id: title.toLowerCase(),
    deliveryId: `delivery-${title}`,
    notificationId: `notification-${title}`,
    title,
    body: `About ${title}`,
    createdAt: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
  };
}

function mark(id: string, readAt: string | undefined): InboxItem | undefined {
  inbox = inbox.map((item) => (item.id === id ? { ...item, readAt } : item));
  return inbox.find((item) => item.id === id);
}

const api = answerApi(({ method, path, query }) => {
  const now = new Date().toISOString();
  if (path === MESSAGES)
    return {
      data: inbox.filter((item) => query.unreadOnly !== 'true' || !item.readAt),
      meta: {},
    };
  const unread = inbox.filter((item) => !item.readAt);
  if (path === `${MESSAGES}/unreadCount`)
    return { data: { count: unread.length } };
  if (path === `${MESSAGES}/markAllRead`) {
    for (const { id } of unread) mark(id, now);
    return { data: { count: unread.length } };
  }
  const [id = '', action = method] = path.slice(MESSAGES.length + 1).split('/');
  if (
    action === refused ||
    !path.startsWith(MESSAGES) ||
    !inbox.some((item) => item.id === id)
  )
    return new Response(null, { status: 500 });
  if (action === 'DELETE') {
    inbox = inbox.filter((item) => item.id !== id);
    return new Response(null, { status: 204 });
  }
  return { data: mark(id, action === 'markRead' ? now : undefined) };
});

function Probe(): ReactElement {
  const client = useQueryClient();
  useEffect(() => {
    queryClient = client;
  }, [client]);
  return <output aria-label='Address'>{useLocation().search}</output>;
}

/** Opens the inbox once it lists `titles`. */
async function openInbox(
  titles: readonly string[],
  {
    search = '?view=unread',
    source,
  }: { search?: string; source?: InboxSource } = {},
) {
  const page = await renderWithApp(
    <>
      <InboxPage source={source} />
      <Probe />
    </>,
    {
      plugins: [notificationInApp()],
      namespace: '@nocobase/app-plugin-notification-in-app',
      route: `/inbox${search}`,
      fetch: api,
    },
  );
  await waitFor(() => expect(listed()).toEqual(titles));
  return page;
}

const row = (title: string): HTMLElement =>
  document.querySelector<HTMLElement>(
    `[data-inbox-item="${title.toLowerCase()}"]`,
  )!;

const select = (title: string): void =>
  void fireEvent.click(within(row(title)).getAllByRole('button')[0]!);

const chooseView = (name: RegExp): void =>
  void fireEvent.click(screen.getByRole('tab', { name }));

/** The titles listed, those not read yet marked with `*`. */
function listed(): string[] {
  return [...document.querySelectorAll<HTMLElement>('[data-inbox-item]')].map(
    (element) => {
      const { title } = inbox.find(
        (item) => item.id === element.dataset['inboxItem'],
      ) ?? { title: `deleted ${element.dataset['inboxItem']}` };
      return within(element).queryByText('Unread') ? `*${title}` : title;
    },
  );
}

/** What the page shows once nothing is being read or sent: the list, the detail and the unread count. */
async function shows(
  titles: readonly string[],
  detail: string | null,
  unread: number,
): Promise<void> {
  await waitFor(() => {
    expect(queryClient.isFetching() + queryClient.isMutating()).toBe(0);
    expect(listed()).toEqual(titles);
    if (detail) {
      expect(screen.getByRole('article', { name: detail })).toBeVisible();
      expect(row(detail)).toHaveAttribute('data-selected', 'true');
    } else expect(screen.queryByRole('article')).toBeNull();
    expect(
      screen.getByRole('tab', {
        name: new RegExp(`^Unread ?${unread} unread$`),
      }),
    ).toBeVisible();
  });
}

beforeEach(() => {
  refused = undefined;
  inbox = [
    message('Travel', 1),
    message('Equipment', 2),
    message('Contract', 3),
  ];
});

describe('reading in Unread', () => {
  const all = ['*Travel', '*Equipment', '*Contract'];

  it('shows the message opened and keeps it in place until the view changes', async () => {
    await openInbox(all);
    // Shown by default, not opened.
    await shows(all, 'Travel', 3);

    select('Equipment');
    await shows(['*Travel', 'Equipment', '*Contract'], 'Equipment', 2);
    select('Contract');
    await shows(['*Travel', 'Equipment', 'Contract'], 'Contract', 1);
    select('Travel');
    await shows(['Travel', 'Equipment', 'Contract'], 'Travel', 0);
    select('Equipment');
    await shows(['Travel', 'Equipment', 'Contract'], 'Equipment', 0);

    chooseView(/^All/);
    await shows(['Travel', 'Equipment', 'Contract'], 'Travel', 0);
    chooseView(/^Unread/);
    await shows([], null, 0);
    expect(screen.getByText('All caught up')).toBeVisible();
  });

  it('lists new messages, and drops those read elsewhere unless opened here', async () => {
    await openInbox(all);
    select('Equipment');
    await shows(['*Travel', 'Equipment', '*Contract'], 'Equipment', 2);

    inbox = [message('Leave', 0), ...inbox];
    mark('contract', new Date().toISOString());
    await act(() => queryClient.invalidateQueries({ queryKey: inboxKeys.all }));
    await shows(['*Leave', '*Travel', 'Equipment'], 'Equipment', 2);
  });

  it('keeps a message marked unread in its detail', async () => {
    await openInbox(all);
    select('Equipment');
    await shows(['*Travel', 'Equipment', '*Contract'], 'Equipment', 2);
    const detail = within(screen.getByRole('article'));
    fireEvent.click(detail.getByRole('button', { name: 'Mark as unread' }));
    await shows(all, 'Equipment', 3);
    fireEvent.click(detail.getByRole('button', { name: 'Mark as read' }));
    await shows(['*Travel', 'Equipment', '*Contract'], 'Equipment', 2);
  });

  it('shows a message that could not be marked read as unread', async () => {
    refused = 'markRead';
    const { toasts } = await openInbox(all);
    select('Equipment');
    await waitFor(() => expect(toasts()).toHaveLength(1));
    await shows(all, 'Equipment', 3);
  });

  it('removes a deleted message and shows the next one', async () => {
    await openInbox(all);
    select('Equipment');
    await shows(['*Travel', 'Equipment', '*Contract'], 'Equipment', 2);
    fireEvent.click(
      within(screen.getByRole('article')).getByRole('button', {
        name: 'Delete',
      }),
    );
    await shows(['*Travel', 'Contract'], 'Contract', 1);
  });

  it('empties the list when everything is marked read', async () => {
    await openInbox(all);
    select('Equipment');
    await shows(['*Travel', 'Equipment', '*Contract'], 'Equipment', 2);
    fireEvent.click(screen.getByRole('button', { name: 'Mark all as read' }));
    await waitFor(() =>
      expect(screen.getByText('All caught up')).toBeVisible(),
    );
    expect(listed()).toEqual([]);
  });

  it('returns to the list when the address names a message already read', async () => {
    mark('equipment', new Date().toISOString());
    await openInbox(['*Travel', '*Contract'], {
      search: '?view=unread&item=equipment',
    });
    await waitFor(() =>
      expect(screen.getByLabelText('Address')).toHaveTextContent(
        /^\?view=unread$/,
      ),
    );
    await shows(['*Travel', '*Contract'], 'Travel', 2);
  });

  it('leaves what waits on the viewer pending after reading it', async () => {
    const source: InboxSource = {
      id: 'approvals',
      noticeKinds: ['decision'],
      waiting: () =>
        Promise.resolve(
          inbox
            .filter((item) => item.id === 'equipment')
            .map((item) => ({
              item,
              notice: {
                notificationId: item.notificationId,
                source: 'approvals',
                kind: 'decision',
                type: 'requested',
                subject: null,
                decisionKey: item.id,
                data: null,
                count: 1,
                resolvedAt: null,
                outcome: null,
              },
            })),
        ),
      pending: () => Promise.resolve({ decision: 1 }),
    };
    // Decisions come first.
    await openInbox(['*Equipment', '*Travel', '*Contract'], { source });
    select('Travel');
    await shows(['*Equipment', 'Travel', '*Contract'], 'Travel', 2);
    select('Equipment');
    await shows(['Equipment', 'Travel', '*Contract'], 'Equipment', 1);
    expect(
      screen.getByRole('tab', { name: /^Pending ?1 waiting$/ }),
    ).toBeVisible();
    chooseView(/^Pending/);
    await shows(['Equipment'], 'Equipment', 1);
  });
});
