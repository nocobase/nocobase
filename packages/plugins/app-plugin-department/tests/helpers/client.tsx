/**
 * Renders a department page against the in-memory directory double, answering `/api/departments/*` the way the
 * community routes will. Writes change the double, so a test sees what the page shows after reloading; every call is
 * recorded. `answer` takes precedence for a call it returns something for, such as a refusal.
 */
import {
  UserScopeTypeRegistry,
  userScopeTypesToken,
} from '@nocobase/app-plugin-users/client';
import { apiClientToken, type ClientApplication } from '@nocobase/app-client';
import {
  DirectoryDouble,
  DirectoryError,
} from '../fixtures/api-double/directory.js';
import { demoSeed } from '../fixtures/api-double/seed.js';
import {
  AuthorizationClient,
  authorizationClientToken,
} from '@nocobase/app-plugin-authorization/client';
import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { lazy, Suspense, type ComponentType, type ReactElement } from 'react';
import {
  Route,
  Routes,
  type NavigateFunction,
  type NavigationType,
} from 'react-router';

import { expect } from 'vitest';

import {
  defineClientPlugin,
  type AppClientPluginRegistration,
} from '@nocobase/app-client/plugins';
import {
  ServiceProvider,
  type ServiceContainer,
} from '@nocobase/service-provider';

import {
  departmentClientExtensionsToken,
  type MemberListAction,
} from '../../client/extensions.js';
import {
  DepartmentMembersPage,
  departmentPageChildren,
} from '../../client/index.js';
import department from '../../client/plugin.js';
import MembersPage from '../../client/pages/members/index.js';
import ActionPanel from '../../client/pages/members/action-panel.js';
import AddMembers from '../../client/pages/members/add-members.js';
import DepartmentForm from '../../client/pages/members/department-form.js';

import MemberEditor from '../../client/pages/members/member-editor.js';
import RemoveDepartment from '../../client/pages/members/remove-department.js';
import JobTitleForm from '../../client/pages/job-titles/job-title-form.js';
import JobTitlesPage from '../../client/pages/job-titles/index.js';
import { JobTitlesView, MembersView } from '../../client/page-kit.js';
import { HistoryProbe } from './history-probe.js';

export const MEMBERS = '/settings/department/members';
export const JOB_TITLES = '/settings/department/job-titles';

const query = (call: ApiCall, name: string): string | undefined => {
  const value = call.query?.[name];
  return typeof value === 'string' ? value : undefined;
};
const flag = (value: string | undefined) =>
  value === undefined ? undefined : value === 'true';
const json = (call: ApiCall) => (call.json ?? {}) as Record<string, never>;

/** Answers one request from the double: the body, or the standard error body with the double's status. */
export function answerDirectory(
  directory: DirectoryDouble,
  call: ApiCall,
): unknown {
  const parts = call.path.split('/');
  if (parts[0] !== 'departments') return undefined;
  try {
    const [, first, second, third] = parts;
    const get = call.method === 'GET';
    if (get && first === 'tree') return { data: directory.tree() };
    if (get && first === 'search')
      return {
        data: directory.search(
          query(call, 'q') ?? '',
          Number(query(call, 'limit') ?? 5),
        ),
      };
    if (get && first === 'members')
      return directory.members({
        departmentId: query(call, 'departmentId'),
        includeDescendants: flag(query(call, 'includeDescendants')),
        assignment: query(call, 'assignment') as never,
        userId: query(call, 'userId'),
        orderBy: query(call, 'orderBy'),
        page: Number(query(call, 'page') ?? 1),
        pageSize: Number(query(call, 'pageSize') ?? 10),
      });
    if (get && first === 'people')
      return directory.people({
        search: query(call, 'search'),
        scope: query(call, 'scope') as never,
        departmentId: query(call, 'departmentId'),
        includeDescendants: flag(query(call, 'includeDescendants')),
        page: Number(query(call, 'page') ?? 1),
        pageSize: Number(query(call, 'pageSize') ?? 20),
      });
    if (first === 'job-titles') {
      if (get)
        return directory.jobTitlesList({
          page: Number(query(call, 'page') ?? 1),
          pageSize: Number(query(call, 'pageSize') ?? 10),
          status: query(call, 'status') as never,
          search: query(call, 'search'),
          orderBy: query(call, 'orderBy'),
        });
      if (call.method === 'POST')
        return { data: directory.createJobTitle(json(call).name) };
      if (call.method === 'PATCH')
        return { data: directory.updateJobTitle(second!, json(call)) };
      if (call.method === 'DELETE') {
        directory.deleteJobTitle(second!);
        return new Response(null, { status: 204 });
      }
    }
    if (first === 'users') {
      if (get) return { data: directory.member(second!) };
      if (third === 'replaceAssignments')
        return { data: directory.replaceAssignments(second!, json(call)) };
    }
    if (!first && call.method === 'POST')
      return { data: directory.createDepartment(json(call)) };
    if (first && get) return { data: directory.department(first) };
    if (first && call.method === 'PATCH')
      return { data: directory.updateDepartment(first, json(call)) };
    if (first && second === 'remove') {
      directory.removeDepartment(first, json(call));
      return new Response(null, { status: 204 });
    }
    if (first && second === 'addMembers')
      return {
        data: directory.addMembers(first, json(call).members ?? []),
      };
  } catch (error) {
    if (error instanceof DirectoryError)
      return refusal(error.status, error.reason, error.metadata);
    throw error;
  }
  return new Response(null, { status: 404 });
}

