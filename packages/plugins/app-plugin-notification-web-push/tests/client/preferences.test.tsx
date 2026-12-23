import { afterEach, expect, it, vi } from 'vitest';
import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
  cleanup,
} from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import { ApiClientError } from '@nocobase/app-client';
import webPushEn from '../../client/locales/en-US.js';
import {
  PushMethodStatus,
  PushPreferences,
} from '../../client/components/preferences.js';
import { deviceKey, rememberDevice } from '../../client/browser.js';

const CHROME_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const mocks = vi.hoisted(() => ({ request: vi.fn(), toast: vi.fn() }));
vi.mock('@nocobase/app-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@nocobase/app-client')>()),
  useApiClient: () => ({ request: mocks.request }),
  useToaster: () => ({ show: mocks.toast }),
}));
vi.mock('@nocobase/app-plugin-authentication/client', () => ({
  useAuthentication: () => ({ session: { user: { id: 'alice' } } }),
}));
vi.mock('@nocobase/app-plugin-i18n/client', () => ({
  useAppLocale: () => ({ locale: 'en-US' }),
}));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  mocks.request.mockReset();
  mocks.toast.mockClear();
});

interface Setup {
  readonly rows?: object[];
  readonly faults?: { key: boolean };
  readonly publicKey?: string | null;
  readonly permission?: NotificationPermission;
  readonly granted?: boolean;
  /** Renders the status tile instead of the devices section. */
  readonly status?: boolean;
}

/** A browser that can subscribe: `granted` answers the permission prompt with `granted`, else `denied`. */
async function show({
  rows = [],
  faults = { key: false },
  publicKey = 'AQAB',
  permission = 'default',
  granted = false,
  status = false,
}: Setup = {}) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
  vi.stubGlobal('isSecureContext', true);
  vi.stubGlobal('PushManager', class {});
  const notification = {
    permission,
    requestPermission: vi.fn(async () => {
      notification.permission = granted ? 'granted' : 'denied';
      return notification.permission;
    }),
  };
  vi.stubGlobal('Notification', notification);
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(CHROME_MAC);
  const subscription = {
    // The browser's subscription was made for the server's current key, `AQAB`.
    options: { applicationServerKey: new Uint8Array([1, 0, 1]).buffer },
    toJSON: () => ({ endpoint: 'https://push.test/1' }),
  };
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: {
      addEventListener: vi.fn(),
      ready: Promise.resolve(),
      register: vi.fn(async () => ({
        pushManager: { getSubscription: async () => subscription },
      })),
    },
  });
  mocks.request.mockImplementation(async ({ path, method }) => {
    if (path === 'webPush/key' && faults.key)
      throw new Error('Connection failed.');
    if (method === 'POST' && path === 'webPush/subscriptions')
      return { data: { id: 'device2' } };
    return { data: path === 'webPush/key' ? { publicKey } : rows };
  });
  const runtime = await createTestI18nRuntime({
    application: { namespace: 'application', resources: { 'en-US': {} } },
    locale: 'en-US',
    namespaces: { '@nocobase/app-plugin-notification-web-push': webPushEn },
  });
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <TestI18nProvider runtime={runtime} namespace='application'>
        <MemoryRouter>
          {status ? <PushMethodStatus /> : <PushPreferences />}
        </MemoryRouter>
      </TestI18nProvider>
    </QueryClientProvider>,
  );
  return notification;
}

const device = (id: string, name: string, enabled = true) => ({
  id,
  name,
  enabled,
  createdAt: '2026-12-01T00:00:00.000Z',
});

it('subscribes this browser from the inline form on Enter and clears the name', async () => {
  const notification = await show({ granted: true });
  const name = await screen.findByRole('textbox', { name: 'Device name' });
  expect(name).toHaveAttribute('placeholder', 'Chrome · macOS');
  expect(notification.requestPermission).not.toHaveBeenCalled();
  fireEvent.change(name, { target: { value: 'Work laptop' } });
  fireEvent.submit(name.closest('form')!);
  await waitFor(() =>
    expect(mocks.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        path: 'webPush/subscriptions',
        json: expect.objectContaining({ name: 'Work laptop' }),
      }),
    ),
  );
  await waitFor(() => expect(name).toHaveValue(''));
  expect(mocks.toast).toHaveBeenCalledWith({
    type: 'success',
    title: webPushEn['push.subscribed'],
  });
});

it('turns push on as a new device when the one this browser remembers was removed elsewhere', async () => {
  localStorage.setItem(deviceKey('/', 'alice'), 'removed');
  await show({ granted: true });
  fireEvent.submit(
    (await screen.findByRole('textbox', { name: 'Device name' })).closest(
      'form',
    )!,
  );
  await waitFor(() =>
    expect(mocks.request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST' }),
    ),
  );
  const save = mocks.request.mock.calls.find(
    ([call]) => (call as { method?: string }).method === 'POST',
  )![0] as { json: object };
  expect(save.json).not.toHaveProperty('replaces');
});

it('follows the device the worker kept while the settings are open', async () => {
  localStorage.setItem(deviceKey('/', 'alice'), 'merged-away');
  await show({ rows: [device('kept', 'Work laptop')] });
  await screen.findByText('Work laptop');
  expect(screen.queryByText(webPushEn['push.current'])).toBeNull();
  // The worker renewed the subscription and the server kept another of the person's devices.
  rememberDevice('/', 'alice', 'kept');
  expect(
    await screen.findByText(webPushEn['push.current']),
  ).toBeInTheDocument();
});

