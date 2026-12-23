// @vitest-environment jsdom
import {
  defineAppRoutes,
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
} from '@nocobase/app-client/plugins';
import { answerApi } from '@nocobase/app-testing/client';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { expect, it } from 'vitest';

import type { AuthorizationOptionsResponse } from '../../../client/index.js';
import enUS from '../../../client/locales/en-US.js';
import PermissionCheckPage from '../../../client/settings/permission-check.js';
import type { AuthorizationRoleTabProps } from '../../../client/settings/extensions.js';
import { authorizationSettingsToken } from '../../../client/tokens.js';
import { appNamespaces, appWords } from '../../helpers/settings-fixture.js';
import { renderSettingsClient as renderWithApp } from '../../helpers/settings-client.js';

const words = enUS.settings.permissionCheck;
const editorWords = enUS.settings.permissionEditor;
const catalog: AuthorizationOptionsResponse = {
  sections: [
    {
      name: 'business',
      title: 'Business',
      order: 0,
      subsections: [
        {
          name: 'projects',
          title: 'Projects',
          resources: [
            {
              type: 'composite',
              id: 'projects',
              title: 'Projects',
              actions: [
                { name: 'view', title: 'view' },
                { name: 'delete', title: 'delete' },
                {
                  name: 'purge',
                  title: 'purge',
                  humanOnly: 'Only a person purges projects',
                },
              ],
              dataScopes: Object.fromEntries(
                ['view', 'purge'].map((action) => [
                  action,
                  [
                    {
                      key: 'project',
                      title: 'project',
                      collection: 'projects',
                      fields: [],
                      recordAccess: ['allRecords', 'mine'],
                    },
                  ],
                ]),
              ),
            },
          ],
        },
      ],
    },
  ],
  recordAccess: [
    { key: 'allRecords', title: 'All records', collections: [] },
    { key: 'mine', title: 'My projects', collections: ['projects'] },
  ],
  subjectTypes: [],
  collections: [{ name: 'projects', title: 'Registered projects', fields: [] }],
};
const sales = {
  code: 'GRANT_MATCHED',
  message: 'permission-sets:sales allows projects.view',
  details: { source: { plugin: 'permission-sets', id: 'sales' } },
};
const permit = {
  effect: 'permit',
  reasons: [
    sales,
    // The same role matching through a second grant is still one source.
    { ...sales, message: 'permission-sets:sales allows the projects page' },
  ],
};
const selection = (code: string, plugin: string, id: string, key: string) => ({
  code,
  message: `${plugin}:${id}`,
  details: {
    source: { plugin, id },
    selection: { type: 'recordAccess', key },
  },
});
/** Projects the role reaches as its own, widened by a sharing rule and narrowed by a restriction rule. */
const scoped = {
  effect: 'conditional',
  conditions: {
    type: 'resource',
    checks: [
      {
        resource: { type: 'database.collection', id: 'projects' },
        action: 'read',
        decision: {
          effect: 'conditional',
          conditions: {
            type: 'database',
            scope: {
              root: {
                kind: 'condition',
                path: ['ownerId'],
                operator: '$eq',
                value: 'u1',
              },
            },
          },
          reasons: [
            sales,
            selection('SELECTION_EXPANDED', 'permission-sets', 'sales', 'mine'),
            selection(
              'SELECTION_EXPANDED',
              'sharing-rules',
              'everyone-projects',
              'allRecords',
            ),
            selection(
              'SELECTION_RESTRICTED',
              'restriction-rules',
              'no-archived',
              'mine',
            ),
          ],
        },
      },
    ],
  },
  reasons: [sales],
};
const deny = {
  effect: 'deny',
  reasons: [{ code: 'NO_MATCHING_GRANT', message: 'No grant allows it' }],
};
const humanOnly = {
  effect: 'deny',
  reasons: [{ code: 'KEY_HUMAN_ONLY', message: 'Only a person may do it' }],
};
const sharing = {
  key: 'everyone-projects',
  title: 'Everyone sees shared projects',
  resource: { type: 'composite', id: 'projects' },
  actions: [{ action: 'view', selection: { type: 'all' } }],
  subjects: [{ type: 'authenticated', id: '*' }],
};
const failure = () =>
  Response.json(
    { error: { code: 'INTERNAL', message: 'Down' } },
    { status: 500 },
  );

interface Fixture {
  /** Requests by path, in order. */
  readonly requests: string[];
  /** Writes outside the inspector, which the page never makes. */
  readonly writes: string[];
  readonly checked: unknown[];
  catalog?: AuthorizationOptionsResponse;
  configured?: Record<string, unknown> | (() => Response);
  decide?: (action: string, resource: { type: string; id: string }) => unknown;
  restrictionRules?: () => unknown;
  health?: unknown;
  /** The overview's decision for one check, before the defaults. */
  batch?: (check: { resource: { id: string }; action: string }) => unknown;
  /** Which of a key's chosen records it reaches now. */
  records?: () => unknown;
  /** The user directory's answer to one page request. */
  users?: (query: Readonly<Record<string, unknown>>) => unknown;
}

function fixture(overrides: Partial<Fixture> = {}): Fixture {
  return {
    requests: [],
    writes: [],
    checked: [],
    ...overrides,
  };
}