/** The standard error body the server answers with. */
export function refusal(
  status: number,
  reason: string,
  metadata: Record<string, unknown> = {},
): Response {
  return Response.json(
    {
      error: {
        status: status === 409 ? 'ABORTED' : 'INVALID_ARGUMENT',
        reason,
        domain: 'department',
        message: reason,
        metadata,
      },
    },
    { status },
  );
}

const services = (app: ClientApplication) => {
  app.container.instance(userScopeTypesToken, new UserScopeTypeRegistry());
  app.container.instance(
    authorizationClientToken,
    new AuthorizationClient(app.container.resolve(apiClientToken)),
  );
};

export interface RenderOptions {
  /** The `department` actions the viewer holds. */
  readonly actions?: readonly ('read' | 'manage')[];
  readonly directory?: DirectoryDouble;
  readonly answer?: (call: ApiCall) => unknown;
  /** Where the members page is mounted, such as a business menu path. */
  readonly membersPath?: string;
  /** Actions another plugin adds to the member list. */
  readonly memberListActions?: readonly MemberListAction[];
  /**
   * Mount the members page the way an application embeds it on a route of its own: the public entry's page with
   * `departmentPageChildren('members')` as the route's children.
   */
  readonly embedded?: boolean;
  /** Mount the pages' content alone, as a host with a header of its own does. */
  readonly frameless?: boolean;
  /** Other plugins of the application. */
  readonly plugins?: readonly AppClientPluginRegistration[];
  /** Renders the pages inside a host's own elements, such as a workspace provider. */
  readonly wrap?: (pages: ReactElement) => ReactElement;
}

/** A plugin adding `actions` to the member list, as Enterprise adds its import. */
function memberActions(actions: readonly MemberListAction[]) {
  class MemberActionsProvider extends ServiceProvider<{
    container: ServiceContainer;
  }> {
    public readonly name: string = '@nocobase/department-test-member-actions';
    public override boot(): void {
      const slot = this.app.container.resolve(
        departmentClientExtensionsToken,
      ).memberListActions;
      for (const action of actions) slot.add(action);
    }
  }
  return defineClientPlugin({
    packageName: '@nocobase/department-test-member-actions',
    serviceProviders: [MemberActionsProvider],
  });
}

/** An application route's children, as the application's router would mount `departmentPageChildren()`. */
const EMBEDDED_CHILDREN = departmentPageChildren('members').map((child) => {
  const Component = lazy(
    child.componentLoader as () => Promise<{ default: ComponentType }>,
  );
  return (
    <Route
      key={child.name}
      path={child.path}
      element={
        <Suspense fallback={null}>
          <Component />
        </Suspense>
      }
    />
  );
});

/** The browser's Back button and address bar for a rendered page. */
export interface TestHistory {
  readonly open: (path: string) => Promise<void>;
  readonly back: () => Promise<void>;
  readonly forward: () => Promise<void>;
  /**
   * Waits until a refused Back is undone on a page reached with `open`. The navigation boundary returns to the page
   * after the refusal and drops any navigation until it has arrived; arriving turns the page's PUSH into a POP.
   */
  readonly restored: () => Promise<void>;
  readonly path: () => string;
}

