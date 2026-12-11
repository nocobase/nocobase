import { apiClientToken } from '@nocobase/app-client';
import {
  AuthorizationClient,
  authorizationClientToken,
} from '@nocobase/app-plugin-authorization/client';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';

import enUS from '../../client/locales/en-US.js';
import { NotificationPreferencesPage } from '../../client/preferences/notification-preferences-page.js';
import { createNotificationRoutes } from '../../client/routes.js';
import { TemplateEditor } from '../../client/components/template-editor.js';
import { DeliveriesTab } from '../../client/settings/deliveries-tab.js';
import { NotificationSettingsPage } from '../../client/settings/notification-settings-page.js';
import type { NotificationPreferencesView } from '../../shared/preferences.js';

const NS = '@nocobase/app-plugin-notification';

interface Call {
  readonly method: string;
  readonly path: string;
  readonly json?: unknown;
}

function render(
  element: ReactElement,
  answer: (call: Call) => unknown,
  calls: Call[],
) {
  return renderWithApp(element, {
    namespace: NS,
    namespaces: { [NS]: { 'en-US': () => Promise.resolve(enUS) } },
    fetch: answerApi(({ method, path, json }) => {
      calls.push({ method, path, ...(json === undefined ? {} : { json }) });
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
      name: 'Approval requested · Email',
    });
    const other = screen.getByRole('switch', {
      name: 'Approval result · Email',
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
    lastError: { message: 'Mailbox unavailable' },
    createdAt: '2026-11-20T08:00:00.000Z',
    updatedAt: '2026-11-20T08:05:00.000Z',
  },
  kind: 'approval.requested',
  sourceType: '@example/approvals',
};

function renderDeliveries(actions: readonly string[], calls: Call[]) {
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
              { resource: { type: 'settings', id: 'notification' }, actions },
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
      if (path === 'notifications/kinds') return { data: [] };
      if (path === 'notifications/deliveries')
        return { data: [failed], meta: { statusCounts: { failed: 1 } } };
      if (path === 'notifications/deliveries/d1')
        return { data: { ...failed, attempts: [], retryAudits: [] } };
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
      await within(drawer).findByText('Mailbox unavailable'),
    ).toBeVisible();
    await waitFor(() =>
      expect(
        calls.some((call) => call.path === 'authorization/permissions'),
      ).toBe(true),
    );
    expect(within(drawer).queryByRole('button', { name: 'Retry' })).toBeNull();
  });
});

describe('notification routes', () => {
  it('registers the settings page behind the notification read grant and the personal page for every account', () => {
    const [settings, personal] = createNotificationRoutes();
    expect(settings).toMatchObject({
      parent: 'systemSettings',
      routes: [
        {
          parent: 'messages',
          name: 'notificationSettings',
          path: '/notifications',
          authz: {
            resource: { type: 'settings', id: 'notification' },
            action: 'read',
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

describe('notification settings page', () => {
  it('lists the channels and hides the test send from a viewer', async () => {
    const calls: Call[] = [];
    await render(
      <NotificationSettingsPage />,
      ({ path }) => {
        if (path === 'authorization/permissions')
          return {
            data: {
              unrestricted: false,
              permissions: [
                {
                  resource: { type: 'settings', id: 'notification' },
                  actions: ['read'],
                },
              ],
            },
          };
        if (path === 'notifications/channels')
          return {
            data: [
              {
                name: 'mail',
                type: 'smtp',
                channelType: 'email',
                enabled: true,
                summary: [{ label: 'Host', value: 'smtp.example.com' }],
                testable: true,
                reachesUsers: true,
                last24h: { accepted: 4, failed: 0, pending: 0, unknown: 0 },
              },
            ],
            meta: {
              total: 1,
              delivery: {
                retry: { maxAttempts: 3, intervalMs: 60000, configured: true },
              },
            },
          };
        return new Response(null, { status: 404 });
      },
      calls,
    );
    expect(await screen.findByText('smtp.example.com')).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Channels' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await waitFor(() =>
      expect(
        calls.some((call) => call.path === 'authorization/permissions'),
      ).toBe(true),
    );
    expect(screen.queryByRole('button', { name: 'Test' })).toBeNull();
    fireEvent.click(
      screen.getByRole('button', { name: 'Add or change a channel' }),
    );
    const guide = await screen.findByRole('dialog');
    fireEvent.click(within(guide).getByRole('tab', { name: 'Feishu group' }));
    expect(within(guide).getByText(/webhookUrl/u)).toBeVisible();
    expect(
      within(guide).getByRole('button', { name: 'Copy prompt' }),
    ).toBeVisible();
  });
});

describe('application template settings', () => {
  it('saves independent parts for the chosen language and clears a stored override', async () => {
    const calls: Call[] = [];
    await render(
      <TemplateEditor
        id='approvalFlows.todo'
        locale='en-US'
        edition={{
          revision: 2,
          defaults: { title: 'Task', body: 'Review' },
          overrides: { title: 'Old' },
        }}
        reload={() => {}}
      />,
      ({ path }) =>
        path === 'authorization/permissions'
          ? { data: { unrestricted: true, permissions: [] } }
          : { data: true },
      calls,
    );
    fireEvent.change(await screen.findByRole('textbox', { name: 'Title' }), {
      target: { value: '' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Body' }), {
      target: { value: 'Please review' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(calls).toContainEqual({
        method: 'PUT',
        path: 'notifications/kinds/approvalFlows.todo/template',
        json: {
          locale: 'en-US',
          revision: 2,
          overrides: { body: 'Please review' },
        },
      }),
    );
  });
});
