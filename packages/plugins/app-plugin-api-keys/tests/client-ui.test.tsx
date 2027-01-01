// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import {
  TestI18nProvider,
  createTestI18nRuntime,
} from '@nocobase/i18n/testing';
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  NavigationGuardProvider,
  PageBreadcrumbProvider,
  usePageBreadcrumbLevels,
} from '@nocobase/app-client';

import enUS from '../client/locales/en-US.js';
import locales from '../client/locales/index.js';
import { API_KEYS_NAMESPACE } from '../client/namespace.js';

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  createSystemKey: vi.fn(),
  // The permission table shows its rows in the opposite order to the grants, as its grouping may.
  reverseRows: false,
  ignoreReveal: false,
  systemKey: vi.fn(),
  get: vi.fn(),
  rules: vi.fn(),
  saveRules: vi.fn(),
  toasts: [] as { readonly type: string; readonly title: string }[],
  canChecks: new Map<string, { can: boolean; isPending: boolean }>(),
  events: [] as {
    readonly id: string;
    readonly action:
      | 'create'
      | 'update'
      | 'permissions'
      | 'rotate'
      | 'disable'
      | 'enable'
      | 'delete'
      | 'adopt';
    readonly actor: { readonly id: string; readonly name: string } | null;
    readonly details: Readonly<Record<string, unknown>> | null;
    readonly createdAt: string;
  }[],
  requests: [] as { path: string; query?: Record<string, string> }[],
  systemKeyQueries: [] as { page: number; search?: string }[],
  systemKeys: [] as { identityId: string; name: string }[],
  memberKeys: [] as { id: string; name: string }[],
  ownKeys: [] as { id: string; name: string }[],
  /** Answers every list with 503 while set. */
  listsDown: false,
  /** What every list answers with instead while set. */
  listError: undefined as unknown,
  answerList: async <T extends { readonly name: string }>(
    keys: readonly T[],
    search = '',
  ): Promise<{ data: T[]; total: number }> => {
    if (mocks.listError) throw mocks.listError;
    if (mocks.listsDown) throw new Error('503');
    const data = keys.filter((key) => key.name.includes(search));
    return { data, total: data.length };
  },
}));

// The signed-in person and the user directory the owner picker of a new system key reads.
vi.mock('@nocobase/app-plugin-authentication/client', () => ({
  useAuthentication: () => ({
    session: {
      user: { id: 'me', name: 'Ada Admin', email: 'ada@example.com' },
    },
  }),
}));

vi.mock('@nocobase/app-client', async (importOriginal) => {
  const client = {
    request: async (request: {
      path: string;
      query?: Record<string, string>;
    }) => {
      mocks.requests.push(request);
      if (request.path === 'users/u7')
        return {
          data: { id: 'u7', name: 'Grace', email: 'grace@example.com' },
        };
      return {
        data: [{ id: 'u1', name: 'Alan' }],
        meta: { total: 41 },
      };
    },
  };
  const toaster = {
    show: (toast: { type: string; title: string }) => {
      mocks.toasts.push({ type: toast.type, title: toast.title });
    },
  };
  return {
    ...(await importOriginal<typeof import('@nocobase/app-client')>()),
    useApiClient: () => client,
    useToaster: () => toaster,
  };
});

vi.mock('@nocobase/app-plugin-authorization/client', async () => {
  const { pageAccess } = await import('@nocobase/authorization/core/access');
  return {
    ROLES_PAGE: pageAccess('settings.roles'),
    useCan: (check: unknown) => {
      const result = mocks.canChecks.get(JSON.stringify(check)) ?? {
        can: false,
        isPending: false,
      };
      return { ...result, error: undefined, retry: () => undefined };
    },
  };
});

const adminApi = vi.hoisted(() => ({
  events: async () => mocks.events,
  systemKey: (...args: unknown[]) => mocks.systemKey(...args),
  rules: (...args: unknown[]) => mocks.rules(...args),
  saveRules: (...args: unknown[]) => mocks.saveRules(...args),
  createSystemKey: (...args: unknown[]) => mocks.createSystemKey(...args),
  systemKeys: async (query: { page: number; search?: string }) => {
    mocks.systemKeyQueries.push(query);
    return mocks.answerList(mocks.systemKeys, query.search);
  },
  memberKeys: async (query: {
    search?: string;
    idleDays?: number;
    page: number;
  }) => {
    const { data, total } = await mocks.answerList(
      query.idleDays ? [] : mocks.memberKeys,
      query.search,
    );
    return { data: data.slice((query.page - 1) * 20, query.page * 20), total };
  },
  revokeMemberKey: async (id: string) => {
    mocks.memberKeys = mocks.memberKeys.filter((key) => key.id !== id);
  },
}));
vi.mock('../client/lib/admin-api.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../client/lib/admin-api.js')>()),
  useApiKeysAdminApi: () => adminApi,
}));

const grantable = vi.hoisted(() => ({
  unrestricted: false,
  grants: [
    {
      resource: { type: 'resource', id: 'orders' },
      title: 'Orders',
      actions: [{ action: 'view', title: 'View', humanOnly: null, risk: null }],
    },
    {
      resource: { type: 'resource', id: 'invoices' },
      title: 'Invoices',
      actions: [{ action: 'view', title: 'View', humanOnly: null, risk: null }],
    },
  ],
  templates: [],
  objectSources: ['orders', 'invoices'],
  maxScopedKeyDays: null,
  defaultExpiresInDays: 90,
  mayCreate: true,
  allowSameAsMe: true,
}));

vi.mock('../client/lib/api.js', () => {
  const api = {
    grantable: async () => grantable,
    create: mocks.create,
    get: mocks.get,
    list: async () => ({
      ...(await mocks.answerList(mocks.ownKeys)),
      meta: { mayCreate: true },
    }),
  };
  return { useApiKeysApi: () => api };
});

// The authorization plugin's table: a way to clear every permission, to change a grant without touching the others,
// to hide the Orders row as a search would, and every row as another tab would, then each shown row's extra, such as
// its records. A request to show rows shows them all again, unless `ignoreReveal` stands for rows it cannot show.
vi.mock('../client/components/permission-table.js', async () => {
  const { useState } = await import('react');
  function PermissionTable(props: {
    readonly value: readonly { readonly resource: { readonly id: string } }[];
    readonly onChange: (
      next: readonly { readonly resource: { readonly id: string } }[],
    ) => void;
    readonly objectExtra?: (resource: { readonly id: string }) => ReactNode;
    readonly reveal?: {
      readonly resources: readonly { readonly id: string }[];
    };
  }): ReactElement {
    const [hidden, setHidden] = useState<'none' | 'orders' | 'all'>('none');
    const [revealed, setRevealed] = useState(props.reveal);
    if (revealed !== props.reveal) {
      setRevealed(props.reveal);
      if (props.reveal && !mocks.ignoreReveal) setHidden('none');
    }
    const rows = props.value.filter(
      (grant) =>
        hidden === 'none' ||
        (hidden === 'orders' && grant.resource.id !== 'orders'),
    );
    return (
      <div>
        <button type='button' onClick={() => props.onChange([])}>
          Clear permissions
        </button>
        <button type='button' onClick={() => props.onChange([...props.value])}>
          Change another grant
        </button>
        <button type='button' onClick={() => setHidden('orders')}>
          Hide Orders
        </button>
        <button type='button' onClick={() => setHidden('all')}>
          Open another tab
        </button>
        {(mocks.reverseRows ? [...rows].reverse() : rows).map((grant) => (
          <div key={grant.resource.id}>
            {props.objectExtra?.(grant.resource)}
          </div>
        ))}
      </div>
    );
  }
  return { PermissionTable };
});