/** Answers the only "Discard unsaved changes?" question on the page, which closes it. */
export async function answerDiscard(answer: 'Cancel' | 'Discard') {
  const question = await screen.findByRole('alertdialog', {
    name: 'Discard unsaved changes?',
  });
  await userEvent.click(within(question).getByRole('button', { name: answer }));
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
}

/**
 * Opens the panel at `path` over `list` and presses Back: without changes it leaves at once; after `edit`, Cancel keeps
 * the address and what `expectEdit` reads, and Discard leaves.
 */
export async function expectBackAsks(
  history: TestHistory,
  {
    list,
    path,
    edit,
    expectEdit,
  }: {
    readonly list: string;
    readonly path: string;
    readonly edit: () => Promise<void>;
    readonly expectEdit: () => void;
  },
) {
  const closed = () =>
    waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(history.path()).toBe(list);
    });
  await history.open(path);
  await screen.findByRole('button', { name: /^(Save|Add)$/ });
  await history.back();
  await closed();
  expect(screen.queryByRole('alertdialog')).toBeNull();

  await history.open(path);
  await edit();
  await history.back();
  await answerDiscard('Cancel');
  await history.restored();
  expect(history.path()).toBe(path);
  expectEdit();

  await history.back();
  await answerDiscard('Discard');
  await closed();
}

/** Renders the module's pages with their drawers and dialogs at `route`. */
export async function renderDepartmentPage(
  route: string,
  {
    actions = ['read', 'manage'],
    directory = new DirectoryDouble(demoSeed()),
    answer,
    membersPath = MEMBERS,
    memberListActions = [],
    embedded = false,
    frameless = false,
    plugins = [],
    wrap = (pages) => pages,
  }: RenderOptions = {},
) {
  const calls: ApiCall[] = [];
  let navigate: NavigateFunction | undefined;
  let path = route;
  let type: NavigationType | undefined;
  const rendered = await renderWithApp(
    <>
      <HistoryProbe
        onChange={(nextNavigate, nextPath, nextType) => {
          navigate = nextNavigate;
          path = nextPath;
          type = nextType;
        }}
      />
      {wrap(
        <Routes>
          {embedded ? (
            <Route
              path={membersPath}
              element={
                <Suspense fallback={null}>
                  <DepartmentMembersPage />
                </Suspense>
              }
            >
              {EMBEDDED_CHILDREN}
            </Route>
          ) : (
            <Route
              path={membersPath}
              element={frameless ? <MembersView /> : <MembersPage />}
            >
              <Route path='departments/new' element={<DepartmentForm />} />
              <Route
                path='departments/:departmentId'
                element={<DepartmentForm />}
              />
              <Route
                path='departments/:departmentId/remove'
                element={<RemoveDepartment />}
              />
              <Route path='add' element={<AddMembers />} />
              <Route path='users/:userId' element={<MemberEditor />} />
              <Route path='actions/:actionKey' element={<ActionPanel />} />
            </Route>
          )}
          <Route
            path={JOB_TITLES}
            element={frameless ? <JobTitlesView /> : <JobTitlesPage />}
          >
            <Route path='new' element={<JobTitleForm />} />
            <Route path=':jobTitleId' element={<JobTitleForm />} />
          </Route>
        </Routes>,
      )}
    </>,
    {
      plugins: [department(), memberActions(memberListActions)(), ...plugins],
      namespace: '@nocobase/app-plugin-department',
      route,
      services,
      fetch: answerApi((call) => {
        calls.push(call);
        if (call.path === 'authorization/permissions')
          return {
            data: {
              unrestricted: false,
              permissions: [
                { resource: { type: 'resource', id: 'department' }, actions },
                {
                  resource: { type: 'page', id: 'settings.department' },
                  actions: ['access'],
                },
              ],
            },
          };
        const custom = answer?.(call);
        if (custom !== undefined) return custom;
        return answerDirectory(directory, call);
      }),
    },
  );
  const history: TestHistory = {
    open: (to) => act(async () => void (await navigate!(to))),
    back: () => act(async () => void (await navigate!(-1))),
    forward: () => act(async () => void (await navigate!(1))),
    restored: () => waitFor(() => expect(type).toBe('POP')),
    path: () => path,
  };
  return { rendered, directory, calls, history };
}
