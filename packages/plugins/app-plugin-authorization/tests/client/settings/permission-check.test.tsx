// @vitest-environment jsdom
import { answerApi } from '@nocobase/app-testing/client';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { expect, it } from 'vitest';

import type { AuthorizationOptionsResponse } from '../../../client/index.js';
import enUS from '../../../client/locales/en-US.js';
import PermissionCheckPage from '../../../client/settings/permission-check.js';
import { authorizationSettingsToken } from '../../../client/tokens.js';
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
              dataScopes: {
                view: [
                  {
                    key: 'project',
                    title: 'project',
                    collection: 'projects',
                    fields: [],
                    recordAccess: ['allRecords', 'mine'],
                  },
                ],
              },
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
  decide?: (action: string) => unknown;
  restrictionRules?: () => unknown;
  health?: unknown;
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
          resource: { type: string };
          action: string;
        }[];
        state.checked.push(...checks);
        return {
          data: checks.map((check) => ({
            ...check,
            decision:
              check.resource.type === 'page'
                ? permit
                : check.action === 'view'
                  ? scoped
                  : check.action === 'purge'
                    ? humanOnly
                    : deny,
          })),
        };
      }
      case 'authorization/inspector/decide': {
        const action = String(Reflect.get(request.json as object, 'action'));
        const answer = state.decide?.(action);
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

it('lays out what a member may do as the role editor does, reading each part once', async () => {
  const user = userEvent.setup();
  const state = fixture();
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

  // Switching to Check one and back reads nothing about the subject again.
  await user.click(screen.getByRole('tab', { name: words.one }));
  await user.click(screen.getByRole('tab', { name: words.all }));
  await screen.findByRole('region', { name: words.summary });
  expect(count(state, 'authorization/inspector/configuredAccess')).toBe(1);
  expect(count(state, 'authorization/inspector/options')).toBe(1);
  expect(count(state, 'authorization/sharingRules')).toBe(1);
  expect(state.writes).toEqual([]);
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
      sets: [{ key: 'sales', title: 'Sales', sources: [] }],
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
  expect(screen.getByText(words.key.stepRoleNone)).toBeVisible();
});

it('gives an extension tab, such as Multi-portal, the resources of the surfaces it owns', async () => {
  const user = userEvent.setup();
  const tickets = {
    type: 'resource',
    id: 'help.tickets',
    surface: 'portal:help',
    title: 'Help tickets',
    actions: [{ name: 'reply', title: 'reply' }],
  };
  const state = fixture({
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
                tickets,
              ],
            },
          ],
        },
      ],
    },
  });
  const view = await renderWithApp(page(), {
    route: '/permission-check?user=u1',
    fetch: fetch(state),
  });
  view.app.container.resolve(authorizationSettingsToken).roleTabs.add({
    key: 'portals',
    title: 'Portals',
    surfaces: ['portal:*'],
    component: () => Promise.resolve({ default: () => null }),
  });
  await user.click(await screen.findByRole('tab', { name: 'Portals' }));
  const list = await screen.findByText('Help tickets');
  expect(list.closest('li')).toHaveTextContent('reply');
  // Its resources are left to the tab, not listed under Business operations.
  await user.click(screen.getByRole('tab', { name: editorWords.objectsTab }));
  expect(screen.queryByText('Help tickets')).toBeNull();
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
          reason: 'Unknown composite resource action: projects.archive',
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
  expect(stored).toHaveTextContent('projects.archive');
  const hidden = document.querySelector(
    '[data-slot=permission-health-hidden-resources]',
  ) as HTMLElement;
  expect(hidden).toHaveTextContent('composite:reports');
  expect(hidden).not.toHaveTextContent('composite:projects');
  expect(screen.getByRole('status')).toHaveTextContent(
    words.health.issues.replace('{{count}}', '2'),
  );
  expect(state.writes).toEqual([]);
});