function fetch(state: Fixture) {
  return answerApi((request) => {
    state.requests.push(request.path);
    if (request.method && request.method !== 'GET')
      if (!request.path.startsWith('authorization/inspector/'))
        state.writes.push(request.path);
    switch (request.path) {
      case 'authorization/permissions':
        return { data: { unrestricted: true, permissions: [] } };
      case 'authorization/inspector/options':
        return { data: state.catalog ?? catalog };
      case 'authorization/inspector/subjects/user':
        if (state.users) return state.users(request.query ?? {});
        return {
          data: [
            { id: 'u1', title: 'Alice', description: 'alice@example.com' },
          ],
          meta: { total: 1 },
        };
      case 'authorization/inspector/subjects/user/resolve':
        return { data: [{ id: 'u1', title: 'Alice' }] };
      case 'authorization/inspector/configuredAccess':
        if (typeof state.configured === 'function') return state.configured();
        return {
          data: state.configured ?? {
            unrestricted: false,
            types: [],
            resources: [],
            identity: { subjects: [{ type: 'authenticated', id: '*' }] },
            sets: [
              {
                key: 'sales',
                title: 'Sales',
                sources: [{ type: 'user', id: 'u1' }],
              },
            ],
          },
        };
      case 'authorization/inspector/batchDecide': {
        const checks = Reflect.get(request.json as object, 'checks') as {
          resource: { type: string; id: string };
          action: string;
        }[];
        state.checked.push(...checks);
        return {
          data: checks.map((check) => ({
            ...check,
            decision:
              state.batch?.(check) ??
              (check.resource.type === 'page'
                ? permit
                : check.action === 'view'
                  ? scoped
                  : check.action === 'purge'
                    ? humanOnly
                    : deny),
          })),
        };
      }
      case 'authorization/inspector/records': {
        const answer = state.records?.();
        if (answer instanceof Response) return answer;
        return { data: answer };
      }
      case 'authorization/inspector/decide': {
        const action = String(Reflect.get(request.json as object, 'action'));
        const answer = state.decide?.(
          action,
          Reflect.get(request.json as object, 'resource') as {
            type: string;
            id: string;
          },
        );
        if (answer instanceof Response) return answer;
        return {
          data:
            answer ??
            (action === 'view'
              ? scoped
              : action === 'purge'
                ? humanOnly
                : deny),
        };
      }
      case 'authorization/inspector/health':
        return { data: state.health };
      case 'authorization/defaultAccess':
        return Response.json(
          { error: { code: 'NOT_FOUND', message: 'Not found' } },
          { status: 404 },
        );
      case 'authorization/sharingRules':
        return { data: [sharing], meta: { total: 1 } };
      case 'authorization/restrictionRules': {
        const answer = state.restrictionRules?.();
        if (answer instanceof Response) return answer;
        return { data: [], meta: { total: 0 } };
      }
      default:
        throw new Error(`Unexpected request ${request.path}`);
    }
  });
}

function page() {
  return (
    <Routes>
      <Route path='/permission-check' element={<PermissionCheckPage />} />
    </Routes>
  );
}

const count = (state: Fixture, path: string) =>
  state.requests.filter((item) => item === path).length;

it('lists users twenty at a time and loads them to the end even when someone is added while paging', async () => {
  const user = userEvent.setup();
  const people = Array.from({ length: 25 }, (_, index) => ({
    id: `u${index + 1}`,
    title: `Person ${index + 1}`,
  }));
  const pages: Readonly<Record<string, unknown>>[] = [];
  let failSecondPage = true;
  const state = fixture({
    users: (query) => {
      pages.push(query);
      const page = Number(query.page);
      const size = Number(query.pageSize);
      if (page === 2 && failSecondPage) {
        failSecondPage = false;
        return failure();
      }
      return {
        data: people.slice((page - 1) * size, page * size),
        meta: { total: people.length },
      };
    },
  });
  await renderWithApp(page(), {
    route: '/permission-check',
    fetch: fetch(state),
  });
  await user.click(
    await screen.findByRole('button', { name: 'Load more (20 of 25)' }),
  );
  // A next page that fails keeps the people already listed and can be loaded again.
  expect(await screen.findByText(enUS.settings.failed)).toBeVisible();
  expect(screen.getByText('Person 20')).toBeVisible();
  // Someone added meanwhile comes first, so the next page repeats one person and the count grows by one.
  people.unshift({ id: 'u0', title: 'Person 0' });
  await user.click(
    screen.getByRole('button', { name: 'Load more (20 of 25)' }),
  );
  // The last page leaves a gap, so the listed pages are read again: everyone is listed once and nothing is left.
  expect(await screen.findByText('Person 0')).toBeVisible();
  expect(screen.getByText('Person 25')).toBeVisible();
  expect(screen.getAllByText('Person 20')).toHaveLength(1);
  expect(
    screen.queryByRole('button', { name: /Load more/ }),
  ).not.toBeInTheDocument();
  expect(pages.map((query) => query.pageSize)).toEqual(pages.map(() => '20'));
});