it('names an unnamed device after the browser and system, not navigator.platform', async () => {
  await show({ granted: true });
  fireEvent.submit(
    (await screen.findByRole('textbox', { name: 'Device name' })).closest(
      'form',
    )!,
  );
  await waitFor(() =>
    expect(mocks.request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        json: expect.objectContaining({ name: 'Chrome · macOS' }),
      }),
    ),
  );
});

it('replaces the form with an alert and a re-check when notifications are blocked', async () => {
  const notification = await show({
    rows: [device('device1', 'Safari · iPhone')],
  });
  fireEvent.submit(
    (await screen.findByRole('textbox', { name: 'Device name' })).closest(
      'form',
    )!,
  );
  expect(
    await screen.findByText(webPushEn['push.blocked.denied.title']),
  ).toBeVisible();
  expect(screen.queryByRole('textbox', { name: 'Device name' })).toBeNull();
  expect(screen.getByText('Safari · iPhone')).toBeVisible();
  expect(mocks.request).not.toHaveBeenCalledWith(
    expect.objectContaining({ method: 'POST' }),
  );
  notification.permission = 'default';
  fireEvent.click(screen.getByRole('button', { name: 'Check again' }));
  expect(
    await screen.findByRole('textbox', { name: 'Device name' }),
  ).toBeVisible();
});

it('explains a server without push instead of offering to subscribe', async () => {
  await show({ publicKey: null });
  expect(
    await screen.findByText(webPushEn['push.blocked.unconfigured.title']),
  ).toBeVisible();
  expect(screen.queryByRole('textbox', { name: 'Device name' })).toBeNull();
});

it('saves one device without locking the others', async () => {
  localStorage.setItem(deviceKey('/', 'alice'), 'device1');
  await show({
    rows: [device('device1', 'My laptop'), device('device2', 'My phone')],
  });
  expect(await screen.findByText('This device')).toBeVisible();
  expect(screen.queryByRole('textbox', { name: 'Device name' })).toBeNull();
  const answer = Promise.withResolvers<unknown>();
  mocks.request.mockImplementationOnce(() => answer.promise);
  const [first, second] = screen.getAllByRole('switch', { name: 'Pause' });
  fireEvent.click(first!);
  await waitFor(() =>
    expect(mocks.request).toHaveBeenCalledWith({
      method: 'PATCH',
      path: 'webPush/subscriptions/device1',
      json: { enabled: false },
    }),
  );
  expect(first).toHaveAttribute('aria-busy', 'true');
  expect(second).not.toHaveAttribute('aria-disabled', 'true');
  expect(second).not.toBeDisabled();
  answer.resolve({});
});

it('keeps Cancel available while a device is being removed', async () => {
  await show({ rows: [device('device1', 'My phone')] });
  fireEvent.click(await screen.findByRole('button', { name: 'Remove' }));
  const dialog = await screen.findByRole('alertdialog');
  const answer = Promise.withResolvers<unknown>();
  mocks.request.mockImplementationOnce(() => answer.promise);
  fireEvent.click(within(dialog).getByRole('button', { name: 'Remove' }));
  await waitFor(() =>
    expect(mocks.request).toHaveBeenCalledWith({
      method: 'DELETE',
      path: 'webPush/subscriptions/device1',
    }),
  );
  expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeEnabled();
  answer.resolve({});
});

it('recovers a failed public-key read through Retry', async () => {
  const faults = { key: true };
  await show({ faults });
  const retry = await screen.findByRole('button', { name: 'Retry' });
  faults.key = false;
  fireEvent.click(retry);
  expect(
    await screen.findByRole('button', { name: webPushEn['push.subscribe'] }),
  ).toBeEnabled();
});

it('reports the test push network failure with its request ID', async () => {
  await show({ rows: [device('device1', 'My phone')] });
  const button = await screen.findByRole('button', {
    name: webPushEn['push.test'],
  });
  mocks.request.mockRejectedValueOnce(
    new ApiClientError('Internal diagnostic', {
      status: 503,
      reason: 'PUSH_NETWORK',
      requestId: 'push-test-request',
      method: 'POST',
      url: '/webPush/subscriptions/device1/test',
    }),
  );
  fireEvent.click(button);
  await waitFor(() =>
    expect(mocks.toast).toHaveBeenCalledWith({
      requestId: 'push-test-request',
      type: 'error',
      title: webPushEn['push.testNetwork'],
    }),
  );
});

it.each([
  { enabled: true, value: 'Devices on: 2', detail: 'Including this device' },
  { enabled: false, value: 'Devices on: 1', detail: 'Not on for this device' },
])(
  'counts this device as on only while it is enabled: $enabled',
  async ({ enabled, value, detail }) => {
    rememberDevice('/', 'alice', 'device1');
    await show({
      status: true,
      rows: [
        device('device1', 'This laptop', enabled),
        device('device2', 'Phone'),
      ],
    });
    expect(await screen.findByText(value)).toBeInTheDocument();
    expect(screen.getByText(detail)).toBeInTheDocument();
  },
);
