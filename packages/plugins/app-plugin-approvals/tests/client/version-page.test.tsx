// The community version page (no Pro designer installed): the designer's tabs read-only, the basic information, the
// flow with its branches, the fields, the notifications and approvals, and what each permission shows. Also the access requirements the pages
// share (`useFlowAccess`).
import { apiClientToken, realtimeClientToken } from '@nocobase/app-client';
import {
  AuthorizationClient,
  authorizationClientToken,
} from '@nocobase/app-plugin-authorization/client';
import {
  UserScopeTypeRegistry,
  userScopeTypesToken,
} from '@nocobase/app-plugin-users/client';
import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import type { ServiceContainer } from '@nocobase/service-provider';
import { BadgeCheck } from 'lucide-react';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Route, Routes } from 'react-router';
import { describe, expect, it, onTestFinished, vi } from 'vitest';

import {
  ApprovalSlotContext,
  useApprovalSlots,
  type FlowDescriber,
} from '../../client/extensions/slots.js';
import { ApprovalDisplay } from '../../client/designer/approval-display.js';
import { readFlow } from '../../client/designer/flow-model.js';
import { FlowListView } from '../../client/designer/flow-list-view.js';
import { useFlowAccess } from '../../client/hooks/use-flow-access.js';
import ApprovalAdminListPage from '../../client/pages/admin/list-content.js';
import VersionPage from '../../client/pages/admin/version-page.js';
import locales from '../../client/locales/index.js';
import approvalFlows from '../../client/plugin.js';
import type {
  ApprovalFlowListItem,
  ApprovalFlowOverview,
  ApprovalVersionDetail,
  ApprovalVersionView,
} from '../../shared/management-views.js';
import { PACKAGE_NAME } from '../../shared/names.js';

const ALICE = { id: '11', nickname: 'Alice' };
const BOB = { id: '12', nickname: 'Bob' };
const CAROL = { id: '13', nickname: 'Carol' };

const flow = {
  start: { initiators: [{ type: 'role', params: { roles: ['member'] } }] },
  nodes: [
    { key: 'lead', type: 'approve', assignee: { type: 'env' } },
    {
      key: 'route',
      type: 'branch',
      name: 'node.route',
      branches: [
        {
          key: 'large',
          name: 'Large amounts',
          when: 'amount > 1000',
          nodes: [
            {
              key: 'finance',
              type: 'handle',
              name: 'Finance check',
              assignee: { type: 'env' },
            },
          ],
        },
        { key: 'other', else: true, nodes: [] },
      ],
    },
    {
      key: 'gm',
      type: 'approve',
      name: 'General manager',
      assignee: { type: 'users', params: { userIds: ['13'] } },
    },
  ],
};

function view(
  no: number,
  overrides: Partial<ApprovalVersionView> = {},
): ApprovalVersionView {
  return {
    id: String(no),
    no,
    referenced: false,
    frozen: false,
    revision: no,
    firstUsedAt: null,
    hash: `h${no}`,
    source: 'import',
    state: 'ready',
    current: false,
    author: null,
    viaAgent: false,
    message: null,
    origin: null,
    createdAt: '2026-12-01T08:00:00.000Z',
    inFlight: 0,
    ...overrides,
  };
}

function detail(
  version: ApprovalVersionView,
  env: ApprovalVersionDetail['env'],
): ApprovalVersionDetail {
  return {
    ...version,
    dataAccess: [],
    latestTest: {
      runId: null,
      status: 'notRun',
      revision: version.revision,
      passed: 0,
      failed: 0,
      incomplete: false,
    },
    files: {
      'approval.json': JSON.stringify({
        name: 'Business trip',
        category: 'Travel',
        description: 'Book trips here',
        title: 'Trip {{amount}}',
        numbering: 'BT-{{YYYY}}-{{000}}',
        summary: ['amount'],
      }),
      'flow.json': JSON.stringify(flow),
      'locales/en-US.json': JSON.stringify({
        node: { lead: 'Team lead', route: 'By amount' },
        field: { amount: 'Amount', expenseType: 'Expense type' },
        // As in the expense claim example: the values are Chinese and the locale files carry their labels.
        'option.expenseType.差旅': 'Travel',
        'option.expenseType.招待': 'Entertainment',
        'option.expenseType.办公': 'Office',
      }),
      'locales/ja-JP.json': JSON.stringify({
        'option.expenseType.差旅': '出張',
      }),
      'model.json': JSON.stringify({
        fields: [
          { name: 'amount', type: 'decimal' },
          { name: 'reason', type: 'string' },
          {
            name: 'expenseType',
            type: 'enum',
            values: ['差旅', '招待', '办公', '其他'],
          },
        ],
      }),
      'permissions.json': JSON.stringify({
        fields: {
          amount: { start: 'req', resubmit: 'edit', lead: 'read' },
          reason: { start: 'edit', finance: 'edit' },
        },
      }),
      'notifications.json': JSON.stringify({
        events: { todo: { email: false } },
      }),
    },
    env,
    missing: [],
  };
}

const V1 = view(1, { current: true });
const V2 = view(2, { state: 'pendingActivation' });

const overview: ApprovalFlowOverview = {
  settingsRevision: 1,
  key: 'trip',
  name: 'Business trip',
  enabled: true,
  currentVersion: V1,
  otherVersions: [V2],
  missingPeople: false,
  uiBroken: null,
  inFlight: 0,
  timeZone: 'Asia/Shanghai',
};

interface Server {
  readonly flows: readonly string[];
  readonly documents?: readonly string[];
  readonly calls: ApiCall[];
  readonly overview?: Partial<ApprovalFlowOverview>;
  readonly details?: Record<number, ApprovalVersionDetail>;
  readonly list?: readonly ApprovalFlowListItem[];
}

const defaultDetails = (): Record<number, ApprovalVersionDetail> => ({
  1: detail(V1, { nodes: { lead: { users: [ALICE] } } }),
  2: detail(V2, { nodes: { lead: { users: [BOB] } } }),
});

/** Version 1 with an event before submission and one after the team lead acts. */
const withEvents = (): ApprovalVersionDetail => {
  const base = detail(V1, { nodes: { lead: { users: [ALICE] } } });
  const none = {
    reads: [],
    writes: [],
    functions: [],
    setFields: [],
    setsRefKey: false,
  };
  return {
    ...base,
    files: {
      ...base.files,
      'hooks/beforeStart.ts': '// budget-code',
      'hooks/node.lead.afterAct.ts': '// record-code',
    },
    hookManifest: [
      {
        id: 'node.lead.afterAct',
        moment: 'node.lead.afterAct',
        scope: 'node',
        nodeKey: 'lead',
        blocking: false,
        file: 'hooks/node.lead.afterAct.ts',
        title: 'Record the decision',
        detectedEffects: { ...none, writes: ['decisions'] },
      },
      {
        id: 'beforeStart',
        moment: 'beforeStart',
        scope: 'approval',
        blocking: true,
        file: 'hooks/beforeStart.ts',
        title: 'Check the budget',
        description: 'Refuses trips over budget',
        kind: 'validate',
        detectedEffects: {
          ...none,
          reads: ['budgets'],
          functions: ['trip.rate'],
          setFields: ['amount'],
        },
      },
    ],
  };
};

