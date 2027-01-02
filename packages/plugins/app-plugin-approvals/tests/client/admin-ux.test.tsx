import {
  apiClientToken,
  PageBreadcrumbProvider,
  realtimeClientToken,
  usePageBreadcrumbLevels,
} from '@nocobase/app-client';
import {
  AuthorizationClient,
  authorizationClientToken,
} from '@nocobase/app-plugin-authorization/client';
import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { useState, type ReactElement } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { describe, expect, it, vi } from 'vitest';

import {
  ApprovalSlotContext,
  useApprovalSlots,
  type AdminFlowStateProps,
  type ApprovalClientSlots,
} from '../../client/extensions/slots.js';
import ApprovalFlowsListPage from '../../client/pages/admin/list-content.js';
import ApprovalManagementHome from '../../client/pages/admin/home-content.js';
import { AdminSections } from '../../client/pages/admin/sections.js';
import approvalFlows from '../../client/plugin.js';
import { PACKAGE_NAME } from '../../shared/names.js';
import { withoutRetries } from '../helpers/without-retries.js';

function Breadcrumb(): ReactElement {
  const levels = usePageBreadcrumbLevels() ?? [];
  return (
    <nav aria-label='Breadcrumb'>
      {levels.map((level) => level.label).join(' / ')}
    </nav>
  );
}

function WithAdminSection({
  visible,
  children,
}: {
  visible: boolean;
  children: ReactElement;
}): ReactElement {
  const base = useApprovalSlots();
  const slots: ApprovalClientSlots = {
    ...base,
    adminSections: [
      {
        key: 'tools',
        path: '/settings/approvals/tools',
        labelKey: 'admin.sections.documents',
        namespace: PACKAGE_NAME,
        useVisible: () => visible,
      },
    ],
  };
  return (
    <ApprovalSlotContext.Provider value={slots}>
      {children}
    </ApprovalSlotContext.Provider>
  );
}

const grants = (flows: string[], documents: string[] = []) => ({
  data: {
    unrestricted: false,
    permissions: [
      {
        resource: { type: 'resource', id: 'approvalFlows.flows' },
        actions: flows,
      },
      {
        resource: { type: 'resource', id: 'approvalFlows.documents' },
        actions: documents,
      },
    ],
  },
});