it('starts again from the first page when a search is cleared before its results arrive', async () => {
  const user = userEvent.setup();
  const people = Array.from({ length: 45 }, (_, index) => ({
    id: `u${index + 1}`,
    title: `Person ${index + 1}`,
  }));
  const pages: Readonly<Record<string, unknown>>[] = [];
  let release: (() => void) | undefined;
  const state = fixture({
    users: async (query) => {
      pages.push(query);
      const page = Number(query.page);
      // The first page after the search is cleared answers only when released.
      if (!query.q && page === 1 && pages.length > 2)
        await new Promise<void>((resolve) => (release = resolve));
      const matching = query.q
        ? people.filter((person) => person.title.endsWith(String(query.q)))
        : people;
      return {
        data: matching.slice((page - 1) * 20, page * 20),
        meta: { total: matching.length },
      };
    },
  });
  await renderWithApp(page(), {
    route: '/permission-check',
    fetch: fetch(state),
  });
  await user.click(
    await screen.findByRole('button', { name: 'Load more (20 of 45)' }),
  );
  expect(
    await screen.findByRole('button', { name: 'Load more (40 of 45)' }),
  ).toBeVisible();

  const search = screen.getByPlaceholderText(words.searchUser);
  await user.type(search, '5');
  await user.clear(search);
  // The two pages listed before the search do not come back while its first page is on its way.
  expect(screen.queryByText('Person 40')).not.toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: /Load more/ }),
  ).not.toBeInTheDocument();
  await waitFor(() => expect(release).toBeDefined());
  release!();
  expect(
    await screen.findByRole('button', { name: 'Load more (20 of 45)' }),
  ).toBeVisible();
  expect(screen.queryByText('Person 21')).not.toBeInTheDocument();
  expect(pages.at(-1)).toMatchObject({ page: '1' });
  expect(pages.some((query) => query.page === '3')).toBe(false);
});

it('loads more users after one is picked while a next page is on its way and the user is changed', async () => {
  const user = userEvent.setup();
  const people = Array.from({ length: 45 }, (_, index) => ({
    id: `u${index + 1}`,
    title: `Person ${index + 1}`,
  }));
  let release: (() => void) | undefined;
  let held = true;
  const state = fixture({
    users: async (query) => {
      const page = Number(query.page);
      // The first second page answers only when released, after the user is changed.
      if (page === 2 && held) {
        held = false;
        await new Promise<void>((resolve) => (release = resolve));
      }
      return {
        data: people.slice((page - 1) * 20, page * 20),
        meta: { total: people.length },
      };
    },
  });
  await renderWithApp(page(), {
    route: '/permission-check',
    fetch: fetch(state),
  });
  await user.click(
    await screen.findByRole('button', { name: 'Load more (20 of 45)' }),
  );
  await waitFor(() => expect(release).toBeDefined());
  await user.click(screen.getByText('Person 3'));
  await user.click(
    await screen.findByRole('button', {
      name: words.changeUser,
    }),
  );
  expect(
    await screen.findByRole('button', { name: 'Load more (20 of 45)' }),
  ).toBeEnabled();
  release!();
  await user.click(
    screen.getByRole('button', { name: 'Load more (20 of 45)' }),
  );
  expect(
    await screen.findByRole('button', { name: 'Load more (40 of 45)' }),
  ).toBeEnabled();
});

it('lays out what a member may do as the role editor does, reading each part once', async () => {
  const user = userEvent.setup();
  const table = (scope: unknown, allFields: boolean, reason: unknown) => ({
    effect: 'conditional',
    conditions: { type: 'database', collection: 'projects', scope, allFields },
    reasons: [reason],
  });
  const state = fixture({
    batch: (check) =>
      check.action === 'read'
        ? table(true, true, {
            code: 'UNRESTRICTED_ACCESS',
            message: 'Unrestricted access allows projects.read',
          })
        : check.action === 'create'
          ? table(true, true, sales)
          : check.action === 'update'
            ? table(
                {
                  root: {
                    kind: 'condition',
                    path: ['ownerId'],
                    operator: '$eq',
                    value: 'u1',
                  },
                },
                true,
                sales,
              )
            : undefined,
  });
  await renderWithApp(page(), {
    route: '/permission-check',
    fetch: fetch(state),
  });
  await user.click(await screen.findByRole('button', { name: /Alice/ }));
  expect(
    await screen.findByText('Sales', {
      selector: '[data-slot=checked-roles] *',
    }),
  ).toBeVisible();
  // The same tabs as the role editor, with what each allows.
  const summary = await screen.findByRole('region', { name: words.summary });
  expect(summary).toHaveTextContent(editorWords.menusTab);
  expect(summary).toHaveTextContent(editorWords.objectsTab);
  await user.click(
    await screen.findByRole('tab', { name: editorWords.objectsTab }),
  );
  expect(await screen.findByRole('checkbox', { name: 'view' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'delete' })).not.toBeChecked();
  const sources = document.querySelector(
    '[data-slot=permission-check-sources]',
  );
  expect(sources).toHaveTextContent('from Sales');
  // The data scope reads by layer, under the registered title of what it holds.
  await user.click(
    within(sources as HTMLElement).getByRole('button', {
      name: /view: within a data scope/,
    }),
  );
  const chain = await screen.findByText('Registered projects');
  const layers = chain.parentElement!.querySelectorAll(
    '[data-slot=permission-scope-layer]',
  );
  expect([...layers].map((layer) => layer.textContent)).toEqual([
    'Role scope:My projects · Sales',
    'Default access:none',
    `Sharing rules:All records · ${sharing.title}`,
    'Restriction rules:My projects · no-archived',
  ]);

  // Switching to Check one and back reads nothing about the subject again, its decisions included.
  expect(count(state, 'authorization/inspector/batchDecide')).toBe(1);
  await user.click(screen.getByRole('tab', { name: words.one }));
  await user.click(screen.getByRole('tab', { name: words.all }));
  await screen.findByRole('region', { name: words.summary });
  expect(count(state, 'authorization/inspector/batchDecide')).toBe(1);
  expect(count(state, 'authorization/inspector/configuredAccess')).toBe(1);
  expect(count(state, 'authorization/inspector/options')).toBe(1);
  expect(count(state, 'authorization/sharingRules')).toBe(1);

  // The debug view tells a table reached whole, by an unrestricted role or a grant, from one a scope limits.
  const debug = document.querySelector(
    '[data-slot=permission-check-low-level]',
  ) as HTMLElement;
  await user.click(within(debug).getByText(words.lowLevel.title));
  const lines = await within(debug).findAllByRole('listitem');
  expect(
    lines
      .filter((line) => line.hasAttribute('data-effect'))
      .map((line) => line.textContent),
  ).toEqual([
    `read → ${words.lowLevel.unrestricted} · ${words.lowLevel.everything}`,
    `create → ${words.lowLevel.everything} · Sales`,
    'update → conditional · Sales · ownerId = "u1"',
    'delete → deny',
  ]);
  expect(state.writes).toEqual([]);
});