const answer = (server: Server) => (call: ApiCall) => {
  server.calls.push(call);
  const { path } = call;
  if (path === 'authorization/permissions')
    return {
      data: {
        unrestricted: false,
        permissions: [
          {
            resource: { type: 'resource', id: 'approvalFlows.flows' },
            actions: server.flows,
          },
          {
            resource: { type: 'resource', id: 'approvalFlows.documents' },
            actions: server.documents ?? [],
          },
        ],
      },
    };
  if (call.method === 'DELETE') return { data: null };
  if (path === 'approvalFlows' && server.list)
    return { data: server.list, meta: {} };
  const currentOverview = { ...overview, ...server.overview };
  if (path === 'approvalFlows/trip/overview') return { data: currentOverview };
  if (path === 'approvalFlows/trip/settings') {
    if (call.method === 'PATCH') {
      const body = call.json as
        { enabled?: boolean; revision?: number } | undefined;
      return {
        data: {
          key: 'trip',
          revision: (body?.revision ?? 1) + 1,
          enabled: body?.enabled ?? currentOverview.enabled,
          currentVersionId: currentOverview.currentVersion.id,
        },
      };
    }
    return {
      data: {
        key: 'trip',
        revision: 1,
        enabled: currentOverview.enabled,
        currentVersionId: currentOverview.currentVersion.id,
      },
    };
  }
  if (path === 'approvalFlows/trip/versions')
    return { data: [V2, V1], meta: { page: 1, pageSize: 20, count: 2 } };
  if (path === 'approvalFlows/documents')
    return { data: [], meta: { total: 0, page: 1, pageSize: 20, counts: {} } };
  if (path === 'approvalFlows/people') return { data: [ALICE, BOB, CAROL] };
  if (path === 'notifications/preferences')
    return { data: { channelTypes: ['in-app', 'email'] } };
  if (path === 'approvalFlows/noticeTemplates')
    // The application words the new task's in-app title itself; its body stays built in.
    return {
      data: {
        todo: { 'in-app': { 'en-US': { title: 'Task: {{document.title}}' } } },
      },
    };
  if (path === 'approvalFlows/roles')
    return { data: [{ key: 'member', title: 'Members' }] };
  if (path === 'approvalFlows/functions')
    return { data: [{ name: 'trip.rate', title: 'Look up a rate' }] };
  if (path === 'approvalFlows/trip/initiators')
    return { data: [], meta: { total: 4, page: 1, pageSize: 1 } };
  const one = /^approvalFlows\/trip\/versions\/(\d+)$/.exec(path);
  if (one) {
    const found = (server.details ?? defaultDetails())[Number(one[1])];
    return found
      ? { data: found }
      : Response.json(
          {
            error: {
              status: 404,
              reason: 'VERSION_NOT_FOUND',
              message: 'Not found',
            },
          },
          { status: 404 },
        );
  }
  return Response.json({ data: [] });
};

async function open(
  route: string,
  server: Server,
  element?: ReactElement,
  locale?: string,
  register?: (app: { container: ServiceContainer }) => void,
) {
  return renderWithApp(
    element ?? (
      <>
        <Routes>
          <Route
            element={<VersionPage />}
            path='/settings/approvals/flows/:key/:version?/:tab?'
          />
        </Routes>
      </>
    ),
    {
      route,
      locale,
      namespace: PACKAGE_NAME,
      plugins: [approvalFlows()],
      fetch: answerApi(answer(server)),
      services: (app) => {
        app.container.singleton(
          authorizationClientToken,
          (resolver) =>
            new AuthorizationClient(resolver.resolve(apiClientToken)),
        );
        const realtime = app.container.resolve(realtimeClientToken);
        vi.spyOn(realtime, 'watch').mockImplementation(() => ({
          state: 'subscribed',
          error: undefined,
          retry: () => {},
          close: () => {},
        }));
        register?.(app);
      },
    },
  );
}

