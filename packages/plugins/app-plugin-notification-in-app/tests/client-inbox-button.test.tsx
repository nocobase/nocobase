import { NamespaceScope } from '@nocobase/i18n/client';
import {
  TestI18nProvider,
  createTestI18nRuntime,
} from '@nocobase/i18n/testing';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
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

async function openPopover(): Promise<HTMLElement> {
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <TestI18nProvider runtime={runtime}>
          <NamespaceScope ns='@nocobase/app-plugin-notification-in-app'>
            <TooltipProvider>
              <InboxButton path='/inbox' />
            </TooltipProvider>
          </NamespaceScope>
        </TestI18nProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByTestId('inbox-header-button'));
  return screen.findByTestId('inbox-header-popover');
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

// The popover's contents are downloaded when it opens; a test may fail that download.
const popoverBody = vi.hoisted(() => ({ fail: false }));
vi.mock('../client/components/load-popover-body.js', async (original) => ({
  loadPopoverBody: async () => {
    if (popoverBody.fail) throw new TypeError('Failed to fetch');
    return (
      await original<
        typeof import('../client/components/load-popover-body.js')
      >()
    ).loadPopoverBody();
  },
}));

describe('the header inbox popover', () => {
  it('offers a retry when its contents cannot be downloaded', async () => {
    popoverBody.fail = true;
    const opened = openPopover();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Unable to load the inbox');
    popoverBody.fail = false;
    fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }));
    expect(within(await opened).getByText('Title a')).toBeInTheDocument();
  });

  it('offers a retry instead of the empty state when the messages fail to load', async () => {
    mocks.items.isError = true;
    mocks.items.data = undefined;
    const popover = await openPopover();
    expect(within(popover).getByRole('alert')).toHaveTextContent(
      'Unable to load the inbox',
    );
    expect(within(popover).queryByText('No messages yet')).toBeNull();
    fireEvent.click(within(popover).getByRole('button', { name: 'Retry' }));
    expect(mocks.items.refetch).toHaveBeenCalled();
  });

  it('marks an unread message read when it is opened, and leaves a read one alone', async () => {
    fireEvent.click(within(await openPopover()).getByText('Title b'));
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
    const popover = await openPopover();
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