// A record picker whose button limits the row to no records yet.
vi.mock('../client/components/record-picker.js', () => ({
  RecordPicker: (props: {
    readonly business?: string;
    readonly id?: string;
    readonly invalid?: boolean;
    readonly describedBy?: string;
    readonly onChange?: (next: readonly string[]) => void;
  }) => (
    <button
      type='button'
      id={props.id}
      aria-invalid={props.invalid || undefined}
      aria-describedby={props.describedBy}
      onClick={() => props.onChange?.([])}
    >
      Limit {props.business} records
    </button>
  ),
  ScopeRecordPicker: () => null,
}));

import { actionAccess, pageAccess } from '@nocobase/authorization/core/access';
import { useTranslation } from '@nocobase/i18n/client';
import {
  APP_CLIENT_NAMESPACE,
  ApiClientError,
  appClientLocales,
} from '@nocobase/app-client';
import {
  useKeyRules,
  type KeyRulesForm,
} from '../client/hooks/use-key-rules.js';
import jaJP from '../client/locales/ja-JP.js';
import type {
  KeyRuleField,
  KeyRuleSetting,
  KeyRules,
} from '../client/lib/admin-api.js';
import { KeyRulesContent } from '../client/pages/key-rules-content.js';
import MemberKeysPage from '../client/pages/member-keys.js';
import PersonalKeysPage from '../client/pages/personal-keys.js';
import SystemKeysPage from '../client/pages/system-keys.js';
import { KeyScopeSummary } from '../client/components/key-parts.js';
import { SegmentedChoices } from '../client/components/segmented-choices.js';
import { ApiKeysSettingsFrame } from '../client/components/settings-frame.js';
import { SameAsMeOffNotice } from '../client/pages/personal-key-create-content.js';
import { SystemKeyActivity } from '../client/pages/system-key-detail-content.js';
import PersonalKeyCreatePage from '../client/pages/personal-key-create.js';
import SystemKeyCreatePage from '../client/pages/system-key-create.js';
import PersonalKeyDetailPage from '../client/pages/personal-key-detail.js';
import SystemKeyDetailPage from '../client/pages/system-key-detail.js';
import {
  KeyOptionPicker,
  type KeyOption,
} from '../client/components/key-option-picker.js';
import { usePersonalKeyForm } from '../client/pages/use-personal-key-form.js';
import { useSystemKeyForm } from '../client/pages/use-system-key-form.js';

async function renderUi(
  ui: ReactElement,
  initialEntries: string[] = ['/'],
  locale = 'en-US',
) {
  const runtime = await createTestI18nRuntime({
    locale,
    namespaces: {
      [API_KEYS_NAMESPACE]: locales,
      [APP_CLIENT_NAMESPACE]: appClientLocales,
    },
  });
  return render(
    <TestI18nProvider runtime={runtime} namespace={API_KEYS_NAMESPACE}>
      <MemoryRouter initialEntries={initialEntries}>
        <NavigationGuardProvider>{ui}</NavigationGuardProvider>
      </MemoryRouter>
    </TestI18nProvider>,
  );
}

function LocationProbe(): ReactElement {
  const { pathname } = useLocation();
  return <div data-testid='location'>{pathname}</div>;
}

/** The trail the page declares, as the shell's header reads it. */
function TrailProbe(): ReactElement {
  return (
    <output data-testid='trail'>
      {JSON.stringify(usePageBreadcrumbLevels())}
    </output>
  );
}

function serverError(reason: string): ApiClientError {
  return new ApiClientError(reason, {
    status: 400,
    reason,
    method: 'POST',
    url: '/api/apiKeys',
  });
}

/** The error message an invalid control points at with `aria-describedby`. */
function describedError(control: HTMLElement): HTMLElement | null {
  const id = control.getAttribute('aria-describedby');
  return id ? document.getElementById(id) : null;
}

/** Every alert in the form belongs to a field or is the form's own alert at the top: none sits above the actions. */
function expectNoErrorAboveActions(): void {
  const actions = screen.getByRole('button', {
    name: 'Create key',
  }).parentElement;
  let node = actions?.previousElementSibling;
  while (node && node.getAttribute('aria-hidden') === 'true')
    node = node.previousElementSibling;
  expect(node?.matches('[role=alert]')).toBe(false);
  expect(node?.querySelector('[role=alert]:not([id])') ?? null).toBeNull();
}

const ruleSetting = (
  setting: Partial<KeyRuleSetting> = {},
): KeyRuleSetting => ({
  source: 'default',
  editable: true,
  stored: false,
  overridden: false,
  ...setting,
});

/** A Key rules form as `useKeyRules` gives it, the rules at their defaults unless overridden. */
function rulesForm({
  fields = {},
  configuration = { revision: '1', storeEnabled: true, canConfigure: true },
  ...overrides
}: Partial<Omit<KeyRulesForm, 'rules'>> & {
  readonly fields?: Partial<Record<KeyRuleField, Partial<KeyRuleSetting>>>;
  readonly configuration?: KeyRules['configuration'];
} = {}): KeyRulesForm {
  const draft = {
    allowSameAsMe: true,
    personalMaxDays: null,
    personalDefaultDays: 90,
    idleDisableDays: null,
  };
  return {
    rules: {
      ...draft,
      idleSince: null,
      configuration,
      fields: {
        allowSameAsMe: ruleSetting(fields.allowSameAsMe),
        personalMaxDays: ruleSetting(fields.personalMaxDays),
        personalDefaultDays: ruleSetting(fields.personalDefaultDays),
        idleDisableDays: ruleSetting(fields.idleDisableDays),
      },
    },
    draft,
    dirty: false,
    error: undefined,
    mayManage: true,
    editable: () => true,
    reload: () => undefined,
    reset: () => undefined,
    save: async () => undefined,
    restore: async () => undefined,
    saving: false,
    update: () => undefined,
    ...overrides,
  };
}

const systemKey = {
  identityId: 's1',
  name: 'ERP sync',
  permissions: null,
  enabled: true,
  expiresAt: null,
  lastUsedAt: null,
  owner: null,
  managedBy: null,
  start: 'nb_1',
};
const memberKey = {
  id: 'm1',
  name: 'Laptop script',
  member: { id: 'u1', name: 'Alan', disabled: false },
  permissions: null,
  expiresAt: null,
  lastUsedAt: null,
};

afterEach(() => {
  cleanup();
  mocks.create.mockReset();
  mocks.createSystemKey.mockReset();
  mocks.reverseRows = false;
  mocks.ignoreReveal = false;
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
  mocks.canChecks.clear();
  mocks.events = [];
  mocks.rules.mockReset();
  mocks.saveRules.mockReset();
  mocks.toasts = [];
  mocks.requests = [];
  mocks.systemKeyQueries = [];
  mocks.systemKeys = [];
  mocks.memberKeys = [];
  mocks.ownKeys = [];
  mocks.listsDown = false;
  mocks.listError = undefined;
});