const pendingFlow = {
  id: 1,
  key: 'leave',
  name: 'Leave request',
  category: 'HR',
  description: null,
  icon: null,
  enabled: false,
  inFlight: 0,
  unassigned: 0,
  initiators: { all: true, roles: [], users: [] },
  currentVersion: {
    id: 11,
    no: 1,
    revision: 3,
    state: 'pendingActivation',
    current: true,
    referenced: false,
    inFlight: 0,
    source: 'draft',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  otherVersions: [],
  problems: { errors: 0, warnings: 0 },
};

function setupApp(
  element: ReactElement,
  route: string,
  handler: (call: ApiCall) => unknown,
) {
  return renderWithApp(element, {
    route,
    namespace: PACKAGE_NAME,
    plugins: [approvalFlows()],
    fetch: answerApi(handler),
    services: (app) => {
      app.container.singleton(
        authorizationClientToken,
        (resolver) => new AuthorizationClient(resolver.resolve(apiClientToken)),
      );
      const realtime = app.container.resolve(realtimeClientToken);
      vi.spyOn(realtime, 'watch').mockImplementation(() => ({
        state: 'subscribed',
        error: undefined,
        retry: () => {},
        close: () => {},
      }));
    },
  });
}

function Address(): ReactElement {
  const { pathname, search } = useLocation();
  return <p>{pathname + search}</p>;
}

describe('approval management entry', () => {
  it.each([
    ['flows first', ['view'], ['view'], true, '/settings/approvals/flows'],
    ['items without flows', [], ['view'], true, '/settings/approvals/items'],
    ['an extension tab', [], [], true, '/settings/approvals/tools'],
  ])(
    'opens the first tab the person may view: %s',
    async (_name, flows, documents, visible, expected) => {
      setupApp(
        <WithAdminSection visible={visible}>
          <Routes>
            <Route
              path='/settings/approvals'
              element={<ApprovalManagementHome />}
            />
            <Route path='*' element={<Address />} />
          </Routes>
        </WithAdminSection>,
        '/settings/approvals?from=menu',
        (call) =>
          call.path.includes('permissions')
            ? grants(flows, documents)
            : { data: {} },
      );
      expect(await screen.findByText(`${expected}?from=menu`)).toBeTruthy();
    },
  );

  it('says what is missing when the page grant is all the person holds', async () => {
    setupApp(
      <WithAdminSection visible={false}>
        <Routes>
          <Route
            path='/settings/approvals'
            element={<ApprovalManagementHome />}
          />
          <Route path='*' element={<Address />} />
        </Routes>
      </WithAdminSection>,
      '/settings/approvals',
      (call) =>
        call.path.includes('permissions') ? grants([], []) : { data: {} },
    );
    expect(
      await screen.findByText('You cannot view anything here yet'),
    ).toBeTruthy();
    expect(screen.queryByText(/^\/settings\/approvals/)).toBeNull();
  });
});

describe('admin UX fixes', () => {
  it('shows failed first imports and identifies the version still in use', async () => {
    setupApp(
      <PageBreadcrumbProvider>
        <ApprovalFlowsListPage />
      </PageBreadcrumbProvider>,
      '/settings/approvals/flows',
      (call) => {
        if (call.path.includes('auth:me') || call.path.includes('permissions'))
          return grants(['view']);
        if (call.path === 'approvalFlows')
          return {
            data: [
              { ...pendingFlow, enabled: true },
              { ...pendingFlow, key: 'disabled', name: 'Expense report' },
            ],
            meta: {
              importFailures: [
                { key: 'leave', reason: 'Missing role' },
                { key: 'purchase', reason: 'Missing collection' },
                { key: 'disabled', reason: 'Missing supplier' },
              ],
            },
          };
        return { data: {} };
      },
    );
    expect((await screen.findByText(/Missing role/)).textContent).toContain(
      'Version 1 is still active',
    );
    expect(screen.getByText(/Could not import.*purchase/)).toBeTruthy();
    expect(screen.getByText('Missing collection')).toBeTruthy();
    expect(screen.getByText(/Could not import.*Expense report/)).toBeTruthy();
    expect(screen.getByText('Missing supplier')).toBeTruthy();
  });

  it('activates a pendingActivation flow from the base list switch and leaves the breadcrumb to the module', async () => {
    const calls: ApiCall[] = [];
    let activated = false;

    setupApp(
      <PageBreadcrumbProvider>
        <Breadcrumb />
        <Routes>
          <Route
            path='/settings/approvals/flows'
            element={<ApprovalFlowsListPage />}
          />
        </Routes>
      </PageBreadcrumbProvider>,
      '/settings/approvals/flows',
      (call) => {
        calls.push(call);
        if (call.path.includes('auth:me') || call.path.includes('permissions'))
          return grants(['view', 'publish', 'manage'], ['view']);
        if (call.path === 'approvalFlows' && call.method === 'GET')
          return {
            meta: { editable: true },
            data: [
              activated
                ? {
                    ...pendingFlow,
                    enabled: true,
                    currentVersion: {
                      ...pendingFlow.currentVersion,
                      state: 'active',
                    },
                  }
                : pendingFlow,
            ],
          };
        if (
          call.path === 'approvalFlows/leave/versions/1/enable' &&
          call.method === 'POST'
        ) {
          activated = true;
          return {
            data: {
              ...pendingFlow.currentVersion,
              state: 'active',
            },
          };
        }
        return { data: {} };
      },
    );

    const switchEl = await screen.findByRole('switch', {
      name: /Leave request/i,
    });
    expect(screen.getByLabelText('Breadcrumb')).toBeEmptyDOMElement();

    fireEvent.click(switchEl);

    await waitFor(() => {
      const activateCall = calls.find(
        (call) =>
          call.method === 'POST' &&
          call.path === 'approvalFlows/leave/versions/1/enable',
      );
      expect(activateCall).toBeDefined();
      expect(activateCall?.json).toMatchObject({
        revision: 3,
        enableFlow: true,
      });
    });
  });

  it('keeps a failed first load apart from having no approval, and clears a search that matches none', async () => {
    let fail = true;
    await setupApp(
      withoutRetries(
        <Routes>
          <Route
            path='/settings/approvals/flows'
            element={<ApprovalFlowsListPage />}
          />
        </Routes>,
      ),
      '/settings/approvals/flows?q=nothing',
      (call) => {
        if (call.path.includes('permissions'))
          return grants(['view', 'publish', 'manage'], ['view']);
        if (call.path === 'approvalFlows')
          return fail
            ? Response.json({}, { status: 503 })
            : { meta: { editable: true }, data: [pendingFlow] };
        return { data: {} };
      },
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The approvals could not be loaded',
    );
    expect(screen.queryByText('No approvals yet')).toBeNull();
    expect(screen.queryByRole('searchbox')).toBeNull();
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('No approval matches')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(
      await screen.findByRole('switch', { name: /Leave request/i }),
    ).toBeInTheDocument();
  });

  it('lets an extension replace the dialog that deletes an approval', async () => {
    function WithDeleteDialog(): ReactElement {
      const base = useApprovalSlots();
      return (
        <ApprovalSlotContext.Provider
          value={{
            ...base,
            deleteDialog: ({ flowKey }) => <p>{flowKey} is used by Trip</p>,
          }}
        >
          <ApprovalFlowsListPage />
        </ApprovalSlotContext.Provider>
      );
    }
    setupApp(<WithDeleteDialog />, '/settings/approvals/flows', (call) => {
      if (call.path.includes('permissions'))
        return grants(['view', 'publish', 'manage', 'delete'], ['view']);
      if (call.path === 'approvalFlows')
        return { meta: { editable: true }, data: [pendingFlow] };
      return { data: {} };
    });
    fireEvent.click(
      await screen.findByRole('button', { name: /Leave request/ }),
    );
    fireEvent.click(await screen.findByRole('menuitem', { name: /Delete/ }));
    expect(await screen.findByText('leave is used by Trip')).toBeVisible();
  });

  it('shows AdminSections when documents permission is absent but extension tab is visible', async () => {
    setupApp(
      <WithAdminSection visible>
        <AdminSections value='flows' count={2} />
      </WithAdminSection>,
      '/settings/approvals/flows',
      (call) => {
        if (call.path.includes('permissions')) return grants(['view'], []);
        return { data: {} };
      },
    );

    await waitFor(() => {
      expect(screen.getByRole('tablist')).toBeTruthy();
    });
    expect(screen.getAllByRole('tab')).toHaveLength(2);
  });

  it('hides AdminSections when only one tab is visible', async () => {
    setupApp(
      <WithAdminSection visible={false}>
        <AdminSections value='flows' count={2} />
      </WithAdminSection>,
      '/settings/approvals/flows',
      (call) => {
        if (call.path.includes('permissions')) return grants(['view'], []);
        return { data: {} };
      },
    );

    await waitFor(() => {
      expect(screen.queryByRole('tablist')).toBeNull();
    });
  });

  it('filters by clicking a category badge, clears search explicitly, and uses Enabled header with a switch', async () => {
    const flows = [
      {
        ...pendingFlow,
        key: 'leave',
        name: 'Leave request',
        category: 'HR',
        enabled: true,
        initiators: { allUsers: true, roles: [], users: [] },
        currentVersion: { ...pendingFlow.currentVersion, state: 'active' },
      },
      {
        ...pendingFlow,
        id: 2,
        key: 'expense',
        name: 'Expense claim',
        category: 'Finance',
        enabled: false,
        initiators: { allUsers: true, roles: [], users: [] },
      },
    ];
    setupApp(
      <Routes>
        <Route
          path='/settings/approvals/flows'
          element={<ApprovalFlowsListPage />}
        />
      </Routes>,
      '/settings/approvals/flows',
      (call) => {
        if (call.path.includes('permissions'))
          return grants(['view', 'publish', 'manage'], ['view']);
        if (call.path === 'approvalFlows')
          return { meta: { editable: true }, data: flows };
        return { data: {} };
      },
    );

    expect(
      await screen.findByRole('columnheader', { name: 'Enabled' }),
    ).toBeInTheDocument();
    const expenseRow = screen.getByText('Expense claim').closest('tr')!;
    expect(
      within(expenseRow).getByRole('switch', { name: 'Enable Expense claim' }),
    ).not.toBeChecked();
    expect(within(expenseRow).queryByText('Disabled')).toBeNull();

    // Clicking the category pill toggles category filtering and offers a one-click reset.
    const hrButton = within(
      screen.getByText('Leave request').closest('tr')!,
    ).getByRole('button', { name: 'HR' });
    fireEvent.click(hrButton);
    await waitFor(() => expect(screen.queryByText('Expense claim')).toBeNull());
    expect(screen.getByText('1 of 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByText('Expense claim')).toBeInTheDocument();

    // Typing in the search box shows an explicit clear-search button.
    const searchBox = screen.getByRole('searchbox', {
      name: 'Search by name, key or description',
    });
    fireEvent.change(searchBox, { target: { value: 'Expense' } });
    await waitFor(() => expect(screen.queryByText('Leave request')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(await screen.findByText('Leave request')).toBeInTheDocument();
    expect(searchBox).toHaveValue('');
    expect(searchBox).toHaveFocus();
  });

  it.each([
    ['desktop', false],
    ['phone', true],
  ])(
    'filters from the metric tiles and only links records a person may view on %s',
    async (_name, phone) => {
      const flows = [
        {
          ...pendingFlow,
          enabled: true,
          inFlight: 3,
          initiators: { allUsers: true, roles: [], users: [] },
          currentVersion: { ...pendingFlow.currentVersion, state: 'active' },
          otherVersions: [{ ...pendingFlow.currentVersion, id: 12, no: 2 }],
        },
        {
          ...pendingFlow,
          id: 2,
          key: 'expense',
          name: 'Expense claim',
          initiators: { roles: [], users: [] },
        },
      ];
      const renderView = (documents: string[]) =>
        setupApp(
          <Routes>
            <Route
              path='/settings/approvals/flows'
              element={<ApprovalFlowsListPage />}
            />
            <Route path='*' element={<Address />} />
          </Routes>,
          '/settings/approvals/flows',
          (call) => {
            if (call.path.includes('permissions'))
              return grants(['view'], documents);
            if (call.path === 'approvalFlows')
              return { meta: { editable: false }, data: flows };
            return { data: {} };
          },
        );
      const inProgress = phone ? /In progress/ : /Approvals in progress/;
      if (phone)
        vi.stubGlobal('matchMedia', (media: string) => ({
          matches: media === '(max-width: 767px)',
          media,
          addEventListener: () => {},
          removeEventListener: () => {},
        }));
      try {
        const view = await renderView(['view']);
        await screen.findByText('Leave request');
        for (const [label, hidden] of [
          [/Enabled/, 'Expense claim'],
          [/With drafts/, 'Expense claim'],
          [/Needs attention/, 'Leave request'],
        ] as const) {
          const tile = screen.getByRole('button', {
            name: label,
            pressed: false,
          });
          fireEvent.click(tile);
          await waitFor(() => expect(screen.queryByText(hidden)).toBeNull());
          expect(tile).toHaveAttribute('aria-pressed', 'true');
          fireEvent.click(tile);
          expect(await screen.findByText(hidden)).toBeInTheDocument();
          expect(tile).toHaveAttribute('aria-pressed', 'false');
        }
        fireEvent.click(screen.getByRole('button', { name: inProgress }));
        expect(
          await screen.findByText('/settings/approvals/items'),
        ).toBeInTheDocument();
        view.unmount();

        await renderView([]);
        await screen.findByText('Leave request');
        expect(screen.queryByRole('button', { name: inProgress })).toBeNull();
        expect(document.querySelector('a[href*="/items"]')).toBeNull();
      } finally {
        vi.unstubAllGlobals();
      }
    },
  );

  it('lets an extension reuse the list switch and keeps clicks in its dialog off the row', async () => {
    const saved = vi.fn();
    function ConfirmedState({ render }: AdminFlowStateProps): ReactElement {
      const [checked, setChecked] = useState(true);
      const [asking, setAsking] = useState(false);
      return (
        <>
          {render?.({
            checked,
            busy: false,
            disabled: false,
            onChange: () => setAsking(true),
          })}
          {asking ? (
            <button
              type='button'
              onClick={() => {
                saved();
                setChecked(false);
              }}
            >
              Confirm
            </button>
          ) : null}
        </>
      );
    }
    function WithState({ children }: { children: ReactElement }): ReactElement {
      const base = useApprovalSlots();
      return (
        <ApprovalSlotContext.Provider
          value={{ ...base, adminFlowState: ConfirmedState }}
        >
          {children}
        </ApprovalSlotContext.Provider>
      );
    }
    setupApp(
      <WithState>
        <Routes>
          <Route
            path='/settings/approvals/flows'
            element={<ApprovalFlowsListPage />}
          />
          <Route path='*' element={<Address />} />
        </Routes>
      </WithState>,
      '/settings/approvals/flows',
      (call) => {
        if (call.path.includes('permissions'))
          return grants(['view', 'publish']);
        if (call.path === 'approvalFlows')
          return {
            meta: { editable: true },
            data: [
              {
                ...pendingFlow,
                initiators: { allUsers: true, roles: [], users: [] },
              },
            ],
          };
        return { data: {} };
      },
    );

    // The switch follows the extension's state, not the row's (which is disabled).
    const control = await screen.findByRole('switch', {
      name: 'Enable Leave request',
    });
    expect(control).toBeChecked();
    fireEvent.click(control);
    fireEvent.click(await screen.findByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(control).not.toBeChecked());
    expect(saved).toHaveBeenCalledOnce();
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('shows Status header and read-only badges without publish permission on desktop and mobile', async () => {
    const flows = [
      {
        ...pendingFlow,
        enabled: true,
        initiators: { allUsers: true, roles: [], users: [] },
        currentVersion: { ...pendingFlow.currentVersion, state: 'active' },
      },
      {
        ...pendingFlow,
        id: 2,
        key: 'expense',
        name: 'Expense claim',
        category: 'Finance',
        enabled: false,
        initiators: { allUsers: true, roles: [], users: [] },
      },
    ];
    const renderView = () =>
      setupApp(
        <Routes>
          <Route
            path='/settings/approvals/flows'
            element={<ApprovalFlowsListPage />}
          />
        </Routes>,
        '/settings/approvals/flows',
        (call) => {
          if (call.path.includes('permissions'))
            return grants(['view'], ['view']);
          if (call.path === 'approvalFlows')
            return { meta: { editable: false }, data: flows };
          return { data: {} };
        },
      );

    const desktop = await renderView();
    expect(
      await screen.findByRole('columnheader', { name: 'Status' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('switch')).toBeNull();
    expect(
      within(screen.getByText('Leave request').closest('tr')!).getByText(
        'Enabled',
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByText('Expense claim').closest('tr')!).getByText(
        'Disabled',
      ),
    ).toBeInTheDocument();
    desktop.unmount();

    vi.stubGlobal('matchMedia', (media: string) => ({
      matches: media === '(max-width: 767px)',
      media,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    try {
      await renderView();
      const card = (await screen.findByText('Expense claim')).closest('li')!;
      expect(screen.queryByRole('table')).toBeNull();
      expect(screen.queryByRole('switch')).toBeNull();
      expect(within(card).getByText('Disabled')).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('renders compact mobile cards with a direct switch, no duplicate menu switch, and inline clear filters', async () => {
    const calls: ApiCall[] = [];
    const flows = [
      {
        ...pendingFlow,
        enabled: false,
        initiators: { allUsers: true, roles: [], users: [] },
      },
      {
        ...pendingFlow,
        id: 2,
        key: 'expense',
        name: 'Expense claim',
        category: 'Finance',
        enabled: true,
        inFlight: 3,
        initiators: { allUsers: true, roles: [], users: [] },
        currentVersion: { ...pendingFlow.currentVersion, state: 'active' },
      },
    ];
    vi.stubGlobal('matchMedia', (media: string) => ({
      matches: media === '(max-width: 767px)',
      media,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    try {
      setupApp(
        <Routes>
          <Route
            path='/settings/approvals/flows'
            element={<ApprovalFlowsListPage />}
          />
          <Route path='*' element={<Address />} />
        </Routes>,
        '/settings/approvals/flows',
        (call) => {
          calls.push(call);
          if (call.path.includes('permissions'))
            return grants(['view', 'publish', 'manage'], ['view']);
          if (call.path === 'approvalFlows' && call.method === 'GET')
            return { meta: { editable: true }, data: flows };
          if (
            call.path === 'approvalFlows/leave/versions/1/enable' &&
            call.method === 'POST'
          ) {
            return {
              data: { ...pendingFlow.currentVersion, state: 'active' },
            };
          }
          return { data: {} };
        },
      );

      const leaveCard = (await screen.findByText('Leave request')).closest(
        'li',
      )!;
      expect(screen.queryByRole('table')).toBeNull();

      // Toggling the card switch activates the flow without opening the card.
      const cardSwitch = within(leaveCard).getByRole('switch', {
        name: /Leave request/i,
      });
      fireEvent.click(cardSwitch);
      await waitFor(() => {
        expect(
          calls.some(
            (call) =>
              call.method === 'POST' &&
              call.path === 'approvalFlows/leave/versions/1/enable',
          ),
        ).toBe(true);
      });
      expect(screen.getByText('Leave request')).toBeInTheDocument();

      // The row menu omits any duplicate enable switch.
      fireEvent.click(
        within(leaveCard).getByRole('button', {
          name: 'More actions for Leave request',
        }),
      );
      expect(
        await screen.findByRole('menuitem', { name: 'Design the flow' }),
      ).toBeInTheDocument();
      expect(screen.queryByRole('menuitemcheckbox')).toBeNull();

      // Searching on mobile shows inline result count and Clear filters.
      fireEvent.change(
        screen.getByRole('searchbox', {
          name: 'Search by name, key or description',
        }),
        { target: { value: 'Expense' } },
      );
      await waitFor(() =>
        expect(screen.queryByText('Leave request')).toBeNull(),
      );
      expect(screen.getByText('1 of 2')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
      expect(await screen.findByText('Leave request')).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
