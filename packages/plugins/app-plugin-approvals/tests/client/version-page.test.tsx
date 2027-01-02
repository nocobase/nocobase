// The community version page (no Pro designer installed): the designer's tabs read-only, the basic information, the
// flow with its branches, the fields, the notifications and approvals, and what each permission shows. Also the access requirements the pages
// share (`useFlowAccess`).
import {
  apiClientToken,
  realtimeClientToken,
  type ClientApplication,
} from '@nocobase/app-client';
import { defineClientPlugin } from '@nocobase/app-client/plugins';
import {
  AuthorizationClient,
  authorizationClientToken,
} from '@nocobase/app-plugin-authorization/client';
import users, {
  UserScopeTypeRegistry,
  userScopeTypesToken,
} from '@nocobase/app-plugin-users/client';
import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';
import { BadgeCheck } from 'lucide-react';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  StrictMode,
  useContext,
  useEffect,
  useState,
  type ReactElement,
} from 'react';
import {
  Route,
  Routes,
  UNSAFE_LocationContext,
  useLocation,
  useNavigate,
} from 'react-router';
import { describe, expect, it, onTestFinished, vi } from 'vitest';

import {
  ApprovalSlotContext,
  useApprovalSlots,
  type FlowDescriber,
} from '../../client/extensions/slots.js';
import { ApprovalDisplay } from '../../client/designer/approval-display.js';
import { readFlow } from '../../client/designer/flow-model.js';
import {
  otherDraftVersions,
  PeopleNotices,
} from '../../client/designer/index.js';
import {
  DesignerHeaderLayout,
  SaveStateIndicator,
} from '../../client/designer/header.js';
import { ApplicantGuide } from '../../client/designer/start-entry.js';
import {
  NoticeTable,
  type NoticeTableEditor,
  type NoticeTableProps,
} from '../../client/designer/notice-table.js';
import { FlowListView } from '../../client/designer/flow-list-view.js';
import { useFlowAccess } from '../../client/hooks/use-flow-access.js';
import ApprovalAdminListPage from '../../client/pages/admin/list-content.js';
import VersionPage from '../../client/pages/admin/version-page.js';
import locales from '../../client/locales/index.js';
import approvalFlows from '../../client/plugin.js';
import type {
  ApprovalEnvFieldsView,
  ApprovalFlowListItem,
  ApprovalFlowOverview,
  ApprovalVersionDetail,
  ApprovalVersionView,
  EnvFieldsPatch,
  EnvPatch,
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
    filePaths: [
      'approval.json',
      'flow.json',
      'locales/en-US.json',
      'locales/ja-JP.json',
      'model.json',
      'notifications.json',
      'permissions.json',
    ],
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
    defaultsUpdated: [],
    unavailablePeople: [],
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
  readonly versions?: readonly ApprovalVersionView[];
  /** How many of the next saves of people fail. */
  failingSaves?: number;
  /** Saves of people wait for it, as on a slow network. */
  slowSaves?: Promise<void>;
  /** What the application's enabled channels answer; without it, in-app and email. */
  readonly noticeChannels?: () => unknown;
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

/** The version after a PATCH of its people, as the server answers it: ids with names, and empty values left out. */
function saveEnv(
  version: ApprovalVersionDetail,
  patch: EnvPatch,
): ApprovalVersionDetail {
  const merge = (
    fields: ApprovalEnvFieldsView | undefined,
    changes: EnvFieldsPatch = {},
  ): ApprovalEnvFieldsView =>
    Object.fromEntries(
      Object.entries({ ...fields, ...changes }).flatMap(([field, value]) => {
        if (!value?.length) return [];
        return [
          [
            field,
            field === 'users' && changes.users
              ? [ALICE, BOB, CAROL].filter(({ id }) =>
                  (value as readonly unknown[]).includes(id),
                )
              : value,
          ],
        ];
      }),
    );
  const nodes = { ...version.env.nodes };
  for (const [key, changes] of Object.entries(patch.nodes ?? {}))
    nodes[key] = merge(nodes[key], changes);
  const changed = new Set([
    ...Object.keys(patch.nodes ?? {}),
    ...(patch.start ? ['start'] : []),
    ...(patch.keep ?? []),
  ]);
  return {
    ...version,
    revision: version.revision + 1,
    env: {
      scopePeople: [ALICE, BOB, CAROL],
      start: merge(version.env.start, patch.start),
      nodes,
    },
    missing: version.missing.filter(({ nodeKey }) => !changed.has(nodeKey)),
    defaultsUpdated: version.defaultsUpdated.filter((key) => !changed.has(key)),
  };
}

const answer = (server: Server) => async (call: ApiCall) => {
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
  const written = /^approvalFlows\/trip\/versions\/(\d+)\/(env|copy)$/.exec(
    path,
  );
  if (written && server.details) {
    const details = server.details as Record<number, ApprovalVersionDetail>;
    const source = details[Number(written[1])]!;
    if (written[2] === 'copy') {
      const copy = {
        ...source,
        ...view(3, { state: 'pendingActivation', sameDefinitionAs: source.no }),
      };
      details[3] = copy;
      return { data: copy };
    }
    await server.slowSaves;
    if (server.failingSaves) {
      server.failingSaves -= 1;
      return Response.json({ error: { status: 500 } }, { status: 500 });
    }
    // Read again: another save may have come first while this one waited.
    const before = details[source.no]!;
    const patch = call.json as EnvPatch & { revision: number };
    if (patch.revision !== before.revision)
      return Response.json({ error: { status: 409 } }, { status: 409 });
    return { data: (details[source.no] = saveEnv(before, patch)) };
  }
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
    return {
      data: server.versions ?? [V2, V1],
      meta: { page: 1, pageSize: 20, count: 2 },
    };
  if (path === 'approvalFlows/documents')
    return { data: [], meta: { total: 0, page: 1, pageSize: 20, counts: {} } };
  if (path === 'approvalFlows/people') return { data: [ALICE, BOB, CAROL] };
  if (path === 'notifications/preferences')
    return (
      server.noticeChannels?.() ?? {
        data: { channelTypes: ['in-app', 'email'] },
      }
    );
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
  plugins: Parameters<typeof renderWithApp>[1]['plugins'] = [
    // The page needs the conditions and texts of the Users plugin, not a session.
    { ...users(), reactProviders: undefined },
    approvalFlows(),
  ],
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
      plugins,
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

/** The switch between the views of the flow; a step's details beside it have an Events tab of their own. */
const flowViews = () =>
  within(
    within(screen.getByRole('region', { name: 'Flow' })).getAllByRole(
      'tablist',
    )[0]!,
  );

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

  it('draws the flow with its branches, its rules as facts, and shows the settings of the node chosen in the designer’s panel', async () => {
    await open('/settings/approvals/flows/trip/1/flow', {
      flows: ['view', 'publish', 'manage', 'configure'],
      calls: [],
    });
    // The designer's tabs, without a read-only label: reading only is what this edition does.
    expect(
      within((await screen.findAllByRole('tablist'))[0]!)
        .getAllByRole('tab')
        .map((tab) => tab.textContent),
    ).toEqual(['Basic info', 'Fields', 'Flow', 'Display', 'Notifications']);
    expect(screen.queryByText(/^Read.only$/)).toBeNull();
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
    const facts = (panel: HTMLElement, term: string) =>
      within(panel).getByText(term).closest('dt')?.nextElementSibling;
    expect(facts(start, 'When no assignee is found')).toHaveTextContent(
      'Stop and report a configuration error',
    );
    expect(await within(start).findByText(/Members/)).toBeVisible();
    expect(facts(start, 'Withdrawing')).toHaveTextContent(
      'Before the first node handles it',
    );

    fireEvent.click(within(diagram).getByText('Team lead'));
    const lead = await screen.findByRole('complementary', {
      name: 'Team lead',
    });
    expect(await within(lead).findByText('Alice')).toBeVisible();
    expect(facts(lead, 'Approval method')).toHaveTextContent('Any one');
    expect(facts(lead, 'Allow returning')).toHaveTextContent(
      'To the applicant',
    );
    fireEvent.mouseDown(within(lead).getByRole('tab', { name: 'Fields' }));
    fireEvent.click(within(lead).getByRole('tab', { name: 'Fields' }));
    expect(
      (await within(lead).findByText('Amount')).closest('li'),
    ).toHaveTextContent('Read');
    // The rules are flow.json's: nothing here looks like a control that is only turned off.
    for (const role of ['switch', 'radio', 'combobox', 'checkbox'])
      expect(within(lead).queryByRole(role)).toBeNull();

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

    // Without the extension its settings are nowhere: not among the rules and not as a tag.
    const plain = await open('/settings/approvals/flows/trip/1/flow', server);
    const start = await screen.findByRole('complementary', {
      name: 'Applicant',
    });
    expect(within(start).queryByText('Merge approvals')).toBeNull();
    const before = await leadPanel();
    expect(within(before.lead).queryByText(/signers/i)).toBeNull();
    plain.unmount();

    const setting = (value: object | undefined, key: string): unknown =>
      (value as Record<string, unknown> | undefined)?.[key];
    const describer: FlowDescriber = {
      settlement: () => undefined,
      tags: (node) =>
        setting(node.actions, 'addSigner') ? ['Signers, back to me'] : [],
      methods: [{ value: 'vote', label: 'By vote', hint: 'Votes decide' }],
      method: () => 'vote',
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
    expect(
      (await screen.findByText('Merge approvals')).closest('dt')
        ?.nextElementSibling,
    ).toHaveTextContent('On');
    const after = await leadPanel();
    expect(
      within(after.diagram).getByText('Signers, back to me'),
    ).toBeVisible();
    expect(within(after.lead).getByText('By vote')).toBeVisible();
    expect(within(after.lead).getByText('Adding signers')).toBeVisible();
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
      [approvalFlows()],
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
    const fields = await screen.findByRole('region', { name: 'Fields' });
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
    // The enabled channels are plain tags; no form control and no custom rules are shown.
    const policySection = await screen.findByRole('region', {
      name: 'Delivery channels',
    });
    const channels = within(policySection).getByRole('list', {
      name: 'Delivery channels',
    });
    await waitFor(() =>
      expect(
        within(channels)
          .getAllByRole('listitem')
          .map((item) => item.textContent),
      ).toEqual(['In app', 'Email']),
    );
    for (const role of ['radio', 'checkbox', 'switch'])
      expect(screen.queryByRole(role)).toBeNull();
    expect(screen.queryByRole('region', { name: 'Custom rules' })).toBeNull();
    expect(
      within(policySection).getByText(/Follows the application default/),
    ).toBeVisible();
    expect(
      within(policySection).getByText(/preview the global default text/),
    ).toBeVisible();
    expect(policySection).not.toHaveTextContent(/custom rule|switch to/i);
    expect(
      within(policySection).getByRole('link', {
        name: 'Manage global templates',
      }),
    ).toHaveAttribute('href', '/settings/notifications?tab=kinds');
    expect(
      within(policySection).queryByRole('button', { name: 'Reminder' }),
    ).toBeNull();
    expect(
      within(policySection).queryByRole('button', { name: 'Missing assignee' }),
    ).toBeNull();

    // Clicking an event pill opens the read-only preview drawer with the application default title and built-in body.
    fireEvent.click(
      within(policySection).getByRole('button', { name: 'New task' }),
    );
    const taskDrawer = within(await screen.findByRole('dialog'));
    expect(await taskDrawer.findByText('Channel preview')).toBeVisible();
    expect(taskDrawer.getByText('Task: Example request')).toBeVisible();
    expect(
      taskDrawer.getByRole('link', { name: 'Edit global default' }),
    ).toHaveAttribute(
      'href',
      '/settings/notifications?tab=kinds&kindId=approvalFlows.todo',
    );
    expect(
      taskDrawer.queryByRole('button', { name: /add custom rule|save/i }),
    ).toBeNull();
    fireEvent.click(taskDrawer.getAllByRole('button', { name: 'Close' })[0]!);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    // The community engine notifies the applicant when an administrator terminates an approval.
    fireEvent.click(
      within(policySection).getByRole('button', { name: 'Terminated' }),
    );
    const endedDrawer = within(await screen.findByRole('dialog'));
    expect(
      await endedDrawer.findByText(
        'Your Business trip “Example request” was terminated',
      ),
    ).toBeVisible();
    expect(
      endedDrawer.queryByRole('button', { name: /add custom rule|save/i }),
    ).toBeNull();
    expect(
      screen.queryByRole('button', {
        name: /customize|insert variable|restore|copy to/i,
      }),
    ).toBeNull();
  });

  it('loads the channels and the application’s templates again when the page is opened again', async () => {
    const calls: ApiCall[] = [];
    function Site(): ReactElement {
      const navigate = useNavigate();
      return (
        <>
          <button onClick={() => void navigate('/elsewhere')}>Leave</button>
          <button onClick={() => void navigate(-1)}>Return</button>
          <Routes>
            <Route
              element={<VersionPage />}
              path='/settings/approvals/flows/:key/:version?/:tab?'
            />
            <Route element={<p>Elsewhere</p>} path='/elsewhere' />
          </Routes>
        </>
      );
    }
    await open(
      '/settings/approvals/flows/trip/1/notifications',
      { flows: ['view'], calls },
      <Site />,
    );
    const loads = (path: string) =>
      calls.filter((call) => call.path === path).length;
    await screen.findByRole('button', { name: 'New task' });
    expect(loads('approvalFlows/noticeTemplates')).toBe(1);
    expect(loads('notifications/preferences')).toBe(1);
    fireEvent.click(screen.getByText('Leave'));
    await screen.findByText('Elsewhere');
    fireEvent.click(screen.getByText('Return'));
    await screen.findByRole('button', { name: 'New task' });
    await waitFor(() => {
      expect(loads('approvalFlows/noticeTemplates')).toBe(2);
      expect(loads('notifications/preferences')).toBe(2);
    });
  });

  it('tells loading and failed channels from having none', async () => {
    let answer!: (value: unknown) => void;
    const first = new Promise((resolve) => (answer = resolve));
    const failure = () =>
      Response.json({ error: { status: 500 } }, { status: 500 });
    // The client asks once more by itself before it reports a failure.
    const answers: unknown[] = [
      first,
      failure(),
      { data: { channelTypes: [] } },
    ];
    const { container } = await open(
      '/settings/approvals/flows/trip/1/notifications',
      { flows: ['view'], calls: [], noticeChannels: () => answers.shift() },
    );
    await waitFor(() =>
      expect(
        container.ownerDocument.querySelector(
          '[data-slot="approval-notifications-loading"]',
        ),
      ).not.toBeNull(),
    );
    expect(screen.queryByText('No available channels')).toBeNull();

    answer(failure());
    expect(
      await screen.findByText('Notification settings could not be loaded.'),
    ).toBeVisible();
    expect(screen.queryByText('No available channels')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(await screen.findByText('No available channels')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    const drawer = await screen.findByRole('dialog');
    expect(within(drawer).getByText('No available channels')).toBeVisible();
    expect(drawer).not.toHaveTextContent(/Sent through|In app/);
    expect(
      await within(drawer).findByText(
        /^“Example request” was copied to you at/,
      ),
    ).toBeVisible();
  });

  describe('notification rules', () => {
    const files = {
      'flow.json': JSON.stringify({
        ...flow,
        nodes: [
          { ...flow.nodes[0], notifications: { todo: { email: false } } },
          { key: 'copy', type: 'cc' },
        ],
      }),
      'notifications.json': JSON.stringify({
        events: { todo: { enabled: false, default: { title: 'kept' } } },
      }),
      'locales/en-US.json': JSON.stringify({ kept: 'Saved title' }),
    };
    const saveRule = vi.fn<NoticeTableEditor['saveRule']>();

    function Rules({
      readOnly = false,
      config,
      nodes,
      extraFiles,
      table,
    }: {
      readonly extraFiles?: Readonly<Record<string, string>>;
      readonly table?: Partial<NoticeTableProps>;
      readonly readOnly?: boolean;
      readonly config?: object;
      readonly nodes?: readonly object[];
    }): ReactElement {
      const [versionNo, setVersionNo] = useState(1);
      const navigate = useNavigate();
      return (
        <>
          <button onClick={() => void navigate('/?tab=rules')}>Go on</button>
          <button onClick={() => void navigate(-1)}>Back</button>
          <button onClick={() => setVersionNo(2)}>Next version</button>
          <NoticeTable
            approvalKey='trip'
            approvalName='Business trip'
            editor={
              readOnly
                ? undefined
                : { saveRule, setPolicy: vi.fn(), deleteRule: vi.fn() }
            }
            files={{
              ...files,
              ...(config
                ? { 'notifications.json': JSON.stringify(config) }
                : {}),
              ...extraFiles,
            }}
            flow={readFlow(
              nodes ? JSON.stringify({ ...flow, nodes }) : files['flow.json'],
            )}
            language='en-US'
            permissions={undefined}
            // The approval mutes the new task; its first step sends it again, in the app only.
            rules={(_config, _event, overrides) => ({
              channels: overrides ? ['in-app'] : [],
              byChannel: {},
            })}
            text={(value) => value}
            versionNo={versionNo}
            {...table}
          />
        </>
      );
    }
    const show = async (
      scope: string | RegExp,
      channelTypes: readonly string[] = ['in-app', 'email'],
    ) => {
      saveRule.mockClear();
      await open(
        '/',
        {
          flows: ['view'],
          calls: [],
          noticeChannels: () => ({ data: { channelTypes } }),
        },
        <Rules />,
      );
      fireEvent.click(await screen.findByText(scope));
      return within(await screen.findByRole('dialog'));
    };

    it('starts a rule with the enabled channels when it inherits none', async () => {
      const drawer = await show('Entire approval', ['email']);
      fireEvent.click(drawer.getByRole('radio', { name: /^Specify/ }));
      expect(drawer.getByRole('checkbox', { name: 'Email' })).toBeChecked();
      // The step's own rule still sends in the app, which is no longer enabled.
      const inApp = drawer.getByRole('checkbox', { name: 'In app' });
      expect(inApp).not.toBeChecked();
      expect(drawer.getByText(/Not configured/)).toBeVisible();
      fireEvent.click(drawer.getByRole('button', { name: 'Save rule' }));
      expect(saveRule).toHaveBeenCalledWith(
        expect.objectContaining({
          deliveryMode: 'custom',
          channels: ['email'],
        }),
        { event: 'todo', scope: 'flow' },
      );
    });

    it('cannot save a rule for specified channels when there are none', async () => {
      saveRule.mockClear();
      await open(
        '/?event=approved&action=add',
        {
          flows: ['view'],
          calls: [],
          noticeChannels: () => ({ data: { channelTypes: [] } }),
        },
        <Rules config={{}} nodes={[{ key: 'copy', type: 'cc' }]} />,
      );
      const drawer = within(await screen.findByRole('dialog'));
      fireEvent.click(drawer.getByRole('radio', { name: /^Specify/ }));
      expect(drawer.getAllByText('No available channels').length).toBe(2);
      expect(drawer.getByRole('button', { name: 'Save rule' })).toBeDisabled();
    });

    it('hides the text of a rule that is not sent, and keeps only what was saved', async () => {
      const drawer = await show('Entire approval');
      expect(drawer.queryByLabelText('Title')).toBeNull();
      expect(drawer.queryByText('Channel preview')).toBeNull();
      fireEvent.click(drawer.getByRole('radio', { name: /Follow/ }));
      fireEvent.change(await drawer.findByLabelText('Title'), {
        target: { value: 'Typed {{bad' },
      });
      fireEvent.click(drawer.getByRole('radio', { name: /Do not send/ }));
      fireEvent.click(drawer.getByRole('button', { name: 'Save rule' }));
      expect(saveRule).toHaveBeenCalledWith(
        expect.objectContaining({
          deliveryMode: 'off',
          customCopy: true,
          defaultCopy: { 'en-US': { title: 'Saved title' } },
        }),
        { event: 'todo', scope: 'flow' },
      );
    });

    it('shows the text of a rule that is not sent when a problem in it is opened', async () => {
      saveRule.mockClear();
      await open(
        '/?event=todo&part=title&token=Saved',
        { flows: ['view'], calls: [] },
        <Rules />,
      );
      const drawer = within(await screen.findByRole('dialog'));
      fireEvent.change(await drawer.findByLabelText('Title'), {
        target: { value: 'Fixed title' },
      });
      fireEvent.click(drawer.getByRole('button', { name: 'Save rule' }));
      expect(saveRule).toHaveBeenCalledWith(
        expect.objectContaining({
          deliveryMode: 'off',
          defaultCopy: { 'en-US': { title: 'Fixed title' } },
        }),
        { event: 'todo', scope: 'flow' },
      );
    });

    it('asks before losing changes, whichever way the drawer closes', async () => {
      const drawer = await show('Entire approval');
      fireEvent.click(drawer.getByRole('radio', { name: /Follow/ }));
      fireEvent.click(drawer.getByRole('button', { name: 'Cancel' }));
      fireEvent.click(
        within(await screen.findByRole('alertdialog')).getByRole('button', {
          name: 'Keep editing',
        }),
      );
      await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
      expect(drawer.getByRole('radio', { name: /Follow/ })).toBeChecked();
      fireEvent.keyDown(drawer.getByRole('button', { name: 'Cancel' }), {
        key: 'Escape',
      });
      fireEvent.click(
        within(await screen.findByRole('alertdialog')).getByRole('button', {
          name: 'Discard',
        }),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(saveRule).not.toHaveBeenCalled();
      // Without a change it closes at once.
      fireEvent.click(await screen.findByText('Entire approval'));
      fireEvent.click(
        within(await screen.findByRole('dialog')).getByRole('button', {
          name: 'Cancel',
        }),
      );
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('asks on every Back instead of leaving the page with changes', async () => {
      saveRule.mockClear();
      await open('/', { flows: ['view'], calls: [] }, <Rules />);
      fireEvent.click(await screen.findByText('Go on'));
      fireEvent.click(await screen.findByText('Entire approval'));
      const drawer = within(await screen.findByRole('dialog'));
      fireEvent.click(drawer.getByRole('radio', { name: /Follow/ }));
      for (const answer of ['Keep editing', 'Keep editing', 'Discard']) {
        expect(drawer.getByRole('radio', { name: /Follow/ })).toBeChecked();
        fireEvent.click(screen.getByText('Back'));
        fireEvent.click(
          within(await screen.findByRole('alertdialog')).getByRole('button', {
            name: answer,
          }),
        );
        await waitFor(() =>
          expect(screen.queryByRole('alertdialog')).toBeNull(),
        );
      }
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('moves a step’s rule to the whole approval when the step does not produce the chosen event', async () => {
      const drawer = await show(/^Node: /);
      fireEvent.click(drawer.getByRole('combobox', { name: 'Event' }));
      const choice = await screen.findByRole('option', { name: /^Copy/ });
      fireEvent.pointerDown(choice, { pointerType: 'mouse' });
      fireEvent.click(choice);
      await waitFor(() =>
        expect(
          drawer.getByRole('combobox', { name: 'Scope' }),
        ).toHaveTextContent('Entire approval'),
      );
    });

    it('explains how to change the channels and rules only where they can be changed', async () => {
      await open('/', { flows: ['view'], calls: [] }, <Rules />);
      expect(await screen.findByText(/Switch to “Specify/)).toBeVisible();
      expect(screen.getByText(/or add a custom rule/)).toBeVisible();
    });

    it.each([
      ['the application defaults', {}, /Follows the application default/],
      [
        'a single channel',
        { channels: ['in-app'] },
        /Applies to all events without a channel override/,
      ],
      ['no notifications', { enabled: false }, /kept but not in effect/],
    ])(
      'states %s of a locked version without saying how to change them',
      async (_name, policy, hint) => {
        await open(
          '/',
          { flows: ['view'], calls: [] },
          <Rules
            config={{ ...policy, events: { todo: { enabled: false } } }}
            readOnly
          />,
        );
        const section = await screen.findByRole('region', {
          name: 'Delivery channels',
        });
        expect(within(section).getByText(hint)).toBeVisible();
        for (const radio of within(section).getAllByRole('radio'))
          expect(radio).toHaveAttribute('aria-disabled', 'true');
        expect(section).not.toHaveTextContent(
          /switch to|choose|keep at least|add a custom rule|re-enabled/i,
        );
        expect(
          screen.queryByRole('button', { name: 'Add custom rule' }),
        ).toBeNull();
      },
    );

    it('shows a rule of a locked version without anything to edit', async () => {
      await open(
        '/',
        { flows: ['view'], calls: [] },
        <Rules
          config={{ events: { todo: { default: { title: 'kept' } } } }}
          readOnly
        />,
      );
      fireEvent.click(await screen.findByText('Entire approval'));
      const dialog = await screen.findByRole('dialog', {
        name: /^Custom rule/,
      });
      const drawer = within(dialog);
      expect(await drawer.findByLabelText('Title')).toBeDisabled();
      expect(drawer.getByLabelText('Title')).toHaveValue('Saved title');
      expect(
        drawer.queryByRole('button', { name: /variable|save|delete|cancel/i }),
      ).toBeNull();
      expect(dialog).not.toHaveTextContent(/configure|unchecked|edit/i);
    });

    /** The drawer of a new rule with a text of its own, previewed by email only. */
    const writeCopy = async (element: ReactElement, scope = '') => {
      await open(
        `/?event=todo&action=add${scope}`,
        {
          flows: ['view'],
          calls: [],
          noticeChannels: () => ({ data: { channelTypes: ['email'] } }),
        },
        element,
      );
      const drawer = within(await screen.findByRole('dialog'));
      fireEvent.click(drawer.getByRole('checkbox', { name: /text/i }));
      return drawer;
    };

    it('fills the shared text without the email link, which only the email text has', async () => {
      const drawer = await writeCopy(<Rules config={{}} />);
      const body = await drawer.findByLabelText<HTMLTextAreaElement>('Body');
      fireEvent.click(
        drawer.getByRole('button', { name: 'Use inherited text (Body)' }),
      );
      expect(body.value).toContain('{{document.title}}');
      expect(body.value).not.toContain('document.url');
      await waitFor(() => expect(body).toHaveFocus());
      expect(body.selectionStart).toBe(body.value.length);
      const shared = body.value;
      fireEvent.click(
        drawer.getByRole('button', { name: 'Channel-specific text' }),
      );
      fireEvent.click(await screen.findByRole('menuitem', { name: 'Email' }));
      fireEvent.click(
        await drawer.findByRole('button', {
          name: 'Use inherited text (Body)',
        }),
      );
      expect(drawer.getByLabelText('Body')).toHaveValue(
        `${shared}\n\n{{document.url}}`,
      );
      expect(
        drawer.queryByRole('button', { name: 'Use inherited text (Body)' }),
      ).toBeNull();
    });

    it('does not fill a language whose file cannot be read', async () => {
      const drawer = await writeCopy(
        <Rules config={{}} extraFiles={{ 'locales/en-US.json': '{' }} />,
      );
      expect(await drawer.findByLabelText('Body')).toBeDisabled();
      expect(
        drawer.queryByRole('button', { name: /Use inherited text/ }),
      ).toBeNull();
    });

    it('searches the variables, form fields included, by description or name', async () => {
      const drawer = await writeCopy(
        <Rules
          config={{}}
          extraFiles={{
            'model.json': JSON.stringify({
              fields: [
                { name: 'city', type: 'string', ui: { title: 'Destination' } },
              ],
            }),
          }}
          table={{ permissions: { fields: { city: { lead: 'read' } } } }}
          nodes={[flow.nodes[0]!]}
        />,
        '&node=lead',
      );
      const title = await drawer.findByLabelText('Title');
      const [menu] = drawer.getAllByRole('button', { name: 'Insert variable' });
      fireEvent.click(menu!);
      const search = await screen.findByRole('searchbox', {
        name: 'Search variables',
      });
      expect(
        screen.getByRole('menuitem', { name: /\{\{document\.title\}\}$/ }),
      ).toBeVisible();
      fireEvent.change(search, { target: { value: 'destination' } });
      const [only, ...others] = screen.getAllByRole('menuitem');
      expect(others).toEqual([]);
      expect(only).toHaveTextContent('Destination{{values.city}}');
      fireEvent.keyDown(search, { key: 'ArrowDown' });
      expect(only).toHaveFocus();
      fireEvent.keyDown(only!, { key: 'Enter' });
      expect(title).toHaveValue('{{values.city}}');
      await waitFor(() => expect(title).toHaveFocus());
    });

    it.each([
      ['cached options once', { data: {} }, 1],
      ['nothing while the options load', { data: undefined }, 0],
      ['nothing twice', { data: {}, isFetching: true }, 0],
    ])('refreshes %s when it opens', async (_name, state, times) => {
      const refetch = vi.fn();
      const table = {
        options: { isError: false, refetch, ...state },
      } as unknown as Partial<NoticeTableProps>;
      await open(
        '/',
        { flows: ['view'], calls: [] },
        <StrictMode>
          <Rules table={table} />
        </StrictMode>,
      );
      await screen.findByText('Entire approval');
      fireEvent.click(screen.getByText('Next version'));
      expect(refetch).toHaveBeenCalledTimes(times);
    });

    it('closes the drawer when another version is shown', async () => {
      await show('Entire approval');
      fireEvent.click(screen.getByText('Next version'));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });
  });

  it('shows the events a version defines in flow order, with nothing to change', async () => {
    await open('/settings/approvals/flows/trip/1/flow?node=lead', {
      flows: ['view', 'publish', 'manage', 'configure', 'code'],
      calls: [],
      details: { 1: withEvents() },
    });
    await screen.findByRole('complementary', { name: 'Team lead' });
    const views = flowViews();
    expect(views.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Diagram',
      'Node list',
      'Events',
    ]);
    fireEvent.click(views.getByRole('tab', { name: 'Events' }));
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
    expect(screen.queryByRole('complementary')).toBeNull();

    // The step chosen before the events is not kept: the list opens on the start.
    fireEvent.click(views.getByRole('tab', { name: 'Node list' }));
    expect(
      await screen.findByRole('complementary', { name: 'Applicant' }),
    ).toBeVisible();
    expect(screen.queryByRole('navigation', { name: 'Events' })).toBeNull();
    fireEvent.click(views.getByRole('tab', { name: 'Diagram' }));
    expect(
      await screen.findByRole('region', { name: 'Flow diagram' }),
    ).toBeVisible();
  });

  it('opens a link to the former events tab in the flow, on the same moment, and keeps the events between versions', async () => {
    function Address(): ReactElement {
      const { pathname, search } = useLocation();
      return <output aria-label='Address'>{pathname + search}</output>;
    }
    await open(
      '/settings/approvals/flows/trip/1/events?moment=node.lead.afterAct',
      {
        flows: ['view'],
        calls: [],
        details: { ...defaultDetails(), 1: withEvents() },
        versions: [V2, V1],
      },
      <>
        <Routes>
          <Route
            element={<VersionPage />}
            path='/settings/approvals/flows/:key/:version?/:tab?'
          />
        </Routes>
        <Address />
      </>,
    );
    expect(
      await screen.findByRole('heading', { name: 'Record the decision' }),
    ).toBeVisible();
    const address = screen.getByRole('status', { name: 'Address' });
    expect(address).toHaveTextContent(
      '/settings/approvals/flows/trip/1/flow?moment=node.lead.afterAct&view=events',
    );
    expect(screen.getByRole('tab', { name: 'Flow' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'More actions for Business trip' }),
    );
    fireEvent.click(
      await screen.findByRole('menuitem', { name: 'Version history' }),
    );
    const drawer = await screen.findByRole('dialog', {
      name: 'Version history',
    });
    fireEvent.click(within(drawer).getByRole('button', { name: 'View' }));
    await waitFor(() =>
      expect(address).toHaveTextContent(
        '/settings/approvals/flows/trip/2/flow?view=events',
      ),
    );
  });

  it('says so when a version defines no events, and asks for no function titles', async () => {
    const calls: ApiCall[] = [];
    await open('/settings/approvals/flows/trip/1/flow?view=events', {
      flows: ['view'],
      calls,
    });
    expect(await screen.findByText('No events yet')).toBeVisible();
    expect(screen.queryByRole('complementary')).toBeNull();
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
    const drawer = await screen.findByRole('dialog');
    expect(
      await within(drawer).findByText(
        'Your Business trip “Example request” was approved',
      ),
    ).toBeVisible();
    const card = () =>
      drawer.querySelector<HTMLElement>('[data-slot="notice-preview"]')!;
    for (const [language, labelPattern, wording, sample, person] of [
      [
        'ja-JP',
        /Japanese|日本語/,
        'が承認されました',
        '申請のサンプル',
        '佐藤',
      ],
      ['ko-KR', /Korean|한국어/, '승인되었습니다', '예시 문서', '김민수'],
      ['ru-RU', /Russian|русский/i, 'согласована', 'Пример заявки', 'Алексей'],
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
      fireEvent.click(
        within(drawer).getByRole('combobox', { name: 'Language' }),
      );
      const choice = await screen.findByRole('option', {
        name: labelPattern,
      });
      fireEvent.pointerDown(choice, { pointerType: 'mouse' });
      fireEvent.click(choice);
      // While the language's words load, the message is left out: neither the interface's words nor the language before.
      await waitFor(() => expect(loader).toHaveBeenCalled());
      expect(card()).toHaveTextContent('Channel preview');
      expect(card()).not.toHaveTextContent('Business trip');
      expect(card().querySelector('[aria-busy="true"]')).not.toBeNull();
      arrive();
      const [title] = await within(drawer).findAllByText(new RegExp(sample));
      expect(title).toHaveTextContent('Business trip');
      expect(title).toHaveTextContent(wording);
      expect(within(drawer).queryByText(/Example request/)).toBeNull();
      expect(card().querySelector('[aria-busy="true"]')).toBeNull();
      const email = within(card()).getByRole('button', { name: 'Email' });
      fireEvent.click(email);
      expect(
        await within(card()).findByText(`${person} <alex@example.test>`),
      ).toBeVisible();
      fireEvent.click(within(card()).getByRole('button', { name: 'In app' }));
    }
  });

  it('shows the default start form built from the fields the start step sees', async () => {
    await open('/settings/approvals/flows/trip/1/fields', {
      flows: ['view'],
      calls: [],
    });
    const fields = await screen.findByRole('region', { name: 'Fields' });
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
      name: '項目',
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
      'admin.tabs.basic',
      'admin.tabs.display',
      'admin.tabs.events',
      'admin.basic.entryDescriptionReadOnly',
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

  it('shows basic information read-only with an initiator link to the Flow tab, and the display in its own tab', async () => {
    const server: Server = {
      flows: ['view', 'publish', 'manage', 'configure'],
      calls: [],
    };
    await open('/settings/approvals/flows/trip/2/basic', server);
    expect(
      await screen.findByRole('group', { name: 'Applicant instructions' }),
    ).toHaveTextContent('Book trips here');
    // The start entry as applicants see it.
    expect(screen.getByText('Shown in the “Travel” group')).toBeVisible();

    // Basic info no longer duplicates the initiator picker; it shows a read-only summary linking to the Flow tab.
    expect(document.getElementById('approval-initiators')).toBeNull();
    expect(
      await screen.findByText('Who can start: Members (4 people)'),
    ).toBeVisible();
    const editLink = screen.getByRole('button', {
      name: 'Edit in Flow',
    });
    expect(editLink).toBeVisible();

    // Nothing changes the definition here, and basic information takes no write request.
    expect(screen.queryByRole('textbox', { name: 'Name' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
    // The card says it only shows the information, as its badge does.
    expect(screen.getByText('Read-only')).toBeVisible();
    expect(screen.getByText(/^View the icon, name, category/)).toBeVisible();
    expect(server.calls.some((call) => call.method === 'PATCH')).toBe(false);

    // Clicking the link opens the Flow tab directly on the Applicant node with the initiator count.
    fireEvent.click(editLink);
    expect(await screen.findByText('Can start it now: 4 people')).toBeVisible();

    // The Display tab holds the title, document number and summary, read-only.
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Display' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Display' }));
    expect((await screen.findAllByText('Trip [Amount]'))[0]).toBeVisible();
    expect(screen.getByRole('list', { name: 'Summary' })).toHaveTextContent(
      'Amount',
    );
    expect(screen.queryByRole('button', { name: /Add a field/ })).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(
      screen.getByRole('heading', { name: 'Document number' }),
    ).toBeVisible();
    expect(screen.getByText('BT-{{YYYY}}-{{000}}')).toBeVisible();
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

  it('inserts dates into a number format without touching the ones in it, and says what a date lacks', async () => {
    const saved: unknown[] = [];
    await open(
      '/settings/approvals',
      { flows: ['view'], calls: [] },
      <ApprovalDisplay
        info={{ name: 'Trip' }}
        flow={undefined}
        permissions={undefined}
        fields={[]}
        languages={[]}
        text={(value) => value ?? ''}
        timeZone='UTC'
        canDesign
        writeInfo={(info) => saved.push(info.numbering)}
      />,
    );
    const format = await screen.findByRole<HTMLInputElement>('textbox', {
      name: 'Document number',
    });
    const user = userEvent.setup();
    const type = (value: string) =>
      fireEvent.change(format, { target: { value } });
    const select = (offset: number, to = offset) =>
      user.pointer([
        { keys: '[MouseLeft>]', target: format, offset },
        { target: format, offset: to },
        { keys: '[/MouseLeft]', target: format, offset: to },
      ]);
    const insert = (name: string) =>
      user.click(screen.getByRole('button', { name }));

    type('BT-{{YYYY-MM}}-');
    // The cursor is inside the date someone typed: the sequence goes after it.
    await select(8);
    await insert('Sequence');
    expect(format).toHaveValue('BT-{{YYYY-MM}}{{0000}}-');
    expect(screen.getByText(/^BT-\d{4}-\d{2}0001-$/)).toBeVisible();
    expect(
      screen.getByText(/^The sequence restarts at 1 each month\./),
    ).toBeVisible();
    // Selected text stays too, and the smallest unit now decides.
    await select(0, format.value.length);
    await insert('Date');
    expect(format).toHaveValue('BT-{{YYYY-MM}}{{0000}}-{{YYYYMMDD}}');
    expect(
      screen.getByText(/^The sequence restarts at 1 each day\./),
    ).toBeVisible();

    type('BT/{{DD}}/{{0000}}');
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Character 4: “{{DD}}” has a day without a year and a month. Add YYYY or YY, and MM.',
    );
    type('BT/{{YY}}/{{MM}}/{{0000}}');
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.blur(format);
    expect(saved).toEqual(['BT/{{YY}}/{{MM}}/{{0000}}']);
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
    await open('/settings/approvals/flows/trip/1/display', {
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

    const tab = screen.getByRole('tab', { name: 'Fields' });
    fireEvent.mouseDown(tab);
    fireEvent.click(tab);
    const fields = await screen.findByRole('region', { name: 'Fields' });
    for (const [kind] of Object.values(kinds))
      expect(within(fields).getAllByText(kind)[0]).toBeInTheDocument();
  });

  it('offers using another version only to someone who may publish flows', async () => {
    await open('/settings/approvals/flows/trip/2/basic', {
      flows: ['view'],
      calls: [],
    });
    expect(
      await screen.findByRole('group', { name: 'Applicant instructions' }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Use this version' }),
    ).toBeNull();

    const server: Server = { flows: ['view', 'publish', 'manage'], calls: [] };
    const page = await open('/settings/approvals/flows/trip/2/basic', server);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Use this version' }),
    );
    // It says first that only new requests are affected.
    const confirm = await screen.findByRole('alertdialog', { name: 'Use V2?' });
    expect(confirm).toHaveTextContent(
      'Requests in progress keep their version and its people.',
    );
    expect(server.calls.some((call) => call.method === 'POST')).toBe(false);
    fireEvent.click(
      within(confirm).getByRole('button', { name: 'Use this version' }),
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
    expect(screen.getByRole('tab', { name: 'Flow' })).toHaveAttribute(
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
      await screen.findByRole('button', {
        name: 'More actions for Business trip',
      }),
    );
    fireEvent.click(
      await screen.findByRole('menuitem', { name: 'Version history' }),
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
      await screen.findByRole('button', {
        name: 'More actions for Business trip',
      }),
    );
    fireEvent.click(
      await screen.findByRole('menuitem', { name: 'Version history' }),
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
      await screen.findByRole('button', {
        name: 'More actions for Business trip',
      }),
    );
    fireEvent.click(
      await screen.findByRole('menuitem', { name: 'Version history' }),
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

/** A plugin that adds a condition type of its own, as the Departments plugin does. */
const departments = defineClientPlugin({
  packageName: 'test-departments',
  serviceProviders: [
    class extends ServiceProvider<ClientApplication> {
      readonly name = 'test-departments';
      override boot() {
        this.app.container.resolve(userScopeTypesToken).add({
          key: 'department',
          title: 'Department members',
          defaultParams: () => ({ departmentIds: ['sales'] }),
          describe: () => 'Members of Sales',
          Editor: () => <p>Sales</p>,
        });
      }
    },
  ],
});

describe('people of a version in this environment', () => {
  const configurer = ['view', 'configure'];
  const role = { type: 'role', params: { scope: 'app', roles: ['member'] } };
  const named = (...userIds: string[]) => ({
    type: 'users',
    params: { userIds },
  });

  /** Opens a version with the Users plugin's conditions and a department plugin's. */
  async function people(
    route: string,
    server: Omit<Server, 'calls'>,
  ): Promise<{
    user: ReturnType<typeof userEvent.setup>;
    page: Awaited<ReturnType<typeof open>>;
    /** The people saved so far. */
    saved: () => unknown[];
    calls: readonly ApiCall[];
  }> {
    const calls: ApiCall[] = [];
    const page = await open(
      `/settings/approvals/flows/trip/${route}`,
      { ...server, calls },
      undefined,
      'en-US',
      undefined,
      // The page needs the conditions and texts of the Users plugin, not a session.
      [
        { ...users(), reactProviders: undefined },
        departments(),
        approvalFlows(),
      ],
    );
    return {
      user: userEvent.setup(),
      page,
      calls,
      saved: () =>
        calls.flatMap((call) =>
          call.method === 'PATCH' && call.path?.endsWith('/env')
            ? [call.json]
            : [],
        ),
    };
  }

  const panel = (name: string) => screen.findByRole('complementary', { name });

  it('replaces the default people of a step, marks it, and restores the default', async () => {
    const { user, saved, calls, page } = await people('2/flow?node=gm', {
      flows: configurer,
      details: {
        2: detail(V2, { scopePeople: [CAROL], nodes: {} }),
      },
    });
    const gm = await panel('General manager');
    expect(
      within(gm).queryByRole('button', { name: 'Restore default' }),
    ).toBeNull();
    // The people in effect show as cards to change, and looking at them changes nothing.
    await waitFor(() =>
      expect(within(gm).getByTitle('13')).toHaveTextContent('Carol'),
    );
    expect(
      within(gm).queryByRole('button', { name: /Change|Save/ }),
    ).toBeNull();
    expect(screen.getByText('Saved automatically')).toBeVisible();

    await user.click(within(gm).getByRole('button', { name: 'Add people' }));
    expect(
      await screen.findByRole('menuitem', { name: 'Department members' }),
    ).toBeVisible();
    await user.click(
      screen.getByRole('menuitem', { name: 'Department members' }),
    );
    // A complete change is saved at once; the next waits until its condition names someone.
    await waitFor(() => expect(saved()).toHaveLength(1));
    await user.click(within(gm).getByRole('button', { name: 'Add people' }));
    await user.click(
      await screen.findByRole('menuitem', { name: 'Users with a role' }),
    );
    expect(await screen.findByText('Unsaved changes')).toBeVisible();
    expect(saved()).toHaveLength(1);
    await user.click(
      await within(gm).findByRole('combobox', { name: /Users with a role/ }),
    );
    await user.click(await screen.findByRole('option', { name: 'Members' }));
    await user.keyboard('{Escape}');

    const restore = await within(gm).findByRole('button', {
      name: 'Restore default',
    });
    expect(within(gm).getByText('Modified in this environment')).toBeVisible();
    await waitFor(() => expect(saved()).toHaveLength(2));
    expect(await screen.findByText('Saved automatically')).toBeVisible();
    // The status says so; no message for each choice.
    expect(page.toasts()).toEqual([]);
    await user.click(restore);
    const confirm = await screen.findByRole('alertdialog');
    expect(confirm).toHaveTextContent('Carol');
    await user.click(
      within(confirm).getByRole('button', { name: 'Restore default' }),
    );
    await waitFor(() =>
      expect(saved()).toEqual([
        {
          revision: 2,
          nodes: {
            gm: {
              assignee: [
                named('13'),
                { type: 'department', params: { departmentIds: ['sales'] } },
              ],
            },
          },
        },
        {
          revision: 3,
          nodes: {
            gm: {
              assignee: [
                named('13'),
                { type: 'department', params: { departmentIds: ['sales'] } },
                {
                  type: 'role',
                  params: { scope: 'app', roles: ['member'], multiple: true },
                },
              ],
            },
          },
        },
        { revision: 4, nodes: { gm: { assignee: null } } },
      ]),
    );
    await waitFor(() =>
      expect(within(gm).queryByText('Modified in this environment')).toBeNull(),
    );
    // Configuring people needs nothing from user management.
    expect(calls.filter(({ path }) => path?.startsWith('users'))).toEqual([]);
  });

  it('finds the steps without people and fills them', async () => {
    const { user, saved } = await people('2/basic', {
      flows: [...configurer, 'publish'],
      details: {
        2: {
          ...detail(V2, { nodes: { lead: { users: [BOB] } } }),
          missing: [{ nodeKey: 'finance', field: 'users' }],
          unavailablePeople: ['gm'],
        },
      },
    });
    const notice = (
      await screen.findByText(
        'Choose people for these steps before using this version.',
      )
    ).closest<HTMLElement>('[role=status]')!;
    expect(
      screen.getByRole('button', { name: 'Use this version' }),
    ).toBeDisabled();
    expect(
      within(notice).getByRole('button', { name: 'General manager' }),
    ).toBeVisible();
    await user.click(
      within(notice).getByRole('button', { name: 'Finance check' }),
    );
    const finance = await panel('Finance check');
    expect(
      within(finance).getByText(
        'Choose people before this version can be used.',
      ),
    ).toBeVisible();
    await user.click(
      within(finance).getByRole('button', { name: 'Add people' }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Specific users' }),
    );
    await user.click(
      await within(finance).findByRole('combobox', { name: /Specific users/ }),
    );
    await user.click(await screen.findByRole('option', { name: /Alice/ }));
    await user.keyboard('{Escape}');
    // People chosen by name fill the place flow.json leaves to the environment, so there is nothing to restore.
    await waitFor(() =>
      expect(saved()).toEqual([
        { revision: 2, nodes: { finance: { assignee: null, users: ['11'] } } },
      ]),
    );
    expect(await within(finance).findByText('Alice')).toBeVisible();
    expect(
      within(finance).queryByRole('button', { name: 'Restore default' }),
    ).toBeNull();
    await waitFor(() =>
      expect(
        within(notice).queryByRole('button', { name: 'Finance check' }),
      ).toBeNull(),
    );
  });

  it.each([
    ['without', configurer],
    ['with', [...configurer, 'publish']],
  ])(
    'copies a used version %s permission to publish, and shows the same step ready to change',
    async (_, access) => {
      const used = view(1, {
        current: true,
        frozen: true,
        firstUsedAt: '2026-12-02',
      });
      const details = {
        1: detail(used, { nodes: { lead: { users: [ALICE] } } }),
      };
      const readOnly = await people('1/flow?node=lead', {
        flows: ['view'],
        details,
        versions: [used],
      });
      await panel('Team lead');
      expect(
        screen.queryByRole('button', { name: 'Copy as new version' }),
      ).toBeNull();
      expect(screen.queryByText(/This version has been used/)).toBeNull();
      readOnly.page.unmount();

      const { user, saved, calls, page } = await people('1/flow?node=lead', {
        flows: access,
        details,
        versions: [used],
      });
      const lead = await panel('Team lead');
      expect(
        screen.getByText(/Only people can change in a new version/),
      ).toBeVisible();
      // The step only shows its people; what to do is said once, at the top.
      expect(within(lead).getByText('Alice')).toBeVisible();
      expect(within(lead).queryByText(/This version/)).toBeNull();
      expect(
        within(lead).queryByRole('button', { name: /people|Restore/ }),
      ).toBeNull();
      expect(within(lead).queryByRole('combobox')).toBeNull();
      await user.click(
        screen.getByRole('button', { name: 'Copy as new version' }),
      );
      await waitFor(() =>
        expect(page.toasts().map((toast) => toast.title)).toContain(
          'V3 created as a copy. It is not in use yet.',
        ),
      );
      // The copy opens where the person was, with the people ready to change and nothing unsaved.
      const copied = await panel('Team lead');
      expect(calls).toContainEqual(
        expect.objectContaining({
          method: 'POST',
          path: 'approvalFlows/trip/versions/1/copy',
        }),
      );
      await user.click(
        await within(copied).findByRole('combobox', { name: /Specific users/ }),
      );
      await user.click(await screen.findByRole('option', { name: /Bob/ }));
      await user.keyboard('{Escape}');
      await waitFor(() =>
        expect(saved()).toEqual([
          {
            revision: 3,
            nodes: { lead: { assignee: null, users: ['11', '12'] } },
          },
        ]),
      );
      await screen.findByText('Saved automatically');
      // Going elsewhere asks before an unfinished change is lost.
      await user.click(
        within(copied).getByRole('button', { name: 'Add people' }),
      );
      await user.click(
        await screen.findByRole('menuitem', { name: 'Users with a role' }),
      );
      await user.click(screen.getByText('General manager'));
      await user.click(await screen.findByRole('button', { name: 'Stay' }));
      // So do the events, which have no step beside them; the node list keeps the step.
      await user.click(flowViews().getByRole('tab', { name: 'Events' }));
      await user.click(await screen.findByRole('button', { name: 'Stay' }));
      expect(screen.queryByRole('navigation', { name: 'Events' })).toBeNull();
      // Without the unfinished card nothing is left to save.
      await user.click(
        within(copied).getByRole('button', { name: /^Remove 2\./ }),
      );
      expect(await screen.findByText('Saved automatically')).toBeVisible();
      expect(saved()).toHaveLength(1);
      await user.click(screen.getByText('General manager'));
      expect(await panel('General manager')).toBeVisible();
    },
  );

  describe('a locked version beside drafts', () => {
    const used = view(1, {
      current: true,
      frozen: true,
      firstUsedAt: '2026-12-02',
    });
    const draft = (no: number, source: ApprovalVersionView['source']) =>
      view(no, { state: 'pendingActivation', source });
    const locked = (
      drafts: readonly ApprovalVersionView[],
      current: ApprovalVersionView = used,
    ): Omit<Server, 'calls' | 'flows'> => ({
      versions: [...drafts, current],
      details: Object.fromEntries(
        [...drafts, current].map((version) => [
          version.no,
          detail(version, { nodes: { lead: { users: [ALICE] } } }),
        ]),
      ),
    });
    const noticeOf = async (text: RegExp) =>
      (await screen.findByText(text)).closest<HTMLElement>('[role=status]')!;
    const actions = (notice: HTMLElement) =>
      within(notice)
        .queryAllByRole('button')
        .map((button) => button.textContent);

    it.each([
      ['copy', used, /has been used.*Draft V2 already exists/],
      ['import', used, /has been used.*Imported version V2 is already waiting/],
      [
        'package',
        used,
        /has been used.*Imported version V2 is already waiting/,
      ],
      ['copy', V1, /is in use, and.*Draft V2 already exists/],
      ['import', V1, /is in use, and.*Imported version V2 is already waiting/],
    ] as const)(
      'leads to the only draft (%s) instead of another copy',
      async (source, current, text) => {
        const { user, calls } = await people('1/fields', {
          flows: configurer,
          ...locked([draft(2, source)], current),
        });
        const notice = await noticeOf(text);
        expect(actions(notice)).toEqual(['Open V2']);
        await user.click(
          within(notice).getByRole('button', { name: 'Open V2' }),
        );
        expect(await screen.findByText('Saved automatically')).toBeVisible();
        expect(
          // The page's tabs come first; the fields have a view of the same name.
          screen.getAllByRole('tab', { name: 'Fields', selected: true })[0],
        ).toBeVisible();
        expect(screen.queryByText(text)).toBeNull();
        expect(calls.some((call) => call.method === 'POST')).toBe(false);
      },
    );

    it.each([
      [
        used,
        /has been used.*already 2 unpublished drafts, the latest being V3/,
      ],
      [V1, /is in use, and.*already 2 unpublished drafts, the latest being V3/],
    ] as const)(
      'leads to the latest of several drafts and to the history',
      async (current, text) => {
        const { user } = await people('1/flow', {
          flows: configurer,
          ...locked([draft(2, 'copy'), draft(3, 'import')], current),
        });
        const notice = await noticeOf(text);
        expect(actions(notice)).toEqual(['Open V3', 'Version history']);
        await user.click(
          within(notice).getByRole('button', { name: 'Version history' }),
        );
        const history = await screen.findByRole('dialog', {
          name: 'Version history',
        });
        await user.keyboard('{Escape}');
        await waitFor(() => expect(history).not.toBeInTheDocument());
        await user.click(
          within(notice).getByRole('button', { name: 'Open V3' }),
        );
        expect(await screen.findByText('Saved automatically')).toBeVisible();
      },
    );

    it('still copies a version from the More menu, for whoever may copy it', async () => {
      const menu = async (user: ReturnType<typeof userEvent.setup>) => {
        await user.click(
          await screen.findByRole('button', {
            name: 'More actions for Business trip',
          }),
        );
        await screen.findByRole('menuitem', { name: 'Version history' });
      };
      const reader = await people('1/flow', {
        flows: ['view'],
        ...locked([draft(2, 'copy')]),
      });
      await menu(reader.user);
      expect(
        screen.queryByRole('menuitem', { name: 'Copy as new version' }),
      ).toBeNull();
      expect(screen.queryByText(/This version has been used/)).toBeNull();
      expect(screen.queryByRole('button', { name: 'Open V2' })).toBeNull();
      reader.page.unmount();

      const { user, calls, page } = await people('1/flow', {
        flows: configurer,
        ...locked([draft(2, 'copy')]),
      });
      await menu(user);
      await user.click(
        screen.getByRole('menuitem', { name: 'Copy as new version' }),
      );
      await waitFor(() =>
        expect(page.toasts().map((toast) => toast.title)).toContain(
          'V3 created as a copy. It is not in use yet.',
        ),
      );
      expect(calls).toContainEqual(
        expect.objectContaining({
          method: 'POST',
          path: 'approvalFlows/trip/versions/1/copy',
        }),
      );
    });

    it('offers the copy when the host passes no way to open a draft', async () => {
      const onCopy = vi.fn();
      const props = {
        version: detail(used, {}),
        order: [],
        stepName: String,
        onStep: vi.fn(),
        onCopy,
        copying: false,
      };
      await open(
        '/',
        { flows: configurer, calls: [] },
        <>
          <PeopleNotices {...props} />
          <PeopleNotices {...props} drafts={[draft(2, 'copy')]} />
        </>,
      );
      const copies = await screen.findAllByRole('button', {
        name: 'Copy as new version',
      });
      expect(copies).toHaveLength(2);
      expect(screen.queryByRole('button', { name: 'Open V2' })).toBeNull();
      fireEvent.click(copies[0]!);
      expect(onCopy).toHaveBeenCalledOnce();
    });

    it('counts as drafts the other versions neither used nor current, the latest first', () => {
      const versions = [
        draft(2, 'copy'),
        draft(4, 'import'),
        draft(5, 'copy'),
        view(3, { frozen: true }),
        V1,
      ];
      expect(otherDraftVersions(versions, 5).map(({ no }) => no)).toEqual([
        4, 2,
      ]);
    });
  });

  it('stays on the events when a used version is copied there', async () => {
    const used = view(1, {
      current: true,
      frozen: true,
      firstUsedAt: '2026-12-02',
    });
    const { user, page } = await people('1/flow?view=events', {
      flows: configurer,
      details: { 1: detail(used, { nodes: { lead: { users: [ALICE] } } }) },
      versions: [used],
    });
    await screen.findByText('No events yet');
    await user.click(
      screen.getByRole('button', { name: 'Copy as new version' }),
    );
    await waitFor(() =>
      expect(page.toasts().map((toast) => toast.title)).toContain(
        'V3 created as a copy. It is not in use yet.',
      ),
    );
    expect(await screen.findByText('No events yet')).toBeVisible();
  });

  it('asks before the events replace the start whose people are being changed', async () => {
    const { user } = await people('2/flow', { flows: configurer });
    const start = await panel('Applicant');
    await user.click(within(start).getByRole('button', { name: 'Add people' }));
    await user.click(
      await screen.findByRole('menuitem', { name: 'Users with a role' }),
    );
    await user.click(flowViews().getByRole('tab', { name: 'Events' }));
    const ask = await screen.findByRole('dialog', { name: 'Leave this page?' });
    await user.click(within(ask).getByRole('button', { name: 'Leave' }));
    expect(await screen.findByText('No events yet')).toBeVisible();
    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it('changes the unused version in use directly only for whoever may publish', async () => {
    const details = {
      1: detail(V1, { nodes: { lead: { users: [ALICE] } } }),
    };
    const publisher = await people('1/flow?node=lead', {
      flows: [...configurer, 'publish'],
      details,
    });
    expect(
      await within(await panel('Team lead')).findByRole('button', {
        name: 'Add people',
      }),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Copy as new version' }),
    ).toBeNull();
    publisher.page.unmount();

    await people('1/flow?node=lead', {
      flows: configurer,
      details,
      versions: [V1],
    });
    const lead = await panel('Team lead');
    expect(
      screen.getByRole('button', { name: 'Copy as new version' }),
    ).toBeVisible();
    expect(screen.queryByText('Saved automatically')).toBeNull();
    expect(within(lead).queryByRole('button', { name: /people/ })).toBeNull();
  });

  it('asks to finish changing people before the approval is enabled or the version used', async () => {
    const { user, page, calls } = await people('1/flow?node=lead', {
      flows: [...configurer, 'publish'],
      overview: { enabled: false },
      details: { 1: detail(V1, { nodes: { lead: { users: [ALICE] } } }) },
      versions: [V2, { ...V1, state: 'pendingActivation' }],
    });
    const lead = await panel('Team lead');
    await user.click(within(lead).getByRole('button', { name: 'Add people' }));
    await user.click(
      await screen.findByRole('menuitem', { name: 'Users with a role' }),
    );
    const asked = () =>
      page
        .toasts()
        .filter(({ title }) => title === 'Finish your people changes first.')
        .length;

    await user.click(
      screen.getByRole('button', { name: 'More actions for Business trip' }),
    );
    await user.click(
      await screen.findByRole('menuitemcheckbox', {
        name: 'Enable approval flow',
      }),
    );
    await waitFor(() => expect(asked()).toBe(1));

    await user.click(
      screen.getByRole('button', { name: 'More actions for Business trip' }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Version history' }),
    );
    await user.click(
      await screen.findByRole('button', { name: 'Actions of V1' }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Use this version' }),
    );
    await waitFor(() => expect(asked()).toBe(2));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(
      calls.filter(({ method }) => method === 'PATCH' || method === 'POST'),
    ).toEqual([]);
  });

  describe('where the panel does not fit beside the flow', () => {
    /** How many history entries the navigation boundary has accepted, one it returned to included. */
    let accepted = 0;
    /** The page with the address and the browser's Back, on a phone or in a card too narrow for the panel. */
    async function openNarrow(
      size: 'phone' | 'narrow' | 'wide',
      search = '',
      server: Partial<Server> = {},
    ) {
      let current = size;
      const observers = new Set<() => void>();
      const queries = new Set<() => void>();
      vi.stubGlobal('matchMedia', (media: string) => ({
        get matches() {
          return current === 'phone' && media === '(max-width: 767px)';
        },
        media,
        addEventListener: (_: string, listener: () => void) =>
          queries.add(listener),
        removeEventListener: (_: string, listener: () => void) =>
          queries.delete(listener),
      }));
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(
            private readonly notify: (entries: readonly object[]) => void,
          ) {}
          observe(target: Element) {
            if (target.tagName !== 'SECTION') return;
            const tell = () =>
              this.notify([
                {
                  target,
                  contentRect: { width: current === 'wide' ? 1200 : 700 },
                },
              ]);
            observers.add(tell);
            tell();
          }
          unobserve() {}
          disconnect() {}
        },
      );
      onTestFinished(() => vi.unstubAllGlobals());
      accepted = 0;
      function Address(): ReactElement {
        const navigate = useNavigate();
        const entry = useContext(UNSAFE_LocationContext);
        useEffect(() => {
          accepted += 1;
        }, [entry]);
        return (
          <>
            <output>{useLocation().search}</output>
            <button onClick={() => void navigate(-1)}>Back</button>
            <button onClick={() => void navigate('?node=lead')}>Link</button>
            <button onClick={() => void navigate('?page')}>Page</button>
          </>
        );
      }
      await open(
        `/settings/approvals/flows/trip/2/flow${search}`,
        { flows: configurer, calls: [], ...server },
        <>
          <Address />
          <Routes>
            <Route
              element={<VersionPage />}
              path='/settings/approvals/flows/:key/:version?/:tab?'
            />
          </Routes>
        </>,
      );
      const diagram = await screen.findByRole('region', {
        name: 'Flow diagram',
        // An open sheet hides the page from assistive technology on a phone.
        hidden: true,
      });
      return {
        diagram,
        address: () => document.querySelector('output')!.textContent,
        back: () => fireEvent.click(screen.getByText('Back')),
        resize: (next: typeof size) =>
          act(() => {
            current = next;
            for (const tell of [...observers, ...queries]) tell();
          }),
      };
    }
    const sheet = () => screen.findByRole('dialog', { name: 'Flow' });
    const closed = () =>
      waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const overlay = () =>
      document.querySelector<HTMLElement>('[data-slot="sheet-overlay"]');
    /** Leaves the step without people, which is never saved. */
    const removePeople = async (within_: HTMLElement) => {
      fireEvent.click(
        await within(within_).findByRole('button', { name: /^Remove 1\./ }),
      );
      await within(within_).findByText(
        'Add at least one person, role or other selection.',
      );
    };
    const question = async (reply: 'Stay' | 'Leave') => {
      const ask = await screen.findByRole('dialog', {
        name: 'Leave this page?',
      });
      const before = accepted;
      fireEvent.click(within(ask).getByRole('button', { name: reply }));
      await waitFor(() =>
        expect(screen.queryByText('Leave this page?')).toBeNull(),
      );
      // The history has moved before the question is asked. Until it is back where it was, the boundary refuses every
      // navigation without asking, which a browser does within milliseconds and a loaded test run may not.
      if (reply === 'Stay')
        await waitFor(() => expect(accepted).toBeGreaterThan(before));
    };

    it('opens any node in a sheet from the bottom of a phone, and closes it every way', async () => {
      const { diagram, address, back } = await openNarrow('phone');
      // Nothing is open, and nothing is stacked under the flow, until a node is chosen.
      expect(screen.queryByRole('complementary')).toBeNull();
      expect(screen.queryByRole('dialog')).toBeNull();
      const ways: readonly [string, string, string, () => void][] = [
        ['Applicant', 'Applicant', 'start', back],
        [
          'Team lead',
          'Team lead',
          'lead',
          () => fireEvent.click(screen.getByRole('button', { name: 'Close' })),
        ],
        [
          'By amount',
          'By amount',
          'route',
          () => fireEvent.click(screen.getByRole('button', { name: 'Done' })),
        ],
        ['End', 'End', 'end', () => fireEvent.click(overlay()!)],
      ];
      for (const [card, name, key, close] of ways) {
        fireEvent.click(within(diagram).getAllByText(card)[0]!);
        const opened = await sheet();
        expect(opened).toHaveAttribute('data-side', 'bottom');
        expect(
          within(opened).getByRole('complementary', { name }),
        ).toBeInTheDocument();
        expect(address()).toBe(`?node=${key}`);
        expect(overlay()).not.toBeNull();
        close();
        await closed();
        await waitFor(() => expect(address()).toBe(''));
      }
    });

    it('opens the node of a link, and does not open it again on Back after closing', async () => {
      const { diagram, address, back } = await openNarrow('phone', '?node=gm');
      const opened = await sheet();
      fireEvent.click(within(opened).getByRole('button', { name: 'Close' }));
      await closed();
      expect(address()).toBe('');
      fireEvent.click(within(diagram).getByText('Team lead'));
      fireEvent.click(
        within(await sheet()).getByRole('button', { name: 'Close' }),
      );
      await closed();
      back();
      await closed();
      expect(address()).toBe('');
    });

    it('keeps the sheet and its people when closing is refused, whichever way it is closed', async () => {
      const { diagram, address, back } = await openNarrow('phone');
      fireEvent.click(within(diagram).getByText('General manager'));
      const opened = await sheet();
      await removePeople(opened);
      const named = (name: string) => () =>
        fireEvent.click(screen.getByRole('button', { name, hidden: true }));
      for (const close of [
        named('Close'),
        named('Done'),
        () => fireEvent.click(overlay()!),
        back,
        back,
      ]) {
        close();
        await question('Stay');
        await waitFor(() => expect(address()).toBe('?node=gm'));
        expect(
          within(opened).getByText(
            'Add at least one person, role or other selection.',
          ),
        ).toBeInTheDocument();
      }
      back();
      await question('Leave');
      await closed();
      expect(address()).toBe('');
      expect(screen.getByText('Saved automatically')).toBeInTheDocument();
    });

    it('still closes after Back interrupted the question a link’s sheet asked', async () => {
      const { address, back } = await openNarrow('phone');
      fireEvent.click(screen.getByText('Link'));
      const opened = await sheet();
      await removePeople(
        within(opened).getByRole('complementary', { name: 'Team lead' }),
      );
      const close = () =>
        fireEvent.click(
          screen.getByRole('button', { name: 'Close', hidden: true }),
        );
      close();
      await screen.findByText('Leave this page?');
      back();
      await question('Stay');
      close();
      await question('Leave');
      await closed();
      expect(address()).not.toContain('node=');
    });

    it('opens a sheet from the right of a narrow desktop, where the flow stays in use', async () => {
      const { diagram, address, back } = await openNarrow('narrow');
      expect(screen.queryByRole('complementary')).toBeNull();
      fireEvent.click(within(diagram).getByText('Team lead'));
      const opened = await sheet();
      expect(opened).toHaveAttribute('data-side', 'right');
      expect(overlay()).toBeNull();
      expect(within(opened).queryByRole('button', { name: 'Done' })).toBeNull();
      // Another node takes the place of this one, in the same history entry.
      const user = userEvent.setup();
      await user.click(within(diagram).getByText('General manager'));
      expect(
        await within(await sheet()).findByRole('complementary', {
          name: 'General manager',
        }),
      ).toBeVisible();
      back();
      await closed();
      expect(address()).toBe('');
      // The list opens its rows the same way, and another view closes what the last one opened.
      await user.click(flowViews().getByRole('tab', { name: 'Node list' }));
      await user.click(screen.getByRole('button', { name: /Team lead/ }));
      await sheet();
      expect(address()).toBe('?view=list&node=lead');
      await user.click(flowViews().getByRole('tab', { name: 'Diagram' }));
      await closed();
      expect(address()).toBe('');
    });

    it('opens the step a notice links to, and leaves no entry behind when it closes', async () => {
      const { diagram, address, back } = await openNarrow('narrow', '', {
        details: {
          2: {
            ...detail(V2, { nodes: {} }),
            missing: ['lead', 'gm'].map((nodeKey) => ({
              nodeKey,
              field: 'users',
            })),
          } as unknown as ApprovalVersionDetail,
        },
      });
      const notice = async (name: string) => {
        fireEvent.click(screen.getByRole('button', { name }));
        expect(
          await within(await sheet()).findByRole('complementary', { name }),
        ).toBeVisible();
      };
      const close = async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        await closed();
      };
      const shows = (search: string) =>
        waitFor(() => expect(address()).toBe(search));
      fireEvent.click(screen.getByText('Page'));
      await shows('?page');
      await notice('Team lead');
      await close();
      await shows('?page');
      // While another step is open, the notice's step takes its place.
      fireEvent.click(within(diagram).getByText('General manager'));
      await sheet();
      await notice('Team lead');
      await close();
      await shows('?page');
      fireEvent.click(screen.getByText('Link'));
      await sheet();
      await notice('General manager');
      await close();
      await shows('');
      back();
      await shows('?page');
      expect(screen.queryByRole('dialog')).toBeNull();
      back();
      await shows('');
    });

    it('keeps Back to the previous step after a notice beside the flow of a wide desktop', async () => {
      const { address, back } = await openNarrow('wide', '?node=gm', {
        details: {
          2: {
            ...detail(V2, { nodes: {} }),
            missing: [{ nodeKey: 'lead', field: 'users' }],
          } as unknown as ApprovalVersionDetail,
        },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Team lead' }));
      expect(await panel('Team lead')).toBeVisible();
      back();
      expect(await panel('General manager')).toBeVisible();
      expect(address()).toBe('?node=gm');
    });

    it('leaves unfinished people where they are when the window changes size', async () => {
      const { resize } = await openNarrow('wide', '?node=gm');
      const gm = await panel('General manager');
      await removePeople(gm);
      resize('narrow');
      expect(screen.queryByRole('dialog')).toBeNull();
      fireEvent.click(within(gm).getByRole('button', { name: 'Discard' }));
      expect(
        await within(await sheet()).findByRole('complementary', {
          name: 'General manager',
        }),
      ).toBeVisible();
      resize('wide');
      await closed();
      expect(await panel('General manager')).toBeVisible();
    });
  });

  it('keeps a change that could not be saved, to try again or discard', async () => {
    const { user, saved, page } = await people('2/flow?node=gm', {
      flows: configurer,
      failingSaves: 2,
      details: { 2: detail(V2, { scopePeople: [CAROL], nodes: {} }) },
    });
    const gm = await panel('General manager');
    const add = async () => {
      await user.click(
        await within(gm).findByRole('button', { name: 'Add people' }),
      );
      await user.click(
        await screen.findByRole('menuitem', { name: 'Department members' }),
      );
      expect(
        await within(gm).findByText('The change was not saved.'),
      ).toBeVisible();
    };
    await add();
    const header = screen.getByRole('heading', { level: 1 }).closest('header')!;
    expect(
      within(header).getByText('The change was not saved.').parentElement,
    ).toHaveClass('text-destructive');
    expect(within(header).queryByText('Unsaved changes')).toBeNull();
    expect(page.toasts()).toHaveLength(1);
    await user.click(within(gm).getByRole('button', { name: 'Discard' }));
    expect(within(gm).queryByText('Sales')).toBeNull();
    expect(within(header).getByText('Saved automatically')).toBeVisible();

    await add();
    await user.click(within(gm).getByRole('button', { name: 'Retry' }));
    expect(
      await within(gm).findByText('Modified in this environment'),
    ).toBeVisible();
    expect(within(gm).queryByText('The change was not saved.')).toBeNull();
    expect(saved()).toHaveLength(3);
  });

  /** Changes the general manager's step of version 2 twice while the first save is still on its way. */
  async function changeQuickly(
    server: Partial<Server> = {},
  ): Promise<
    Awaited<ReturnType<typeof people>> & { gm: HTMLElement; finish: () => void }
  > {
    let finish = (): void => {};
    const opened = await people('2/flow?node=gm', {
      flows: configurer,
      details: {
        1: detail(V1, { nodes: { lead: { users: [ALICE] } } }),
        2: detail(V2, {
          scopePeople: [CAROL],
          nodes: { lead: { users: [BOB] } },
        }),
      },
      slowSaves: new Promise((resolve) => {
        finish = resolve;
      }),
      ...server,
    });
    const { user, saved } = opened;
    const gm = await panel('General manager');
    await user.click(
      await within(gm).findByRole('button', { name: 'Add people' }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Department members' }),
    );
    await waitFor(() => expect(saved()).toHaveLength(1));
    await user.click(
      await within(gm).findByRole('button', { name: /^Remove 1\./ }),
    );
    expect(screen.getByText('Saving…')).toBeVisible();
    return { ...opened, gm, finish };
  }
  const departmentOnly = [
    { type: 'department', params: { departmentIds: ['sales'] } },
  ];
  const closesQuietly = () =>
    window.dispatchEvent(new Event('beforeunload', { cancelable: true }));

  it('asks before leaving a version whose people are still being saved, and saves every change after leaving', async () => {
    const { user, saved, page, finish } = await changeQuickly();
    expect(closesQuietly()).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Switch version' }));
    await user.click(await screen.findByRole('menuitem', { name: /V1/ }));
    const ask = await screen.findByRole('dialog', { name: 'Leave this page?' });
    await user.click(within(ask).getByRole('button', { name: 'Leave' }));
    expect(
      await screen.findByRole('button', { name: 'Open V2' }),
    ).toBeVisible();
    finish();
    await waitFor(() => expect(saved()).toHaveLength(2));
    await waitFor(() => expect(closesQuietly()).toBe(true));
    expect(saved()).toEqual([
      {
        revision: 2,
        nodes: { gm: { assignee: [named('13'), ...departmentOnly] } },
      },
      { revision: 3, nodes: { gm: { assignee: departmentOnly } } },
    ]);
    expect(page.toasts()).toEqual([]);
  });

  it('asks before another step replaces the one being saved, which keeps a failed change to try again', async () => {
    const { user, gm, saved, finish } = await changeQuickly({
      failingSaves: 2,
    });
    await user.click(flowViews().getByRole('tab', { name: 'Node list' }));
    expect(
      await screen.findByRole('button', { name: 'Replace people' }),
    ).toBeDisabled();
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(screen.getByRole('button', { name: /Team lead/ }));
    const ask = await screen.findByRole('dialog', { name: 'Leave this page?' });
    await user.click(within(ask).getByRole('button', { name: 'Stay' }));
    finish();
    expect(
      await within(gm).findByText('The change was not saved.'),
    ).toBeVisible();
    await user.click(within(gm).getByRole('button', { name: 'Retry' }));
    expect(
      await within(gm).findByText('Modified in this environment'),
    ).toBeVisible();
    expect(saved().at(-1)).toEqual({
      revision: 2,
      nodes: { gm: { assignee: departmentOnly } },
    });
    // Everything is saved: another step opens without a question.
    await waitFor(() => expect(closesQuietly()).toBe(true));
    await user.click(screen.getByRole('button', { name: /Team lead/ }));
    expect(await panel('Team lead')).toBeVisible();
  });

  it('asks to finish changing people before the version being saved is used', async () => {
    const { user, page } = await changeQuickly({
      flows: [...configurer, 'publish'],
    });
    await user.click(
      screen.getByRole('button', { name: 'More actions for Business trip' }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Version history' }),
    );
    await user.click(
      await screen.findByRole('button', { name: 'Actions of V2' }),
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Use this version' }),
    );
    await waitFor(() =>
      expect(page.toasts().map(({ title }) => title)).toEqual([
        'Finish your people changes first.',
      ]),
    );
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('never saves a step without people', async () => {
    const { user, saved } = await people('2/flow?node=gm', {
      flows: configurer,
      details: { 2: detail(V2, { scopePeople: [CAROL], nodes: {} }) },
    });
    const gm = await panel('General manager');
    await user.click(
      await within(gm).findByRole('button', { name: /^Remove 1\./ }),
    );
    expect(
      within(gm).getByText('Add at least one person, role or other selection.'),
    ).toBeVisible();
    expect(screen.getByText('Unsaved changes')).toBeVisible();
    await user.click(within(gm).getByRole('button', { name: 'Discard' }));
    expect(await within(gm).findByTitle('13')).toBeVisible();
    expect(screen.getByText('Saved automatically')).toBeVisible();
    expect(saved()).toEqual([]);
  });

  it('limits an approval everyone could start, and opens it again', async () => {
    const open = detail(V2, { nodes: {} });
    const { user, saved } = await people('2/flow?node=start', {
      flows: configurer,
      details: {
        2: {
          ...open,
          files: {
            ...open.files,
            'flow.json': JSON.stringify({ ...flow, start: { allUsers: true } }),
          },
        },
      },
    });
    const start = await panel('Applicant');
    await user.click(
      within(start).getByRole('radio', { name: 'Only selected users' }),
    );
    await user.click(within(start).getByRole('button', { name: 'Add people' }));
    await user.click(
      await screen.findByRole('menuitem', { name: 'Department members' }),
    );
    await waitFor(() => expect(saved()).toHaveLength(1));
    expect(await within(start).findByText('Sales')).toBeVisible();
    await user.click(within(start).getByRole('radio', { name: 'All users' }));
    await waitFor(() => expect(within(start).queryByText('Sales')).toBeNull());
    expect(saved()).toEqual([
      {
        revision: 2,
        start: {
          initiators: [
            { type: 'department', params: { departmentIds: ['sales'] } },
          ],
        },
      },
      { revision: 3, start: { initiators: null } },
    ]);
  });

  it('adds a department to a copy that goes to the applicant, and never opens a limited start to everyone', async () => {
    const copy = {
      key: 'copy',
      type: 'cc',
      name: 'Copy',
      to: [{ type: 'applicant' }],
    };
    const base = detail(V2, { nodes: {} });
    const { user, saved } = await people('2/flow?node=copy', {
      flows: configurer,
      details: {
        2: {
          ...base,
          files: {
            ...base.files,
            'flow.json': JSON.stringify({
              ...flow,
              nodes: [...flow.nodes, copy],
            }),
          },
        },
      },
    });
    const cc = await panel('Copy');
    await user.click(within(cc).getByRole('button', { name: 'Add people' }));
    await user.click(
      await screen.findByRole('menuitem', { name: 'Department members' }),
    );
    await waitFor(() =>
      expect(saved()).toEqual([
        {
          revision: 2,
          nodes: {
            copy: {
              to: [
                { type: 'applicant' },
                { type: 'department', params: { departmentIds: ['sales'] } },
              ],
            },
          },
        },
      ]),
    );

    await user.click(
      within(screen.getByRole('region', { name: 'Flow diagram' })).getByText(
        'Applicant',
      ),
    );
    const start = await panel('Applicant');
    expect(
      within(start).getByText(
        'Only the flow definition can let everyone start this approval.',
      ),
    ).toBeVisible();
    expect(within(start).queryByRole('radio')).toBeNull();
  });

  it('opens a step the applicant handles with the applicant, and keeps them beside a department', async () => {
    const applicant = { type: 'applicant' };
    const base = detail(V2, { nodes: {} });
    const { user, saved } = await people('2/flow?node=confirm', {
      flows: configurer,
      details: {
        2: {
          ...base,
          files: {
            ...base.files,
            'flow.json': JSON.stringify({
              ...flow,
              nodes: [
                ...flow.nodes,
                {
                  key: 'confirm',
                  type: 'handle',
                  name: 'Confirm',
                  assignee: applicant,
                },
              ],
            }),
          },
        },
      },
    });
    const confirm = await panel('Confirm');
    expect(
      await within(confirm).findByText('The person who submitted the request.'),
    ).toBeVisible();
    const add = async (name: string) => {
      await user.click(
        within(confirm).getByRole('button', { name: 'Add people' }),
      );
      await user.click(await screen.findByRole('menuitem', { name }));
    };
    await add('Department members');
    await waitFor(() =>
      expect(saved()).toEqual([
        {
          revision: 2,
          nodes: {
            confirm: {
              assignee: [
                applicant,
                { type: 'department', params: { departmentIds: ['sales'] } },
              ],
            },
          },
        },
      ]),
    );
  });

  it('keeps the people of this environment when the defaults changed', async () => {
    const { user, saved } = await people('2/flow?node=gm', {
      flows: configurer,
      details: {
        2: {
          ...detail(V2, {
            scopePeople: [BOB, CAROL],
            nodes: { gm: { assignee: [named('12')] } },
          }),
          defaultsUpdated: ['gm'],
        },
      },
    });
    const gm = await panel('General manager');
    const notice = within(gm).getByRole('status');
    expect(notice).toHaveTextContent('New default');
    expect(notice).toHaveTextContent('Carol');
    await user.click(
      within(gm).getByRole('button', { name: 'Keep current people' }),
    );
    await waitFor(() =>
      expect(saved()).toEqual([{ revision: 2, keep: ['gm'] }]),
    );
    await waitFor(() => expect(within(gm).queryByRole('status')).toBeNull());
  });

  it('replaces one person at every step that names them', async () => {
    const { user, saved, page } = await people('2/flow?view=list', {
      flows: configurer,
      details: {
        2: detail(V2, {
          scopePeople: [ALICE],
          start: { initiators: [role, named('11')] },
          nodes: {
            lead: { users: [ALICE, BOB] },
            gm: { assignee: [named('11')] },
          },
        }),
      },
    });
    await user.click(
      await screen.findByRole('button', { name: 'Replace people' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Replace a person',
    });
    await user.click(
      within(within(dialog).getByRole('group', { name: 'Replace' })).getByRole(
        'button',
        { name: /Alice/ },
      ),
    );
    expect(dialog).toHaveTextContent(
      'Alice is named in: Applicant, Team lead, General manager',
    );
    await user.click(
      await within(dialog).findByRole('button', { name: 'Carol' }),
    );
    await user.click(within(dialog).getByRole('button', { name: 'Replace' }));
    await waitFor(() =>
      expect(page.toasts().map((toast) => toast.title)).toContain(
        'Alice replaced with Carol',
      ),
    );
    expect(saved()).toEqual([
      {
        revision: 2,
        start: { initiators: [role, named('13')] },
        nodes: {
          lead: { users: ['13', '12'] },
          gm: { assignee: [named('13')] },
        },
      },
    ]);
  });

  it('says in the history which versions only changed people', async () => {
    await open('/settings/approvals/flows/trip/1/versions', {
      flows: ['view'],
      calls: [],
      versions: [view(3, { sameDefinitionAs: 1 }), V1],
    });
    const drawer = await screen.findByRole('dialog', {
      name: 'Version history',
    });
    expect(
      await within(drawer).findByText('Only people changed, same flow as V1'),
    ).toBeVisible();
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

describe('designer header layout and shared slots', () => {
  it('renders DesignerHeaderLayout without an icon or max-md:w-full actions wrapper', async () => {
    await open(
      '/',
      { flows: ['view'], calls: [] },
      <DesignerHeaderLayout
        title={<h1>Travel request</h1>}
        badges={<span data-testid='title-badge'>Saved</span>}
        meta={<span data-testid='meta-row'>V1 Active</span>}
        actions={<button type='button'>Enable</button>}
      />,
    );
    const header = screen.getByRole('banner');
    expect(header.className).toContain('grid-cols-[minmax(0,1fr)_auto]');
    expect(screen.getByTestId('title-badge')).toBeInTheDocument();
    const enableButton = screen.getByRole('button', { name: 'Enable' });
    expect(enableButton.parentElement?.className).not.toContain(
      'max-md:w-full',
    );
    expect(screen.getByTestId('meta-row').parentElement?.className).toContain(
      'col-span-2',
    );
  });

  it('keeps one stable aria-live node across SaveStateIndicator transitions', async () => {
    function SaveProbe(): ReactElement {
      const [state, setState] = useState<
        'saved' | 'saving' | 'unsaved' | 'failed'
      >('saving');
      return (
        <div>
          <SaveStateIndicator state={state} label={`status:${state}`} />
          <button type='button' onClick={() => setState('saved')}>
            to-saved
          </button>
          <button type='button' onClick={() => setState('unsaved')}>
            to-unsaved
          </button>
          <button type='button' onClick={() => setState('failed')}>
            to-failed
          </button>
        </div>
      );
    }

    await open('/', { flows: ['view'], calls: [] }, <SaveProbe />);
    const liveNode = screen.getByText('status:saving').closest('[aria-live]');
    expect(liveNode).not.toBeNull();
    expect(screen.getByText('status:saving').className).toContain(
      'max-sm:sr-only',
    );

    fireEvent.click(screen.getByRole('button', { name: 'to-saved' }));
    const afterSaved = screen.getByText('status:saved');
    expect(afterSaved.closest('[aria-live]')).toBe(liveNode);
    expect(afterSaved.className).toContain('sr-only');
    // The icon is the only visible cue here, so it keeps the full-contrast token.
    expect(afterSaved.parentElement).toHaveClass('text-muted-foreground');

    fireEvent.click(screen.getByRole('button', { name: 'to-unsaved' }));
    expect(screen.getByText('status:unsaved').closest('[aria-live]')).toBe(
      liveNode,
    );
    expect(
      screen.getByText('status:unsaved').parentElement?.className,
    ).toContain('text-(--status-warning)');

    fireEvent.click(screen.getByRole('button', { name: 'to-failed' }));
    expect(screen.getByText('status:failed').closest('[aria-live]')).toBe(
      liveNode,
    );
    expect(
      screen.getByText('status:failed').parentElement?.className,
    ).toContain('text-destructive');
  });

  it('lets ApplicantGuide replace the preview mark with iconControl', async () => {
    await open(
      '/',
      { flows: ['view'], calls: [] },
      <ApplicantGuide
        name='Business trip'
        category='People'
        value='Submit before booking.'
        iconControl={<button type='button'>Pick custom icon</button>}
      />,
    );
    const preview = document.querySelector('[data-slot="approval-preview"]');
    expect(preview).not.toBeNull();
    expect(
      within(preview as HTMLElement).getByRole('button', {
        name: 'Pick custom icon',
      }),
    ).toBeInTheDocument();
  });

  it('shows community header with quiet save indicator beside title, minimalist switcher in meta, and Enable on the right', async () => {
    await open('/settings/approvals/flows/trip/1/flow', {
      flows: ['view', 'publish', 'configure'],
      overview: { enabled: false },
      calls: [],
    });
    const heading = await screen.findByRole('heading', {
      level: 1,
      name: 'Business trip',
    });
    const header = heading.closest('header')!;
    expect(header.querySelector('[data-slot="approval-mark"]')).toBeNull();

    // Minimalist ghost version switcher without em-dash lives in the second meta row.
    const switcher = within(header).getByRole('button', {
      name: 'Switch version',
    });
    expect(switcher.textContent).not.toContain('—');
    expect(switcher.closest('.col-span-2')).not.toBeNull();

    // Quiet auto-save text is sr-only beside the heading inside a stable aria-live region.
    const savedText = within(header).getByText('Saved automatically');
    expect(savedText.className).toContain('sr-only');
    expect(savedText.closest('[aria-live="polite"]')).not.toBeNull();

    // Primary Enable button sits beside the actions menu, not inside the title/meta rows,
    // and Version history lives inside the More actions menu on all viewports.
    const enableButton = within(header).getByRole('button', { name: 'Enable' });
    const moreButton = within(header).getByRole('button', {
      name: 'More actions for Business trip',
    });
    expect(enableButton.parentElement).toBe(moreButton.parentElement);
    expect(
      within(header).queryByRole('button', { name: 'Version history' }),
    ).toBeNull();

    fireEvent.click(moreButton);
    const historyItem = await screen.findByRole('menuitem', {
      name: 'Version history',
    });
    expect(historyItem.className).not.toContain('md:hidden');
    fireEvent.click(historyItem);
    expect(
      await screen.findByRole('dialog', { name: 'Version history' }),
    ).toBeVisible();
  });

  it.each([
    ['settings', 'display', 'Display'],
    ['settings?section=display', 'display', 'Display'],
    ['settings?section=notifications', 'notifications', 'Notifications'],
    ['basic#approval-display', 'display', 'Display'],
    ['basic#approval-prints', 'display', 'Display'],
    ['basic#approval-initiators', 'flow?node=start', 'Flow'],
    ['events', 'flow?view=events', 'Flow'],
  ])('leads the moved link %s to %s', async (from, to, tab) => {
    let shown = '';
    function Location(): null {
      const { pathname, search, hash } = useLocation();
      shown = pathname + search + hash;
      return null;
    }
    await open(
      `/settings/approvals/flows/trip/2/${from}`,
      { flows: ['view'], calls: [] },
      <>
        <Location />
        <Routes>
          <Route
            element={<VersionPage />}
            path='/settings/approvals/flows/:key/:version?/:tab?'
          />
        </Routes>
      </>,
    );
    expect(
      await screen.findByRole('tab', { name: tab, selected: true }),
    ).toBeVisible();
    expect(shown).toBe(`/settings/approvals/flows/trip/2/${to}`);
  });

  it.each([
    ['a version in use', { frozen: true }, flow.start, 'View in Flow'],
    ['an approval nobody can start', {}, { initiators: [] }, 'Set in Flow'],
  ])('words the initiator link for %s', async (_case, state, start, label) => {
    const version = detail(view(2, state), { nodes: {} });
    await open('/settings/approvals/flows/trip/2/basic', {
      flows: ['view', 'configure'],
      calls: [],
      details: {
        2: {
          ...version,
          files: {
            ...version.files,
            'flow.json': JSON.stringify({ ...flow, start }),
          },
        },
      },
    });
    expect(await screen.findByRole('button', { name: label })).toBeVisible();
  });
});
