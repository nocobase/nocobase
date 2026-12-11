import { NamespaceScope } from '@nocobase/i18n/client';
import {
  TestI18nProvider,
  createTestI18nRuntime,
} from '@nocobase/i18n/testing';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { InboxItem } from '../client/api.js';
import { InboxButton } from '../client/components/inbox-button.js';
import { TooltipProvider } from '../client/components/ui/tooltip.js';
import enUS from '../client/locales/en-US.js';

const mocks = vi.hoisted(() => ({
  items: {
    isPending: false,
    isError: false,
    isFetching: false,
    data: undefined as { pages: { data: readonly InboxItem[] }[] } | undefined,
    refetch: vi.fn(),
  },
  unread: 0,
  mark: vi.fn(),
  readAll: vi.fn(),
  toast: vi.fn(),
  routes: [] as string[],
}));

// The plugin's query hooks, answering from memory: what the popover does with them is under test.
vi.mock('../client/inbox/index.js', () => ({
  useInboxItems: () => mocks.items,
  useInboxUnreadCount: () => ({ data: mocks.unread }),
  useInboxActions: () => ({
    mark: mocks.mark,
    readAll: mocks.readAll,
    pending: false,
  }),
}));

vi.mock('../client/components/inbox-badge.js', () => ({
  usePendingTotal: () => 0,
}));

vi.mock('@nocobase/app-client', () => ({
  PERSONAL_SETTINGS_ROUTE_PATH: '/me',
  useHasRoute: (id: string) => mocks.routes.includes(id),
  useToaster: () => ({ show: mocks.toast, close: vi.fn() }),
}));

const runtime = await createTestI18nRuntime({
  application: { namespace: '@nocobase/test-app', resources: {} },
  namespaces: { '@nocobase/app-plugin-notification-in-app': enUS },
});

function message(id: string, overrides: Partial<InboxItem> = {}): InboxItem {
  return {
    id,
    deliveryId: `d-${id}`,
    notificationId: `n-${id}`,
    title: `Title ${id}`,
    body: `Body ${id}`,
    createdAt: '2026-10-01T08:00:00.000Z',
    ...overrides,
  };
}

function openPopover(): HTMLElement {
  render(
    <MemoryRouter>
      <TestI18nProvider runtime={runtime}>
        <NamespaceScope ns='@nocobase/app-plugin-notification-in-app'>
          <TooltipProvider>
            <InboxButton path='/inbox' />
          </TooltipProvider>
        </NamespaceScope>
      </TestI18nProvider>
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByTestId('inbox-header-button'));
  return screen.getByTestId('inbox-header-popover');
}

beforeEach(() => {
  mocks.items.isPending = false;
  mocks.items.isError = false;
  mocks.items.data = {
    pages: [
      {
        data: [
          message('a'),
          message('b', { body: '', readAt: '2026-10-01T09:00:00.000Z' }),
        ],
      },
    ],
  };
  mocks.items.refetch.mockReset();
  mocks.unread = 1;
  mocks.mark.mockReset().mockResolvedValue(undefined);
  mocks.readAll.mockReset().mockResolvedValue(1);
  mocks.toast.mockReset();
  mocks.routes = [];
});

describe('the header inbox popover', () => {
  it('lists each message with a one-line summary and marks an unread one read in place', async () => {
    const popover = openPopover();
    expect(within(popover).getByText('Body a')).toHaveClass('line-clamp-1');
    // A message without a body takes no summary line.
    expect(
      popover.querySelectorAll('[data-slot=inbox-popover-summary]'),
    ).toHaveLength(1);
    const [markRead, ...others] = within(popover).getAllByRole('button', {
      name: 'Mark as read',
    });
    // Only the unread message offers it.
    expect(others).toHaveLength(0);
    fireEvent.click(markRead!);
    await waitFor(() => expect(mocks.mark).toHaveBeenCalledWith('a', 'read'));
    expect(screen.getByTestId('inbox-header-popover')).toBeInTheDocument();
  });

  it('says when a message could not be marked read', async () => {
    mocks.mark.mockRejectedValue(new Error('Unavailable'));
    const popover = openPopover();
    fireEvent.click(
      within(popover).getByRole('button', { name: 'Mark as read' }),
    );
    await waitFor(() =>
      expect(mocks.toast).toHaveBeenCalledWith({
        type: 'error',
        title: 'The request failed. Try again.',
      }),
    );
  });

  it('offers a retry instead of the empty state when the messages fail to load', () => {
    mocks.items.isError = true;
    mocks.items.data = undefined;
    const popover = openPopover();
    expect(within(popover).getByRole('alert')).toHaveTextContent(
      'Unable to load the inbox',
    );
    expect(within(popover).queryByText('No messages yet')).toBeNull();
    fireEvent.click(within(popover).getByRole('button', { name: 'Retry' }));
    expect(mocks.items.refetch).toHaveBeenCalled();
  });

  it('says when marking everything read fails', async () => {
    mocks.readAll.mockRejectedValue(new Error('Unavailable'));
    const popover = openPopover();
    fireEvent.click(
      within(popover).getByRole('button', { name: 'Mark all as read' }),
    );
    await waitFor(() =>
      expect(mocks.toast).toHaveBeenCalledWith({
        type: 'error',
        title: "Couldn't mark everything as read. Try again later.",
      }),
    );
  });

  it('links to the notification preferences only when the application has the page', () => {
    const popover = openPopover();
    expect(
      within(popover).getByRole('link', { name: 'Open inbox' }),
    ).toHaveAttribute('href', '/inbox');
    expect(
      within(popover).queryByRole('link', {
        name: 'Notification preferences',
      }),
    ).toBeNull();
  });

  it('links to the notification preferences page when it is registered', () => {
    mocks.routes = [
      '@nocobase/app-plugin-notification:notificationPreferences',
    ];
    const popover = openPopover();
    expect(
      within(popover).getByRole('link', { name: 'Notification preferences' }),
    ).toHaveAttribute('href', '/me/notifications');
  });
});