it('counts a settings action two pages list once', async () => {
  const user = userEvent.setup();
  const settingsPage = (name: string) => ({
    parent: SYSTEM_SETTINGS_CATEGORIES.system,
    name,
    path: `/${name}`,
    auth: 'required' as const,
    authz: { resource: { type: 'page', id: name }, action: 'access' },
    navigation: { title: 'navigation.home' },
    componentLoader: async () => ({ default: () => null }),
  });
  const state = fixture({
    catalog: {
      ...catalog,
      sections: [
        ...catalog.sections,
        {
          name: 'settings',
          title: 'Settings',
          order: 1,
          subsections: [
            {
              name: 'directory',
              title: 'Directory',
              resources: [
                {
                  type: 'resource',
                  id: 'directory',
                  surface: 'settings',
                  pageLinks: ['people', 'teams'],
                  title: 'Directory',
                  actions: [{ name: 'view', title: 'View directory' }],
                },
              ],
            },
          ],
        },
      ],
    },
    batch: ({ resource }) =>
      ['people', 'teams', 'directory'].includes(resource.id) ? permit : deny,
  });
  await renderWithApp(page(), {
    route: '/permission-check',
    fetch: fetch(state),
    namespaces: appNamespaces,
    routes: [
      defineSystemSettingsRoutes([
        settingsPage('people'),
        settingsPage('teams'),
      ]),
    ],
  });
  await user.click(await screen.findByRole('button', { name: /Alice/ }));
  await screen.findByRole('region', { name: words.summary });
  // Two pages and the one action both list.
  expect(
    document.querySelector(
      '[data-slot=permission-check-summary-tab][data-tab=settings]',
    ),
  ).toHaveTextContent(`3 ${words.allowedCount}`);
});

it('checks one operation step by step, linking the rules that take part', async () => {
  const user = userEvent.setup();
  const state = fixture();
  await renderWithApp(page(), {
    route:
      '/permission-check?user=u1&mode=check&resource=composite%3Aprojects&action=view',
    fetch: fetch(state),
  });
  const verdict = await screen.findByRole('status');
  await waitFor(() =>
    expect(verdict).toHaveTextContent(
      'Can “view” on Projects, within a data scope',
    ),
  );
  expect(verdict).toHaveAttribute('data-effect', 'conditional');
  const steps = screen
    .getAllByRole('listitem')
    .filter((item) => item.matches('[data-slot=permission-step]'));
  expect(steps).toHaveLength(4);
  expect(steps[0]).toHaveTextContent('Allowed by Sales');
  // Each role is named once and opens in Roles.
  expect(within(steps[0]!).getAllByRole('link')).toHaveLength(1);
  expect(
    within(steps[0]!).getByRole('link', { name: 'Sales' }),
  ).toHaveAttribute('href', '/roles/sales/edit');
  await waitFor(() => expect(steps[1]).toHaveTextContent(words.notInstalled));
  const link = await within(steps[2]!).findByRole('link', {
    name: sharing.title,
  });
  expect(link).toHaveAttribute(
    'href',
    '/default-access?rule=sharing-rules&edit=everyone-projects',
  );
  await waitFor(() => expect(steps[3]).toHaveTextContent(words.noRules));
  // The objects are grouped as the role editor's tabs; raw data tables are not offered.
  await user.click(screen.getByRole('combobox', { name: words.object }));
  expect(
    await screen.findByRole('group', { name: editorWords.objectsTab }),
  ).toBeVisible();
  expect(
    screen.queryByRole('option', { name: 'Registered projects' }),
  ).toBeNull();
  await user.keyboard('{Escape}');

  await user.click(screen.getByRole('combobox', { name: words.action }));
  await user.click(await screen.findByRole('option', { name: 'delete' }));
  await waitFor(() =>
    expect(screen.getByRole('status')).toHaveTextContent(
      'Cannot “delete” on Projects',
    ),
  );
  expect(screen.getByRole('status')).toHaveTextContent(words.denial.noGrant);
  expect(state.writes).toEqual([]);
});

it('tells a rule list that failed from one with no rule, and reads it again', async () => {
  const user = userEvent.setup();
  let failing = true;
  const state = fixture({
    restrictionRules: () => (failing ? failure() : undefined),
  });
  await renderWithApp(page(), {
    route:
      '/permission-check?user=u1&mode=check&resource=composite%3Aprojects&action=view',
    fetch: fetch(state),
  });
  await waitFor(() =>
    expect(
      document.querySelector('[data-slot=permission-rule-error]'),
    ).toHaveTextContent(enUS.settings.failed),
  );
  const step = document
    .querySelector('[data-slot=permission-rule-error]')!
    .closest('[data-slot=permission-step]') as HTMLElement;
  expect(step).not.toHaveTextContent(words.noRules);
  failing = false;
  await user.click(within(step).getByRole('button', { name: /Retry/ }));
  await waitFor(() => expect(step).toHaveTextContent(words.noRules));
});

