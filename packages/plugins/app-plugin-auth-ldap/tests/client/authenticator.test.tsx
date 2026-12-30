// The browser side of an LDAP authenticator: its form on the sign-in page and its settings.
import authentication, {
  AuthenticationProvider,
  authenticationClientToken,
  type AuthenticatorFieldView,
  type AuthenticatorSettingsFormProps,
} from '@nocobase/app-plugin-authentication/client';
import { authorizationClientToken } from '@nocobase/app-plugin-authorization/client';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { resolveLocalesContribution } from '@nocobase/i18n';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ComponentProps, type ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

import SettingsForm from '../../client/components/settings-form.js';
import SignInForm from '../../client/components/sign-in-form.js';
import SyncConnectionForm from '../../client/components/sync-connection-form.js';
import authLdap from '../../client/index.js';
import serverTexts from '../../locales/en-US.js';

describe('the sign-in form', () => {
  const open = async (answer: () => Promise<unknown>) => {
    const $fetch = vi.fn(answer);
    const onSuccess = vi.fn();
    const auth = authentication();
    await renderWithApp(
      <AuthenticationProvider>
        <SignInForm
          authenticator={{
            name: 'corp',
            type: 'ldap',
            label: 'Head office',
            mode: 'form',
          }}
          onSuccess={onSuccess}
        />
      </AuthenticationProvider>,
      {
        plugins: [authLdap()],
        namespaces: {
          [auth.packageName]: await resolveLocalesContribution(auth.locales!),
        },
        services: (app) =>
          app.container.instance(authenticationClientToken, {
            $fetch,
            getSession: async () => ({ data: null }),
          } as never),
      },
    );
    return { $fetch, onSuccess };
  };

  it('signs in at the address of its authenticator', async () => {
    const { $fetch, onSuccess } = await open(async () => ({}));
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByText('Enter your user name.')).toBeVisible();
    expect(screen.getByLabelText('Directory user name')).toHaveFocus();
    expect($fetch).not.toHaveBeenCalled();
    await userEvent.type(
      screen.getByLabelText('Directory user name'),
      ' CORP\\ada ',
    );
    const password = screen.getByLabelText('Password');
    await userEvent.type(password, 'p@ss word');
    await userEvent.click(
      screen.getByRole('button', { name: 'Show password' }),
    );
    expect(password).toHaveAttribute('type', 'text');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
    expect($fetch).toHaveBeenCalledExactlyOnceWith('/sign-in/ldap/corp', {
      method: 'POST',
      body: { username: 'CORP\\ada', password: 'p@ss word' },
      throw: true,
    });
  });

  it('says why a sign-in failed and keeps what was typed', async () => {
    const { onSuccess } = await open(() =>
      Promise.reject(
        Object.assign(new Error('failed'), {
          status: 503,
          error: { code: 'LDAP_UNAVAILABLE', message: 'English server text' },
        }),
      ),
    );
    await userEvent.type(screen.getByLabelText('Directory user name'), 'ada');
    await userEvent.type(screen.getByLabelText('Password'), 'secret{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The directory cannot be reached.',
    );
    expect(screen.getByLabelText('Password')).toHaveValue('secret');
    expect(onSuccess).not.toHaveBeenCalled();
  });
});