describe('@nocobase/app-plugin-api-keys client UI', () => {
  it('renders the three top tabs under API keys and switches routes between them', async () => {
    const user = userEvent.setup();
    const wrap = (tab: 'system' | 'members' | 'rules', body: ReactNode) => (
      <ApiKeysSettingsFrame tab={tab}>
        {body}
        <LocationProbe />
      </ApiKeysSettingsFrame>
    );
    await renderUi(
      <PageBreadcrumbProvider>
        <TrailProbe />
        <Routes>
          <Route
            path='/settings/api-keys'
            element={wrap('system', <div>system-body</div>)}
          />
          <Route
            path='/settings/api-keys/members'
            element={wrap('members', <div>members-body</div>)}
          />
          <Route
            path='/settings/api-keys/rules'
            element={wrap('rules', <div>rules-body</div>)}
          />
        </Routes>
      </PageBreadcrumbProvider>,
      ['/settings/api-keys'],
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'API keys' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Personal API keys/i }),
    ).toHaveAttribute('href', '/me/api-keys');
    expect(screen.getByRole('tab', { name: 'System keys' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    await user.click(screen.getByRole('tab', { name: 'Key rules' }));
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/settings/api-keys/rules',
    );
    expect(screen.getByText('rules-body')).toBeInTheDocument();
    expect(screen.getByTestId('trail')).toHaveTextContent(
      '[{"label":"API keys"}]',
    );

    await user.click(screen.getByRole('tab', { name: 'Review member keys' }));
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/settings/api-keys/members',
    );
    expect(screen.getByText('members-body')).toBeInTheDocument();
    expect(screen.getByTestId('trail')).toHaveTextContent(
      '[{"label":"API keys"}]',
    );

    await user.click(screen.getByRole('tab', { name: 'System keys' }));
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/settings/api-keys',
    );
    // The list leaves the trail to its route, which names a page opened over it too.
    expect(screen.getByTestId('trail')).toBeEmptyDOMElement();
  });

  it.each([
    {
      kind: 'system',
      base: '/settings/api-keys',
      Page: SystemKeyDetailPage,
      read: mocks.systemKey,
      list: 'API keys',
      fallback: 'System key',
    },
    {
      kind: 'personal',
      base: '/me/api-keys',
      Page: PersonalKeyDetailPage,
      read: mocks.get,
      list: 'Personal API keys',
      fallback: 'Key',
    },
  ])(
    'names the open $kind key in the breadcrumb, under the list it returns to',
    async ({ base, Page, read, list, fallback }) => {
      let answer: (key: unknown) => void = () => undefined;
      read.mockReturnValue(
        new Promise((resolve) => {
          answer = resolve;
        }),
      );
      await renderUi(
        <PageBreadcrumbProvider>
          <TrailProbe />
          <Routes>
            <Route path={base}>
              <Route path=':identityId' element={<Page />} />
            </Route>
          </Routes>
        </PageBreadcrumbProvider>,
        [`${base}/k1`],
      );
      const trail = () =>
        JSON.parse(screen.getByTestId('trail').textContent) as unknown;
      expect(trail()).toEqual([{ label: list, to: base }, { label: fallback }]);
      await act(async () =>
        answer({
          id: 'k1',
          identityId: 'k1',
          name: 'ERP sync',
          enabled: true,
          managedBy: null,
          lapsed: [],
          permissions: { grants: [] },
        }),
      );
      await waitFor(() =>
        expect(trail()).toEqual([
          { label: list, to: base },
          { label: 'ERP sync' },
        ]),
      );
    },
  );

  it('clears the system key search in one click and lists every key again', async () => {
    const user = userEvent.setup();
    mocks.systemKeys = [systemKey];
    await renderUi(<SystemKeysPage />, ['/settings/api-keys']);
    const search = await screen.findByRole('textbox', { name: 'Search keys' });
    expect(
      screen.queryByRole('button', { name: 'Clear search' }),
    ).not.toBeInTheDocument();
    await user.type(search, 'test');
    await waitFor(() =>
      expect(mocks.systemKeyQueries.at(-1)).toEqual({
        page: 1,
        search: 'test',
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(search).toHaveValue('');
    expect(
      screen.queryByRole('button', { name: 'Clear search' }),
    ).not.toBeInTheDocument();
    await waitFor(() =>
      expect(mocks.systemKeyQueries.at(-1)).toEqual({ page: 1 }),
    );
    expect(await screen.findByText('ERP sync')).toBeVisible();
  });

  it.each([
    [
      'system',
      () => <SystemKeysPage />,
      'No system keys yet',
      'New system key',
    ],
    ['member', () => <MemberKeysPage />, 'No member keys yet', undefined],
    [
      'personal',
      () => <PersonalKeysPage />,
      'You have no API keys yet',
      'New personal key',
    ],
  ] as const)(
    'tells a failed %s key list from an empty one and recovers on Retry',
    async (_, page, emptyTitle, createLabel) => {
      const user = userEvent.setup();
      mocks.canChecks.set(JSON.stringify(actionAccess('apiKeys', 'manage')), {
        can: true,
        isPending: false,
      });
      mocks.listsDown = true;
      await renderUi(page(), ['/settings/api-keys']);
      const retry = await screen.findByRole('button', { name: 'Retry' });
      expect(screen.queryByText(emptyTitle)).not.toBeInTheDocument();
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
      if (createLabel)
        expect(screen.queryByLabelText(createLabel)).not.toBeInTheDocument();
      mocks.listsDown = false;
      await user.click(retry);
      expect(await screen.findByText(emptyTitle)).toBeVisible();
      expect(
        screen.queryByRole('button', { name: 'Retry' }),
      ).not.toBeInTheDocument();
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
      if (createLabel)
        expect(screen.getAllByLabelText(createLabel)).toHaveLength(1);
    },
  );

  it('keeps the search and New system key when a search fails, and clearing it lists every key again', async () => {
    const user = userEvent.setup();
    mocks.canChecks.set(JSON.stringify(actionAccess('apiKeys', 'manage')), {
      can: true,
      isPending: false,
    });
    mocks.systemKeys = [systemKey];
    await renderUi(<SystemKeysPage />, ['/settings/api-keys']);
    expect(await screen.findByText('ERP sync')).toBeVisible();
    const search = screen.getByRole('textbox', { name: 'Search keys' });
    mocks.listsDown = true;
    await user.type(search, 'ERP');
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeVisible();
    // The rows of the search before are not an answer to this one.
    expect(screen.queryByText('ERP sync')).not.toBeInTheDocument();
    expect(search).toBeVisible();
    expect(search).toHaveValue('ERP');
    expect(search).toHaveFocus();
    expect(screen.getByLabelText('New system key')).toBeVisible();
    mocks.listsDown = false;
    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(await screen.findByText('ERP sync')).toBeVisible();
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Retry' }),
      ).not.toBeInTheDocument(),
    );
  });

  it('keeps the search when Retry follows a failed one, and lists what it matches', async () => {
    const user = userEvent.setup();
    mocks.systemKeys = [
      systemKey,
      { ...systemKey, identityId: 'other', name: 'Billing' },
    ];
    await renderUi(<SystemKeysPage />, ['/settings/api-keys']);
    expect(await screen.findByText('Billing')).toBeVisible();
    const search = screen.getByRole('textbox', { name: 'Search keys' });
    mocks.listsDown = true;
    await user.type(search, 'ERP');
    const retry = await screen.findByRole('button', { name: 'Retry' });
    mocks.listsDown = false;
    const sent = mocks.systemKeyQueries.length;
    await user.click(retry);
    expect(await screen.findByText('ERP sync')).toBeVisible();
    expect(mocks.systemKeyQueries.slice(sent)).toEqual([
      expect.objectContaining({ search: 'ERP' }),
    ]);
    expect(search).toHaveValue('ERP');
    expect(screen.queryByText('Billing')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Retry' }),
    ).not.toBeInTheDocument();
  });

  it('goes back to the last page with keys after revoking the only key on the page behind it', async () => {
    const user = userEvent.setup();
    mocks.canChecks.set(JSON.stringify(actionAccess('apiKeys', 'manage')), {
      can: true,
      isPending: false,
    });
    mocks.memberKeys = Array.from({ length: 21 }, (_, index) => ({
      ...memberKey,
      id: `member-key-${index + 1}`,
      name: `Script ${index + 1}`,
    }));
    await renderUi(<MemberKeysPage />, ['/settings/api-keys/members']);
    expect(await screen.findByText('Script 1')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('Script 21')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Revoke' }));
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Revoke',
      }),
    );
    expect(await screen.findByText('Script 20')).toBeVisible();
    expect(screen.queryByText('Script 21')).not.toBeInTheDocument();
    expect(screen.queryByText('No member keys yet')).not.toBeInTheDocument();
    expect(
      screen.getByRole('textbox', { name: 'Search keys or members' }),
    ).toBeVisible();
  });

  it('keeps the search and filter when reading member keys fails, and Clear filters lists them again', async () => {
    const user = userEvent.setup();
    mocks.memberKeys = [memberKey];
    await renderUi(<MemberKeysPage />, ['/settings/api-keys/members']);
    expect(await screen.findByText('Laptop script')).toBeVisible();
    const idle = screen.getByRole('tab', { name: 'Unused for 90 days' });
    await user.click(idle);
    await screen.findByText('No matching results');
    const search = screen.getByRole('textbox', {
      name: 'Search keys or members',
    });
    mocks.listsDown = true;
    await user.type(search, 'x');
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeVisible();
    expect(screen.queryByText('No matching results')).not.toBeInTheDocument();
    expect(search).toBeVisible();
    expect(search).toHaveValue('x');
    expect(idle).toHaveAttribute('aria-selected', 'true');
    mocks.listsDown = false;
    await user.click(screen.getByRole('button', { name: enUS.members.reset }));
    expect(await screen.findByText('Laptop script')).toBeVisible();
    expect(search).toHaveValue('');
  });

  it('keeps the search and filter over member keys that match nothing, and Clear filters lists them again', async () => {
    const user = userEvent.setup();
    mocks.memberKeys = [memberKey];
    await renderUi(<MemberKeysPage />, ['/settings/api-keys/members']);
    expect(await screen.findByText('Laptop script')).toBeVisible();
    await user.click(screen.getByRole('tab', { name: 'Unused for 90 days' }));
    await screen.findByText('No matching results');
    const search = screen.getByRole('textbox', {
      name: 'Search keys or members',
    });
    expect(
      screen.queryByRole('button', { name: enUS.members.reset }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByText('Laptop script')).toBeVisible();
    expect(search).toHaveFocus();
  });

  it.each([
    [
      401,
      'UNAUTHENTICATED',
      'Session expired',
      'Sign in again to see these keys.',
    ],
    [
      403,
      'PERMISSION_DENIED',
      'Access denied',
      'You do not have permission to view these keys. Ask an administrator for access.',
    ],
  ] as const)(
    'says why a key list refused with %i is not shown, without a retry',
    async (status, reason, title, description) => {
      mocks.listError = new ApiClientError(reason, {
        status,
        reason,
        method: 'GET',
        url: '/api/apiKeys',
      });
      await renderUi(<PersonalKeysPage />, ['/me/api-keys']);
      expect(await screen.findByText(title)).toBeVisible();
      expect(screen.getByText(description)).toBeVisible();
      expect(screen.queryByText(/network/u)).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Retry' }),
      ).not.toBeInTheDocument();
    },
  );

  it('picks a duration among segmented choices by click and arrow keys, skipping ruled-out ones', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    function Durations(): ReactElement {
      const [value, setValue] = useState<number | null>(30);
      return (
        <SegmentedChoices
          label='Expiry'
          value={value}
          choices={[30, 90, null]}
          unavailable={(choice) => choice === null}
          format={(choice) => (choice === null ? 'Never' : `${choice} days`)}
          onChange={(choice) => {
            onChange(choice);
            setValue(choice);
          }}
        />
      );
    }
    await renderUi(<Durations />);

    expect(
      screen.getByRole('radiogroup', { name: 'Expiry' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '30 days' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Never' })).toHaveAttribute(
      'data-unavailable',
    );

    await user.click(screen.getByRole('radio', { name: 'Never' }));
    expect(onChange).not.toHaveBeenCalled();

    await user.click(screen.getByRole('radio', { name: '30 days' }));
    await user.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith(90);
    expect(screen.getByRole('radio', { name: '90 days' })).toBeChecked();
  });

  it('keeps the chosen option as the only Tab stop when a rule narrows the options', async () => {
    const user = userEvent.setup();
    // Mirrors Key rules: lowering the longest lifetime drops longer defaults and lowers the chosen one.
    function DefaultLifetime(): ReactElement {
      const [max, setMax] = useState<number | null>(null);
      const [value, setValue] = useState(90);
      return (
        <>
          <button
            type='button'
            onClick={() => {
              setMax(30);
              setValue((current) => Math.min(current, 30));
            }}
          >
            Limit to 30 days
          </button>
          <SegmentedChoices
            label='Default lifetime'
            value={value}
            choices={[7, 30, 90, 180].filter(
              (days) => max === null || days <= max,
            )}
            format={(days) => `${days} days`}
            onChange={setValue}
          />
          <button type='button'>After</button>
        </>
      );
    }
    await renderUi(<DefaultLifetime />);

    await user.click(screen.getByRole('radio', { name: '90 days' }));
    await user.click(screen.getByRole('button', { name: 'Limit to 30 days' }));
    await user.tab();
    expect(screen.getByRole('radio', { name: '30 days' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: '7 days' })).toBeChecked();
    await user.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('moves the Tab stop off an option a rule has just ruled out', async () => {
    const user = userEvent.setup();
    // Mirrors New personal key: Never is allowed for Same as me and ruled out again for Custom.
    function Expiry(): ReactElement {
      const [custom, setCustom] = useState(false);
      const [value, setValue] = useState<number | null>(90);
      return (
        <>
          <button type='button' onClick={() => setCustom((on) => !on)}>
            Toggle custom
          </button>
          <SegmentedChoices
            label='Expires in'
            value={custom && value === null ? 90 : value}
            choices={[30, 90, null]}
            unavailable={(choice) => custom && choice === null}
            format={(days) => (days === null ? 'Never' : `${days} days`)}
            onChange={setValue}
          />
        </>
      );
    }
    await renderUi(<Expiry />);

    await user.click(screen.getByRole('radio', { name: 'Never' }));
    await user.click(screen.getByRole('button', { name: 'Toggle custom' }));
    expect(screen.getByRole('radio', { name: '90 days' })).toBeChecked();
    await user.tab();
    expect(screen.getByRole('radio', { name: '90 days' })).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: '30 days' })).toBeChecked();
  });

  it("keeps a locked group's value visible but unchangeable", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    await renderUi(
      <SegmentedChoices
        label='Idle'
        value={60}
        choices={[30, 60, 90]}
        disabled
        format={(days) => `${days} days`}
        onChange={onChange}
      />,
    );

    const group = screen.getByRole('radiogroup', { name: 'Idle' });
    expect(group).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('radio', { name: '60 days' })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: '90 days' }));
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(onChange).not.toHaveBeenCalled();
    for (const radio of screen.getAllByRole('radio'))
      expect(radio).toBeDisabled();
  });

  it('shows the Key rules link only when page access, read and manage are all granted', async () => {
    const pageKey = JSON.stringify(pageAccess('settings.apiKeys'));
    const readKey = JSON.stringify(actionAccess('apiKeys', 'read'));
    const manageKey = JSON.stringify(actionAccess('apiKeys', 'manage'));

    // Pending checks render nothing so admins do not see a flash of the member copy.
    mocks.canChecks.set(pageKey, { can: false, isPending: true });
    mocks.canChecks.set(readKey, { can: false, isPending: false });
    mocks.canChecks.set(manageKey, { can: false, isPending: false });
    const pending = await renderUi(<SameAsMeOffNotice />);
    expect(pending.container).toBeEmptyDOMElement();
    cleanup();

    // Manage without page access or read must not expose a dead link.
    mocks.canChecks.set(pageKey, { can: false, isPending: false });
    mocks.canChecks.set(readKey, { can: true, isPending: false });
    mocks.canChecks.set(manageKey, { can: true, isPending: false });
    await renderUi(<SameAsMeOffNotice />);
    expect(screen.getByText(enUS.create.sameAsMeOff)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Go to Key rules/i })).toBeNull();
    cleanup();

    // All three grants show the exact path and link to Key rules.
    mocks.canChecks.set(pageKey, { can: true, isPending: false });
    mocks.canChecks.set(readKey, { can: true, isPending: false });
    mocks.canChecks.set(manageKey, { can: true, isPending: false });
    await renderUi(<SameAsMeOffNotice />);
    expect(
      screen.getByText(enUS.create.sameAsMeOffManager),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Go to Key rules/i }),
    ).toHaveAttribute('href', '/settings/api-keys/rules');
  });

  it('links Key rules to Roles and permissions only for whoever may open that page', async () => {
    const form = rulesForm();
    function Rules(): ReactElement {
      const { t } = useTranslation(API_KEYS_NAMESPACE);
      return <KeyRulesContent t={t} form={form} />;
    }

    await renderUi(<Rules />);
    expect(screen.getByText(enUS.rules.newKeysOnly)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: enUS.rules.whoMay })).toBeNull();
    cleanup();

    mocks.canChecks.set(JSON.stringify(pageAccess('settings.roles')), {
      can: true,
      isPending: false,
    });
    await renderUi(<Rules />);
    expect(
      screen.getByRole('link', { name: enUS.rules.whoMay }),
    ).toHaveAttribute('href', '/settings/roles');
  });

  it('says where each rule comes from, why it is fixed, and offers to restore a value saved over config.yml', async () => {
    const user = userEvent.setup();
    const restore = vi.fn(async () => undefined);
    const form = rulesForm({
      restore,
      editable: (field) =>
        field === 'allowSameAsMe' || field === 'personalMaxDays',
      fields: {
        personalMaxDays: {
          source: 'store',
          editable: true,
          stored: true,
          overridden: true,
          restoreValue: 90,
        },
        personalDefaultDays: {
          source: 'store',
          editable: false,
          readonlyReason: 'locked',
          stored: true,
          overridden: false,
          restoreValue: 90,
        },
        idleDisableDays: {
          source: 'environment',
          env: 'API_KEYS_IDLE_DISABLE_DAYS',
          editable: false,
          readonlyReason: 'shadowedByEnv',
          stored: false,
          overridden: false,
        },
      },
    });
    function Rules(): ReactElement {
      const { t } = useTranslation(API_KEYS_NAMESPACE);
      return <KeyRulesContent t={t} form={form} />;
    }
    await renderUi(<Rules />);
    expect(screen.getAllByText(enUS.rules.source.store)).toHaveLength(2);
    expect(screen.getByText(enUS.rules.reason.locked)).toBeInTheDocument();
    expect(
      screen.getByText(
        'Change API_KEYS_IDLE_DISABLE_DAYS to change this rule.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('radiogroup', { name: enUS.rules.idle.title }),
    ).toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByText(enUS.rules.storeDisabled)).toBeNull();
    // A value saved before the deployment locked the rule cannot be restored here.
    expect(screen.getAllByRole('button', { name: /^Restore/ })).toHaveLength(1);
    await user.click(
      screen.getByRole('button', {
        name: 'Restore the config.yml value (90 days)',
      }),
    );
    expect(restore).toHaveBeenCalledWith('personalMaxDays');
  });

  it('keeps the draft until this server has read the change another process saved first', async () => {
    const user = userEvent.setup();
    mocks.canChecks.set(JSON.stringify(actionAccess('apiKeys', 'manage')), {
      can: true,
      isPending: false,
    });
    const rulesAt = (revision: string, idleDisableDays: number | null) => ({
      ...rulesForm().rules!,
      idleDisableDays,
      configuration: { revision, storeEnabled: true, canConfigure: true },
    });
    mocks.rules
      .mockResolvedValueOnce(rulesAt('1', null))
      // The first read after the conflict still answers the refused revision.
      .mockResolvedValueOnce(rulesAt('1', null))
      .mockResolvedValueOnce(rulesAt('2', 90));
    mocks.saveRules.mockRejectedValue(
      new ApiClientError('conflict', {
        status: 409,
        reason: 'CONFIG_REVISION_CONFLICT',
        method: 'PATCH',
        url: '/apiKeys/rules',
      }),
    );
    function Rules(): ReactElement {
      const { t } = useTranslation(API_KEYS_NAMESPACE);
      const form = useKeyRules(t);
      return (
        <div>
          <output>{String(form.draft?.idleDisableDays)}</output>
          <button onClick={() => form.update({ idleDisableDays: 30 })}>
            change
          </button>
          <button onClick={() => void form.save()}>save</button>
        </div>
      );
    }
    await renderUi(<Rules />);
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('null'),
    );
    await user.click(screen.getByRole('button', { name: 'change' }));
    await user.click(screen.getByRole('button', { name: 'save' }));
    await waitFor(() =>
      expect(mocks.toasts.at(-1)?.title).toBe(
        enUS.rules.errors.conflictPending,
      ),
    );
    expect(screen.getByRole('status')).toHaveTextContent('30');
    expect(mocks.saveRules).toHaveBeenLastCalledWith(
      expect.objectContaining({ revision: '1', idleDisableDays: 30 }),
    );

    await user.click(screen.getByRole('button', { name: 'save' }));
    await waitFor(() =>
      expect(mocks.toasts.at(-1)?.title).toBe(enUS.rules.errors.conflict),
    );
    // Theirs is loaded now, with the revision to save over.
    expect(screen.getByRole('status')).toHaveTextContent('90');
  });

  it('translates how the key rules are configured into every language', async () => {
    const pick = (rules: typeof enUS.rules) => [
      rules.newKeysOnly,
      rules.source.store,
      rules.reason.locked,
      rules.restoreConfig,
      rules.errors.conflict,
      rules.errors.conflictPending,
      rules.leave.title,
    ];
    const english = pick(enUS.rules);
    for (const [locale, load] of Object.entries(locales)) {
      if (locale === 'en-US') continue;
      const { rules } = (await load()).default as typeof enUS;
      pick(rules).forEach((message, index) =>
        expect(message, `${locale}: ${english[index]}`).not.toBe(
          english[index],
        ),
      );
    }
    expect(jaJP.rules.source.environment).toBe('環境変数');
  });

  it('leaves no English on the Japanese pages', () => {
    const untranslated = (english: object, japanese: object): string[] =>
      Object.entries(english).flatMap(([key, value]) => {
        const translated = (japanese as Record<string, unknown>)[key];
        if (typeof value === 'object')
          return untranslated(value as object, translated as object);
        return value === translated && value !== 'config.yml' ? [key] : [];
      });
    expect(untranslated(enUS, jaJP)).toEqual([]);
  });

  it('shows every rule read-only when the application saves no settings at runtime', async () => {
    const form = rulesForm({
      editable: () => false,
      configuration: { revision: '3', storeEnabled: false, canConfigure: true },
    });
    function Rules(): ReactElement {
      const { t } = useTranslation(API_KEYS_NAMESPACE);
      return <KeyRulesContent t={t} form={form} />;
    }
    await renderUi(<Rules />);
    expect(screen.getByText(enUS.rules.storeDisabled)).toBeInTheDocument();
    expect(screen.getByRole('checkbox')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('supports hiding the Custom badge for system keys and relabeling Same as me for member review', async () => {
    const permissions = {
      grants: [
        {
          resource: { type: 'resource', id: 'orders' },
          actions: [{ action: 'read' }],
        },
      ],
    };
    await renderUi(
      <>
        <KeyScopeSummary permissions={permissions} showCustomBadge={false} />
        <KeyScopeSummary
          permissions={null}
          sameAsMeLabel={enUS.members.inheritsMember}
        />
      </>,
    );
    expect(screen.queryByText(enUS.common.custom)).toBeNull();
    expect(screen.getByText(/1 permission on 1 object/i)).toBeInTheDocument();
    expect(screen.getByText(enUS.members.inheritsMember)).toBeInTheDocument();
  });

  it('folds long permission changes with changed entries first and expands entries independently', async () => {
    const user = userEvent.setup();
    const baseGrants = [
      {
        resource: { type: 'resource', id: 'a' },
        actions: [{ action: 'read' }],
      },
      {
        resource: { type: 'resource', id: 'b' },
        actions: [{ action: 'read' }],
      },
      {
        resource: { type: 'resource', id: 'c' },
        actions: [{ action: 'read' }],
      },
      {
        resource: { type: 'resource', id: 'd' },
        actions: [{ action: 'read' }],
      },
    ];
    mocks.events = [
      {
        id: 'evt-1',
        action: 'permissions',
        actor: { id: 'u1', name: 'Super Admin' },
        createdAt: '2026-12-17T03:11:00.000Z',
        details: {
          before: { grants: baseGrants },
          after: {
            grants: [
              ...baseGrants,
              {
                resource: { type: 'resource', id: 'z-added' },
                actions: [{ action: 'manage' }],
              },
            ],
          },
        },
      },
      {
        id: 'evt-2',
        action: 'permissions',
        actor: { id: 'u1', name: 'Super Admin' },
        createdAt: '2026-12-17T03:10:00.000Z',
        details: {
          before: { grants: baseGrants },
          after: { grants: baseGrants.slice(0, 1) },
        },
      },
    ];

    await renderUi(<SystemKeyActivity identityId='sys-1' revision={0} />);

    await waitFor(() =>
      expect(
        screen.getAllByRole('button', { name: 'Show all changes' }),
      ).toHaveLength(2),
    );
    // The newly added 5th resource is surfaced immediately in the folded top 3 lines alongside delta counts.
    expect(screen.getByText('+1 added')).toBeInTheDocument();
    expect(screen.getByText('−3 removed')).toBeInTheDocument();
    expect(screen.getByText(/\+ z-added: manage/)).toBeInTheDocument();
    expect(screen.queryByText(/^d: read$/)).toBeNull();

    // Expanding the first entry leaves the second entry folded.
    const [firstToggle] = screen.getAllByRole('button', {
      name: 'Show all changes',
    });
    await user.click(firstToggle!);
    expect(
      screen.getByRole('button', { name: 'Collapse' }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: 'Show all changes' }),
    ).toHaveLength(1);
    expect(screen.getAllByText('d: read').length).toBeGreaterThan(0);
  });

  it('renders structured details for lifecycle events in Change history', async () => {
    const user = userEvent.setup();
    mocks.events = [
      {
        id: 'evt-disable',
        action: 'disable',
        actor: null,
        createdAt: '2026-12-17T03:15:00.000Z',
        details: { reason: 'idle', idleDays: 60 },
      },
      {
        id: 'evt-rotate',
        action: 'rotate',
        actor: { id: 'u1', name: 'Super Admin' },
        createdAt: '2026-12-17T03:14:00.000Z',
        details: { start: 'nb_rot9' },
      },
      {
        id: 'evt-update',
        action: 'update',
        actor: { id: 'u1', name: 'Super Admin' },
        createdAt: '2026-12-17T03:13:00.000Z',
        details: {
          before: { name: 'ERP', description: null, ownerId: 'u1' },
          after: { name: 'ERP sync', description: 'Nightly', ownerId: 'u2' },
        },
      },
      {
        id: 'evt-create',
        action: 'create',
        actor: { id: 'u1', name: 'Super Admin' },
        createdAt: '2026-12-17T03:12:00.000Z',
        details: {
          expiresInDays: 90,
          permissions: {
            grants: [
              {
                resource: { type: 'resource', id: 'a' },
                actions: [{ action: 'read' }],
              },
              {
                resource: { type: 'resource', id: 'b' },
                actions: [{ action: 'read' }],
              },
              {
                resource: { type: 'resource', id: 'c' },
                actions: [{ action: 'read' }],
              },
              {
                resource: { type: 'resource', id: 'd' },
                actions: [{ action: 'read' }],
              },
            ],
          },
        },
      },
    ];

    await renderUi(<SystemKeyActivity identityId='sys-1' revision={0} />);

    await waitFor(() =>
      expect(
        screen.getByText('Disabled automatically after 60 idle days'),
      ).toBeInTheDocument(),
    );
    expect(screen.getByText('nb_rot9…')).toBeInTheDocument();
    expect(screen.getByText('Name: ERP → ERP sync')).toBeInTheDocument();
    expect(
      screen.getByText('Description: Nothing → Nightly'),
    ).toBeInTheDocument();
    expect(screen.getByText('Owner changed')).toBeInTheDocument();
    expect(screen.getByText('Expires in 90 days')).toBeInTheDocument();
    expect(screen.getByText('+1 more')).toBeInTheDocument();
    expect(screen.queryByText('d: read')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Show all changes' }));
    expect(screen.getByText('d: read')).toBeInTheDocument();
  });

  describe('creating a personal key', () => {
    it('shows every problem under its field, sends nothing and focuses the first one', async () => {
      const user = userEvent.setup();
      await renderUi(<PersonalKeyCreatePage />);
      const name = await screen.findByRole('textbox', { name: /Name/ });
      expect(name).toHaveAttribute('aria-required', 'true');
      expect(name).not.toHaveAttribute('aria-invalid');

      await user.type(name, '   ');
      await user.click(
        screen.getByRole('button', { name: 'Clear permissions' }),
      );
      await user.click(screen.getByRole('button', { name: 'Create key' }));

      expect(mocks.create).not.toHaveBeenCalled();
      expect(name).toHaveAttribute('aria-invalid', 'true');
      const nameError = describedError(name);
      expect(nameError).toHaveTextContent('Enter a name.');
      // Right below the input, inside the same field.
      expect(name.closest('[data-slot=field]')).toContainElement(nameError);
      const permissions = screen.getByRole('group', { name: 'What it can do' });
      expect(describedError(permissions)).toHaveTextContent(
        'Choose at least one permission.',
      );
      expect(permissions).toHaveAttribute('data-invalid', 'true');
      expect(name).toHaveFocus();
      expectNoErrorAboveActions();

      // Fixing a field clears its own error at once; the others stay until the next submission.
      await user.type(name, 'Reports');
      expect(name).not.toHaveAttribute('aria-invalid');
      expect(screen.queryByText('Enter a name.')).toBeNull();
      expect(
        screen.getByText('Choose at least one permission.'),
      ).toBeInTheDocument();
    });

    it("asks for a row's records under its picker and focuses it", async () => {
      const user = userEvent.setup();
      await renderUi(<PersonalKeyCreatePage />);
      await user.type(
        await screen.findByRole('textbox', { name: /Name/ }),
        'Reports',
      );
      const picker = screen.getByRole('button', {
        name: 'Limit orders records',
      });
      await user.click(picker);
      await user.click(screen.getByRole('button', { name: 'Create key' }));

      expect(mocks.create).not.toHaveBeenCalled();
      expect(picker).toHaveAttribute('aria-invalid', 'true');
      expect(describedError(picker)).toHaveTextContent(
        'Choose the records for Orders.',
      );
      expect(picker).toHaveFocus();

      // Changing another grant keeps the row's error: its records are still unchosen.
      await user.click(
        screen.getByRole('button', { name: 'Change another grant' }),
      );
      expect(picker).toHaveAttribute('aria-invalid', 'true');
      expect(describedError(picker)).toHaveTextContent(
        'Choose the records for Orders.',
      );
    });

    it('focuses the first records error in the order the table shows its rows', async () => {
      const user = userEvent.setup();
      mocks.reverseRows = true;
      await renderUi(<PersonalKeyCreatePage />);
      await user.type(
        await screen.findByRole('textbox', { name: /Name/ }),
        'Reports',
      );
      await user.click(
        screen.getByRole('button', { name: 'Limit orders records' }),
      );
      await user.click(
        screen.getByRole('button', { name: 'Limit invoices records' }),
      );
      await user.click(screen.getByRole('button', { name: 'Create key' }));

      expect(
        screen.getByRole('button', { name: 'Limit invoices records' }),
      ).toHaveFocus();
      expect(
        screen.getByRole('button', { name: 'Limit orders records' }),
      ).toHaveAttribute('aria-invalid', 'true');
    });

    it('focuses a shown records error first, keeping the view, and repeats a hidden one under the table', async () => {
      const user = userEvent.setup();
      await renderUi(<PersonalKeyCreatePage />);
      await user.type(
        await screen.findByRole('textbox', { name: /Name/ }),
        'Reports',
      );
      await user.click(
        screen.getByRole('button', { name: 'Limit orders records' }),
      );
      await user.click(
        screen.getByRole('button', { name: 'Limit invoices records' }),
      );
      await user.click(screen.getByRole('button', { name: 'Hide Orders' }));
      await user.click(screen.getByRole('button', { name: 'Create key' }));

      expect(mocks.create).not.toHaveBeenCalled();
      const invoices = screen.getByRole('button', {
        name: 'Limit invoices records',
      });
      await waitFor(() => expect(invoices).toHaveFocus());
      expect(describedError(invoices)).toHaveTextContent(
        'Choose the records for Invoices.',
      );
      // The search stays: Orders is still hidden, its error said under the table.
      expect(
        screen.queryByRole('button', { name: 'Limit orders records' }),
      ).toBeNull();
      const permissions = screen.getByRole('group', { name: 'What it can do' });
      expect(describedError(permissions)).toHaveTextContent(
        'Choose the records for Orders.',
      );
    });

    it('shows the rows with a records error when the table shows none of them, and focuses the first', async () => {
      const user = userEvent.setup();
      mocks.reverseRows = true;
      await renderUi(<PersonalKeyCreatePage />);
      await user.type(
        await screen.findByRole('textbox', { name: /Name/ }),
        'Reports',
      );
      await user.click(
        screen.getByRole('button', { name: 'Limit orders records' }),
      );
      await user.click(
        screen.getByRole('button', { name: 'Limit invoices records' }),
      );
      await user.click(
        screen.getByRole('button', { name: 'Open another tab' }),
      );
      await user.click(screen.getByRole('button', { name: 'Create key' }));

      expect(mocks.create).not.toHaveBeenCalled();
      const invoices = await screen.findByRole('button', {
        name: 'Limit invoices records',
      });
      await waitFor(() => expect(invoices).toHaveFocus());
      // Both rows are back with their grants and errors; nothing is left for the table to repeat.
      expect(
        screen.getByRole('button', { name: 'Limit orders records' }),
      ).toHaveAttribute('aria-invalid', 'true');
      expect(invoices).toHaveAttribute('aria-invalid', 'true');
      const permissions = screen.getByRole('group', { name: 'What it can do' });
      expect(permissions).not.toHaveAttribute('data-invalid');
    });

    it('repeats a records error under the table and focuses it when the row cannot be shown', async () => {
      const user = userEvent.setup();
      mocks.ignoreReveal = true;
      await renderUi(<PersonalKeyCreatePage />);
      await user.type(
        await screen.findByRole('textbox', { name: /Name/ }),
        'Reports',
      );
      await user.click(
        screen.getByRole('button', { name: 'Limit orders records' }),
      );
      await user.click(screen.getByRole('button', { name: 'Hide Orders' }));
      await user.click(screen.getByRole('button', { name: 'Create key' }));

      const permissions = screen.getByRole('group', { name: 'What it can do' });
      await waitFor(() => expect(permissions).toHaveFocus());
      expect(permissions).toHaveAttribute('data-invalid', 'true');
      expect(describedError(permissions)).toHaveTextContent(
        'Choose the records for Orders.',
      );
    });

    it('does not check permissions for a Same as me key', async () => {
      const user = userEvent.setup();
      mocks.create.mockReturnValue(new Promise(() => undefined));
      await renderUi(<PersonalKeyCreatePage />);
      await user.type(
        await screen.findByRole('textbox', { name: /Name/ }),
        'Reports',
      );
      await user.click(
        screen.getByRole('button', { name: 'Clear permissions' }),
      );
      await user.click(
        screen.getByRole('radio', { name: /Same as me\s*High risk/ }),
      );
      await user.click(screen.getByRole('button', { name: 'Create key' }));

      expect(mocks.create).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Reports', permissions: null }),
      );
    });

    it("shows a server error under the field it names, and any other at the form's top", async () => {
      const user = userEvent.setup();
      mocks.create.mockRejectedValueOnce(serverError('INVALID_EXPIRY'));
      await renderUi(<PersonalKeyCreatePage />);
      await user.type(
        await screen.findByRole('textbox', { name: /Name/ }),
        'Reports',
      );
      await user.click(screen.getByRole('button', { name: 'Create key' }));

      const expiry = await screen.findByRole('radiogroup', {
        name: 'Expires in',
        invalid: true,
      });
      expect(describedError(expiry)).toHaveTextContent(
        'Choose an expiry your administrator allows.',
      );
      await waitFor(() =>
        expect(screen.getByRole('radio', { name: '90 days' })).toHaveFocus(),
      );
      expectNoErrorAboveActions();

      mocks.create.mockRejectedValueOnce(
        serverError('KEY_SCOPE_EXCEEDS_YOURS'),
      );
      await user.click(screen.getByRole('button', { name: 'Create key' }));
      const alert = await screen.findByText(
        'The key would do more than you can do now. Reload and choose again.',
      );
      const formAlert = alert.closest('[data-slot=alert]');
      expect(formAlert?.parentElement?.firstElementChild).toBe(formAlert);
      await waitFor(() => expect(formAlert).toHaveFocus());
      expect(expiry).not.toHaveAttribute('aria-invalid');
      expectNoErrorAboveActions();
    });
  });

  describe('creating a system key', () => {
    it('shows a missing name under the input, sends nothing and focuses it', async () => {
      const user = userEvent.setup();
      await renderUi(<SystemKeyCreatePage />);
      const name = await screen.findByRole('textbox', { name: /Name/ });
      expect(name).toHaveAttribute('aria-required', 'true');
      await user.click(screen.getByRole('button', { name: 'Create key' }));

      expect(mocks.createSystemKey).not.toHaveBeenCalled();
      expect(name).toHaveAttribute('aria-invalid', 'true');
      expect(describedError(name)).toHaveTextContent('Enter a name.');
      expect(name.closest('[data-slot=field]')).toContainElement(
        describedError(name),
      );
      expect(name).toHaveFocus();
      expectNoErrorAboveActions();
    });

    it("shows a server error under the field it names, and any other at the form's top", async () => {
      const user = userEvent.setup();
      const scrolled: Element[] = [];
      HTMLElement.prototype.scrollIntoView = function (this: Element) {
        scrolled.push(this);
      };
      mocks.createSystemKey.mockRejectedValueOnce(serverError('EMPTY_SCOPE'));
      await renderUi(<SystemKeyCreatePage />);
      // On a phone the table is taller than the screen.
      const table = await screen.findByRole('group', {
        name: 'What it can do',
      });
      table.getBoundingClientRect = () => new DOMRect(0, 0, 390, 2000);
      await user.type(
        await screen.findByRole('textbox', { name: /Name/ }),
        'Sync',
      );
      await user.click(screen.getByRole('button', { name: 'Create key' }));

      const permissions = await screen.findByRole('group', {
        name: 'What it can do',
      });
      await waitFor(() =>
        expect(describedError(permissions)).toHaveTextContent(
          'Choose at least one permission.',
        ),
      );
      await waitFor(() => expect(permissions).toHaveFocus());
      // The message below the tall table is brought into view, not the table's middle.
      expect(scrolled.at(-1)).toBe(describedError(permissions));

      mocks.createSystemKey.mockRejectedValueOnce(
        serverError('SYSTEM_KEY_SCOPE'),
      );
      await user.click(screen.getByRole('button', { name: 'Create key' }));
      const alert = await screen.findByText(/A system key acts as no member/);
      const formAlert = alert.closest('[data-slot=alert]');
      expect(formAlert?.parentElement?.firstElementChild).toBe(formAlert);
      await waitFor(() => expect(formAlert).toHaveFocus());
      expectNoErrorAboveActions();
    });
  });

  it('lists key options twenty at a time and loads them to the end even when a key is added while paging', async () => {
    const user = userEvent.setup();
    const keys: KeyOption[] = Array.from({ length: 25 }, (_, index) => ({
      id: `k${index + 1}`,
      title: `Key ${index + 1}`,
    }));
    const pages: [string, number][] = [];
    const search = vi.fn(async (query: string, page: number) => {
      pages.push([query, page]);
      const matching = keys.filter((key) => key.title.endsWith(query));
      return {
        items: matching.slice((page - 1) * 20, page * 20),
        total: matching.length,
      };
    });
    function Picker(): ReactElement {
      const [value, setValue] = useState('');
      return (
        <KeyOptionPicker
          value={value}
          onChange={(id) => setValue(id ?? '')}
          search={search}
          label='System key'
        />
      );
    }
    await renderUi(<Picker />);
    const more = await screen.findByRole('button', {
      name: 'Load more (20 of 25)',
    });
    // A key added at the front pushes Key 20 onto the second page, which then ends short of the new total.
    keys.unshift({ id: 'k0', title: 'Key 0' });
    await user.click(more);
    expect(await screen.findByText('Key 25')).toBeVisible();
    expect(await screen.findByText('Key 0')).toBeVisible();
    expect(screen.getAllByText('Key 20')).toHaveLength(1);
    expect(
      screen.queryByRole('button', { name: /Load more/ }),
    ).not.toBeInTheDocument();

    await user.type(screen.getByRole('textbox', { name: 'System key' }), '5');
    expect(await screen.findByText('Key 15')).toBeVisible();
    expect(screen.queryByText('Key 20')).not.toBeInTheDocument();
    expect(pages.at(-1)).toEqual(['5', 1]);
    await user.click(screen.getByText('Key 15'));
    expect(screen.getByText('Key 15')).toBeVisible();
    expect(
      screen.queryByRole('textbox', { name: 'System key' }),
    ).not.toBeInTheDocument();
  });

  it('starts key options again from the first page when a search is cleared before its results arrive', async () => {
    const user = userEvent.setup();
    const keys: KeyOption[] = Array.from({ length: 45 }, (_, index) => ({
      id: `k${index + 1}`,
      title: `Key ${index + 1}`,
    }));
    const pages: [string, number][] = [];
    let release: (() => void) | undefined;
    const search = vi.fn(async (query: string, page: number) => {
      pages.push([query, page]);
      // The first page after the search is cleared is held until the test lets it through.
      if (pages.length > 2 && query === '' && page === 1)
        await new Promise<void>((resolve) => {
          release = resolve;
        });
      const matching = keys.filter((key) => key.title.endsWith(query));
      return {
        items: matching.slice((page - 1) * 20, page * 20),
        total: matching.length,
      };
    });
    await renderUi(
      <KeyOptionPicker
        value=''
        onChange={() => undefined}
        search={search}
        label='System key'
      />,
    );
    await user.click(
      await screen.findByRole('button', { name: 'Load more (20 of 45)' }),
    );
    expect(
      await screen.findByRole('button', { name: 'Load more (40 of 45)' }),
    ).toBeVisible();
    const box = screen.getByRole('textbox', { name: 'System key' });
    await user.type(box, '5');
    await user.clear(box);
    await waitFor(() => expect(release).toBeDefined());
    expect(screen.queryByText('Key 40')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Load more/ }),
    ).not.toBeInTheDocument();

    release?.();
    expect(
      await screen.findByRole('button', { name: 'Load more (20 of 45)' }),
    ).toBeVisible();
    expect(screen.queryByText('Key 21')).not.toBeInTheDocument();
    expect(pages.at(-1)).toEqual(['', 1]);
    expect(pages.some(([, page]) => page === 3)).toBe(false);
  });

  it('loads more key options after one is picked while a next page is on its way and the picker is opened again', async () => {
    const user = userEvent.setup();
    const keys: KeyOption[] = Array.from({ length: 45 }, (_, index) => ({
      id: `k${index + 1}`,
      title: `Key ${index + 1}`,
    }));
    let release: (() => void) | undefined;
    let held = true;
    const search = vi.fn(async (_query: string, page: number) => {
      // The first second page is held until the test lets it through, after the picker is opened again.
      if (page === 2 && held) {
        held = false;
        await new Promise<void>((resolve) => {
          release = resolve;
        });
      }
      return { items: keys.slice((page - 1) * 20, page * 20), total: 45 };
    });
    function Picker(): ReactElement {
      const [value, setValue] = useState('');
      return (
        <KeyOptionPicker
          value={value}
          onChange={(id) => setValue(id ?? '')}
          search={search}
          label='System key'
        />
      );
    }
    await renderUi(<Picker />);
    await user.click(
      await screen.findByRole('button', { name: 'Load more (20 of 45)' }),
    );
    await waitFor(() => expect(release).toBeDefined());
    await user.click(screen.getByText('Key 3'));
    await user.click(screen.getByRole('button', { name: 'Change' }));
    expect(
      await screen.findByRole('button', { name: 'Load more (20 of 45)' }),
    ).toBeEnabled();
    release?.();
    await user.click(
      screen.getByRole('button', { name: 'Load more (20 of 45)' }),
    );
    expect(
      await screen.findByRole('button', { name: 'Load more (40 of 45)' }),
    ).toBeEnabled();
  });

  it('starts a personal key from a template without the actions the table marks high risk', async () => {
    const orders = { type: 'resource', id: 'orders' };
    const invoices = { type: 'resource', id: 'invoices' };
    const captured: { form?: ReturnType<typeof usePersonalKeyForm> } = {};
    function Form(): ReactElement {
      const { t } = useTranslation(API_KEYS_NAMESPACE);
      const model = usePersonalKeyForm(t, {
        grantable: {
          ...grantable,
          templates: [
            {
              id: 'shop.ci',
              title: 'CI',
              description: null,
              expiresInDays: 30,
              permissions: {
                grants: [
                  {
                    resource: orders,
                    actions: [{ action: 'view' }, { action: 'purge' }],
                  },
                  { resource: invoices, actions: [{ action: 'purge' }] },
                ],
              },
              pick: [],
            },
          ],
        },
        onCreated: () => undefined,
      });
      useEffect(() => {
        captured.form = model;
      });
      return <output>{JSON.stringify(model.grants)}</output>;
    }
    await renderUi(<Form />);
    act(() =>
      captured.form!.updateRisky([
        { resource: orders, action: 'purge' },
        { resource: invoices, action: 'purge' },
      ]),
    );
    act(() => captured.form!.applyTemplate('shop.ci'));
    expect(captured.form!.grants).toEqual([
      { resource: orders, actions: [{ action: 'view' }] },
    ]);
    expect(captured.form!.template).toBe('shop.ci');
  });

  it('names the default owner of a new system key and pages the people to choose from', async () => {
    const captured: { form?: ReturnType<typeof useSystemKeyForm> } = {};
    function Owner(): ReactElement {
      const { t } = useTranslation(API_KEYS_NAMESPACE);
      const model = useSystemKeyForm(t, {
        grantable: {
          unrestricted: true,
          grants: [],
          templates: [],
          objectSources: [],
          maxScopedKeyDays: null,
          defaultExpiresInDays: 365,
          mayCreate: true,
          allowSameAsMe: true,
        },
        onCreated: () => undefined,
      });
      useEffect(() => {
        captured.form = model;
      });
      return (
        <KeyOptionPicker
          value={model.ownerId ?? ''}
          onChange={model.setOwnerId}
          search={model.searchUsers}
          resolve={model.resolveUser}
          label='Owner'
        />
      );
    }
    await renderUi(<Owner />);
    // The signed-in person is the default owner, named from the session rather than shown by id.
    expect(await screen.findByText('Ada Admin')).toBeVisible();
    expect(screen.getByText('ada@example.com')).toBeVisible();
    expect(screen.queryByText('me')).not.toBeInTheDocument();
    expect(mocks.requests).toEqual([]);

    // Anyone else is named from the user directory.
    expect(await captured.form!.resolveUser('u7')).toEqual({
      id: 'u7',
      title: 'Grace',
      description: 'grace@example.com',
    });
    expect(await captured.form!.searchUsers('al', 2)).toEqual({
      items: [{ id: 'u1', title: 'Alan' }],
      total: 41,
    });
    expect(mocks.requests.at(-1)).toEqual({
      path: 'users',
      query: { q: 'al', page: '2', pageSize: '20' },
    });
  });
});