it('names the page that opens when only a menu’s second page does', async () => {
  const user = userEvent.setup();
  const board = {
    effect: 'permit',
    reasons: [
      {
        code: 'GRANT_MATCHED',
        message: 'A sentence only the server words',
        details: {
          source: { plugin: 'permission-sets', id: 'sales' },
          resource: { type: 'page', id: 'reports.board' },
          action: 'access',
        },
      },
      {
        code: 'INVALID_GRANT',
        message: 'Another sentence only the server words',
        details: {
          source: { plugin: 'permission-sets', id: 'old' },
          resource: { type: 'page', id: 'reports.board' },
          action: 'access',
          reason: 'Unknown data scope: view.region',
          problem: { code: 'UNKNOWN_DATA_SCOPE', scope: 'view.region' },
        },
      },
      {
        code: 'INVALID_GRANT',
        message: 'A third sentence only the server words',
        details: {
          source: { plugin: 'permission-sets', id: 'odd' },
          resource: { type: 'page', id: 'reports.board' },
          action: 'access',
          reason: 'An exception of its own',
        },
      },
      { code: 'PLUGIN_REASON', message: 'sales opens the board' },
    ],
  };
  const state = fixture({
    decide: (_action, resource) =>
      resource.id === 'reports.board' ? board : deny,
  });
  await renderWithApp(page(), {
    route:
      '/permission-check?user=u1&mode=check&resource=page%3Areports.list&action=access',
    fetch: fetch(state),
    namespaces: appNamespaces,
    routes: [
      defineAppRoutes([
        {
          name: 'reports',
          path: '/reports',
          navigation: { title: 'navigation.home' },
          authz: [
            {
              resource: { type: 'page', id: 'reports.list' },
              action: 'access',
            },
            {
              resource: { type: 'page', id: 'reports.board' },
              action: 'access',
            },
          ],
          componentLoader: async () => ({ default: () => null }),
        },
      ]),
    ],
  });
  await waitFor(() =>
    expect(screen.getByRole('status')).toHaveTextContent(
      `Can open “${appWords['en-US'].navigation.home}”`,
    ),
  );
  const debug = document.querySelector(
    '[data-slot=permission-check-low-level]',
  ) as HTMLElement;
  await user.click(within(debug).getByText(words.lowLevel.title));
  expect(debug).toHaveTextContent('page:reports.board · access');
  // The page words the reasons it knows in the reader's language and leaves a plugin's own as the server sent it.
  expect(debug).toHaveTextContent(
    words.reasons.granted
      .replace('{{source}}', 'permission-sets:sales')
      .replace('{{target}}', 'page:reports.board.access'),
  );
  expect(debug).toHaveTextContent(
    `(${words.grantProblems.unknownScope.replace('{{scope}}', 'view.region')})`,
  );
  expect(debug).toHaveTextContent('(An exception of its own)');
  expect(debug).not.toHaveTextContent('only the server words');
  expect(debug).toHaveTextContent('sales opens the board');
  expect(debug).not.toHaveTextContent('reports.list');
  expect(debug).not.toHaveTextContent('NO_MATCHING_GRANT');
});

it('drops an old error once another operation is picked', async () => {
  const user = userEvent.setup();
  const state = fixture({
    decide: (action) => (action === 'delete' ? failure() : undefined),
  });
  await renderWithApp(page(), {
    route:
      '/permission-check?user=u1&mode=check&resource=composite%3Aprojects&action=delete',
    fetch: fetch(state),
  });
  expect(await screen.findByText(enUS.settings.failed)).toBeVisible();
  await user.click(screen.getByRole('combobox', { name: words.action }));
  await user.click(await screen.findByRole('option', { name: 'view' }));
  await waitFor(() =>
    expect(screen.getByRole('status')).toHaveTextContent('Can “view”'),
  );
  expect(screen.queryByText(enUS.settings.failed)).toBeNull();
});

it('reads a subject again when its first read fails', async () => {
  const user = userEvent.setup();
  let failing = true;
  const state = fixture();
  state.configured = () =>
    failing
      ? failure()
      : Response.json({
          data: {
            unrestricted: true,
            types: [],
            resources: [],
            identity: { subjects: [] },
            sets: [{ key: 'root', title: 'Administrator', sources: [] }],
          },
        });
  await renderWithApp(page(), {
    route: '/permission-check?user=u1',
    fetch: fetch(state),
  });
  await screen.findByText(enUS.settings.failed);
  failing = false;
  await user.click(screen.getByRole('button', { name: /Retry/ }));
  // An unrestricted member passes every check.
  expect(await screen.findByText(words.unrestricted)).toBeVisible();
});