describe('the settings form', () => {
  const field = (
    path: string,
    change: Partial<AuthenticatorFieldView> = {},
  ): AuthenticatorFieldView => ({
    path,
    type: 'string',
    label:
      serverTexts.fields[
        path.replace('.', '_') as keyof typeof serverTexts.fields
      ],
    required: false,
    secret: false,
    ...change,
  });
  const FIELDS = [
    field('label'),
    field('directoryType', {
      options: [
        { value: 'activeDirectory', label: 'Active Directory' },
        { value: 'openldap', label: 'OpenLDAP' },
      ],
    }),
    field('url', { type: 'array', required: true }),
    field('userSearch.base', { required: true }),
    field('bindDn'),
    field('bindPassword', { secret: true }),
    field('tls.ca'),
    field('attributes.id', {
      required: true,
      options: ['objectGUID', 'entryUUID'].map((value) => ({
        value,
        label: value,
      })),
    }),
    field('userSearch.filter'),
    field('attributes.username'),
    field('attributes.email'),
    field('attributes.name'),
    field('users.autoCreate', { type: 'boolean' }),
    field('users.linkExistingBy', { type: 'array' }),
    field('users.syncName', { type: 'boolean' }),
    field('users.syncEmail', { type: 'boolean' }),
    field('users.defaultPermissionSets', { type: 'array' }),
  ];
  const EMPTY = {
    label: '',
    directoryType: 'activeDirectory',
    url: [],
    bindDn: '',
    bindPassword: '',
    userSearch: { base: '', filter: '' },
    tls: { ca: '' },
    attributes: { id: '', username: '', email: '', name: '' },
    users: {
      autoCreate: true,
      linkExistingBy: [],
      syncName: true,
      syncEmail: false,
      defaultPermissionSets: [],
    },
  };
  const SAVED = {
    ...EMPTY,
    url: ['ldaps://dc1.example.com', 'ldaps://dc2.example.com'],
    userSearch: { base: 'DC=example,DC=com', filter: '' },
    attributes: {
      id: 'objectGUID',
      username: 'sAMAccountName',
      email: 'workMail',
      name: '',
    },
    groups: { mode: 'none' },
  };

  const open = async (
    props: Partial<AuthenticatorSettingsFormProps> = {},
    { mayListSets = true, legacy = 'ldap' } = {},
  ) => {
    const onSubmit = vi.fn();
    const latest: { value: AuthenticatorSettingsFormProps['value'] } = {
      value: props.value ?? EMPTY,
    };
    /** Stands in for the settings page, which owns the form element and the values. */
    function Page(): ReactElement {
      const [value, setValue] = useState(latest.value);
      const [name, setName] = useState(props.name ?? 'corp');
      return (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          <input
            aria-label='Name'
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <SettingsForm
            fields={FIELDS}
            {...props}
            name={name}
            value={value}
            onChange={(next) => {
              latest.value = next;
              setValue(next);
            }}
          />
          <button type='submit'>Save</button>
        </form>
      );
    }
    await renderWithApp(<Page />, {
      plugins: [authLdap()],
      fetch: answerApi(() => ({
        data: { enabled: true, endpointInstalled: true, providerId: legacy },
      })),
      services: (app) =>
        app.container.instance(authorizationClientToken, {
          listPermissionSets: () =>
            mayListSets
              ? Promise.resolve([
                  { key: 'staff', title: 'Staff', grants: [] },
                  { key: 'editor', title: 'Editors', grants: [] },
                ])
              : Promise.reject(new Error('forbidden')),
        } as never),
    });
    return {
      onSubmit,
      value: () => latest.value,
      save: () => userEvent.click(screen.getByRole('button', { name: 'Save' })),
    };
  };
  const choose = async (label: RegExp, option: string) => {
    await userEvent.click(screen.getByRole('combobox', { name: label }));
    await userEvent.click(await screen.findByRole('option', { name: option }));
  };

  it('saves the external ID attribute it shows for a new authenticator', async () => {
    const form = await open({ isCreate: true });
    expect(
      screen.getByRole('combobox', { name: /^External ID attribute/u }),
    ).toHaveTextContent('objectGUID');
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Server 1' }),
      'ldaps://dc1.example.com',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Add server' }));
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Server 2' }),
      'ldap://dc2.example.com',
    );
    await userEvent.type(
      screen.getByLabelText(/^User search base/u),
      'DC=example,DC=com',
    );
    expect(form.value()).toMatchObject({
      url: ['ldaps://dc1.example.com', 'ldap://dc2.example.com'],
      attributes: { id: 'objectGUID' },
    });
    const remove = screen.getByRole('button', { name: 'Remove server 1' });
    await userEvent.hover(remove);
    expect(await screen.findByText('Remove server 1')).toBeInTheDocument();
    await userEvent.click(remove);
    expect(form.value().url).toEqual(['ldap://dc2.example.com']);
    await form.save();
    expect(form.onSubmit).toHaveBeenCalledOnce();
  });

  it('moves values that are the defaults of the directory type to the new type, and keeps the others', async () => {
    const form = await open({ value: SAVED });
    await choose(/^Directory type/u, 'OpenLDAP');
    expect(form.value()).toEqual({
      ...SAVED,
      directoryType: 'openldap',
      attributes: {
        id: 'entryUUID',
        username: 'uid',
        email: 'workMail',
        name: '',
      },
    });
    expect(screen.getByLabelText('Name attribute')).toHaveAttribute(
      'placeholder',
      'cn',
    );
  });

  it('does not save an address of another kind or a service account without a password', async () => {
    const form = await open({ value: SAVED });
    const server = screen.getByRole('textbox', { name: 'Server 2' });
    await userEvent.clear(server);
    await userEvent.type(server, 'https://dc2.example.com');
    await userEvent.type(
      screen.getByLabelText('Service account DN'),
      'CN=svc,DC=example,DC=com',
    );
    await form.save();
    expect(form.onSubmit).not.toHaveBeenCalled();
    expect(server).toBeInvalid();
    await waitFor(() => expect(server).toHaveFocus());
    expect(
      screen.getByText(/^Enter an ldaps:\/\/ or ldap:\/\/ address/u),
    ).toBeVisible();
    await userEvent.clear(server);
    await userEvent.type(server, 'ldaps://dc2.example.com');
    await form.save();
    expect(form.onSubmit).not.toHaveBeenCalled();
    const password = screen.getByLabelText('Service account password');
    expect(password).toHaveAccessibleDescription(
      'Enter the password of the service account.',
    );
    await userEvent.type(password, 'secret');
    await form.save();
    expect(form.onSubmit).toHaveBeenCalledOnce();
  });

  it('keeps a saved password, and leaves what the deployment sets alone', async () => {
    const form = await open({
      value: { ...SAVED, bindDn: 'CN=svc,DC=example,DC=com' },
      secrets: { bindPassword: true },
      authenticator: { readonlyFields: ['attributes.id'] } as never,
    });
    expect(
      screen.getByPlaceholderText('Leave empty to keep the saved password'),
    ).toHaveValue('');
    const externalId = screen.getByRole('combobox', {
      name: /^External ID attribute/u,
    });
    expect(externalId).toBeDisabled();
    await choose(/^Directory type/u, 'OpenLDAP');
    expect(form.value()).toMatchObject({
      attributes: { id: 'objectGUID', username: 'uid' },
      groups: { mode: 'none' },
    });
    await form.save();
    expect(form.onSubmit).toHaveBeenCalledOnce();
  });

  it('asks before a new authenticator takes over the accounts of the ldap section', async () => {
    const form = await open({ isCreate: true, name: 'corp', value: SAVED });
    expect(
      screen.queryByText('Uses the accounts of the existing LDAP sign-in'),
    ).not.toBeInTheDocument();
    const name = screen.getByLabelText('Name');
    await userEvent.clear(name);
    await userEvent.type(name, 'ldap');
    const notice = (
      await screen.findByText('Uses the accounts of the existing LDAP sign-in')
    ).closest<HTMLElement>('[data-slot="alert"]')!;
    await form.save();
    expect(form.onSubmit).not.toHaveBeenCalled();
    expect(
      within(notice).getByText('Confirm this, or choose another name.'),
    ).toBeVisible();
    await userEvent.click(within(notice).getByRole('checkbox'));
    await form.save();
    expect(form.onSubmit).toHaveBeenCalledOnce();
  });

  it('links existing accounts only when told to, and gives new users the chosen permission sets', async () => {
    const form = await open({ value: SAVED });
    const byEmail = screen.getByRole('switch', {
      name: 'Link an existing account with the same email',
    });
    const byUsername = screen.getByRole('switch', {
      name: 'Link an existing account with the same username',
    });
    expect(byEmail).not.toBeChecked();
    expect(byUsername).not.toBeChecked();
    expect(
      screen.getByText(/its new owner signs in to the existing account/u),
    ).toBeVisible();
    await userEvent.click(byEmail);
    await userEvent.click(byUsername);
    await userEvent.click(
      await screen.findByRole('combobox', {
        name: /^Permission sets for new users/u,
      }),
    );
    await userEvent.click(await screen.findByRole('option', { name: 'Staff' }));
    expect(form.value().users).toMatchObject({
      linkExistingBy: ['username', 'email'],
      defaultPermissionSets: ['staff'],
    });
  });

  it('shows the chosen permission sets to someone who may not list them', async () => {
    await open(
      {
        value: {
          ...SAVED,
          users: { ...SAVED.users, defaultPermissionSets: ['staff'] },
        },
      },
      { mayListSets: false },
    );
    expect(
      await screen.findByText(
        'You need permission to view roles to change this.',
      ),
    ).toBeVisible();
    const sets = screen.getByRole('combobox', {
      name: 'Permission sets for new users: staff',
    });
    expect(sets).toBeDisabled();
  });
});

