import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import enUS from '../client/locales/en-US.js';

const toasts = vi.hoisted(() => ({ show: vi.fn() }));

vi.mock('@nocobase/i18n/client', () => {
  const t = (key: string, values: Record<string, unknown> = {}): string => {
    const text = key
      .split('.')
      .reduce<unknown>(
        (node, part) => (node as Record<string, unknown> | undefined)?.[part],
        enUS,
      );
    return (
      typeof text === 'string' ? text : String(values.defaultValue ?? key)
    ).replace(/\{\{(\w+)\}\}/gu, (_match, name: string) =>
      String(values[name]),
    );
  };
  return {
    useTranslation: () => ({ t }),
    useLocale: () => ({ locale: 'en-US' }),
  };
});
vi.mock('@nocobase/app-client', async (original) => ({
  ...(await original<object>()),
  useToaster: () => toasts,
}));

const { default: PasskeysPanel } =
  await import('../client/components/passkeys-panel.js');
const { settingPlaceholders, signInWithPasskey } =
  await import('../client/passkeys.js');

const laptop = {
  id: 'p1',
  name: 'Laptop',
  deviceType: 'singleDevice',
  backedUp: false,
  createdAt: '2026-12-28T08:00:00.000Z',
};
const phone = {
  id: 'p2',
  name: null,
  deviceType: 'multiDevice',
  backedUp: true,
  createdAt: null,
};
const answer = (data: unknown, error: unknown = null) =>
  Promise.resolve(error ? { data: null, error } : { data, error });

function createClient(stored: object[] = [laptop, phone]) {
  return {
    signIn: { passkey: vi.fn(() => answer({ user: {} })) },
    passkey: {
      listUserPasskeys: vi.fn(() => answer(stored)),
      addPasskey: vi.fn(() => answer({ id: 'p3' })),
      updatePasskey: vi.fn(() => answer({})),
      deletePasskey: vi.fn(() => answer({ status: true })),
    },
  };
}
type Client = ReturnType<typeof createClient>;

const show = async (client: Client) => {
  render(
    <PasskeysPanel
      authenticator={{ name: 'passkey', type: 'passkey', label: 'Passkey' }}
      client={client as never}
      user={{ id: 'ada' } as never}
    />,
  );
  await waitFor(() =>
    expect(client.passkey.listUserPasskeys).toHaveBeenCalled(),
  );
};
const act = async (name: string, action: string) => {
  fireEvent.click(
    await screen.findByRole('button', { name: `Actions for ${name}` }),
  );
  fireEvent.click(await screen.findByRole('menuitem', { name: action }));
};

beforeEach(() => {
  vi.stubGlobal('PublicKeyCredential', class {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  toasts.show.mockClear();
});

describe('signing in with a passkey', () => {
  const failing = (error: object) => {
    const client = createClient();
    client.signIn.passkey.mockImplementation(() => answer(null, error));
    return signInWithPasskey(client as never);
  };

  it.each([
    ['AUTH_CANCELLED', 'cancelled'],
    ['ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY', 'cancelled'],
    ['ERROR_INVALID_RP_ID', 'address'],
    ['PASSKEY_NOT_FOUND', 'notFound'],
    ['ERROR_OF_A_LATER_VERSION', 'verification'],
  ])('says what %s means', async (code, reason) => {
    await expect(failing({ code, status: 400 })).rejects.toMatchObject({
      code,
      text: { key: `errors.${reason}` },
    });
  });

  it('leaves the other refusals, such as a disabled account, to the authentication', async () => {
    const error = { code: 'ACCOUNT_DISABLED', status: 403 };
    await expect(failing(error)).rejects.toMatchObject({ error });
  });

  it('says so in a browser without passkeys, and asks nothing', async () => {
    vi.stubGlobal('PublicKeyCredential', undefined);
    const client = createClient();
    await expect(signInWithPasskey(client as never)).rejects.toMatchObject({
      text: { key: 'errors.notSupported' },
    });
    expect(client.signIn.passkey).not.toHaveBeenCalled();
  });
});

it.each([
  ['', {}],
  [' https://id.example.com ', { rpID: 'id.example.com' }],
  // Nothing rather than the domain of another address.
  ['id.example', { rpID: '' }],
])('shows the domain that follows from the address %j', (origin, expected) => {
  expect(settingPlaceholders({ origin })).toEqual(expected);
});

describe('the passkeys of Account and security', () => {
  it('lists each with where it lives, whether it is backed up and when it was added', async () => {
    await show(createClient());
    const [first, second] = await screen.findAllByRole('listitem');
    expect(first).toHaveTextContent(
      /Laptop.*This device only.*Not backed up.*Added Dec 28, 2026/u,
    );
    expect(second).toHaveTextContent(
      /Unnamed passkey.*Can sync across devices.*Backed up$/u,
    );
  });

  it('adds one under the name given to it, and keeps the name when the browser refuses', async () => {
    const client = createClient([]);
    client.passkey.addPasskey.mockImplementationOnce(() =>
      answer(null, { code: 'ERROR_CEREMONY_ABORTED' }),
    );
    await show(client);
    expect(await screen.findByText(/You have no passkeys yet/u)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Add passkey' }));
    const dialog = within(await screen.findByRole('dialog'));
    const submit = dialog.getByRole('button', { name: 'Add passkey' });
    expect(submit).toBeDisabled();
    fireEvent.change(dialog.getByRole('textbox'), {
      target: { value: ' Phone ' },
    });
    fireEvent.click(submit);
    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'The passkey request was cancelled or timed out.',
    );
    expect(dialog.getByRole('textbox')).toHaveValue(' Phone ');
    fireEvent.click(submit);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(client.passkey.addPasskey).toHaveBeenLastCalledWith({
      name: 'Phone',
    });
    expect(toasts.show).toHaveBeenCalledWith({
      type: 'success',
      title: 'Passkey added',
    });
    expect(client.passkey.listUserPasskeys).toHaveBeenCalledTimes(2);
  });

  it('renames one', async () => {
    const client = createClient();
    await show(client);
    await act('Laptop', 'Rename');
    const name = await screen.findByRole('textbox');
    expect(name).toHaveValue('Laptop');
    fireEvent.change(name, { target: { value: 'Work laptop' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(client.passkey.updatePasskey).toHaveBeenCalledWith({
        id: 'p1',
        name: 'Work laptop',
      }),
    );
  });

  it('deletes one only once it is confirmed', async () => {
    const client = createClient();
    await show(client);
    await act('Laptop', 'Delete');
    const dialog = within(await screen.findByRole('alertdialog'));
    expect(dialog.getByText('Delete Laptop?')).toBeVisible();
    expect(client.passkey.deletePasskey).not.toHaveBeenCalled();
    fireEvent.click(dialog.getByRole('button', { name: 'Delete' }));
    await waitFor(() =>
      expect(client.passkey.deletePasskey).toHaveBeenCalledWith({ id: 'p1' }),
    );
    await waitFor(() =>
      expect(client.passkey.listUserPasskeys).toHaveBeenCalledTimes(2),
    );
  });

  it('offers another try when the list cannot be read', async () => {
    const client = createClient();
    client.passkey.listUserPasskeys.mockImplementationOnce(() =>
      answer(null, { status: 500 }),
    );
    await show(client);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load your passkeys.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Laptop')).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