it('checks an API key as a credential: no page access, and its holder’s roles', async () => {
  const user = userEvent.setup();
  const state = fixture({
    configured: {
      unrestricted: false,
      types: [],
      resources: [],
      identity: { subjects: [] },
      sets: [
        { key: 'sales', title: 'Sales', sources: [] },
        // The key's own set carries the key's name: it is not a role.
        { key: 'system-key-k1', title: 'Robot', hidden: true, sources: [] },
      ],
      credential: {
        keyId: 'k1',
        holder: { type: 'user', id: 'robot' },
        state: 'active',
        expiresAt: null,
        personless: true,
        permissions: [
          {
            resource: { type: 'composite', id: 'projects' },
            actions: [{ action: 'view' }],
          },
        ],
        objects: {},
      },
    },
  });
  const view = await renderWithApp(page(), {
    route: '/permission-check',
    fetch: fetch(state),
  });
  view.app.container.resolve(authorizationSettingsToken).checkSubjects.add({
    key: 'systemKey',
    type: 'apiKey',
    title: 'System key',
    picker: () =>
      Promise.resolve({
        default: ({ onChange }) => (
          <button type='button' onClick={() => onChange('k1')}>
            Pick the key
          </button>
        ),
      }),
  });
  await user.click(await screen.findByRole('tab', { name: 'System key' }));
  expect(await screen.findByText(words.pickKey)).toBeVisible();
  await user.click(await screen.findByRole('button', { name: 'Pick the key' }));
  expect(await screen.findByText(words.key.roles)).toBeVisible();
  expect(document.querySelector('[data-slot=checked-roles]')?.textContent).toBe(
    'Sales',
  );
  expect(screen.getByText(words.key.ownSetTitle)).toBeVisible();
  expect(document.body).not.toHaveTextContent('Robot');
  const summary = await screen.findByRole('region', { name: words.summary });
  expect(summary).not.toHaveTextContent(editorWords.menusTab);
  expect(screen.queryByRole('tab', { name: editorWords.menusTab })).toBeNull();
  expect(
    state.checked.some(
      (check) =>
        Reflect.get(Reflect.get(check as object, 'resource'), 'type') ===
        'page',
    ),
  ).toBe(false);
  expect(document.body).not.toHaveTextContent(words.noRoles);
  expect(document.body).not.toHaveTextContent(words.pickUser);

  // A person's own operation is refused to a key, and says why.
  await user.click(screen.getByRole('tab', { name: words.one }));
  await user.click(screen.getByRole('combobox', { name: words.object }));
  await user.click(await screen.findByRole('option', { name: 'Projects' }));
  await user.click(screen.getByRole('combobox', { name: words.action }));
  await user.click(await screen.findByRole('option', { name: 'purge' }));
  await waitFor(() =>
    expect(screen.getByRole('status')).toHaveTextContent(
      words.denial.humanOnly,
    ),
  );
  // The key refused it first: no role or data rule was read, so none is said to refuse it or to take no part.
  const steps = screen
    .getAllByRole('listitem')
    .filter((item) => item.matches('[data-slot=permission-step]'));
  expect(steps[0]).toHaveTextContent(words.key.stepHumanOnly);
  expect(steps.slice(1).map((step) => step.textContent)).toEqual([
    expect.stringContaining(words.key.stepSkipped),
    expect.stringContaining(words.key.stepSkipped),
    expect.stringContaining(words.key.stepSkipped),
    expect.stringContaining(words.key.stepSkipped),
  ]);
  expect(document.body).not.toHaveTextContent(words.key.stepRoleNone);
});

it.each([
  ['a system key', 'systemKey', { type: 'apiKey', id: 'k1' }],
  ['a personal key', 'personalKey', { type: 'user', id: 'u1' }],
])(
  'shows the records %s keeps as a layer of its own, and reads them again after a failure',
  async (_name, kind, holder) => {
    const user = userEvent.setup();
    let failing = true;
    const chosen = { type: 'records', ids: ['p1', 'p2'] };
    const state = fixture({
      configured: {
        unrestricted: false,
        types: [],
        resources: [],
        identity: { subjects: [] },
        sets: [{ key: 'sales', title: 'Sales', sources: [] }],
        credential: {
          keyId: 'k1',
          holder,
          state: 'active',
          expiresAt: null,
          personless: kind === 'systemKey',
          permissions: [
            {
              resource: { type: 'composite', id: 'projects' },
              actions: [
                { action: 'view', policy: { scopes: { project: chosen } } },
              ],
            },
          ],
          objects: {},
        },
      },
      decide: () => ({
        ...scoped,
        conditions: {
          ...scoped.conditions,
          checks: scoped.conditions.checks.map((check) => ({
            ...check,
            decision: {
              ...check.decision,
              reasons: [
                ...check.decision.reasons,
                {
                  code: 'SELECTION_RESTRICTED',
                  message: 'key-scope:k1',
                  details: {
                    source: { plugin: 'key-scope', id: 'k1' },
                    selection: chosen,
                  },
                },
              ],
            },
          })),
        },
      }),
      records: () => (failing ? failure() : { reached: ['p1'] }),
    });
    const view = await renderWithApp(page(), {
      route: `/permission-check?as=${kind}&subject=k1&mode=check&resource=composite%3Aprojects&action=view`,
      fetch: fetch(state),
    });
    view.app.container.resolve(authorizationSettingsToken).checkSubjects.add({
      key: kind,
      type: 'apiKey',
      title: kind,
      picker: () => Promise.resolve({ default: () => null }),
    });
    const chain = await screen.findByText('Registered projects');
    const layers = [
      ...chain.parentElement!.querySelectorAll(
        '[data-slot=permission-scope-layer]',
      ),
    ].map((layer) => layer.textContent);
    expect(layers[0]).toBe('Role scope:My projects · Sales');
    expect(layers[4]).toBe('API key limit:Selected records (2)');
    // A failed read says so, and reads again.
    const records = document.querySelector(
      '[data-slot=credential-records]',
    ) as HTMLElement;
    await waitFor(() =>
      expect(records).toHaveTextContent(words.key.recordsFailed),
    );
    failing = false;
    await user.click(within(records).getByRole('button', { name: /Retry/ }));
    await waitFor(() =>
      expect(
        records.querySelector('[data-slot=credential-reached]'),
      ).toHaveTextContent('p1'),
    );
    expect(
      records.querySelector('[data-slot=credential-left-out]'),
    ).toHaveTextContent('p2');
  },
);