describe('the connection form of a sync source', () => {
  const field = (path: string, change: object = {}) => ({
    path,
    type: 'string' as const,
    label:
      serverTexts.fields[
        path.replace('.', '_') as keyof typeof serverTexts.fields
      ],
    required: true,
    secret: false,
    ...change,
  });
  const FIELDS = [
    field('directoryType', {
      options: [
        { value: 'activeDirectory', label: 'Active Directory' },
        { value: 'openldap', label: 'OpenLDAP' },
      ],
    }),
    field('attributes.id', {
      options: ['objectGUID', 'entryUUID'].map((value) => ({
        value,
        label: value,
      })),
    }),
    field('url', { type: 'array' }),
    field('tls.ca', { required: false }),
    field('bindDn'),
    field('bindPassword', { secret: true }),
  ];
  const open = async (
    props: Partial<ComponentProps<typeof SyncConnectionForm>> = {},
  ) => {
    let latest = props.value ?? {};
    function Page(): ReactElement {
      const [value, setValue] = useState(latest);
      return (
        <SyncConnectionForm
          fields={FIELDS}
          problems={{}}
          savedSecrets={[]}
          lockedFields={{}}
          {...props}
          value={value}
          onChange={(next) => {
            latest = next;
            setValue(next);
          }}
        />
      );
    }
    await renderWithApp(<Page />, { plugins: [authLdap()] });
    return () => latest;
  };
  const externalId = () =>
    screen.getByRole('combobox', { name: /^External ID attribute/u });

  it('starts with a directory type and its external ID, which follows another type', async () => {
    const value = await open();
    expect(value()).toEqual({
      directoryType: 'activeDirectory',
      attributes: { id: 'objectGUID' },
    });
    await userEvent.click(
      screen.getByRole('combobox', { name: /^Directory type/u }),
    );
    await userEvent.click(
      await screen.findByRole('option', { name: 'OpenLDAP' }),
    );
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Server 1' }),
      'ldap://ldap.example.com',
    );
    expect(value()).toMatchObject({
      directoryType: 'openldap',
      attributes: { id: 'entryUUID' },
      url: ['ldap://ldap.example.com'],
    });
  });

  it('says what is wrong next to its field, and keeps a saved password that was not refused', async () => {
    await open({
      problems: { bindDn: 'Enter an account.' },
      savedSecrets: ['bindPassword'],
    });
    const account = screen.getByRole('textbox', {
      name: /^Service account DN/u,
    });
    expect(account).toHaveAttribute('aria-invalid', 'true');
    expect(account).toHaveAccessibleDescription(/Enter an account\./u);
    expect(
      screen.getByLabelText(/^Service account password/u),
    ).not.toBeRequired();
  });

  it.each([
    ['a port that is out of range', 'ldaps://dc2.example.com:70000', [1]],
    ['what only the server refuses', 'ldaps://dc2.example.com:x', [0]],
    ['no address at all', '', [0]],
  ])('marks the server that is wrong: %s', async (_case, second, wrong) => {
    await open({
      value: { url: [second && 'ldaps://dc1.example.com:636', second] },
      problems: { url: 'Enter the addresses.' },
    });
    expect(
      screen
        .getAllByRole('textbox', { name: /^Server \d/u })
        .flatMap((server, index) =>
          server.getAttribute('aria-invalid') === 'true' ? [index] : [],
        ),
    ).toEqual(wrong);
  });

  it('keeps the external ID of a source whose data was written, whatever the directory type', async () => {
    const value = await open({
      value: {
        directoryType: 'activeDirectory',
        attributes: { id: 'objectGUID' },
      },
      lockedFields: { 'attributes.id': 'Data was written.' },
    });
    expect(externalId()).toBeDisabled();
    expect(externalId()).toHaveAccessibleDescription(/Data was written\./u);
    await userEvent.click(
      screen.getByRole('combobox', { name: /^Directory type/u }),
    );
    await userEvent.click(
      await screen.findByRole('option', { name: 'OpenLDAP' }),
    );
    expect(value()).toMatchObject({
      directoryType: 'openldap',
      attributes: { id: 'objectGUID' },
    });
  });
});
