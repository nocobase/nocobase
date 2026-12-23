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
});

describe('the header inbox popover', () => {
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

  it('marks an unread message read when it is opened, and leaves a read one alone', () => {
    fireEvent.click(within(openPopover()).getByText('Title b'));
    expect(mocks.mark).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('inbox-header-button'));
    fireEvent.click(screen.getByText('Title a'));
    expect(mocks.mark).toHaveBeenCalledExactlyOnceWith('a', 'read');
    // On the inbox page now, which the button says.
    expect(screen.getByTestId('inbox-header-button')).toHaveAttribute(
      'aria-current',
      'page',
    );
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
});