const portalTickets = {
  type: 'resource',
  id: 'help.tickets',
  surface: 'portal:help',
  title: 'Help tickets',
  actions: [
    { name: 'reply', title: 'reply' },
    { name: 'close', title: 'close' },
  ],
};
const appHosts = {
  type: 'resource',
  id: 'apps.main',
  surface: 'app:main',
  title: 'Main application',
  actions: [{ name: 'enter', title: 'enter' }],
};

/** The catalog with a portal's and an application's resources, which their extension tabs own. */
function extensionFixture(overrides: Partial<Fixture> = {}): Fixture {
  return fixture({
    catalog: {
      ...catalog,
      sections: [
        {
          ...catalog.sections[0]!,
          subsections: [
            {
              ...catalog.sections[0]!.subsections[0]!,
              resources: [
                ...catalog.sections[0]!.subsections[0]!.resources,
                portalTickets,
                appHosts,
              ],
            },
          ],
        },
      ],
    },
    batch: (check) =>
      check.action === 'reply' || check.action === 'enter' ? permit : undefined,
    ...overrides,
  });
}

/** Registers Portals (for roles and keys) and Applications (for roles only), recording what each view is given. */
function addExtensionTabs(
  view: Awaited<ReturnType<typeof renderWithApp>>,
  seen: Map<string, AuthorizationRoleTabProps>,
) {
  const settings = view.app.container.resolve(authorizationSettingsToken);
  const tab = (key: string, title: string) => () =>
    Promise.resolve({
      default: (props: AuthorizationRoleTabProps) => {
        seen.set(key, props);
        return (
          <p data-slot={`${key}-view`}>
            {title} view:{' '}
            {props.value
              .map(
                (grant) =>
                  `${grant.resource.id}.${grant.actions.map((item) => item.action).join('+')}`,
              )
              .join(', ')}
          </p>
        );
      },
    });
  settings.roleTabs.add({
    key: 'portals',
    title: 'Portals',
    surfaces: ['portal:*'],
    targets: ['role', 'apiKey'],
    component: tab('portals', 'Portals'),
  });
  settings.roleTabs.add({
    key: 'apps',
    title: 'Applications',
    surfaces: ['app:*'],
    component: tab('apps', 'Applications'),
  });
}

it('shows each extension tab’s own view, read-only, filled with what the member may do there', async () => {
  const user = userEvent.setup();
  const state = extensionFixture();
  const seen = new Map<string, AuthorizationRoleTabProps>();
  const view = await renderWithApp(page(), {
    route: '/permission-check?user=u1',
    fetch: fetch(state),
  });
  addExtensionTabs(view, seen);
  await user.click(await screen.findByRole('tab', { name: 'Portals' }));
  expect(
    await screen.findByText('Portals view: help.tickets.reply'),
  ).toBeVisible();
  expect(seen.get('portals')).toMatchObject({
    target: 'role',
    editable: false,
    ceiling: null,
  });
  // Under the view, each decided operation with a way to check it.
  expect(screen.getByText('Help tickets').closest('li')).toHaveTextContent(
    'close',
  );
  await user.click(screen.getByRole('tab', { name: 'Applications' }));
  expect(
    await screen.findByText('Applications view: apps.main.enter'),
  ).toBeVisible();
  // Their resources are left to the tabs, not listed under Business operations.
  await user.click(screen.getByRole('tab', { name: editorWords.objectsTab }));
  expect(screen.queryByText('Help tickets')).toBeNull();
  expect(count(state, 'authorization/inspector/batchDecide')).toBe(1);
});

it('loads an extension tab’s view again when retried after its first load fails', async () => {
  const user = userEvent.setup();
  const state = extensionFixture();
  const view = await renderWithApp(page(), {
    route: '/permission-check?user=u1',
    fetch: fetch(state),
  });
  let loads = 0;
  view.app.container.resolve(authorizationSettingsToken).roleTabs.add({
    key: 'portals',
    title: 'Portals',
    surfaces: ['portal:*'],
    component: () => {
      loads += 1;
      return loads === 1
        ? Promise.reject(new Error('Chunk failed'))
        : Promise.resolve({
            default: (props: AuthorizationRoleTabProps) => (
              <p>Portals view, editable: {String(props.editable)}</p>
            ),
          });
    },
  });
  await user.click(await screen.findByRole('tab', { name: 'Portals' }));
  await user.click(await screen.findByRole('button', { name: /Retry/ }));
  expect(
    await screen.findByText('Portals view, editable: false'),
  ).toBeVisible();
  expect(loads).toBe(2);
  // Once loaded, switching back reuses the view without loading it again.
  await user.click(screen.getByRole('tab', { name: editorWords.objectsTab }));
  await user.click(screen.getByRole('tab', { name: 'Portals' }));
  expect(
    await screen.findByText('Portals view, editable: false'),
  ).toBeVisible();
  expect(loads).toBe(2);
});

