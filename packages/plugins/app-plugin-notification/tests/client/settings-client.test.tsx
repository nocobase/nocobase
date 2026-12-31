import { apiClientToken } from '@nocobase/app-client';
import {
  AuthorizationClient,
  authorizationClientToken,
} from '@nocobase/app-plugin-authorization/client';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { useEffect, useState, type ReactElement } from 'react';
import { useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import enUS from '../../client/locales/en-US.js';
import jaJP from '../../client/locales/ja-JP.js';
import zhCN from '../../client/locales/zh-CN.js';
import { NotificationPreferencesPage } from '../../client/preferences/notification-preferences-page.js';
import { createNotificationRoutes } from '../../client/routes.js';
import type {
  NotificationChannelView,
  NotificationKindListItem,
} from '../../client/settings/api.js';
import { DeliveriesTab } from '../../client/settings/deliveries-tab.js';
import { NotificationSettingsPage } from '../../client/settings/notification-settings-page.js';
import { TemplateGuide } from '../../client/settings/template-guide.js';
import type { NotificationPreferencesView } from '../../shared/preferences.js';

const NS = '@nocobase/app-plugin-notification';

// The failure banner remembers its dismissal per signed-in person.
vi.mock(
  import('@nocobase/app-plugin-authentication/client'),
  async (original) => ({
    ...(await original()),
    useAuthentication: () =>
      ({ session: { user: { id: 'admin' } } }) as ReturnType<
        Awaited<ReturnType<typeof original>>['useAuthentication']
      >,
  }),
);

interface Call {
  readonly method: string;
  readonly path: string;
  readonly json?: unknown;
  readonly query?: Readonly<Record<string, string | readonly string[]>>;
}

function render(
  element: ReactElement,
  answer: (call: Call) => unknown,
  calls: Call[],
  route?: string,
) {
  return renderWithApp(element, {
    ...(route ? { route } : {}),
    namespace: NS,
    namespaces: { [NS]: { 'en-US': () => Promise.resolve(enUS) } },
    fetch: answerApi(({ method, path, json, query }) => {
      calls.push({
        method,
        path,
        ...(json === undefined ? {} : { json }),
        ...(query && Object.keys(query).length ? { query } : {}),
      });
      return answer({ method, path, json });
    }),
    services: (app) => {
      app.container.instance(
        authorizationClientToken,
        new AuthorizationClient(app.container.resolve(apiClientToken)),
      );
    },
  });
}

const preferences = (emailEnabled: boolean): NotificationPreferencesView => ({
  email: 'alice@example.com',
  // SMS is configured, but no kind uses it.
  channelTypes: ['email', 'sms', 'in-app'],
  kinds: [
    {
      id: 'approval.requested',
      contributor: '@example/approvals',
      name: 'Approval requested',
      category: 'Approvals',
      categoryKey: 'approvals',
      channels: [
        {
          type: 'in-app',
          policy: 'required',
          adjustable: false,
          enabled: true,
        },
        {
          type: 'email',
          policy: 'on',
          adjustable: true,
          enabled: emailEnabled,
        },
      ],
    },
    {
      id: 'approval.result',
      contributor: '@example/approvals',
      name: 'Approval result',
      // A translated category groups with the plain-text one by its key.
      category: { ns: NS, key: 'preferences.title', defaultValue: 'Approvals' },
      categoryKey: 'approvals',
      channels: [
        { type: 'in-app', policy: 'on', adjustable: true, enabled: true },
        { type: 'email', policy: 'on', adjustable: true, enabled: true },
      ],
    },
  ],
});

describe('personal notification preferences', () => {
  it('shows how the person is reached and one column per channel type a kind uses', async () => {
    const calls: Call[] = [];
    await render(
      <NotificationPreferencesPage />,
      () => ({ data: preferences(true) }),
      calls,
    );
    const methods = await screen.findByRole('list', {
      name: enUS.preferences.methods.title,
    });
    expect(within(methods).getByText('alice@example.com')).toBeVisible();
    expect(within(methods).getByText('In-app messages')).toBeVisible();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Notifications' }),
    ).toBeVisible();
    expect(
      screen.getAllByRole('columnheader').map((cell) => cell.textContent),
    ).toEqual(['Notification', 'In-app messages', 'Emailalice@example.com']);
    expect(
      screen.getAllByRole('rowheader', { name: 'Approvals' }),
    ).toHaveLength(1);
    expect(screen.getByText('Always sent')).toBeVisible();
    expect(screen.getByText(enUS.preferences.requiredHint)).toBeVisible();
  });

  it('saves each switch on its own and puts it back when saving fails', async () => {
    const calls: Call[] = [];
    const answers: ((response: Response) => void)[] = [];
    const rendered = await render(
      <NotificationPreferencesPage />,
      ({ method }) =>
        method === 'PUT'
          ? new Promise<Response>((resolve) => answers.push(resolve))
          : { data: preferences(true) },
      calls,
    );
    const email = await screen.findByRole('switch', {
      name: 'Approval requested, Email',
    });
    const other = screen.getByRole('switch', {
      name: 'Approval result, Email',
    });
    fireEvent.click(email);
    await waitFor(() => expect(answers).toHaveLength(1));
    expect(email).not.toBeChecked();
    expect(email).toHaveAttribute('aria-busy', 'true');
    expect(other).not.toHaveAttribute('aria-disabled');
    fireEvent.click(other);
    await waitFor(() => expect(answers).toHaveLength(2));
    expect(calls.filter((call) => call.method === 'PUT')).toEqual([
      {
        method: 'PUT',
        path: 'notifications/preferences',
        json: {
          items: [
            {
              kind: 'approval.requested',
              channelType: 'email',
              enabled: false,
            },
          ],
        },
      },
      {
        method: 'PUT',
        path: 'notifications/preferences',
        json: {
          items: [
            { kind: 'approval.result', channelType: 'email', enabled: false },
          ],
        },
      },
    ]);
    answers[0]!(new Response(null, { status: 500 }));
    answers[1]!(Response.json({ data: preferences(true) }));
    await waitFor(() => expect(email).toBeChecked());
    expect(other).not.toBeChecked();
    expect(rendered.toasts().map((toast) => toast.title)).toEqual([
      enUS.preferences.saveFailed,
    ]);
  });

  it('explains an empty list inside its card', async () => {
    await render(
      <NotificationPreferencesPage />,
      () => ({ data: { channelTypes: ['in-app'], kinds: [] } }),
      [],
    );
    expect(await screen.findByText(enUS.preferences.emptyHint)).toBeVisible();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByText(enUS.preferences.requiredHint)).toBeNull();
  });

  it('tells an expired session from a lost connection and shows nothing else', async () => {
    await render(
      <NotificationPreferencesPage />,
      () => new Response(null, { status: 401 }),
      [],
    );
    expect(
      await screen.findByText(enUS.preferences.errors.unauthorized),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
    expect(
      screen.queryByRole('list', { name: enUS.preferences.methods.title }),
    ).toBeNull();
  });
});

const failed = {
  delivery: {
    id: 'd1',
    notificationId: 'n1',
    channelName: 'mail',
    channelType: 'email',
    providerType: 'smtp',
    recipientKey: 'alice@example.com',
    attemptCount: 3,
    status: 'failed',
    lastError: {
      message: 'A sentence only the server words',
      code: 'EENVELOPE',
      category: 'recipient',
    },
    createdAt: '2026-11-20T08:00:00.000Z',
    updatedAt: '2026-11-20T08:05:00.000Z',
  },
  kind: 'approval.requested',
  sourceType: '@example/approvals',
};

function renderDeliveries(
  actions: readonly string[],
  calls: Call[],
  entry: Record<string, unknown> = failed,
  attempts: readonly object[] = [],
) {
  return render(
    <DeliveriesTab
      filter={{}}
      onFilterChange={() => {}}
      selectedId='d1'
      onSelect={() => {}}
    />,
    ({ method, path }) => {
      if (path === 'authorization/permissions')
        return {
          data: {
            unrestricted: false,
            permissions: [
              { resource: { type: 'resource', id: 'notification' }, actions },
            ],
          },
        };
      if (path === 'notifications/channels')
        return {
          data: [],
          meta: {
            total: 0,
            delivery: {
              retry: { maxAttempts: 3, intervalMs: 1000, configured: false },
            },
          },
        };
      if (path === 'notifications/templates') return { data: [] };
      if (path === 'notifications/deliveries')
        return { data: [entry], meta: { statusCounts: { failed: 1 } } };
      if (path === 'notifications/deliveries/d1')
        return { data: { ...entry, attempts, retryAudits: [] } };
      if (path === 'notifications/deliveries/d1/retry' && method === 'POST')
        return { data: { ...failed.delivery, status: 'pending' } };
      return new Response(null, { status: 404 });
    },
    calls,
  );
}