describe('community version page', () => {
  it('opens the dialog an extension deletes an approval with', async () => {
    function WithDeleteDialog(): ReactElement {
      const base = useApprovalSlots();
      return (
        <ApprovalSlotContext.Provider
          value={{
            ...base,
            deleteDialog: ({ flowKey, open: shown }) =>
              shown ? <p>{flowKey} is used by Purchase</p> : null,
          }}
        >
          <Routes>
            <Route
              element={<VersionPage />}
              path='/settings/approvals/flows/:key/:version?/:tab?'
            />
          </Routes>
        </ApprovalSlotContext.Provider>
      );
    }
    await open(
      '/settings/approvals/flows/trip/1/flow',
      {
        flows: ['view', 'publish', 'manage', 'configure', 'delete'],
        calls: [],
      },
      <WithDeleteDialog />,
    );
    fireEvent.click(
      await screen.findByRole('button', { name: /Business trip/ }),
    );
    fireEvent.click(
      await screen.findByRole('menuitem', { name: 'Delete approval' }),
    );
    expect(await screen.findByText('trip is used by Purchase')).toBeVisible();
  });

  it('draws the flow read-only with its branches, and shows the settings of the node chosen in the designer’s panel', async () => {
    await open('/settings/approvals/flows/trip/1/flow', {
      flows: ['view', 'publish', 'manage', 'configure'],
      calls: [],
    });
    // The designer's tabs, without a read-only label: reading only is what this edition does.
    expect(
      within((await screen.findAllByRole('tablist'))[0]!)
        .getAllByRole('tab')
        .map((tab) => tab.textContent),
    ).toEqual([
      'Basic information',
      'Form fields',
      'Flow design',
      'Notifications',
      'Events',
    ]);
    expect(screen.queryByText('Read only')).toBeNull();
    const diagram = await screen.findByRole('region', { name: 'Flow diagram' });
    expect(within(diagram).getByText('Team lead')).toBeVisible();
    expect(within(diagram).getByText('By amount')).toBeVisible();
    expect(within(diagram).getByText('Large amounts')).toBeVisible();
    expect(within(diagram).getByText('amount > 1000')).toBeVisible();
    expect(within(diagram).getByText('Finance check')).toBeVisible();
    expect(within(diagram).getByText('Default branch')).toBeVisible();
    expect(within(diagram).getByText('General manager')).toBeVisible();
    expect(screen.getByText('3 handling nodes, 1 conditions')).toBeVisible();

    // The start is chosen until another node is.
    const start = screen.getByRole('complementary', { name: 'Applicant' });
    expect(
      within(start).getByRole('combobox', {
        name: 'When no assignee is found',
      }),
    ).toHaveTextContent('Stop and report a configuration error');
    expect(
      within(start).getByRole('radio', { name: 'Only selected users' }),
    ).toBeChecked();
    expect(await within(start).findByText(/Members/)).toBeVisible();
    expect(
      within(start).getByRole('combobox', { name: 'Withdrawing' }),
    ).toHaveTextContent('Before the first node handles it');
    expect(
      within(start).getByRole('combobox', { name: 'Withdrawing' }),
    ).toBeDisabled();

    fireEvent.click(within(diagram).getByText('Team lead'));
    const lead = await screen.findByRole('complementary', {
      name: 'Team lead',
    });
    expect(within(lead).getByText('Chosen: Alice')).toBeVisible();
    expect(within(lead).getByRole('radio', { name: /Any one/ })).toBeChecked();
    expect(
      within(lead).getByRole('switch', { name: /Allow returning/ }),
    ).toHaveAttribute('aria-disabled', 'true');
    expect(
      within(lead)
        .getAllByRole('switch')
        .every((toggle) => toggle.getAttribute('aria-disabled') === 'true'),
    ).toBe(true);
    fireEvent.mouseDown(within(lead).getByRole('tab', { name: 'Fields' }));
    fireEvent.click(within(lead).getByRole('tab', { name: 'Fields' }));
    const amount = await within(lead).findByRole('group', { name: 'Amount' });
    expect(
      within(amount).getByRole('button', { name: /Read/ }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(within(amount).getByRole('button', { name: /Edit/ })).toBeDisabled();

    fireEvent.click(within(diagram).getByText('By amount'));
    const route = await screen.findByRole('complementary', {
      name: 'By amount',
    });
    expect(within(route).getByText('amount > 1000')).toBeVisible();
    expect(within(route).getByText('1 step')).toBeVisible();

    // Nothing on the community flow changes the definition: no inserting, adding branches or editing.
    expect(
      screen.queryByRole('button', { name: /add|insert|edit|delete|save/i }),
    ).toBeNull();
  });

  it('shows the settings an extension adds to a definition only through its describers', async () => {
    const extended = {
      ...flow,
      settings: { dedupe: true },
      nodes: [
        {
          key: 'vendor',
          type: 'verification',
          name: 'Verify vendor',
          config: 'Procurement',
        },
        ...flow.nodes.map((node) =>
          node.key === 'lead'
            ? { ...node, actions: { addSigner: 'back' } }
            : node,
        ),
      ],
    };
    const withExtension = (version: ApprovalVersionView) => {
      const found = detail(version, { nodes: { lead: { users: [ALICE] } } });
      return {
        ...found,
        files: { ...found.files, 'flow.json': JSON.stringify(extended) },
      };
    };
    const server: Server = {
      flows: ['view'],
      calls: [],
      details: { 1: withExtension(V1), 2: withExtension(V2) },
    };
    const page = (
      <Routes>
        <Route
          element={<VersionPage />}
          path='/settings/approvals/flows/:key/:version?/:tab?'
        />
      </Routes>
    );
    const leadPanel = async () => {
      const diagram = await screen.findByRole('region', {
        name: 'Flow diagram',
      });
      fireEvent.click(within(diagram).getByText('Team lead'));
      return {
        diagram,
        lead: await screen.findByRole('complementary', { name: 'Team lead' }),
      };
    };

    // Without the extension its settings are nowhere: no switch, no tag and no other way of deciding.
    const plain = await open('/settings/approvals/flows/trip/1/flow', server);
    const start = await screen.findByRole('complementary', {
      name: 'Applicant',
    });
    // Only the plugin's own switch: saving drafts.
    expect(within(start).getAllByRole('switch')).toHaveLength(1);
    const before = await leadPanel();
    expect(within(before.lead).getAllByRole('radio')).toHaveLength(2);
    expect(
      within(before.lead).queryByRole('switch', { name: /signers/i }),
    ).toBeNull();
    plain.unmount();

    const setting = (value: object | undefined, key: string): unknown =>
      (value as Record<string, unknown> | undefined)?.[key];
    const describer: FlowDescriber = {
      settlement: () => undefined,
      tags: (node) =>
        setting(node.actions, 'addSigner') ? ['Signers, back to me'] : [],
      methods: [{ value: 'vote', label: 'By vote', hint: 'Votes decide' }],
      flowSettings: (definition) => [
        {
          key: 'merge',
          label: 'Merge approvals',
          checked: setting(definition.settings, 'dedupe') === true,
        },
      ],
      nodeSettings: (node) => [
        {
          key: 'signers',
          label: 'Adding signers',
          checked: Boolean(setting(node.actions, 'addSigner')),
          detail: 'Then back to me',
        },
      ],
    };
    function WithExtension(): ReactElement {
      const base = useApprovalSlots();
      return (
        <ApprovalSlotContext.Provider
          value={{
            ...base,
            flowDescribers: [describer],
            nodeTypes: [
              {
                type: 'verification',
                icon: BadgeCheck,
                name: 'Verification',
                description: 'Check the vendor',
                defaultConfig: () => '',
                summary: (config) => String(config),
                tags: () => ['External review'],
                Settings: ({ config, readOnly }) => (
                  <p>
                    {readOnly ? 'Assigned to ' + String(config) : 'Editable'}
                  </p>
                ),
              },
            ],
          }}
        >
          {page}
        </ApprovalSlotContext.Provider>
      );
    }
    await open(
      '/settings/approvals/flows/trip/1/flow',
      server,
      <WithExtension />,
    );
    const merge = await screen.findByRole('switch', {
      name: /Merge approvals/,
    });
    expect(merge).toBeChecked();
    expect(merge).toHaveAttribute('aria-disabled', 'true');
    const after = await leadPanel();
    expect(
      within(after.diagram).getByText('Signers, back to me'),
    ).toBeVisible();
    expect(within(after.lead).getAllByRole('radio')).toHaveLength(3);
    expect(
      within(after.lead).getByRole('switch', { name: /Adding signers/ }),
    ).toBeChecked();
    expect(within(after.lead).getByText('Then back to me')).toBeVisible();
    expect(within(after.diagram).getByText('External review')).toBeVisible();
    // The plugin's summary is the card's line; its type name is not repeated.
    expect(within(after.diagram).getByText('Procurement')).toBeVisible();
    expect(within(after.diagram).queryByText('Verification')).toBeNull();
    fireEvent.click(within(after.diagram).getByText('Verify vendor'));
    expect(await screen.findByText('Assigned to Procurement')).toBeVisible();
  });

  it('says whom a condition type another plugin registers names, on the diagram, in the step’s details and in the node list', async () => {
    const leaders = {
      ...flow,
      nodes: flow.nodes.map((node) =>
        node.key === 'gm'
          ? { ...node, assignee: [{ type: 'team.leaders', params: { up: 2 } }] }
          : node,
      ),
    };
    const found = detail(V1, { nodes: { lead: { users: [ALICE] } } });
    const server: Server = {
      flows: ['view'],
      calls: [],
      details: {
        1: {
          ...found,
          files: { ...found.files, 'flow.json': JSON.stringify(leaders) },
        },
      },
    };
    await open(
      '/settings/approvals/flows/trip/1/flow',
      server,
      undefined,
      undefined,
      (app) => {
        const types = new UserScopeTypeRegistry();
        types.add<{ up: number }>({
          key: 'team.leaders',
          title: 'Team leaders',
          defaultParams: () => ({ up: 0 }),
          describe: ({ up }, { subject }) => `Leaders ${up} above ${subject}`,
          Editor: () => null,
        });
        app.container.singleton(userScopeTypesToken, () => types);
      },
    );
    const diagram = await screen.findByRole('region', { name: 'Flow diagram' });
    expect(
      within(diagram).getByText('Leaders 2 above the applicant'),
    ).toBeVisible();
    expect(within(diagram).queryByText(/team\.leaders/)).toBeNull();
    fireEvent.click(within(diagram).getByText('General manager'));
    const gm = await screen.findByRole('complementary', {
      name: 'General manager',
    });
    expect(within(gm).getByText('Leaders 2 above the applicant')).toBeVisible();
    fireEvent.click(screen.getByRole('tab', { name: 'Node list' }));
    const list = await screen.findByRole('region', { name: 'Flow' });
    expect(
      await within(list).findByRole('button', { name: /General manager/ }),
    ).toHaveTextContent('Leaders 2 above the applicant');
    expect(within(list).queryByText(/team\.leaders/)).toBeNull();
  });

  it('lists the nodes with the ones inside branches', async () => {
    await open('/settings/approvals/flows/trip/1/flow?view=list', {
      flows: ['view'],
      calls: [],
    });
    const list = await screen.findByRole('region', { name: 'Flow' });
    expect(
      await within(list).findByRole('textbox', {
        name: 'Search node, branch, role or person',
      }),
    ).toBeVisible();
    for (const name of ['Team lead', 'Finance check', 'General manager'])
      expect(within(list).getByText(name)).toBeVisible();
    expect(within(list).getByText('Large amounts')).toBeVisible();
    fireEvent.click(within(list).getByText('Finance check'));
    expect(
      await screen.findByRole('complementary', { name: 'Finance check' }),
    ).toBeVisible();
  });

  it('lists a plugin step with the people it names here, and finds it when they are missing', async () => {
    const send = (key: string, type: string) => ({
      key,
      type: 'courier',
      name: key,
      config: { to: [{ type }] },
    });
    const found = detail(V1, { nodes: { sent: { users: [ALICE] } } });
    const server: Server = {
      flows: ['view'],
      calls: [],
      details: {
        1: {
          ...found,
          files: {
            ...found.files,
            'flow.json': JSON.stringify({
              start: { allUsers: true },
              nodes: [
                send('sent', 'env'),
                send('nobody', 'env'),
                send('back', 'applicant'),
              ],
            }),
          },
        },
      },
    };
    function Page(): ReactElement {
      const base = useApprovalSlots();
      return (
        <ApprovalSlotContext.Provider
          value={{
            ...base,
            nodeTypes: [
              {
                type: 'courier',
                icon: BadgeCheck,
                name: 'Courier',
                description: 'Send something',
                defaultConfig: () => ({ to: [] }),
                people: (config) => (config as { to: { type: string }[] }).to,
                summary: (_, context) =>
                  `To ${context?.people.map((p) => p.nickname).join() || '-'}`,
                Settings: ({ people }) => (
                  <p>Sent to {people?.map((p) => p.nickname).join()}</p>
                ),
              },
            ],
          }}
        >
          <Routes>
            <Route
              element={<VersionPage />}
              path='/settings/approvals/flows/:key/:version?/:tab?'
            />
          </Routes>
        </ApprovalSlotContext.Provider>
      );
    }
    await open('/settings/approvals/flows/trip/1/flow', server, <Page />);
    const diagram = await screen.findByRole('region', { name: 'Flow diagram' });
    fireEvent.click(within(diagram).getByText('To Alice'));
    expect(await screen.findByText('Sent to Alice')).toBeVisible();
    fireEvent.click(screen.getByRole('tab', { name: 'Node list' }));
    const list = await screen.findByRole('region', { name: 'Flow' });
    expect(
      await within(list).findByRole('button', { name: /sent/ }),
    ).toHaveTextContent('Alice');
    fireEvent.click(within(list).getByRole('button', { name: /^Missing/ }));
    expect(within(list).getByRole('button', { name: /nobody/ })).toBeVisible();
    expect(within(list).queryByRole('button', { name: /back/ })).toBeNull();
    expect(within(list).queryByRole('button', { name: /sent/ })).toBeNull();
  });

  it('marks errors on the container heading without marking its children', async () => {
    const node = {
      key: 'finance',
      name: 'Finance',
      type: 'approve',
      assignee: { type: 'env' },
    };
    const group = {
      type: 'gate',
      key: 'review',
      name: 'Joint review',
      config: { branches: [{ node }] },
    };
    const error = {
      level: 'error',
      code: 'SCHEMA',
      file: 'flow.json',
      message: 'Invalid configuration',
    } as const;
    await open(
      '/settings/approvals',
      { flows: ['view'], calls: [] },
      <FlowListView
        flow={readFlow(
          JSON.stringify({ start: { allUsers: true }, nodes: [group] }),
        )}
        env={undefined}
        text={(value) => value ?? ''}
        roleTitle={(key) => key}
        selected={undefined}
        onSelect={() => {}}
        problems={new Map([['review', [error]]])}
      />,
    );
    const heading = await screen.findByRole('button', { name: /Joint review/ });
    expect(within(heading).getByLabelText('Errors')).toBeVisible();
    expect(
      within(screen.getByRole('button', { name: /Finance/ })).queryByLabelText(
        'Errors',
      ),
    ).toBeNull();
  });

  it("shows a container's children in the diagram, the list and the read-only panel", async () => {
    const child = (key: string, name: string) => ({
      key,
      name,
      type: 'approve',
      assignee: { type: 'env' },
    });
    const found = detail(V1, { nodes: { finance: { users: [ALICE] } } });
    const server: Server = {
      flows: ['view'],
      calls: [],
      details: {
        1: {
          ...found,
          files: {
            ...found.files,
            'flow.json': JSON.stringify({
              start: { allUsers: true },
              nodes: [
                {
                  key: 'review',
                  type: 'gate',
                  name: 'Joint review',
                  config: {
                    branches: [
                      {
                        when: 'amount > 1000',
                        node: child('finance', 'Finance'),
                      },
                      { node: child('legal', 'Legal') },
                    ],
                  },
                },
              ],
            }),
          },
        },
      },
    };
    function Page(): ReactElement {
      const base = useApprovalSlots();
      return (
        <ApprovalSlotContext.Provider
          value={{
            ...base,
            nodeTypes: [
              {
                type: 'gate',
                icon: BadgeCheck,
                name: 'Gate',
                description: '',
                defaultConfig: () => ({ branches: [] }),
                summary: () => null,
                Settings: () => <p>Gate settings</p>,
                container: {
                  branchLabel: (_, index) => (index ? null : 'Large amounts'),
                  join: () => 'Everyone finishes',
                },
              },
            ],
          }}
        >
          <Routes>
            <Route
              element={<VersionPage />}
              path='/settings/approvals/flows/:key/:version?/:tab?'
            />
          </Routes>
        </ApprovalSlotContext.Provider>
      );
    }
    await open('/settings/approvals/flows/trip/1/flow', server, <Page />);
    const diagram = await screen.findByRole('region', { name: 'Flow diagram' });
    expect(within(diagram).getByText('Large amounts')).toBeVisible();
    expect(within(diagram).getByText('Legal')).toBeVisible();
    fireEvent.click(
      within(diagram).getByRole('button', { name: 'Everyone finishes' }),
    );
    expect(await screen.findByText('Gate settings')).toBeVisible();
    fireEvent.click(within(diagram).getByText('Finance'));
    // The panel says when a child takes part.
    expect(await screen.findByText('amount > 1000')).toBeVisible();

    fireEvent.click(screen.getByRole('tab', { name: 'Node list' }));
    const list = await screen.findByRole('region', { name: 'Flow' });
    expect(
      await within(list).findByRole('button', { name: /finance/ }),
    ).toHaveTextContent(/Large amounts.*Alice/);
    fireEvent.click(within(list).getByRole('button', { name: /Joint review/ }));
    expect(await screen.findByText('Gate settings')).toBeVisible();
    fireEvent.change(within(list).getByRole('textbox'), {
      target: { value: 'joint' },
    });
    expect(within(list).getByRole('button', { name: /legal/ })).toBeVisible();
  });

  it('lists the form fields as the designer does, and the notifications, read-only', async () => {
    await open('/settings/approvals/flows/trip/1/fields', {
      flows: ['view'],
      calls: [],
    });
    const fields = await screen.findByRole('region', { name: 'Form fields' });
    expect(within(fields).getByText('Amount')).toBeVisible();
    expect(within(fields).getByText('reason')).toBeVisible();
    // A choice field names its options as the package translates them, an untranslated one by its value.
    expect(
      within(fields).getByText('Options: Travel, Entertainment, Office, 其他'),
    ).toBeVisible();
    expect(
      within(fields).queryByRole('button', { name: /add|edit|delete|import/i }),
    ).toBeNull();

    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Notifications' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Notifications' }));
    expect(
      await screen.findByText(/This version sets its own channels/),
    ).toBeVisible();
    // The designer's table: every channel the application has, checked when the community engine sends through it.
    const table = await screen.findByRole('table', {
      name: 'Approval notifications',
    });
    const copied = within(table)
      .getByRole('button', { name: 'Copy' })
      .closest('tr')!;
    expect(
      within(copied).getByRole('checkbox', { name: 'In app' }),
    ).toBeChecked();
    expect(
      within(copied).getByRole('checkbox', { name: 'Email' }),
    ).not.toBeChecked();
    const task = within(table)
      .getByRole('button', { name: 'New task' })
      .closest('tr')!;
    // The version turns email off for tasks, which only Approvals Pro applies.
    expect(within(task).getByRole('checkbox', { name: 'Email' })).toBeChecked();
    expect(within(task).getByText('Application default')).toBeVisible();
    for (const box of within(table).getAllByRole('checkbox'))
      expect(box).toHaveAttribute('aria-disabled', 'true');

    // Opening an event shows its template and a preview, and nothing to change them.
    fireEvent.click(within(table).getByRole('button', { name: 'New task' }));
    const details = await screen.findByText('Notification template');
    const panel = details.closest('td')!;
    // The title is the one the application sets, as notifications are sent; the body is still the built-in one.
    const title = within(panel).getByLabelText('Title');
    expect(title).toHaveValue('Task: {{document.title}}');
    expect(title).toHaveAttribute('readonly');
    const body = within(panel).getByLabelText('Body');
    expect(body).toHaveValue(
      '“{{document.title}}” is at step “{{node.name}}” and waiting for your action.',
    );
    expect(body).toHaveAttribute('readonly');
    expect(within(panel).getByText('Application default')).toBeVisible();
    expect(within(panel).getByText('Built-in default')).toBeVisible();
    expect(within(panel).getByText('Channel preview')).toBeVisible();
    expect(within(panel).getByText('Task: Example request')).toBeVisible();
    expect(
      screen.queryByRole('button', {
        name: /customize|insert variable|restore|copy to/i,
      }),
    ).toBeNull();

    // The community engine notifies the applicant when an administrator terminates an approval, so it is listed too;
    // the events Approvals Pro adds are not.
    const terminated = within(table)
      .getByRole('button', { name: 'Terminated' })
      .closest('tr')!;
    expect(terminated).toHaveTextContent('Applicant');
    for (const box of within(terminated).getAllByRole('checkbox'))
      expect(box).toHaveAttribute('aria-disabled', 'true');
    expect(
      within(table).queryByRole('button', { name: 'Reminder' }),
    ).toBeNull();
    expect(
      within(table).queryByRole('button', { name: 'Missing assignee' }),
    ).toBeNull();
    fireEvent.click(within(table).getByRole('button', { name: 'Terminated' }));
    const ended = (
      await screen.findByText(
        'Your Business trip “Example request” was terminated',
      )
    ).closest('td')!;
    const [endedTitle, endedBody] = within(ended).getAllByRole('textbox');
    expect(endedTitle).toHaveValue(
      'Your {{approval.name}} “{{document.title}}” was terminated',
    );
    expect(endedTitle).toHaveAttribute('readonly');
    expect(endedBody).toHaveAttribute('readonly');
    expect(
      screen.queryByRole('button', {
        name: /customize|insert variable|restore|copy to/i,
      }),
    ).toBeNull();
  });

  it('shows the events a version defines in flow order, with nothing to change', async () => {
    await open('/settings/approvals/flows/trip/1/events', {
      flows: ['view', 'publish', 'manage', 'configure', 'code'],
      calls: [],
      details: { 1: withEvents() },
    });
    const moments = await screen.findByRole('navigation', { name: 'Events' });
    expect(
      within(moments)
        .getAllByRole('heading')
        .map((heading) => heading.textContent),
    ).toEqual([
      'Applicant',
      'Team lead',
      'Finance check',
      'General manager',
      'End',
    ]);
    // The first defined event is chosen; its code stays closed until asked for.
    expect(
      within(moments).getByRole('button', { current: true }),
    ).toHaveTextContent('Before submission');
    expect(
      screen.getByRole('heading', { name: 'Check the budget' }),
    ).toBeVisible();
    expect(screen.getByText('Refuses trips over budget')).toBeVisible();
    expect(
      screen.getByText('This event can reject the current submission.'),
    ).toBeVisible();
    expect(
      await screen.findByText('Read budgets; Call Look up a rate; Set Amount'),
    ).toBeVisible();
    expect(screen.queryByText(/budget-code/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /^Code/ }));
    expect(await screen.findByText(/budget-code/)).toBeVisible();

    fireEvent.click(
      within(moments).getAllByRole('button', { name: /After completion/ })[0]!,
    );
    expect(await screen.findByText('No event defined yet')).toBeVisible();
    fireEvent.click(within(moments).getByRole('switch'));
    expect(
      within(moments)
        .getAllByRole('heading')
        .map((heading) => heading.textContent),
    ).toEqual(['Applicant', 'Team lead']);
    expect(
      screen.queryByRole('button', { name: /add|edit|agent|delete|save/i }),
    ).toBeNull();
  });

  it('says so when a version defines no events, and asks for no function titles', async () => {
    const calls: ApiCall[] = [];
    await open('/settings/approvals/flows/trip/1/events', {
      flows: ['view'],
      calls,
    });
    expect(await screen.findByText('No events yet')).toBeVisible();
    expect(screen.queryByRole('navigation', { name: 'Events' })).toBeNull();
    expect(calls.map(({ path }) => path)).not.toContain(
      'approvalFlows/functions',
    );
  });

  it('counts a step’s events on the flow and shows them in its details', async () => {
    await open('/settings/approvals/flows/trip/1/flow', {
      flows: ['view'],
      calls: [],
      details: { 1: withEvents() },
    });
    const diagram = await screen.findByRole('region', { name: 'Flow diagram' });
    fireEvent.click(within(diagram).getByText('Team lead'));
    const lead = await screen.findByRole('complementary', {
      name: 'Team lead',
    });
    fireEvent.click(within(lead).getByRole('tab', { name: /Events/ }));
    expect(
      await within(lead).findByRole('heading', { name: 'Record the decision' }),
    ).toBeVisible();
    expect(within(lead).getByText('Write decisions')).toBeVisible();
    fireEvent.click(within(lead).getByRole('button', { name: 'View code' }));
    expect(within(lead).getByText(/record-code/)).toBeVisible();

    fireEvent.click(within(diagram).getByRole('button', { name: /^End/ }));
    const end = await screen.findByRole('complementary', { name: 'End' });
    expect(within(end).getByText(/No events on this node/)).toBeVisible();
    expect(within(end).queryByRole('tab')).toBeNull();
  });

  it('previews a template with sample words in its own language, under controls in the interface’s', async () => {
    const version = detail(V1, { nodes: {} });
    await open('/settings/approvals/flows/trip/1/notifications', {
      flows: ['view'],
      calls: [],
      details: {
        1: {
          ...version,
          // Languages only the approval has texts in; the application offers neither.
          files: {
            ...version.files,
            'locales/ko-KR.json': '{}',
            'locales/ru-RU.json': '{}',
          },
        },
      },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Approved' }));
    expect(
      await screen.findByText(
        'Your Business trip “Example request” was approved',
      ),
    ).toBeVisible();
    const card = () =>
      document.querySelector<HTMLElement>('[data-slot="notice-preview"]')!;
    for (const [language, wording, sample, person] of [
      ['ja-JP', 'が承認されました', '申請のサンプル', '佐藤'],
      ['ko-KR', '승인되었습니다', '예시 문서', '김민수'],
      ['ru-RU', 'согласована', 'Пример заявки', 'Алексей'],
    ] as const) {
      const load = locales[language]!;
      let arrive = (): void => undefined;
      const held = new Promise<void>((resolve) => (arrive = resolve));
      const loader = vi
        .spyOn(locales, language)
        .mockImplementation(() => held.then(load));
      onTestFinished(() => {
        arrive();
        loader.mockRestore();
      });
      fireEvent.click(screen.getByRole('button', { name: 'Language' }));
      const choice = await screen.findByRole('menuitemradio', {
        name: language,
      });
      fireEvent.click(choice);
      // Choosing leaves the menu open.
      fireEvent.keyDown(choice, { key: 'Escape' });
      // While the language's words load, the message is left out: neither the interface's words nor the language before.
      await waitFor(() => expect(loader).toHaveBeenCalled());
      expect(card()).toHaveTextContent('Channel preview');
      expect(card()).not.toHaveTextContent('Business trip');
      expect(card().querySelector('[aria-busy="true"]')).not.toBeNull();
      arrive();
      const [title] = await screen.findAllByText(new RegExp(sample));
      expect(title).toHaveTextContent('Business trip');
      expect(title).toHaveTextContent(wording);
      expect(screen.queryByText(/Example request/)).toBeNull();
      expect(card().querySelector('[aria-busy="true"]')).toBeNull();
      const preview = title.closest('td')!;
      expect(within(preview).getByText('Channel preview')).toBeVisible();
      const email = within(preview).getByRole('tab', { name: 'Email' });
      fireEvent.click(email);
      expect(
        await within(preview).findByText(`${person} <alex@example.test>`),
      ).toBeVisible();
      fireEvent.click(within(preview).getByRole('tab', { name: 'In app' }));
    }
  });

  it('shows the default start form built from the fields the start step sees', async () => {
    await open('/settings/approvals/flows/trip/1/fields', {
      flows: ['view'],
      calls: [],
    });
    const fields = await screen.findByRole('region', { name: 'Form fields' });
    const tab = within(fields).getByRole('tab', { name: 'Start form' });
    fireEvent.mouseDown(tab);
    fireEvent.click(tab);
    const hint = await within(fields).findByText(
      'This default form is generated from the form fields and their permissions at the start step.',
    );
    const form = hint.closest<HTMLElement>('[role="tabpanel"]')!;
    expect(within(form).getByText('Business trip')).toBeVisible();
    expect(within(form).getByLabelText(/Amount/)).toBeVisible();
    expect(within(form).getByLabelText(/reason/)).toBeVisible();
    // The start step has no permission on the expense type, so the applicant does not see it.
    expect(within(form).queryByText(/Expense type/)).toBeNull();
    expect(
      within(fields).queryByRole('button', { name: /add|edit|delete|import/i }),
    ).toBeNull();
  });

  it('shows the page in the reader’s language', async () => {
    await open(
      '/settings/approvals/flows/trip/1/fields',
      { flows: ['view'], calls: [] },
      undefined,
      'ja-JP',
    );
    const fields = await screen.findByRole('region', {
      name: 'フォームの項目',
    });
    expect(screen.getByRole('tab', { name: '基本情報' })).toBeVisible();
    expect(within(fields).getByText('表示形式')).toBeInTheDocument();
    expect(within(fields).getByText('項目の種類')).toBeInTheDocument();
    const startForm = within(fields).getByRole('tab', { name: '申請フォーム' });
    expect(startForm).toBeVisible();
    // The reader's language first, then English, then the value.
    expect(
      within(fields).getByText('選択肢：出張、Entertainment、Office、其他'),
    ).toBeVisible();
    fireEvent.mouseDown(startForm);
    fireEvent.click(startForm);
    expect(
      await within(fields).findByText(
        'この既定のフォームは、フォームの項目と申請ステップの権限をもとに自動で作成されています。',
      ),
    ).toBeVisible();
  });

  it('words the version page’s headers, dialogs and history in each language, not in English', async () => {
    const texts = [
      'admin.fieldDesigner.type',
      'admin.fieldDesigner.generatedStartForm',
      'admin.fieldDesigner.recordPicker',
      'admin.display.titleLanguage',
      'admin.display.originalTitle',
      'admin.basic.delete',
      'admin.basic.deleteTitle',
      'admin.basic.deleteConfirm',
      'admin.basic.deleteReferenced',
      'admin.designer.inFlight_other',
      'admin.review.conflictBadge',
      'admin.list.menu.label',
      'admin.tabs.events',
      'admin.versionPage.enable',
      'admin.versionPage.flowSwitch',
      'center.list.retry',
      'center.dialog.cancel',
    ];
    const read = async (locale: string) => {
      const loaded = (await locales[locale]!()) as {
        default?: Record<string, unknown>;
      };
      const messages = loaded.default ?? loaded;
      return (key: string) =>
        key
          .split('.')
          .reduce<unknown>(
            (value, part) => (value as Record<string, unknown>)?.[part],
            messages,
          );
    };
    const english = await read('en-US');
    for (const locale of [
      'zh-TW',
      'ja-JP',
      'de-DE',
      'fr-FR',
      'es-ES',
      'pt-BR',
      'vi-VN',
      'id-ID',
    ]) {
      const text = await read(locale);
      // Name the language in the result, so a failure says which one still shows English.
      expect({
        locale,
        english: texts.filter(
          (key) => typeof text(key) !== 'string' || text(key) === english(key),
        ),
      }).toEqual({ locale, english: [] });
    }
  });

  it('shows the basic information as the designer does, with nothing to change', async () => {
    const server: Server = {
      flows: ['view', 'publish', 'manage', 'configure'],
      calls: [],
    };
    await open('/settings/approvals/flows/trip/2/basic', server);
    const guide = await screen.findByRole('textbox', {
      name: 'Applicant instructions',
    });
    expect(guide).toHaveValue('Book trips here');
    expect(guide).toBeDisabled();
    // The start entry as applicants see it.
    expect(screen.getByText('Shown in the “Travel” group')).toBeVisible();

    const initiators = document.getElementById('approval-initiators')!;
    expect(initiators).toHaveAccessibleName('Who can start');
    expect(
      within(initiators).getByRole('radio', { name: 'Only selected users' }),
    ).toBeChecked();
    expect(
      within(initiators).getByRole('radio', { name: 'All users' }),
    ).toHaveAttribute('aria-disabled', 'true');
    expect(await within(initiators).findByText('Members')).toBeVisible();
    expect(
      await within(initiators).findByText('Can start it now: 4 people'),
    ).toBeVisible();

    const display = screen.getByRole('region', { name: 'Approval display' });
    // The title as the example and the todo preview show it.
    expect(within(display).getAllByText('Trip [Amount]')[0]).toBeVisible();
    expect(
      within(display).getByRole('list', { name: 'Summary' }),
    ).toHaveTextContent('Amount');
    expect(
      within(display).getByRole('button', { name: /Add a field/ }),
    ).toBeDisabled();
    // Its number format is set in `approval.json`, so the page has no section for it.
    expect(
      within(display).queryByRole('heading', { name: 'Document number' }),
    ).toBeNull();
    expect(within(display).queryByText('BT-{{YYYY}}-{{000}}')).toBeNull();

    // Nothing changes the definition here, and the basic information takes no write request.
    expect(screen.queryByRole('textbox', { name: 'Name' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
    expect(screen.queryByText('Read only')).toBeNull();
    expect(server.calls.some((call) => call.method === 'PATCH')).toBe(false);
  });

  it('shows the document number format read-only in the designer of a locked version', async () => {
    await open(
      '/settings/approvals',
      { flows: ['view'], calls: [] },
      <ApprovalDisplay
        info={{ name: 'Trip', numbering: 'BT-{{YYYY}}-{{000}}' }}
        flow={undefined}
        permissions={undefined}
        fields={[]}
        languages={[]}
        text={(value) => value ?? ''}
        timeZone='Asia/Shanghai'
        canDesign={false}
        writeInfo={() => {}}
      />,
    );
    expect(
      await screen.findByRole('heading', { name: 'Document number' }),
    ).toBeVisible();
    expect(screen.getByText('BT-{{YYYY}}-{{000}}')).toBeVisible();
    expect(screen.getByText(/^BT-\d{4}-001$/)).toBeVisible();
    expect(
      screen.getByText(
        'The sequence restarts at 1 each year. Dates use the Asia/Shanghai time zone.',
      ),
    ).toBeVisible();
    expect(
      screen.queryByRole('textbox', { name: 'Document number' }),
    ).toBeNull();
  });

  it('names the kinds of the summary fields as the form fields do, whatever column stores them', async () => {
    const kinds = {
      headcount: ['Integer', { type: 'smallInt' }],
      cost: ['Money', { type: 'decimal', interface: 'money' }],
      tags: [
        'Multiple choice',
        { type: 'json', interface: 'multiSelect', values: ['a'] },
      ],
      contact: ['Email', { type: 'string', interface: 'email' }],
      owner: ['Person', { type: 'belongsTo', target: 'users' }],
      contract: ['Linked record', { type: 'hasOne', target: 'contracts' }],
    } as const;
    const version = detail(V1, { nodes: {} });
    await open('/settings/approvals/flows/trip/1/basic', {
      flows: ['view'],
      calls: [],
      details: {
        1: {
          ...version,
          files: {
            ...version.files,
            'approval.json': JSON.stringify({
              name: 'Business trip',
              summary: Object.keys(kinds),
            }),
            'model.json': JSON.stringify({
              fields: Object.entries(kinds).map(([name, [, field]]) => ({
                name,
                ...field,
              })),
            }),
          },
        },
      },
    });
    const summary = await screen.findByRole('list', { name: 'Summary' });
    const expected = Object.entries(kinds).map(([name, [kind]]) => name + kind);
    expect(
      within(summary)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(expected);

    const tab = screen.getByRole('tab', { name: 'Form fields' });
    fireEvent.mouseDown(tab);
    fireEvent.click(tab);
    const fields = await screen.findByRole('region', { name: 'Form fields' });
    for (const [kind] of Object.values(kinds))
      expect(within(fields).getAllByText(kind)[0]).toBeInTheDocument();
  });

  it('shows a used version without a lock notice or a copy', async () => {
    await open('/settings/approvals/flows/trip/2/basic', {
      flows: ['view', 'publish', 'manage', 'configure'],
      calls: [],
      details: {
        2: detail(view(2, { frozen: true, firstUsedAt: '2026-12-02' }), {
          nodes: {},
        }),
      },
    });
    expect(
      await screen.findByRole('textbox', { name: 'Applicant instructions' }),
    ).toBeDisabled();
    expect(screen.queryByText(/has been used for submissions/)).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'Copy as new version' }),
    ).toBeNull();
  });

  it('offers using another version only to someone who may publish flows', async () => {
    await open('/settings/approvals/flows/trip/2/basic', {
      flows: ['view'],
      calls: [],
    });
    expect(
      await screen.findByRole('textbox', { name: 'Applicant instructions' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Use this version' }),
    ).toBeNull();

    const server: Server = { flows: ['view', 'publish', 'manage'], calls: [] };
    const page = await open('/settings/approvals/flows/trip/2/basic', server);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Use this version' }),
    );
    await waitFor(() =>
      expect(page.toasts().map((toast) => toast.title)).toContain(
        'V2 is now the current version',
      ),
    );
    expect(
      server.calls.some(
        (call) =>
          call.method === 'POST' &&
          call.path === 'approvalFlows/trip/versions/2/enable',
      ),
    ).toBe(true);
  });

  it('offers enabling a disabled flow on the current version and toggling it in the header menu', async () => {
    const readOnly = await open('/settings/approvals/flows/trip/1/flow', {
      flows: ['view'],
      calls: [],
      overview: { enabled: false },
    });
    expect(
      await screen.findByRole('region', { name: 'Flow diagram' }),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Enable' })).toBeNull();
    fireEvent.click(
      screen.getByRole('button', { name: 'More actions for Business trip' }),
    );
    expect(
      await screen.findByRole('menuitemcheckbox', {
        name: 'Enable approval flow',
      }),
    ).toHaveAttribute('aria-disabled', 'true');
    readOnly.unmount();

    const enableServer: Server = {
      flows: ['view', 'publish', 'manage'],
      calls: [],
      overview: { enabled: false },
    };
    const disabled = await open(
      '/settings/approvals/flows/trip/1/flow',
      enableServer,
    );
    const enableButton = await screen.findByRole('button', { name: 'Enable' });
    expect(enableButton).toBeVisible();
    fireEvent.click(enableButton);
    await waitFor(() =>
      expect(
        enableServer.calls.find(
          (call) =>
            call.method === 'PATCH' &&
            call.path === 'approvalFlows/trip/settings',
        )?.json,
      ).toMatchObject({ enabled: true, currentVersionId: '1' }),
    );
    disabled.unmount();

    const disableServer: Server = {
      flows: ['view', 'publish', 'manage'],
      calls: [],
      overview: { enabled: true },
    };
    await open('/settings/approvals/flows/trip/1/flow', disableServer);
    expect(
      await screen.findByRole('region', { name: 'Flow diagram' }),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Enable' })).toBeNull();
    fireEvent.click(
      screen.getByRole('button', { name: 'More actions for Business trip' }),
    );
    const toggle = await screen.findByRole('menuitemcheckbox', {
      name: 'Enable approval flow',
    });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(toggle);
    await waitFor(() =>
      expect(
        disableServer.calls.find(
          (call) =>
            call.method === 'PATCH' &&
            call.path === 'approvalFlows/trip/settings',
        )?.json,
      ).toMatchObject({ enabled: false, currentVersionId: '1' }),
    );
  });

  it('opens a link to the former people tab on the flow', async () => {
    await open('/settings/approvals/flows/trip/1/people', {
      flows: ['view'],
      calls: [],
    });
    expect(
      await screen.findByRole('region', { name: 'Flow diagram' }),
    ).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Flow design' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('says a version in the link does not exist', async () => {
    await open('/settings/approvals/flows/trip/abc/flow', {
      flows: ['view'],
      calls: [],
    });
    expect(
      await screen.findByText('Version “abc” does not exist'),
    ).toBeVisible();

    await open('/settings/approvals/flows/trip/9/flow', {
      flows: ['view'],
      calls: [],
    });
    expect(await screen.findByText('Version “9” does not exist')).toBeVisible();
  });

  it('lists the approval’s documents of every version until one is chosen, without a count on the tab', async () => {
    const server: Server = {
      flows: ['view'],
      documents: ['view'],
      calls: [],
      overview: { inFlight: 5 },
    };
    const lastQuery = () =>
      server.calls
        .filter((call) => call.path === 'approvalFlows/documents')
        .at(-1)?.query;
    await open('/settings/approvals/flows/trip/2/items', server);
    await waitFor(() =>
      expect(lastQuery()).toMatchObject({ approvalKey: 'trip' }),
    );
    expect(lastQuery()).not.toHaveProperty('versionNo');
    expect(screen.getByRole('tab', { name: 'Items' })).toHaveTextContent(
      /^Items$/,
    );
    const choose = async (name: string) => {
      fireEvent.click(await screen.findByRole('combobox', { name: 'Version' }));
      const option = await screen.findByRole('option', { name });
      fireEvent.pointerDown(option, { pointerType: 'mouse' });
      fireEvent.click(option);
    };
    await choose('V2');
    await waitFor(() => expect(lastQuery()).toMatchObject({ versionNo: '2' }));
    await choose('All versions');
    await waitFor(() => expect(lastQuery()).not.toHaveProperty('versionNo'));
  });

  it('opens the version history drawer and lets someone with delete permission delete an unreferenced version', async () => {
    const server: Server = {
      flows: ['view', 'delete'],
      calls: [],
    };
    await open('/settings/approvals/flows/trip/1/flow', server);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Version history' }),
    );
    const drawer = await screen.findByRole('dialog', {
      name: 'Version history',
    });
    expect(within(drawer).getByText('V2')).toBeVisible();
    expect(within(drawer).getByText('V1')).toBeVisible();

    fireEvent.click(
      within(drawer).getByRole('button', { name: 'Actions of V2' }),
    );
    fireEvent.click(
      await screen.findByRole('menuitem', { name: 'Delete version' }),
    );
    const confirm = await screen.findByRole('dialog', {
      name: 'Delete version V2',
    });
    fireEvent.click(
      within(confirm).getByRole('button', { name: 'Delete version' }),
    );
    await waitFor(() =>
      expect(
        server.calls.some(
          (call) =>
            call.method === 'DELETE' &&
            call.path === 'approvalFlows/trip/versions/2',
        ),
      ).toBe(true),
    );
  });
  it('keeps the current version and offers no deletion without the delete permission', async () => {
    const opened = await open('/settings/approvals/flows/trip/1/flow', {
      flows: ['view', 'delete'],
      calls: [],
    });
    fireEvent.click(
      await screen.findByRole('button', { name: 'Version history' }),
    );
    const drawer = await screen.findByRole('dialog', {
      name: 'Version history',
    });
    fireEvent.click(
      within(drawer).getByRole('button', { name: 'Actions of V1' }),
    );
    const remove = await screen.findByRole('menuitem', {
      name: 'Delete version',
    });
    expect(remove).toHaveAttribute('aria-disabled', 'true');
    expect(remove).toHaveAccessibleDescription(
      'Use another version before deleting this one.',
    );
    opened.unmount();

    await open('/settings/approvals/flows/trip/1/flow', {
      flows: ['view'],
      calls: [],
    });
    fireEvent.click(
      await screen.findByRole('button', { name: 'Version history' }),
    );
    const readOnly = await screen.findByRole('dialog', {
      name: 'Version history',
    });
    expect(within(readOnly).getByText('V2')).toBeVisible();
    expect(
      within(readOnly).queryByRole('button', { name: 'Actions of V2' }),
    ).toBeNull();
    expect(
      screen.queryByRole('menuitem', { name: 'Delete version' }),
    ).toBeNull();
  });
});

describe('community flows list', () => {
  it('names the initiator roles from the plugin’s own roles, never asking for the Pro designer’s options', async () => {
    const server: Server = {
      flows: ['view'],
      calls: [],
      list: [
        {
          ...overview,
          icon: 'plane',
          category: '',
          initiators: { roles: ['member'], users: [] },
        },
      ],
    };
    await open(
      '/settings/approvals/flows',
      server,
      <Routes>
        <Route
          path='/settings/approvals/flows'
          element={<ApprovalAdminListPage />}
        />
      </Routes>,
    );
    expect(await screen.findByText('Role “Members”')).toBeInTheDocument();
    expect(server.calls.map((call) => call.path)).toContain(
      'approvalFlows/roles',
    );
    expect(
      server.calls.filter((call) =>
        call.path.startsWith('approvalFlows/options'),
      ),
    ).toEqual([]);
  });
});

describe('access requirements', () => {
  function Probe(): ReactElement {
    const access = useFlowAccess();
    if (access.loading) return <p>Loading</p>;
    return (
      <output aria-label='Access'>
        {(['view', 'manageFlows', 'configure', 'documents'] as const)
          .filter((key) => access[key])
          .join(',') || 'none'}
      </output>
    );
  }

  it('counts manage and configure only with view', async () => {
    await open('/', { flows: ['manage', 'configure'], calls: [] }, <Probe />);
    expect(await screen.findByLabelText('Access')).toHaveTextContent('none');
  });

  it('counts them with view', async () => {
    await open(
      '/',
      { flows: ['view', 'publish', 'manage', 'configure'], calls: [] },
      <Probe />,
    );
    expect(await screen.findByLabelText('Access')).toHaveTextContent(
      'view,manageFlows,configure',
    );
  });
});