it('gives a key only the extension tabs for keys, listing no more than the key may do', async () => {
  const user = userEvent.setup();
  const state = extensionFixture({
    configured: {
      unrestricted: false,
      types: [],
      resources: [],
      identity: { subjects: [] },
      sets: [
        { key: 'sales', title: 'Sales', sources: [] },
        // The key's own set carries the key's name: it is not a role.
        { key: 'system-key-k1', title: 'Robot', hidden: true, sources: [] },
      ],
      credential: {
        keyId: 'k1',
        holder: { type: 'user', id: 'u1' },
        state: 'active',
        expiresAt: null,
        personless: false,
        permissions: null,
        objects: {},
      },
    },
  });
  const seen = new Map<string, AuthorizationRoleTabProps>();
  const view = await renderWithApp(page(), {
    route: '/permission-check?as=personalKey&subject=k1',
    fetch: fetch(state),
  });
  view.app.container.resolve(authorizationSettingsToken).checkSubjects.add({
    key: 'personalKey',
    type: 'apiKey',
    title: 'Personal key',
    picker: () => Promise.resolve({ default: () => null }),
  });
  addExtensionTabs(view, seen);
  await user.click(await screen.findByRole('tab', { name: 'Portals' }));
  expect(
    await screen.findByText('Portals view: help.tickets.reply'),
  ).toBeVisible();
  const allowed = [
    {
      resource: { type: 'resource', id: 'help.tickets' },
      actions: [{ action: 'reply' }],
    },
  ];
  expect(seen.get('portals')).toMatchObject({
    target: 'apiKey',
    editable: false,
    value: allowed,
    ceiling: allowed,
  });
  expect(screen.queryByRole('tab', { name: 'Applications' })).toBeNull();
  expect(seen.has('apps')).toBe(false);
});

it('lists what no longer holds together in the configuration', async () => {
  const state = fixture({
    health: {
      storedGrants: [
        {
          permissionSet: 'sales',
          title: 'Sales',
          resource: { type: 'composite', id: 'projects' },
          action: 'archive',
          code: 'UNKNOWN_ACTION',
          reason: 'Unknown composite resource action: projects.archive',
        },
        {
          permissionSet: 'support',
          title: 'Support',
          resource: { type: 'composite', id: 'projects' },
          action: 'view',
          code: 'INVALID_POLICY',
          reason: 'A sentence only the server words',
          problem: {
            code: 'DATA_SCOPE_NOT_OFFERED',
            scope: 'view.records',
            selection: 'region',
          },
        },
        {
          permissionSet: 'stock',
          title: 'Stock',
          field: 'grants.0.actions.1.policy.fields.1',
          code: 'INVALID_WRITE_GRANT',
          reason: 'A sentence only the server words',
          problem: {
            code: 'FIELD_NOT_WRITABLE',
            field: 'amount',
            collection: 'counters',
          },
        },
        {
          permissionSet: 'broken',
          title: 'Broken',
          field: 'grants.0.actions.0.policy.fields',
          code: 'INVALID_WRITE_GRANT',
          reason: 'A sentence only the server words',
          problem: { code: 'INVALID_POLICY' },
        },
      ],
      // Projects is listed under Business operations; reports, placed nowhere, is not.
      unplaced: [
        { type: 'composite', id: 'projects' },
        { type: 'composite', id: 'reports' },
      ],
    },
  });
  await renderWithApp(page(), {
    route: '/permission-check?view=health',
    fetch: fetch(state),
  });
  const grants = await screen.findByRole('link', { name: 'Sales' });
  expect(grants).toHaveAttribute('href', '/roles/sales/edit');
  const stored = grants.closest('li') as HTMLElement;
  expect(stored).toHaveTextContent('grants Projects · archive');
  expect(stored).toHaveTextContent('composite:projects.archive');
  expect(stored).toHaveTextContent(words.health.problems.unknownAction);
  expect(stored).not.toHaveTextContent('Unknown composite resource action');
  const policy = screen
    .getByRole('link', { name: 'Support' })
    .closest('li') as HTMLElement;
  expect(policy).toHaveTextContent(
    words.grantProblems.scopeNotOffered
      .replace('{{scope}}', 'view.records')
      .replace('{{selection}}', 'region'),
  );
  expect(policy).not.toHaveTextContent('only the server words');
  const write = screen
    .getByRole('link', { name: 'Stock' })
    .closest('li') as HTMLElement;
  expect(write).toHaveTextContent('grants.0.actions.1.policy.fields.1');
  expect(write).toHaveTextContent(words.health.problems.invalidWriteGrant);
  expect(write).toHaveTextContent(
    words.grantProblems.fieldNotWritable
      .replace('{{field}}', 'amount')
      .replace('{{collection}}', 'counters'),
  );
  // Broken settings name no field, so the page does not say one cannot be written.
  const broken = screen
    .getByRole('link', { name: 'Broken' })
    .closest('li') as HTMLElement;
  expect(broken).toHaveTextContent('grants.0.actions.0.policy.fields');
  expect(broken).toHaveTextContent(words.grantProblems.invalidPolicy);
  expect(broken).not.toHaveTextContent(words.health.problems.invalidWriteGrant);
  expect(screen.queryByText(/only the server words/)).toBeNull();
  const hidden = document.querySelector(
    '[data-slot=permission-health-hidden-resources]',
  ) as HTMLElement;
  expect(hidden).toHaveTextContent('composite:reports');
  expect(hidden).not.toHaveTextContent('composite:projects');
  expect(screen.getByRole('status')).toHaveTextContent(
    words.health.issues.replace('{{count}}', '5'),
  );
  expect(state.writes).toEqual([]);
});