describe('delivery retry', () => {
  it('needs a reason before retrying a failed delivery', async () => {
    const calls: Call[] = [];
    await renderDeliveries(['read', 'manage'], calls);
    const drawer = await screen.findByRole('dialog');
    const confirm = await within(drawer).findByRole('button', {
      name: 'Retry',
    });
    expect(confirm).toBeDisabled();
    fireEvent.change(within(drawer).getByRole('textbox', { name: 'Reason' }), {
      target: { value: '   ' },
    });
    expect(confirm).toBeDisabled();
    fireEvent.change(within(drawer).getByRole('textbox', { name: 'Reason' }), {
      target: { value: 'Mailbox fixed' },
    });
    expect(confirm).toBeEnabled();
    fireEvent.click(confirm);
    await waitFor(() =>
      expect(calls).toContainEqual({
        method: 'POST',
        path: 'notifications/deliveries/d1/retry',
        json: { reason: 'Mailbox fixed' },
      }),
    );
  });

  it('offers no retry to a viewer without manage', async () => {
    const calls: Call[] = [];
    await renderDeliveries(['read'], calls);
    const drawer = await screen.findByRole('dialog');
    expect(
      await within(drawer).findByText('Recipient was rejected'),
    ).toBeVisible();
    await waitFor(() =>
      expect(
        calls.some((call) => call.path === 'authorization/permissions'),
      ).toBe(true),
    );
    expect(within(drawer).queryByRole('button', { name: 'Retry' })).toBeNull();
  });
});

describe('delivery failure', () => {
  it('shows the cause in the list, the drawer and the attempts, with how to fix it and where', async () => {
    const lastError = {
      message: 'Delivery failed',
      code: 'EAUTH',
      category: 'authentication',
      summary: 'The mail server refused the password',
      action: 'Check the password of the sender.',
      link: { text: 'Notification channels', path: '/settings/notifications' },
    };
    const entry = { ...failed, delivery: { ...failed.delivery, lastError } };
    await renderDeliveries(['read'], [], entry, [
      {
        id: 'a1',
        sequence: 1,
        providerType: 'smtp',
        status: 'failed',
        error: lastError,
        startedAt: '2026-11-20T08:00:00.000Z',
        completedAt: '2026-11-20T08:00:01.000Z',
      },
    ]);
    const drawer = await screen.findByRole('dialog');
    const alert = await within(drawer).findByRole('alert');
    expect(alert).toHaveTextContent(
      'EAUTHThe mail server refused the passwordHow to fixCheck the password of the sender.Notification channels',
    );
    expect(
      within(alert).getByRole('link', { name: 'Notification channels' }),
    ).toHaveAttribute('href', '/settings/notifications');
    // The alert and the attempt in the drawer, and the row of the list behind it.
    expect(
      within(drawer).getAllByText(/The mail server refused the password/u),
    ).toHaveLength(2);
    expect(
      within(screen.getByRole('table', { hidden: true })).getByText(
        /The mail server refused the password/u,
      ),
    ).toBeInTheDocument();
  });
});

describe('delivery failure without steps', () => {
  it('links the page that fixes it, without a How to fix section, and never another site', async () => {
    const show = async (path: string) => {
      const lastError = {
        message: 'Delivery failed',
        code: 'EAUTH',
        summary: 'The mail server refused the password',
        link: { text: 'Authentication', path },
      };
      const { unmount } = await renderDeliveries(['read'], [], {
        ...failed,
        delivery: { ...failed.delivery, lastError },
      });
      const alert = await within(await screen.findByRole('dialog')).findByRole(
        'alert',
      );
      const found = {
        text: alert.textContent,
        links: within(alert)
          .queryAllByRole('link')
          .map((link) => link.getAttribute('href')),
      };
      unmount();
      return found;
    };
    expect(await show('/settings/authentication')).toEqual({
      text: 'EAUTHThe mail server refused the passwordAuthentication',
      links: ['/settings/authentication'],
    });
    expect(await show('https://evil.test/')).toEqual({
      text: 'EAUTHThe mail server refused the password',
      links: [],
    });
  });
});

describe('delivery source', () => {
  it('shows the record name in the list and drawer, linked to its page', async () => {
    await renderDeliveries(['read'], [], {
      ...failed,
      sourceType: 'purchaseOrder',
      sourceReferenceId: 'order-5',
      sourceLabel: 'PO-000005',
      sourcePath: '/orders/order-5',
    });
    const drawer = await screen.findByRole('dialog');
    // The list row behind the open drawer and the drawer both link the order number to its page.
    const links = await screen.findAllByRole('link', {
      name: 'PO-000005',
      hidden: true,
    });
    expect(links).toHaveLength(2);
    for (const link of links)
      expect(link).toHaveAttribute('href', '/orders/order-5');
    expect(
      within(drawer).getByRole('link', { name: 'PO-000005' }),
    ).toBeVisible();
    expect(within(drawer).getByText('purchaseOrder: order-5')).toBeVisible();
  });

  it('links the type and id to the record when the send gave a page but no name', async () => {
    await renderDeliveries(['read'], [], {
      ...failed,
      sourceType: 'purchaseOrder',
      sourceReferenceId: 'order-5',
      sourcePath: '/orders/order-5',
    });
    const drawer = await screen.findByRole('dialog');
    // Both the list row behind the drawer and the drawer open the record.
    const links = await screen.findAllByRole('link', {
      name: 'purchaseOrder: order-5',
      hidden: true,
    });
    expect(links).toHaveLength(2);
    for (const link of links)
      expect(link).toHaveAttribute('href', '/orders/order-5');
    expect(
      within(drawer).getByRole('link', { name: 'purchaseOrder: order-5' }),
    ).toBeVisible();
  });

  it('shows the type and id of a send that named no record', async () => {
    await renderDeliveries(['read'], [], {
      ...failed,
      sourceType: 'purchaseOrder',
      sourceReferenceId: 'order-5',
    });
    const drawer = await screen.findByRole('dialog');
    expect(
      await within(drawer).findByText('purchaseOrder: order-5'),
    ).toBeVisible();
    expect(screen.queryAllByRole('link', { hidden: true })).toEqual([]);
  });
});

describe('delivery log pages', () => {
  function Log({
    onChanged,
    initial = { pageSize: '10' },
    channels = [],
    kinds = [],
  }: {
    onChanged: () => void;
    initial?: Record<string, string | undefined>;
    channels?: readonly NotificationChannelView[];
    kinds?: readonly NotificationKindListItem[];
  }): ReactElement {
    const [filter, setFilter] =
      useState<Record<string, string | undefined>>(initial);
    const [selected, setSelected] = useState<string | null>(null);
    return (
      <DeliveriesTab
        filter={filter}
        onFilterChange={setFilter}
        selectedId={selected}
        onSelect={setSelected}
        onChanged={onChanged}
        channels={channels}
        kinds={kinds}
      />
    );
  }

  const row = (id: string, status = 'accepted') => ({
    ...failed,
    delivery: { ...failed.delivery, id, status },
  });

  it('tells an empty time range, unmatched filters and an empty log apart, keeping the filters', async () => {
    const { unmount } = await render(
      <Log onChanged={() => {}} initial={{ q: 'missing' }} />,
      ({ path }) =>
        path === 'notifications/deliveries'
          ? { data: [], meta: { statusCounts: {}, total: 0 } }
          : permissions(['read']),
      [],
    );
    expect(await screen.findByText(enUS.deliveries.noResults)).toBeVisible();
    expect(screen.queryByText(/in total|^Page /u)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    // The default time range still applies, so this is not an empty log.
    expect(await screen.findByText(enUS.deliveries.emptyInRange)).toBeVisible();
    expect(screen.getByRole('toolbar')).toBeVisible();
    expect(screen.getByRole('textbox')).toHaveValue('');
    unmount();
    await render(
      <Log onChanged={() => {}} initial={{ range: 'all' }} />,
      ({ path }) =>
        path === 'notifications/deliveries'
          ? { data: [], meta: { statusCounts: {}, total: 0 } }
          : permissions(['read']),
      [],
    );
    expect(await screen.findByText(enUS.deliveries.emptyTitle)).toBeVisible();
    expect(screen.getByRole('toolbar')).toBeVisible();
  });

  describe.each([
    ['desktop', false],
    ['phone', true],
  ])('its %s toolbar', (_width, phone) => {
    beforeEach(() => {
      vi.stubGlobal('matchMedia', (query: string) => ({
        matches: phone && query === '(max-width: 767px)',
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        onchange: null,
        dispatchEvent: () => false,
      }));
    });
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    const options = {
      channels: [
        { name: 'mail', type: 'smtp', channelType: 'email', config: {} },
      ] as unknown as readonly NotificationChannelView[],
      kinds: [
        { id: 'approval.requested', name: 'Approval requested' },
      ] as unknown as readonly NotificationKindListItem[],
    };

    async function open(initial: Record<string, string | undefined>) {
      const calls: Call[] = [];
      await render(
        <Log onChanged={() => {}} initial={initial} {...options} />,
        ({ path }) =>
          path === 'notifications/deliveries'
            ? { data: [row('d1')], meta: { statusCounts: {}, total: 40 } }
            : permissions(['read']),
        calls,
      );
      await screen.findByText('40 in total');
      return () =>
        calls.findLast(({ path }) => path === 'notifications/deliveries')
          ?.query;
    }

    async function choose(label: string, option: string | RegExp) {
      const trigger = await screen.findByRole('combobox', { name: label });
      fireEvent.click(trigger);
      const item = await screen.findByRole('option', { name: option });
      // The list accepts a press only from an option the pointer or keyboard is on.
      fireEvent.pointerMove(item);
      fireEvent.pointerDown(item, { pointerType: 'mouse' });
      fireEvent.mouseMove(item);
      fireEvent.click(item);
    }

    it('filters by channel, kind and time from the first page', async () => {
      const query = await open({ page: '2' });
      expect(query()).toMatchObject({ page: '2' });
      if (phone)
        fireEvent.click(
          screen.getByRole('button', { name: enUS.deliveries.filters }),
        );
      await choose(enUS.deliveries.channel, /\(mail\)$/u);
      await waitFor(() =>
        expect(query()).toMatchObject({ channel: 'mail', page: '1' }),
      );
      await choose(enUS.deliveries.kind, 'Approval requested');
      await waitFor(() =>
        expect(query()).toMatchObject({
          channel: 'mail',
          kind: 'approval.requested',
        }),
      );
      expect(query()).toHaveProperty('from');
      await choose(enUS.deliveries.time, enUS.deliveries.ranges.all);
      await waitFor(() => expect(query()).not.toHaveProperty('from'));
      await choose(enUS.deliveries.channel, enUS.deliveries.allChannels);
      await waitFor(() => expect(query()).not.toHaveProperty('channel'));
    });

    it('filters by outcome and clears every filter at once', async () => {
      const query = await open({ channel: 'mail', range: '24h', q: 'alice' });
      expect(screen.getByRole('textbox')).toHaveValue('alice');
      if (phone) {
        fireEvent.click(
          screen.getByRole('button', {
            name: `${enUS.deliveries.filters} (2)`,
          }),
        );
        await choose(enUS.deliveries.outcome, enUS.deliveries.outcomes.failed);
      } else
        fireEvent.click(
          screen.getByRole('tab', { name: enUS.deliveries.outcomes.failed }),
        );
      await waitFor(() =>
        expect(query()).toMatchObject({ status: 'failed', channel: 'mail' }),
      );
      fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
      await waitFor(() => expect(query()).not.toHaveProperty('status'));
      expect(query()).not.toHaveProperty('channel');
      expect(query()).not.toHaveProperty('q');
      expect(screen.getByPlaceholderText(enUS.deliveries.search)).toHaveValue(
        '',
      );
    });

    it('searches on leaving the field and clears the search alone', async () => {
      const query = await open({ channel: 'mail' });
      const search = screen.getByRole('textbox');
      fireEvent.change(search, { target: { value: ' order-5 ' } });
      expect(query()).not.toHaveProperty('q');
      fireEvent.blur(search);
      await waitFor(() => expect(query()).toMatchObject({ q: 'order-5' }));
      fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
      await waitFor(() => expect(query()).not.toHaveProperty('q'));
      expect(query()).toMatchObject({ channel: 'mail' });
      expect(search).toHaveValue('');
    });
  });

  it('lists the sends that left people out, and says who and why, also from a delivery of the same send', async () => {
    const calls: Call[] = [];
    const log = {
      id: 'n1',
      kind: 'approval.requested',
      sourceType: 'purchaseOrder',
      sourceReferenceId: 'order-5',
      status: 'completed',
      createdAt: '2026-11-20T08:00:00.000Z',
      updatedAt: '2026-11-20T08:00:00.000Z',
    };
    const skippedSummary = { preference: 100, no_channel: 1 };
    const skipped = [
      {
        userId: 'u1',
        userName: 'Alice',
        channelType: 'email',
        reason: 'no_channel',
      },
      ...Array.from({ length: 100 }, (_, index) => ({
        userId: `user-${index}`,
        channelType: 'email',
        reason: 'preference',
      })),
    ];
    let deliveries: readonly object[] = [];
    await render(
      <Log onChanged={() => {}} initial={{ channel: 'mail' }} />,
      ({ path }) => {
        if (path === 'notifications/dispatches')
          return {
            data: [{ log, deliveries: [], skippedSummary }],
            meta: { total: 1, page: 1, pageSize: 20 },
          };
        if (path === 'notifications/dispatches/n1')
          return { data: { log, deliveries, skipped, skippedSummary } };
        if (path === 'notifications/deliveries')
          return { data: [row('d1')], meta: { statusCounts: {}, total: 1 } };
        if (path === 'notifications/deliveries/d1')
          return { data: { ...row('d1'), attempts: [], retryAudits: [] } };
        return permissions(['read']);
      },
      calls,
    );
    fireEvent.click(await screen.findByRole('tab', { name: 'Skipped' }));
    const cell = await screen.findByText('No channel available');
    expect(
      calls.findLast(({ path }) => path === 'notifications/dispatches')?.query,
    ).toMatchObject({ skipped: 'true', page: '1', pageSize: '20' });
    // A recipient left out has no delivery, so there is no channel to filter by.
    expect(
      calls.findLast(({ path }) => path === 'notifications/dispatches')?.query,
    ).not.toHaveProperty('channel');
    expect(
      screen.queryByRole('combobox', { name: enUS.deliveries.channel }),
    ).toBeNull();
    fireEvent.click(cell);
    const drawer = within(await screen.findByRole('dialog'));
    expect(
      await drawer.findByText(enUS.deliveries.skipped.nobody),
    ).toBeVisible();
    expect(drawer.getByText('Alice')).toBeVisible();
    expect(
      drawer.getByText(enUS.deliveries.skipped.reasonHints.preference),
    ).toBeVisible();
    expect(drawer.getByText('Showing the first 100 of 101.')).toBeVisible();
    expect(drawer.getByText('user-98')).toBeVisible();
    expect(drawer.queryByText('user-99')).toBeNull();
    expect(
      drawer.queryByRole('button', { name: enUS.deliveries.skipped.back }),
    ).toBeNull();
    fireEvent.click(drawer.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    deliveries = [{}];
    fireEvent.click(screen.getByRole('tab', { name: 'All' }));
    await screen.findByRole('columnheader', { name: 'Attempts' });
    fireEvent.click(screen.getAllByRole('row')[1]!);
    const delivery = within(await screen.findByRole('dialog'));
    fireEvent.click(
      await delivery.findByRole('button', {
        name: enUS.deliveries.skipped.view,
      }),
    );
    expect(await delivery.findByText('Alice')).toBeVisible();
    expect(delivery.queryByText(enUS.deliveries.skipped.nobody)).toBeNull();
    fireEvent.click(
      delivery.getByRole('button', { name: enUS.deliveries.skipped.back }),
    );
    expect(await delivery.findByText(enUS.deliveries.deliveryId)).toBeVisible();
  });

  it('shows only the failure of a first read, and never the rows of other filters', async () => {
    let failing = true;
    await render(
      <Log onChanged={() => {}} />,
      ({ path }) =>
        path !== 'notifications/deliveries'
          ? permissions(['read'])
          : failing
            ? new Response(null, { status: 503 })
            : { data: [row('d1')], meta: { statusCounts: {}, total: 1 } },
      [],
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      enUS.settings.errors.failed,
    );
    expect(screen.queryByText(/in total/u)).toBeNull();
    expect(screen.queryByText(enUS.deliveries.emptyInRange)).toBeNull();
    failing = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('1 in total')).toBeVisible();
    failing = true;
    const search = screen.getByRole('textbox');
    fireEvent.change(search, { target: { value: 'other' } });
    fireEvent.submit(search);
    expect(await screen.findByRole('alert')).toBeVisible();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('pages by number from the server and retries a failed delivery on the current page', async () => {
    const calls: Call[] = [];
    let changed = 0;
    await render(
      <Log onChanged={() => (changed += 1)} />,
      ({ method, path }) => {
        if (path === 'authorization/permissions')
          return permissions(['read', 'manage']);
        if (path === 'notifications/deliveries/p2-0/retry' && method === 'POST')
          return {
            data: { ...row('p2-0', 'pending'), attempts: [], retryAudits: [] },
          };
        if (path === 'notifications/deliveries/p2-0')
          return {
            data: { ...row('p2-0', 'failed'), attempts: [], retryAudits: [] },
          };
        if (path === 'notifications/deliveries') {
          const number = calls.findLast((call) => call.path === path)?.query
            ?.page;
          return {
            data: Array.from({ length: number === '2' ? 3 : 10 }, (_, index) =>
              row(
                `p${number ?? 1}-${index}`,
                number === '2' && index === 0 ? 'failed' : 'accepted',
              ),
            ),
            meta: { statusCounts: { accepted: 12, failed: 1 }, total: 13 },
          };
        }
        return new Response(null, { status: 404 });
      },
      calls,
    );
    expect(await screen.findByText('Page 1 of 2')).toBeVisible();
    expect(screen.getByText('13 in total')).toBeVisible();
    expect(screen.getAllByRole('row')).toHaveLength(11);
    fireEvent.click(screen.getByRole('button', { name: 'Go to next page' }));
    expect(await screen.findByText('Page 2 of 2')).toBeVisible();
    // The second page replaces the first: no row of the first page stays.
    await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(4));
    fireEvent.click(screen.getAllByRole('row')[1]!);
    const drawer = await screen.findByRole('dialog');
    fireEvent.change(
      await within(drawer).findByRole('textbox', { name: 'Reason' }),
      { target: { value: 'Mailbox fixed' } },
    );
    expect(within(drawer).getByText('13 / 500')).toBeVisible();
    fireEvent.click(within(drawer).getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(changed).toBe(1));
    const pages = calls.filter(
      (call) => call.path === 'notifications/deliveries',
    );
    expect(pages.at(-1)).toMatchObject({
      query: { page: '2', pageSize: '10' },
    });
  });
});

describe('notification routes', () => {
  it('registers the settings page behind the notification page grant and the personal page for every account', () => {
    const [settings, personal] = createNotificationRoutes();
    expect(settings).toMatchObject({
      parent: 'systemSettings',
      routes: [
        {
          parent: 'messages',
          name: 'notificationSettings',
          path: '/notifications',
          authz: {
            resource: { type: 'page', id: 'settings.notifications' },
            action: 'access',
          },
        },
      ],
    });
    expect(personal).toMatchObject({
      parent: 'personalSettings',
      routes: [
        {
          parent: 'account',
          name: 'notificationPreferences',
          path: '/notifications',
          navigation: { order: 410 },
        },
      ],
    });
    expect(
      createNotificationRoutes({ settingsPage: false, preferencesPage: false }),
    ).toEqual([]);
  });
});

const permissions = (actions: readonly string[]) => ({
  data: {
    unrestricted: false,
    permissions: [
      { resource: { type: 'resource', id: 'notification' }, actions },
    ],
  },
});

const channel = (overrides: Record<string, unknown>) => ({
  name: 'mail',
  type: 'smtp',
  channelType: 'email',
  typeLabel: 'SMTP',
  enabled: true,
  summary: [],
  issues: [],
  testable: true,
  reachesUsers: true,
  last24h: { accepted: 4, failed: 0, pending: 0, unknown: 0 },
  ...overrides,
});

const smtpFields = [
  { key: 'host', label: 'SMTP host', input: 'text', required: true },
  { key: 'auth.pass', label: 'Password', input: 'secret' },
  { key: 'from', label: 'Sender', input: 'text', required: true },
];

function renderSettings(
  actions: readonly string[],
  channels: readonly unknown[],
  calls: Call[],
  {
    configuration,
    answer,
    route,
    emailAddable = false,
    fields = smtpFields,
  }: {
    /** The fields the SMTP and Email types declare. */
    readonly fields?: readonly object[];
    /** Read on every load, so a test can change it between loads. */
    readonly configuration?: () => object;
    readonly answer?: (call: Call) => unknown;
    /** Where the page opens, such as a link with `?add=email`. */
    readonly route?: string;
    /** Whether the Email type, backed by an application mailer, can be added too. */
    readonly emailAddable?: boolean;
  } = {},
) {
  return render(
    <NotificationSettingsPage />,
    (call) => {
      const answered = answer?.(call);
      if (answered !== undefined) return answered;
      const { path } = call;
      if (path === 'authorization/permissions') return permissions(actions);
      if (path === 'notifications/channels')
        return {
          data: channels,
          meta: {
            total: channels.length,
            delivery: {
              retry: { maxAttempts: 3, intervalMs: 60000, configured: true },
            },
            ...(configuration ? { configuration: configuration() } : {}),
            channelTypes: [
              { type: 'in-app', channelType: 'in-app' },
              {
                type: 'smtp',
                channelType: 'email',
                typeLabel: 'SMTP',
                ...(configuration ? { fields, addable: true } : {}),
              },
              {
                type: 'email',
                channelType: 'email',
                ...(configuration && emailAddable
                  ? { fields, addable: true }
                  : {}),
              },
              {
                type: 'feishu-webhook',
                channelType: 'im',
                typeLabel: 'Feishu group bot',
              },
            ],
          },
        };
      if (path === 'notifications/templates') return { data: [] };
      return new Response(null, { status: 404 });
    },
    calls,
    route,
  );
}

const rowOf = async (name: string) =>
  (await screen.findByRole('button', { name })).closest('tr')!;
const openMenu = async (name: string) => {
  fireEvent.click(
    await within(await rowOf(name)).findByRole('button', {
      name: `Actions for ${name}`,
      expanded: false,
    }),
  );
  return screen.findByRole('menu');
};

describe('notification settings page', () => {
  it('lists channels in a table and shows one read only, with its settings and secrets, to a viewer', async () => {
    const calls: Call[] = [];
    await renderSettings(
      ['read'],
      [
        channel({
          summary: [
            { label: 'Server', value: 'smtp.example.com:465' },
            { label: 'Password', value: '••••••', status: 'set' },
            { label: 'Sender', value: 'not set', status: 'unset' },
          ],
        }),
      ],
      calls,
    );
    const row = await rowOf('mail');
    expect(
      [...row.querySelectorAll('td')].map((cell) => cell.textContent),
    ).toEqual(['mail', 'Email, SMTP', 'Normal', '4 accepted', '']);
    // The tabs carry no counts.
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Channels',
      'Notification templates',
      'Delivery log',
      'Runtime settings',
    ]);
    await waitFor(() =>
      expect(
        calls.some((call) => call.path === 'authorization/permissions'),
      ).toBe(true),
    );
    // Without the configuration service nothing is added here; the guide to config.yml stays.
    expect(screen.queryByRole('button', { name: 'Add channel' })).toBeNull();
    const menu = await openMenu('mail');
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual(['View']);
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'View' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Channel details',
    });
    expect(within(dialog).getByText('smtp.example.com:465')).toBeVisible();
    expect(within(dialog).getByText('Set')).toBeVisible();
    expect(within(dialog).getByText('Not set')).toBeVisible();
    expect(dialog).not.toHaveTextContent('••••••');
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'How to change' }),
    );
    const guide = await screen.findByRole('dialog', {
      name: 'How to add or change a channel',
    });
    // Only the types the installed plugins provide, the built-in inbox and inline email services left out.
    expect(
      within(guide)
        .getAllByRole('tab')
        .map((tab) => tab.textContent),
    ).toEqual(['Email', 'Feishu group bot', 'Retry policy']);
    fireEvent.click(
      within(guide).getByRole('tab', { name: 'Feishu group bot' }),
    );
    expect(within(guide).getByText(/FEISHU_WEBHOOK_SECRET/u)).toBeVisible();
    expect(within(guide).getAllByRole('button', { name: 'Copy' })).toHaveLength(
      2,
    );
  });

  it('marks a channel that needs attention, says what to fix in its dialog and turns off a test it cannot send', async () => {
    const calls: Call[] = [];
    await renderSettings(
      ['read', 'manage'],
      [
        channel({
          name: 'system-sms',
          type: 'sms',
          channelType: 'sms',
          issues: [
            { message: 'No source of phone numbers.', blocksTest: true },
          ],
        }),
        channel({ name: 'old', enabled: false }),
        channel({
          name: 'ok',
          last24h: { accepted: 1, failed: 2, pending: 0, unknown: 0 },
        }),
      ],
      calls,
    );
    expect(await rowOf('system-sms')).toHaveTextContent('Needs attention');
    // What to fix is in the channel's dialog, not in the table.
    expect(screen.queryByText('No source of phone numbers.')).toBeNull();
    expect(await rowOf('old')).toHaveTextContent('Disabled');
    fireEvent.change(screen.getByRole('textbox', { name: 'Search channels' }), {
      target: { value: 'SMS' },
    });
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'ok' })).toBeNull(),
    );
    expect(screen.getByRole('button', { name: 'system-sms' })).toBeVisible();

    // The failures of the last 24 hours lead the page; the tab has no count.
    expect(
      screen.getByText('2 deliveries failed in the last 24 hours.'),
    ).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Delivery log' })).toHaveTextContent(
      /^Delivery log$/u,
    );
    const menu = await openMenu('system-sms');
    expect(
      within(menu).getByRole('menuitem', { name: 'Test' }),
    ).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(within(menu).getByRole('menuitem', { name: 'View' }));
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText('No source of phone numbers.'),
    ).toBeVisible();
  });

  it('keeps a dismissed failure banner hidden on every tab and visit until a delivery fails again', async () => {
    localStorage.clear();
    const failing = (failed: number, lastFailedAt: string) =>
      channel({
        last24h: { accepted: 1, failed, pending: 0, unknown: 0, lastFailedAt },
      });
    const channels = [failing(1, '2026-12-01T08:00:00.000Z')];
    const answer = ({ path }: Call) =>
      path === 'notifications/deliveries'
        ? { data: [failed], meta: { total: 1 } }
        : undefined;
    const show = 'Show failed deliveries';
    await renderSettings(['read'], channels, [], { answer });
    expect(
      await screen.findByText('1 delivery failed in the last 24 hours.'),
    ).toBeVisible();

    // Following the banner dismisses it: not on the log, nor back on the channels.
    fireEvent.click(screen.getByRole('button', { name: show }));
    expect(await screen.findByText('Recipient was rejected')).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Failed' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.queryByRole('button', { name: show })).toBeNull();
    fireEvent.click(screen.getByRole('tab', { name: 'Channels' }));
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: 'Channels' })).toHaveAttribute(
        'aria-selected',
        'true',
      ),
    );
    expect(screen.queryByRole('button', { name: show })).toBeNull();

    // Nor on the next visit.
    cleanup();
    await renderSettings(['read'], channels, [], { answer });
    expect(await screen.findByRole('button', { name: 'mail' })).toBeVisible();
    expect(screen.queryByRole('button', { name: show })).toBeNull();

    // A newer failure brings it back with the count of the last 24 hours, and its close button dismisses it again.
    channels[0] = failing(3, '2026-12-01T09:00:00.000Z');
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(
      await screen.findByText('3 deliveries failed in the last 24 hours.'),
    ).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: show })).toBeNull(),
    );
    cleanup();
    await renderSettings(['read'], channels, [], { answer });
    expect(await screen.findByRole('button', { name: 'mail' })).toBeVisible();
    expect(screen.queryByRole('button', { name: show })).toBeNull();
  });

  it("says what else uses an email channel's sender and refuses to delete it while they do", async () => {
    const calls: Call[] = [];
    const config = {
      values: { enabled: true, host: 'smtp.example.com' },
      secrets: {},
      editable: true,
      deletable: true,
      readonlyFields: [],
      environment: {},
      source: 'store',
      pendingRestart: false,
      pendingRemoval: false,
      entry: 'mail',
      isDefault: true,
    };
    await renderSettings(
      ['read', 'configure'],
      [
        channel({
          type: 'email',
          typeLabel: 'Email',
          config: {
            ...config,
            usedBy: ['Password reset', 'User invitations'],
          },
        }),
        channel({
          name: 'spare',
          type: 'email',
          typeLabel: 'Email',
          config: { ...config, entry: 'spare', isDefault: false, usedBy: [] },
        }),
      ],
      calls,
      {
        configuration: () => ({
          revision: '1',
          storeEnabled: true,
          canConfigure: true,
          channelsWritable: true,
        }),
      },
    );
    fireEvent.click(
      within(await openMenu('mail')).getByRole('menuitem', { name: 'Edit' }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByText(
        'Also used by Password reset and User invitations.',
      ),
    ).toBeVisible();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    // Deleting it would leave them without a sender: the dialog names them and offers no delete.
    fireEvent.click(
      within(await openMenu('mail')).getByRole('menuitem', { name: 'Delete' }),
    );
    const refused = await screen.findByRole('alertdialog');
    expect(refused).toHaveTextContent(
      '"mail" is still used by Password reset and User invitations.',
    );
    expect(
      within(refused).getByRole('button', { name: 'Delete' }),
    ).toBeDisabled();
    fireEvent.click(within(refused).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());

    // Nothing else uses this one: no such line, and it can be deleted.
    fireEvent.click(
      within(await openMenu('spare')).getByRole('menuitem', { name: 'Edit' }),
    );
    expect(
      within(await screen.findByRole('dialog')).queryByText(/Also used by/u),
    ).toBeNull();
  });

  it('offers restoring config.yml values instead of deleting a channel config.yml defines', async () => {
    const calls: Call[] = [];
    const config = {
      values: { enabled: true, host: 'smtp.override.test' },
      secrets: {},
      editable: true,
      deletable: false,
      readonlyFields: ['from'],
      environment: { from: 'MAILERS_DEPLOY_FROM' },
      source: 'config',
      pendingRestart: false,
      pendingRemoval: false,
      entry: 'deploy',
      overridden: true,
    };
    await renderSettings(
      ['read', 'configure'],
      [channel({ name: 'deploy', type: 'email', config })],
      calls,
      {
        configuration: () => ({
          revision: '4',
          storeEnabled: true,
          canConfigure: true,
          channelsWritable: true,
        }),
        answer: (call) =>
          call.method === 'PATCH'
            ? { data: { takesEffect: 'now', shadowed: [] } }
            : undefined,
      },
    );
    const menu = await openMenu('deploy');
    expect(within(menu).queryByRole('menuitem', { name: 'Delete' })).toBeNull();
    fireEvent.click(
      within(menu).getByRole('menuitem', { name: 'Restore config.yml values' }),
    );
    const confirm = await screen.findByRole('alertdialog');
    fireEvent.click(
      within(confirm).getByRole('button', {
        name: 'Restore config.yml values',
      }),
    );
    await waitFor(() =>
      expect(calls).toContainEqual({
        method: 'PATCH',
        path: 'notifications/channels/deploy',
        json: { revision: '4', restore: true },
      }),
    );
  });

  it('links an issue to another page of the application, and names a type by its registered label', async () => {
    const issue = (path: string) => ({
      message: 'Sign-in is off. Turn it on under {{link}}.',
      blocksTest: false,
      link: { text: `Authentication ${path}`, path },
    });
    await renderSettings(
      ['read', 'configure'],
      [
        channel({
          name: 'staff-chat',
          type: 'contoso-chat',
          channelType: 'contoso-chat',
          typeLabel: 'Contoso Chat',
          issues: [
            issue('/settings/authentication'),
            issue('//evil.example/phish'),
          ],
        }),
      ],
      [],
    );
    expect(await screen.findByText('Contoso Chat')).toBeVisible();
    fireEvent.click(
      within(await openMenu('staff-chat')).getByRole('menuitem', {
        name: 'View',
      }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['/settings/authentication']);
    expect(dialog).toHaveTextContent(
      'Turn it on under Authentication //evil.example/phish.',
    );
  });

  it.each([
    {
      name: 'failed',
      status: 'failed',
      lastError: {
        message: 'Delivery failed',
        code: '19021',
        category: 'provider',
        summary: 'The signature check failed',
        action: 'Copy the signing secret again.',
      },
      shown: [
        '19021',
        'The signature check failed',
        'Copy the signing secret again.',
      ],
    },
    {
      name: 'failed without guidance',
      status: 'failed',
      lastError: { message: 'x', code: 'E1', category: 'recipient' },
      shown: ['E1', 'Recipient was rejected'],
    },
    {
      name: 'retrying',
      status: 'retrying',
      lastError: { message: 'x', category: 'rate_limit' },
      shown: [enUS.channels.testRetrying],
    },
    { name: 'pending', status: 'pending', shown: [enUS.channels.testPending] },
    { name: 'accepted', status: 'accepted', shown: ['n1'] },
  ])(
    'tells how a test went when it is $name, and opens its delivery',
    async ({ status, lastError, shown }) => {
      const calls: Call[] = [];
      await renderSettings(['read', 'manage'], [channel({})], calls, {
        answer: ({ path }) =>
          path === 'notifications/channels/mail/test'
            ? {
                data: {
                  notificationId: 'n1',
                  status: status === 'accepted' ? 'completed' : status,
                  delivery: { id: 'd1', status, lastError },
                },
              }
            : undefined,
      });
      fireEvent.click(
        within(await openMenu('mail')).getByRole('menuitem', { name: 'Test' }),
      );
      const dialog = await screen.findByRole('dialog');
      fireEvent.click(
        within(dialog).getByRole('button', { name: 'Send test' }),
      );
      const show = await within(dialog).findByRole('button', {
        name: 'View delivery details',
      });
      for (const text of shown) expect(dialog).toHaveTextContent(text);
      // Red only once it failed for certain, as in the delivery's details.
      if (lastError)
        expect(
          within(dialog)
            .getByRole('alert')
            .classList.contains('border-destructive/30'),
        ).toBe(status === 'failed');
      const sent = enUS.channels.testSent.split('{{')[0]!;
      if (status === 'accepted') expect(dialog).toHaveTextContent(sent);
      else expect(dialog).not.toHaveTextContent(sent);
      fireEvent.click(show);
      await waitFor(() =>
        expect(calls).toContainEqual({
          method: 'GET',
          path: 'notifications/deliveries/d1',
        }),
      );
    },
  );

  it('links an issue to the runtime setting that fixes it and focuses that setting', async () => {
    // jsdom lays nothing out, so it has no scrolling.
    Element.prototype.scrollIntoView = vi.fn();
    await renderSettings(
      ['read', 'configure'],
      [
        channel({
          name: 'webPush',
          type: 'web-push',
          channelType: 'web-push',
          issues: [
            {
              message:
                'The push contact still names example.com. Under {{link}}, set a mailto: address.',
              blocksTest: false,
              link: {
                text: 'Runtime settings › Browser push',
                tab: 'runtime',
                field: 'push.contact',
              },
            },
          ],
        }),
      ],
      [],
      {
        answer: (call) =>
          call.path === 'notifications/runtimeSettings'
            ? {
                data: {
                  configuration: {
                    revision: '1',
                    storeEnabled: true,
                    canConfigure: true,
                    channelsWritable: true,
                  },
                  groups: [
                    {
                      key: 'push',
                      title: 'Browser push',
                      settings: [
                        {
                          key: 'push.contact',
                          label: 'Contact',
                          input: 'text',
                          value: 'mailto:admin@example.com',
                          source: 'default',
                          editable: true,
                        },
                      ],
                    },
                  ],
                },
              }
            : undefined,
      },
    );
    fireEvent.click(
      within(await openMenu('webPush')).getByRole('menuitem', {
        name: 'View',
      }),
    );
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent(
      'The push contact still names example.com. Under Runtime settings › Browser push, set a mailto: address.',
    );
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: 'Runtime settings › Browser push',
      }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(
      screen.getByRole('tab', { name: 'Runtime settings' }),
    ).toHaveAttribute('aria-selected', 'true');
    await waitFor(() => expect(screen.getByLabelText('Contact')).toHaveFocus());
  });

  it('refreshes from an icon button ending the header actions, ignoring presses until every read settles', async () => {
    const calls: Call[] = [];
    const pending: ((response: Response) => void)[] = [];
    let channelReads = 0;
    await renderSettings(
      ['read', 'manage', 'configure'],
      [channel({})],
      calls,
      {
        configuration: () => ({
          revision: '1',
          storeEnabled: true,
          canConfigure: true,
          channelsWritable: true,
        }),
        answer: ({ method, path }) => {
          if (method !== 'GET' || path !== 'notifications/channels')
            return undefined;
          channelReads += 1;
          // Every read after the first waits until the test answers it.
          return channelReads === 1
            ? undefined
            : new Promise<Response>((resolve) => pending.push(resolve));
        },
      },
    );
    await rowOf('mail');
    const refresh = screen.getByRole('button', { name: 'Refresh' });
    // An icon only, named and tooltipped "Refresh", after the primary action.
    expect(refresh).toHaveTextContent('');
    const actions = [
      ...refresh.parentElement!.querySelectorAll(':scope > button'),
    ];
    expect(actions.map((button) => button.textContent)).toEqual([
      'Add channel',
      '',
    ]);
    await waitFor(() => expect(refresh).toHaveAttribute('aria-busy', 'false'));
    fireEvent.click(refresh);
    await waitFor(() => expect(pending).toHaveLength(1));
    expect(refresh).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(refresh);
    expect(channelReads).toBe(2);
    // A failed read ends the refresh and shows its error as before.
    pending[0]!(new Response(null, { status: 500 }));
    await waitFor(() => expect(refresh).toHaveAttribute('aria-busy', 'false'));
    expect(await screen.findByText(enUS.settings.errors.failed)).toBeVisible();
    fireEvent.click(refresh);
    await waitFor(() => expect(pending).toHaveLength(2));
    expect(refresh).toHaveAttribute('aria-busy', 'true');
  });

  it('hides the filters without a channel, and offers to clear them when none matches', async () => {
    const { unmount } = await renderSettings(['read'], [], []);
    expect(await screen.findByText(enUS.channels.emptyTitle)).toBeVisible();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByText(/in total/u)).toBeNull();
    unmount();
    await renderSettings(['read'], [channel({})], []);
    await rowOf('mail');
    const search = screen.getByRole('textbox');
    fireEvent.change(search, { target: { value: 'missing' } });
    expect(screen.getByText(enUS.channels.noMatches)).toBeVisible();
    expect(screen.queryByRole('table')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await rowOf('mail');
    await waitFor(() => expect(search).toHaveFocus());
  });

  it('keeps the reason of a failed first read during a retry, without a create button', async () => {
    const pending: ((response: Response) => void)[] = [];
    let reads = 0;
    await renderSettings(['read', 'manage', 'configure'], [channel({})], [], {
      configuration: () => ({
        revision: '1',
        storeEnabled: true,
        canConfigure: true,
        channelsWritable: true,
      }),
      answer: ({ method, path }) => {
        if (method !== 'GET' || path !== 'notifications/channels')
          return undefined;
        reads += 1;
        if (reads === 1) return new Response(null, { status: 503 });
        return reads === 2
          ? new Promise<Response>((resolve) => pending.push(resolve))
          : undefined;
      },
    });
    expect(await screen.findByText(enUS.settings.errors.failed)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Add channel' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(pending).toHaveLength(1));
    expect(screen.getByText(enUS.settings.errors.failed)).toBeVisible();
    pending[0]!(new Response(null, { status: 503 }));
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Retry' })).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await rowOf('mail');
    expect(screen.getByRole('button', { name: 'Add channel' })).toBeVisible();
  });

  it('keeps Refresh busy until the delivery log opened after another tab arrives', async () => {
    const pending: ((response: Response) => void)[] = [];
    let deliveryReads = 0;
    await renderSettings(['read', 'manage'], [channel({})], [], {
      answer: ({ method, path }) => {
        if (method === 'GET' && path === 'notifications/runtimeSettings')
          return new Response(null, { status: 404 });
        if (method !== 'GET' || path !== 'notifications/deliveries')
          return undefined;
        deliveryReads += 1;
        return new Promise<Response>((resolve) => pending.push(resolve));
      },
    });
    await rowOf('mail');
    fireEvent.click(screen.getByRole('tab', { name: 'Runtime settings' }));
    const refresh = screen.getByRole('button', { name: 'Refresh' });
    await waitFor(() => expect(refresh).toHaveAttribute('aria-busy', 'false'));
    // The runtime settings unmount after the log mounts; that must not clear the log's loading.
    fireEvent.click(screen.getByRole('tab', { name: 'Delivery log' }));
    await waitFor(() => expect(deliveryReads).toBe(1));
    await waitFor(() => expect(refresh).toHaveAttribute('aria-busy', 'true'));
    fireEvent.click(refresh);
    expect(deliveryReads).toBe(1);
    pending[0]!(new Response(null, { status: 500 }));
    await waitFor(() => expect(refresh).toHaveAttribute('aria-busy', 'false'));
    fireEvent.click(refresh);
    await waitFor(() => expect(deliveryReads).toBe(2));
  });

  it('opens the guide to adding a notification template from the header of its tab', async () => {
    await renderSettings(['read'], [channel({})], []);
    expect(
      screen.queryByRole('button', { name: 'Add notification template' }),
    ).toBeNull();
    fireEvent.click(
      await screen.findByRole('tab', { name: 'Notification templates' }),
    );
    fireEvent.click(
      await screen.findByRole('button', { name: 'Add notification template' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Add a notification template',
    });
    expect(dialog).toHaveTextContent(
      'Notification templates are added in code',
    );
  });

  it.each([
    [
      'en-US',
      'Copy',
      'Add a notification template to this NocoBase application.',
    ],
    ['zh-CN', '复制', '请在这个 NocoBase 应用中添加一个通知模板。'],
    [
      'ja-JP',
      'コピー',
      'この NocoBase アプリケーションに通知テンプレートを追加してください。',
    ],
  ])(
    'copies the prompt for a development agent in %s, with the code named as it is',
    async (locale, copyLabel, opening) => {
      const writeText = vi.fn(async (_text: string) => {});
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText },
      });
      await renderWithApp(<TemplateGuide onClose={() => {}} />, {
        namespace: NS,
        locale,
        namespaces: {
          [NS]: {
            'en-US': () => Promise.resolve(enUS),
            'zh-CN': () => Promise.resolve(zhCN),
            'ja-JP': () => Promise.resolve(jaJP),
          },
        },
      });
      fireEvent.click(await screen.findByRole('button', { name: copyLabel }));
      await waitFor(() => expect(writeText).toHaveBeenCalledOnce());
      const copied = writeText.mock.calls[0]![0];
      expect(copied.startsWith(opening)).toBe(true);
      for (const name of [
        'nocobase-app-plugin-notification',
        'references/template-directory.md',
        '@nocobase/notification',
        'notificationServiceToken',
        'templates.register()',
        "{ 'in-app': 'on', email: 'off' }",
        "title: 'Order {{number}}'",
        "send({ to: { users: userIds }, template: '<plugin>.<event>', data, idempotencyKey })",
        "deliveryMode: 'direct-only'",
        'sendDirect()',
      ])
        expect(copied).toContain(name);
      // Every placeholder of the prompt is filled in; the one left belongs to the example template.
      expect(copied.match(/\{\{\w+\}\}/gu)).toEqual(['{{number}}']);
      expect(copied).not.toMatch(
        /notify\(|app-plugin-notification\/server|[·・･]/u,
      );
    },
  );

  describe('the mail server sign-in and refused values', () => {
    const fields = [
      { key: 'host', label: 'SMTP host', input: 'text', required: true },
      { key: 'auth.user', label: 'Username', input: 'text' },
      { key: 'auth.pass', label: 'Password', input: 'secret' },
      { key: 'from', label: 'Sender', input: 'text', required: true },
    ];
    const configuration = () => ({
      revision: '1',
      storeEnabled: true,
      canConfigure: true,
      channelsWritable: true,
    });
    const refusal = (paths: readonly object[]) =>
      new Response(
        JSON.stringify({
          error: {
            code: 400,
            status: 'INVALID_ARGUMENT',
            reason: 'CONFIG_INVALID',
            message: 'The changed configuration does not pass its validation.',
            metadata: { paths },
          },
        }),
        { status: 400, headers: { 'content-type': 'application/json' } },
      );
    const fill = async (values: Readonly<Record<string, string>>) => {
      fireEvent.click(
        await screen.findByRole('button', { name: 'Add channel' }),
      );
      const add = await screen.findByRole('dialog', { name: 'Add channel' });
      fireEvent.change(within(add).getByLabelText(/Channel name/u), {
        target: { value: 'ops' },
      });
      for (const [label, value] of Object.entries(values))
        fireEvent.change(within(add).getByLabelText(new RegExp(label, 'u')), {
          target: { value },
        });
      fireEvent.click(within(add).getByRole('button', { name: 'Save' }));
      return add;
    };

    it('asks for the password with a user name, and sends nothing', async () => {
      const calls: Call[] = [];
      await renderSettings(['read', 'manage', 'configure'], [], calls, {
        configuration,
        fields,
      });
      const add = await fill({
        'SMTP host': '127.0.0.1',
        Username: 'PiEgg',
        Sender: 'ops@ops.test',
      });
      expect(
        await within(add).findByText(
          'Enter the password too when you enter a user name.',
        ),
      ).toBeInTheDocument();
      expect(within(add).getByLabelText(/Password/u)).toHaveAttribute(
        'aria-invalid',
        'true',
      );
      expect(calls.filter((call) => call.method === 'POST')).toEqual([]);
    });

    it('shows a refused value under its field, and a reason no field holds in the alert', async () => {
      const calls: Call[] = [];
      await renderSettings(['read', 'manage', 'configure'], [], calls, {
        configuration,
        fields,
        answer: (call) =>
          call.method === 'POST' && call.path === 'notifications/channels'
            ? refusal([
                {
                  path: 'mailers.ops.auth',
                  reason: 'invalid',
                  message: 'SMTP authentication is invalid.',
                },
                {
                  path: 'mailers.default',
                  reason: 'invalid',
                  message: 'Referenced mailer is missing or disabled.',
                },
              ])
            : undefined,
      });
      const add = await fill({
        'SMTP host': '127.0.0.1',
        Username: 'PiEgg',
        Password: 'secret',
        Sender: 'ops@ops.test',
      });
      // `auth` names both sign-in fields.
      expect(
        await within(add).findAllByText('SMTP authentication is invalid.'),
      ).toHaveLength(2);
      // The dialog's alert, beside the field errors, says why rather than only that saving failed.
      const alert = within(add)
        .getAllByRole('alert')
        .find((item) => item.tagName === 'P')!;
      expect(alert).toHaveTextContent(
        'mailers.default: Referenced mailer is missing or disabled.',
      );
    });
  });

  it.each(['tab=templates&templateId', 'tab=kinds&kindId'])(
    'opens, closes and switches the notification template a link with ?%s names',
    async (link) => {
      const kind = (id: string, name: string) => ({
        id,
        name,
        contributor: '@example/tasks',
        category: 'Tasks',
        categoryKey: 'tasks',
        trigger: `${name} trigger`,
        recipients: 'Assignee',
        businessRule: 'Always',
        locales: ['en-US'],
        localeMode: 'separate',
        languagePolicy: 'One language',
        variables: [],
        channels: [],
      });
      const kinds = [kind('task.new', 'New task'), kind('task.done', 'Done')];
      let url = '';
      function Url() {
        const { search } = useLocation();
        useEffect(() => {
          url = search;
        }, [search]);
        return null;
      }
      await render(
        <>
          <NotificationSettingsPage />
          <Url />
        </>,
        ({ path }) => {
          if (path === 'authorization/permissions')
            return permissions(['read', 'manage']);
          if (path === 'notifications/channels')
            return {
              data: [],
              meta: {
                delivery: {
                  retry: {
                    maxAttempts: 1,
                    intervalMs: 5000,
                    configured: false,
                  },
                },
              },
            };
          if (path === 'notifications/templates') return { data: kinds };
          const found = kinds.find(({ id }) => path.endsWith(id));
          return found ? { data: found } : new Response(null, { status: 404 });
        },
        [],
        `/?${link}=task.new`,
      );
      const close = async () => {
        fireEvent.click(
          within(await screen.findByRole('dialog')).getByRole('button', {
            name: 'Close',
          }),
        );
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(url).not.toMatch(/kindId|templateId/);
      };
      expect(
        await screen.findByRole('dialog', { name: 'New task' }),
      ).toBeVisible();
      await close();
      fireEvent.click(screen.getByRole('button', { name: 'Done' }));
      expect(await screen.findByRole('dialog', { name: 'Done' })).toBeVisible();
      expect(url).toContain('kindId=task.done');
      await close();
      fireEvent.click(screen.getByRole('tab', { name: 'Runtime settings' }));
      await waitFor(() => expect(url).toBe('?tab=runtime'));
    },
  );

  it('opens the dialog adding a channel at the type a link names, and leaves the link once it closes', async () => {
    const calls: Call[] = [];
    await renderSettings(['read', 'manage', 'configure'], [], calls, {
      configuration: () => ({
        revision: '1',
        storeEnabled: true,
        canConfigure: true,
        channelsWritable: true,
      }),
      emailAddable: true,
      route: '/?add=email',
    });
    const add = await screen.findByRole('dialog', { name: 'Add channel' });
    // SMTP is listed first; the link asks for Email.
    expect(
      within(add).getByRole('combobox', { name: 'Type' }),
    ).toHaveTextContent(/^Email(?!, )/u);
    fireEvent.click(within(add).getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Add channel' })).toBeNull(),
    );
  });

  it('adds a channel and saves only the changed fields of another, loading the latest ones on a conflict', async () => {
    const calls: Call[] = [];
    let revision = '3';
    const configuration = () => ({
      revision,
      storeEnabled: true,
      canConfigure: true,
      channelsWritable: true,
    });
    const answers: Call[] = [];
    await renderSettings(
      ['read', 'manage', 'configure'],
      [
        channel({
          config: {
            values: { host: 'smtp.example.com', from: 'ops@example.com' },
            secrets: { 'auth.pass': true },
            editable: true,
            deletable: true,
            readonlyFields: [],
            environment: {},
            source: 'store',
            pendingRestart: false,
            pendingRemoval: false,
          },
        }),
      ],
      calls,
      {
        configuration,
        answer: (call) => {
          if (
            call.method === 'POST' &&
            call.path === 'notifications/channels'
          ) {
            answers.push(call);
            return { data: { takesEffect: 'restart', shadowed: [] } };
          }
          if (call.method === 'PATCH') {
            answers.push(call);
            if (answers.length === 2) {
              revision = '5';
              return new Response(
                JSON.stringify({
                  error: {
                    code: 409,
                    status: 'ABORTED',
                    reason: 'CONFIG_REVISION_CONFLICT',
                    message: 'The configuration store revision changed.',
                    localizedMessage: {
                      locale: 'en-US',
                      message: 'The settings changed since you opened them.',
                    },
                  },
                }),
                {
                  status: 409,
                  headers: { 'content-type': 'application/json' },
                },
              );
            }
            return { data: { takesEffect: 'restart', shadowed: [] } };
          }
          return undefined;
        },
      },
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Add channel' }));
    const add = await screen.findByRole('dialog', { name: 'Add channel' });
    fireEvent.change(within(add).getByLabelText(/Channel name/u), {
      target: { value: 'ops' },
    });
    fireEvent.click(within(add).getByRole('button', { name: 'Save' }));
    // Nothing is sent while a required field is empty.
    expect(await within(add).findAllByText('Required.')).toHaveLength(2);
    fireEvent.change(within(add).getByLabelText(/SMTP host/u), {
      target: { value: 'smtp.ops.test' },
    });
    fireEvent.change(within(add).getByLabelText(/Password/u), {
      target: { value: 'private' },
    });
    fireEvent.change(within(add).getByLabelText(/Sender/u), {
      target: { value: 'ops@ops.test' },
    });
    fireEvent.click(within(add).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Add channel' })).toBeNull(),
    );
    expect(answers[0].json).toEqual({
      name: 'ops',
      type: 'smtp',
      values: {
        host: 'smtp.ops.test',
        'auth.pass': 'private',
        from: 'ops@ops.test',
      },
    });

    // Saving without a change closes the dialog without a request.
    fireEvent.click(
      within(await openMenu('mail')).getByRole('menuitem', { name: 'Edit' }),
    );
    fireEvent.click(
      within(
        await screen.findByRole('dialog', { name: 'Edit channel' }),
      ).getByRole('button', { name: 'Save' }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Edit channel' })).toBeNull(),
    );
    expect(answers).toHaveLength(1);

    fireEvent.click(
      within(await openMenu('mail')).getByRole('menuitem', { name: 'Edit' }),
    );
    const edit = await screen.findByRole('dialog', { name: 'Edit channel' });
    // A saved secret is never shown; left empty it is kept.
    expect(within(edit).getByLabelText(/Password/u)).toHaveAttribute(
      'placeholder',
      'Unchanged',
    );
    const host = within(edit).getByLabelText(/SMTP host/u);
    fireEvent.change(host, { target: { value: 'smtp.new.test' } });
    fireEvent.click(within(edit).getByRole('button', { name: 'Save' }));
    expect(await within(edit).findByText('Required.')).toBeVisible();
    expect(within(edit).getByLabelText(/Password/u)).not.toHaveAttribute(
      'placeholder',
      'Unchanged',
    );
    expect(answers).toHaveLength(1);
    fireEvent.change(host, { target: { value: 'smtp.example.com' } });
    fireEvent.change(within(edit).getByLabelText(/Sender/u), {
      target: { value: 'team@example.com' },
    });
    const loads = () =>
      calls.filter((call) => call.path === 'notifications/channels').length;
    const before = loads();
    fireEvent.click(within(edit).getByRole('button', { name: 'Save' }));
    expect(
      await within(edit).findByText(
        'The settings changed since you opened them.',
      ),
    ).toBeVisible();
    expect(answers[1].json).toEqual({
      revision: '3',
      values: { from: 'team@example.com' },
    });
    // The channels are loaded again, and saving goes over the latest revision with the change kept.
    await waitFor(() => expect(loads()).toBe(before + 1));
    expect(within(edit).getByLabelText(/Sender/u)).toHaveValue(
      'team@example.com',
    );
    fireEvent.click(within(edit).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(answers).toHaveLength(3));
    expect(answers[2].json).toEqual({
      revision: '5',
      values: { from: 'team@example.com' },
    });
  });

  it('shows a channel and the runtime settings read only, saying where each value comes from', async () => {
    const calls: Call[] = [];
    await renderSettings(
      ['read'],
      [
        channel({
          issues: [{ message: 'No sender is verified.', blocksTest: false }],
          config: {
            values: { host: 'smtp.example.com', from: 'ops@example.com' },
            secrets: { 'auth.pass': true },
            editable: false,
            deletable: false,
            readonlyFields: [],
            environment: { 'auth.pass': 'SMTP_PASSWORD' },
            source: 'config',
            pendingRestart: false,
            pendingRemoval: false,
          },
        }),
      ],
      calls,
      {
        configuration: () => ({
          revision: '1',
          storeEnabled: false,
          canConfigure: false,
          channelsWritable: false,
        }),
        answer: (call) =>
          call.path === 'notifications/runtimeSettings'
            ? {
                data: {
                  configuration: {
                    revision: '1',
                    storeEnabled: false,
                    canConfigure: false,
                    channelsWritable: false,
                  },
                  groups: [
                    {
                      key: 'delivery',
                      title: 'Delivery',
                      settings: [
                        {
                          key: 'notification.retry.maxAttempts',
                          label: 'Attempts per delivery',
                          input: 'number',
                          value: 3,
                          source: 'default',
                          editable: false,
                        },
                        {
                          key: 'notification.retry.intervalMs',
                          label: 'Time between attempts',
                          input: 'number',
                          scale: 1000,
                          value: 10000,
                          source: 'config',
                          editable: false,
                        },
                      ],
                    },
                  ],
                },
              }
            : undefined,
      },
    );
    fireEvent.click(
      within(await openMenu('mail')).getByRole('menuitem', { name: 'View' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Channel details',
    });
    // Focus goes to Close in the footer, so the form does not scroll its problems and read-only note out of view.
    const close = dialog.querySelector<HTMLElement>(
      '[data-slot="dialog-footer"] button:last-child',
    )!;
    expect(close).toHaveTextContent('Close');
    await waitFor(() => expect(close).toHaveFocus());
    expect(within(dialog).getByText('No sender is verified.')).toBeVisible();
    expect(
      within(dialog).getByText(
        'You can view this channel but not change it. This channel is defined in config.yml.',
      ),
    ).toBeVisible();
    expect(
      within(dialog).getByText('Set by the environment variable SMTP_PASSWORD'),
    ).toBeVisible();
    // A saved secret reads Set: there is nothing to keep unchanged here.
    expect(within(dialog).getByLabelText(/Password/u)).toHaveAttribute(
      'placeholder',
      'Set',
    );
    // Nothing can be filled in, so no field is marked required.
    expect(within(dialog).getByText('SMTP host').textContent).toBe('SMTP host');
    expect(within(dialog).queryByText('*')).toBeNull();
    fireEvent.click(close);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    fireEvent.click(screen.getByRole('tab', { name: 'Runtime settings' }));
    expect(
      await screen.findByLabelText('Attempts per delivery'),
    ).toBeDisabled();
    expect(screen.getByText('Default value')).toBeVisible();
    expect(screen.getByText('Set in config.yml')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
  });

  it('saves only the changed runtime settings from a bar that shows once something changed', async () => {
    const calls: Call[] = [];
    let saved: unknown;
    let rejected = false;
    const rendered = await render(
      <NotificationSettingsPage />,
      (call) => {
        if (call.path === 'authorization/permissions')
          return permissions(['read', 'configure']);
        if (call.path === 'notifications/channels')
          return {
            data: [],
            meta: {
              delivery: {
                retry: { maxAttempts: 1, intervalMs: 5000, configured: false },
              },
            },
          };
        if (call.path === 'notifications/templates') return { data: [] };
        if (call.path === 'notifications/runtimeSettings') {
          if (call.method === 'PATCH') {
            if (!rejected) {
              rejected = true;
              return new Response(null, { status: 500 });
            }
            saved = call.json;
            return { data: { takesEffect: 'restart', shadowed: [] } };
          }
          return {
            data: {
              configuration: {
                revision: '2',
                storeEnabled: true,
                canConfigure: true,
                channelsWritable: true,
              },
              groups: [
                {
                  key: 'delivery',
                  title: 'Delivery',
                  settings: [
                    {
                      key: 'notification.logs.retentionDays',
                      label: 'Retention',
                      input: 'number',
                      min: 0,
                      unit: 'days',
                      value: 1,
                      source: 'default',
                      editable: true,
                    },
                    {
                      key: 'notification.retry.maxAttempts',
                      label: 'Attempts per delivery',
                      input: 'number',
                      min: 1,
                      max: 20,
                      unit: 'attempts',
                      value: 1,
                      source: 'default',
                      editable: true,
                    },
                    {
                      key: 'notification.retry.intervalMs',
                      label: 'Time between attempts',
                      input: 'number',
                      min: 0,
                      max: 86400,
                      scale: 1000,
                      unit: 'seconds',
                      value: 5000,
                      source: 'default',
                      editable: true,
                    },
                    {
                      key: 'notification.jobs',
                      label: 'Job queue',
                      input: 'readonly',
                      value: null,
                      source: 'default',
                      editable: false,
                    },
                  ],
                },
                {
                  key: 'push',
                  title: 'Browser push',
                  settings: [
                    {
                      key: 'push.privateKey',
                      label: 'VAPID private key',
                      input: 'secret',
                      value: true,
                      source: 'store',
                      editable: true,
                    },
                    {
                      key: 'push.contact',
                      label: 'Contact',
                      input: 'text',
                      value: 'mailto:ops@example.org',
                      source: 'environment',
                      variable: 'WEB_PUSH_CONTACT',
                      editable: false,
                    },
                  ],
                },
              ],
            },
          };
        }
        return new Response(null, { status: 404 });
      },
      calls,
    );
    fireEvent.click(
      await screen.findByRole('tab', { name: 'Runtime settings' }),
    );
    const attempts = await screen.findByLabelText('Attempts per delivery');
    expect(screen.getByLabelText('Time between attempts')).toHaveValue('5');
    expect(screen.getByLabelText('Retention').parentElement).toHaveTextContent(
      /day$/u,
    );
    // The unit agrees with the number typed before it.
    expect(attempts.parentElement).toHaveTextContent(/attempt$/u);
    expect(screen.getByLabelText('Contact')).toBeDisabled();
    expect(
      screen.getByText('Set by the environment variable WEB_PUSH_CONTACT'),
    ).toBeVisible();
    // The deployment chooses the job queue: it reads Default until one is named, with nothing to pick.
    const jobs = screen.getByText('Job queue').closest('div')!;
    expect(jobs.querySelector('dd')).toHaveTextContent(/^Default$/u);
    expect(within(jobs).queryByRole('combobox')).toBeNull();
    expect(screen.queryByText('Unsaved changes')).toBeNull();
    // Blanks in a secret keep the saved one: saving sends nothing.
    fireEvent.change(screen.getByLabelText('VAPID private key'), {
      target: { value: '   ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(screen.queryByText('Unsaved changes')).toBeNull(),
    );
    expect(saved).toBeUndefined();
    fireEvent.change(attempts, { target: { value: '30' } });
    expect(attempts.parentElement).toHaveTextContent(/attempts$/u);
    expect(screen.getByText('Unsaved changes')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(
      await screen.findByText('Enter a value from 1 to 20.'),
    ).toBeVisible();
    // A negative number is out of range; a fraction is not a whole number.
    fireEvent.change(attempts, { target: { value: '-1' } });
    expect(screen.getByText('Enter a value from 1 to 20.')).toBeVisible();
    fireEvent.change(attempts, { target: { value: '1.5' } });
    expect(screen.getByText('Enter a whole number.')).toBeVisible();
    expect(saved).toBeUndefined();
    fireEvent.change(attempts, { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('Time between attempts'), {
      target: { value: '30' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(rendered.toasts().map((toast) => toast.title)).toContain(
        enUS.settings.runtime.saveFailed,
      ),
    );
    expect(attempts).toHaveValue('3');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(saved).toEqual({
        revision: '2',
        values: {
          'notification.retry.maxAttempts': 3,
          'notification.retry.intervalMs': 30_000,
        },
      }),
    );
  });
});
