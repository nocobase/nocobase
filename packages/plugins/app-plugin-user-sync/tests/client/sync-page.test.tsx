import {
  answerApi,
  renderWithApp,
  type ApiCall,
} from '@nocobase/app-testing/client';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity, useState, type ReactNode } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createRunWatcher } from '../../client/lib/run-watcher.js';
import RecordsPage from '../../client/pages/records/index.js';
import RecordPage from '../../client/pages/records/record.js';
import SourcesPage from '../../client/pages/sources/index.js';
import SyncPage from '../../client/pages/sources/sync.js';
import userSync from '../../client/plugin.js';
import { departmentLines, onlyNews } from '../../client/lib/department-tree.js';
import { filterReview } from '../../client/views/sync/choices.js';
import type {
  ReviewAccount,
  ReviewDepartment,
  ReviewUser,
  RunCounts,
  RunItem,
  RunSummary,
  RunView,
} from '../../shared/runs.js';

const BASE = '/settings/user-sync';
const SYNC = `${BASE}/sources/s1/sync`;

const counts = (more: Partial<RunCounts> = {}): RunCounts => ({
  created: 0,
  linked: 0,
  updated: 0,
  errors: 0,
  ignored: 0,
  reminders: 0,
  ...more,
});

const run = (more: Partial<RunView> = {}): RunView => ({
  id: 'r1',
  sourceId: 's1',
  sourceName: 'Staff',
  sourceTypeLabel: 'HR system',
  connectionMode: 'standalone',
  actorName: 'Root',
  status: 'draft',
  phase: 'ready',
  error: null,
  invalidReason: null,
  result: null,
  counts: counts(),
  planVersion: null,
  hasWrites: true,
  reviewCount: 0,
  departmentReviewCount: 0,
  usersRead: 2,
  departmentsRead: null,
  complete: true,
  issues: [],
  overdue: false,
  syncUsers: true,
  syncDepartments: false,
  startedAt: '2026-01-01T00:00:00.000Z',
  finishedAt: null,
  ...more,
});
const finished = (more: Partial<RunView> = {}): RunView =>
  run({ status: 'finished', phase: null, result: 'success', ...more });

const account = (
  id: string,
  match: ReviewAccount['match'],
  more: Partial<ReviewAccount> = {},
): ReviewAccount => ({
  id,
  name: `Account ${id}`,
  username: id,
  email: `${id}@example.com`,
  disabled: false,
  match,
  blocked: null,
  owner: null,
  ...more,
});
const duplicate = (
  position: number,
  name: string,
  candidates: readonly ReviewAccount[],
  more: Partial<ReviewUser> = {},
): ReviewUser => ({
  position,
  externalId: `e-${position}`,
  name,
  username: name.toLowerCase(),
  email: null,
  candidates,
  nameDiffers: false,
  shared: false,
  actions: ['link', 'create', 'ignoreOnce', 'ignoreAlways'],
  bulkLinkable: false,
  preset: null,
  ...more,
});
/** Ann matches two accounts, Bob one by email, and Cy one that cannot be linked. */
const duplicates = [
  duplicate(0, 'Ann', [account('a1', 'username'), account('a2', 'email')]),
  duplicate(1, 'Bob', [account('b1', 'email')], { bulkLinkable: true }),
  duplicate(2, 'Cy', [account('c1', 'username', { blocked: 'service' })]),
];

const item = (more: Partial<RunItem> = {}): RunItem => ({
  externalId: 'e-9',
  kind: 'user',
  name: 'Dee',
  username: 'dee',
  email: null,
  path: [],
  result: 'create',
  accountWritten: false,
  departmentWritten: false,
  notes: [{ code: 'EMAIL_MISSING' }],
  changes: [],
  ...more,
});

const refuse = (
  status: number,
  reason: string,
  metadata: Record<string, unknown> = {},
): Response =>
  Response.json(
    {
      error: {
        code: status,
        status: 'ABORTED',
        reason,
        domain: 'userSync',
        message: 'Refused by the server.',
        metadata,
        requestId: 'q1',
      },
    },
    { status },
  );

interface Answers {
  /** The sync, read again on every request. */
  readonly run?: () => RunView;
  readonly users?: readonly ReviewUser[];
  readonly departments?: readonly ReviewDepartment[];
  /** What happens to the departments. */
  readonly tree?: readonly RunItem[];
  readonly runs?: readonly RunSummary[];
  /** Answers a call before the defaults do. */
  readonly answer?: (call: ApiCall) => unknown;
}

function Address() {
  const { pathname, search } = useLocation();
  return <output aria-label='Address'>{pathname + search}</output>;
}
const address = () =>
  new URL(screen.getByLabelText('Address').textContent ?? '', 'http://app');
const query = () => Object.fromEntries(address().searchParams);

/** Hides what it holds and keeps its state, as the application does while it checks the permissions again. */
function Concealable({ children }: { readonly children: ReactNode }) {
  const [hidden, setHidden] = useState(false);
  return (
    <>
      <button onClick={() => setHidden(!hidden)}>
        {hidden ? 'Show page' : 'Hide page'}
      </button>
      <Activity mode={hidden ? 'hidden' : 'visible'}>{children}</Activity>
    </>
  );
}

async function open(
  route: string,
  {
    run: read = () => run(),
    users = [],
    departments = [],
    tree = [],
    runs = [],
    answer,
  }: Answers = {},
) {
  const calls: ApiCall[] = [];
  const page = (data: readonly unknown[], meta = {}) => ({
    data,
    meta: { total: data.length, page: 1, pageSize: 20, ...meta },
  });
  const rendered = await renderWithApp(
    <>
      <Routes>
        <Route path={`${BASE}/sources`} element={<SourcesPage />}>
          <Route
            path=':sourceId/sync'
            element={
              <Concealable>
                <SyncPage />
              </Concealable>
            }
          />
        </Route>
        <Route path={`${BASE}/records`} element={<RecordsPage />}>
          <Route path=':runId' element={<RecordPage />} />
        </Route>
      </Routes>
      <Link to='/elsewhere'>Elsewhere</Link>
      <Address />
    </>,
    {
      plugins: [userSync()],
      namespace: '@nocobase/app-plugin-user-sync',
      route,
      fetch: answerApi((call) => {
        calls.push(call);
        const custom = answer?.(call);
        if (custom !== undefined) return custom;
        switch (`${call.method} ${call.path.replace('userSync/', '')}`) {
          case 'GET sources':
            return page([], {
              writing: null,
              hasSourceTypes: true,
            });
          case 'POST sources/s1/startSync':
            return { data: { runId: 'r1' } };
          case 'GET runs/r1/review':
            return {
              data: {
                departments,
                levels: [
                  departments.flatMap(({ name }) => [name.toLowerCase()]),
                ],
                users,
              },
            };
          case 'POST runs/r1/preview':
            return {
              data: {
                planVersion: 'p1',
                counts: counts({ created: 1 }),
                hasWrites: true,
              },
            };
          case 'GET runs/r1/items':
            if (call.query.kind === 'department')
              return page(tree, { results: {}, planVersion: 'p1', root: null });
            return page([item()], {
              results: { create: 1 },
              planVersion: 'p1',
            });
          case 'GET runs':
            return page(runs);
          case 'GET runSources':
            return {
              data: [{ sourceId: 's1', sourceName: 'Staff', deleted: false }],
            };
          case 'POST runs/r1/cancel':
          case 'POST runs/r1/confirm':
          case 'POST runs/r1/checkReview':
            return new Response(null, { status: 204 });
          default:
            return { data: read() };
        }
      }),
    },
  );
  return {
    ...rendered,
    calls,
    sent: (path: string) =>
      calls
        .filter(
          (call) => call.method === 'POST' && call.path === `userSync/${path}`,
        )
        .map((call) => call.json),
  };
}

const click = async (name: string | RegExp) =>
  userEvent.click(await screen.findByRole('button', { name }));
const act = async (user: string, option: RegExp) => {
  await userEvent.click(
    await screen.findByRole('combobox', { name: `Action for "${user}"` }),
  );
  await userEvent.click(await screen.findByRole('option', { name: option }));
};

describe('Current sync', () => {
  it('sends the choices, keeps them on the way back and writes the preview that was shown', async () => {
    let view = run({ reviewCount: 3 });
    const { calls, sent } = await open(SYNC, {
      run: () => view,
      users: duplicates,
      answer: ({ path }) => {
        if (path.endsWith('/confirm'))
          view = finished({ counts: counts({ created: 1, linked: 2 }) });
        return undefined;
      },
    });
    await screen.findByRole('heading', { name: 'Review users' });
    await click('Link in bulk');
    await act('Ann', /^Link by email/u);
    // An account that cannot be linked is not offered.
    await userEvent.click(
      screen.getByRole('combobox', { name: 'Action for "Cy"' }),
    );
    expect(
      (await screen.findAllByRole('option')).map(
        (option) => option.firstChild?.firstChild?.textContent,
      ),
    ).not.toContain('Link to existing account');
    await userEvent.click(
      screen.getByRole('option', { name: /^Always ignore/u }),
    );
    await click('Next');
    await screen.findByText('Dee');
    expect(sent('runs/r1/preview')).toEqual([
      {
        departments: [],
        users: [
          { item: 0, action: 'link', targetId: 'a2' },
          { item: 1, action: 'link' },
          { item: 2, action: 'ignoreAlways' },
        ],
      },
    ]);

    await click('Back');
    expect(
      await screen.findByRole('combobox', { name: 'Action for "Ann"' }),
    ).toHaveTextContent('Link by email');
    await click('Next');
    expect(sent('runs/r1/confirm')).toEqual([]);
    await click('Confirm and write');
    await screen.findByRole('heading', { name: 'Sync finished' });
    expect(screen.queryByText(/none to review/)).toBeNull();
    expect(sent('runs/r1/confirm')).toEqual([{ planVersion: 'p1' }]);

    // The history lists the sync that was just done first.
    expect(calls.some(({ path }) => path === 'userSync/runs')).toBe(false);
    await click('Done');
    await waitFor(() =>
      expect(calls.some(({ path }) => path === 'userSync/runs')).toBe(true),
    );
  });

  it('shows which users need another choice, and goes on once they have one', async () => {
    const { sent } = await open(SYNC, {
      run: () => run({ reviewCount: 3 }),
      users: duplicates,
      answer: ({ path, json }) =>
        path.endsWith('/preview') && JSON.stringify(json).includes('"item":1')
          ? refuse(400, 'USER_SYNC_CHOICE_INVALID', { items: [1] })
          : undefined,
    });
    await act('Bob', /^Link to existing/u);
    await click('Next');
    await screen.findByText('Refused by the server.');
    const bob = screen.getByRole('combobox', { name: 'Action for "Bob"' });
    expect(bob).toHaveAttribute('aria-invalid', 'true');
    await act('Bob', /^Ignore this time/u);
    expect(screen.queryByText('Refused by the server.')).toBeNull();
    await click('Next');
    await screen.findByText('Dee');
    expect(sent('runs/r1/preview')).toHaveLength(2);
  });

  it('keeps the page, the filter and the search of the review in the address', async () => {
    const { sent } = await open(
      // The sorting of the list of sources comes along.
      `${SYNC}?orderBy=name&reviewPage=2&reviewPageSize=10&reviewFilter=manual&reviewSearch=user`,
      {
        run: () => run({ reviewCount: 30 }),
        users: Array.from({ length: 30 }, (_, index) =>
          duplicate(index, `User ${index}`, [account(`a${index}`, 'username')]),
        ),
        answer: ({ path }) =>
          path.endsWith('/preview')
            ? refuse(400, 'USER_SYNC_CHOICE_INVALID', { items: [25] })
            : undefined,
      },
    );
    await screen.findByText('User 10');
    expect(screen.queryByText('User 9')).toBeNull();
    expect(
      screen.getByRole('combobox', { name: 'Filter duplicates' }),
    ).toHaveTextContent(/30/u);
    await act('User 10', /^Create account/u);
    expect(screen.getByRole('searchbox')).toHaveValue('user');
    await userEvent.type(screen.getByRole('searchbox'), ' 2');
    await waitFor(() => expect(screen.queryByText('User 10')).toBeNull());
    await waitFor(() =>
      expect(query()).toEqual({
        orderBy: 'name',
        reviewPageSize: '10',
        reviewFilter: 'manual',
        reviewSearch: 'user 2',
      }),
    );

    // The user whose choice is refused is on another page, outside the search.
    await click('Next');
    const refused = await screen.findByRole('combobox', {
      name: 'Action for "User 25"',
    });
    await waitFor(() => expect(refused).toHaveFocus());
    expect(query()).toEqual({
      orderBy: 'name',
      reviewPage: '3',
      reviewPageSize: '10',
    });
    expect(sent('runs/r1/cancel')).toEqual([]);
  });

  it('restores the page, the filter and the search of the preview, and starts over for the one of another tab', async () => {
    let view = run();
    const { calls } = await open(
      `${SYNC}?itemsPage=2&itemsFilter=create&itemsSearch=dee`,
      {
        run: () => view,
        answer: ({ path, query }) => {
          if (path.endsWith('/items'))
            return {
              data: [item()],
              meta: {
                total: 60,
                results: { create: 60 },
                planVersion: query.planVersion,
              },
            };
          if (!path.endsWith('/confirm')) return undefined;
          view = run({ planVersion: 'p2' });
          return refuse(409, 'USER_SYNC_PLAN_OUTDATED');
        },
      },
    );
    const last = () =>
      calls.filter(({ path }) => path.endsWith('/items')).at(-1)?.query;
    await screen.findByText('Dee');
    expect(last()).toMatchObject({ page: '2', result: 'create', q: 'dee' });
    expect(screen.getByRole('searchbox')).toHaveValue('dee');
    await click('Confirm and write');
    await screen.findByText(/The preview was updated in another tab/u);
    await waitFor(() => expect(query()).toEqual({}));
    await waitFor(() =>
      expect(last()).toMatchObject({ page: '1', planVersion: 'p2' }),
    );
    expect(last()?.result).toBeUndefined();
    expect(last()?.q).toBeFalsy();
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });

  it('shows the preview of another tab before it can be confirmed', async () => {
    let view = run();
    const { sent } = await open(SYNC, {
      run: () => view,
      answer: ({ path, json }) => {
        if (!path.endsWith('/confirm') || JSON.stringify(json).includes('p2'))
          return undefined;
        view = run({ planVersion: 'p2', counts: counts({ linked: 5 }) });
        return refuse(409, 'USER_SYNC_PLAN_OUTDATED');
      },
    });
    await click('Confirm and write');
    await screen.findByText(/The preview was updated in another tab/u);
    expect(screen.getByText(/Linked 5/u)).toBeInTheDocument();
    await click('Confirm and write');
    expect(sent('runs/r1/confirm')).toEqual([
      { planVersion: 'p1' },
      { planVersion: 'p2' },
    ]);
  });

  it('goes on when only the answer to the confirmation was lost', async () => {
    let view = run();
    await open(SYNC, {
      run: () => view,
      answer: ({ path }) => {
        if (!path.endsWith('/confirm')) return undefined;
        view = finished({ counts: counts({ created: 1 }) });
        return refuse(503, 'UNAVAILABLE');
      },
    });
    await click('Confirm and write');
    await screen.findByRole('heading', { name: 'Sync finished' });
  });

  it('cancels when it is left, and asks first when that loses choices', async () => {
    const { sent } = await open(SYNC, {
      run: () => run({ reviewCount: 3 }),
      users: duplicates,
    });
    await act('Ann', /^Create account/u);
    await click('Cancel sync');
    await screen.findByRole('alertdialog', { name: 'Cancel this sync?' });
    await click('Continue sync');
    expect(sent('runs/r1/cancel')).toHaveLength(0);
    await click('Cancel sync');
    await screen.findByRole('alertdialog');
    await click('Cancel sync');
    await screen.findByText('Sync cancelled. Nothing was changed.');
    await waitFor(() => expect(sent('runs/r1/cancel')).toHaveLength(1));
  });

  it.each<[string, Partial<RunView> | Response, RegExp, boolean?]>([
    [
      'the source could not be read',
      {
        phase: 'readFailed',
        error: { code: 'ACCESS_DENIED', message: 'The key was refused.' },
      },
      /^The key was refused\. Nothing was changed\.$/u,
      true,
    ],
    [
      'reading stopped with the server',
      { phase: 'reading', overdue: true },
      /^Reading stopped/u,
      true,
    ],
    [
      'the source changed',
      { invalidReason: 'sourceChanged' },
      /^The source changed, so/u,
      true,
    ],
    [
      'the source was deleted',
      refuse(409, 'USER_SYNC_RUN_SOURCE_CHANGED', { sourceDeleted: true }),
      /^The source was deleted, so/u,
      true,
    ],
    [
      'the source was deleted while it was read',
      { invalidReason: 'sourceDeleted' },
      /^The source was deleted, so/u,
      true,
    ],
    [
      'somebody else started one',
      refuse(409, 'USER_SYNC_RUN_SUPERSEDED', { actorName: 'Eve' }),
      /^Eve started a new sync/u,
    ],
    [
      'writing was interrupted',
      {
        status: 'finished',
        phase: null,
        result: 'failed',
        counts: counts({ created: 7 }),
      },
      /^Items written: 7\./u,
    ],
  ])('ends when %s', async (_, answer, message, removed = false) => {
    const { sent } = await open(SYNC, {
      run: () => run(answer instanceof Response ? {} : answer),
      answer: ({ method, path }) =>
        answer instanceof Response &&
        method === 'GET' &&
        path === 'userSync/runs/r1'
          ? answer.clone()
          : undefined,
    });
    await screen.findByText(message);
    expect(screen.queryByRole('button', { name: /^Confirm/u })).toBeNull();
    // What cannot go on is removed at once, while the page still says why.
    const cancelled = removed ? 1 : 0;
    await waitFor(() => expect(sent('runs/r1/cancel')).toHaveLength(cancelled));
    expect(screen.getByText(message)).toBeInTheDocument();
    // Leaving has nothing to cancel any more, and does not say so.
    await click('Back to User sync');
    await waitFor(() => expect(screen.queryByText(message)).toBeNull());
    expect(screen.queryByText(/^Sync cancelled/u)).toBeNull();
    expect(sent('runs/r1/cancel')).toHaveLength(cancelled);
  });

  it('goes on with its sync and the choices after the page was hidden', async () => {
    let view = run({ reviewCount: 3 });
    const { sent } = await open(SYNC, {
      run: () => view,
      users: duplicates,
      answer: ({ path }) => {
        if (path.endsWith('/confirm'))
          view = finished({ counts: counts({ created: 1 }) });
        return undefined;
      },
    });
    const recheck = async () => {
      await click('Hide page');
      await click('Show page');
      // Starting waits for a timer.
      await new Promise((resolve) => setTimeout(resolve, 20));
    };
    await act('Ann', /^Link by email/u);
    await recheck();
    expect(
      await screen.findByRole('combobox', { name: 'Action for "Ann"' }),
    ).toHaveTextContent('Link by email');
    await click('Next');
    await screen.findByText('Dee');
    await recheck();
    await click('Confirm and write');
    await screen.findByRole('heading', { name: 'Sync finished' });
    expect(sent('sources/s1/startSync')).toHaveLength(1);
    expect(sent('runs/r1/cancel')).toEqual([]);
    expect(sent('runs/r1/preview')).toEqual([
      {
        departments: [],
        users: [{ item: 0, action: 'link', targetId: 'a2' }],
      },
    ]);
  });

  it('waits for the sync it asked for when it is hidden meanwhile, and starts over when that was cancelled', async () => {
    const answers: (() => void)[] = [];
    const { sent } = await open(SYNC, {
      answer: ({ path }) =>
        path.endsWith('/startSync')
          ? new Promise((resolve) => {
              const runId = `r${answers.length}`;
              answers.push(() => resolve({ data: { runId } }));
            })
          : undefined,
    });
    const started = () => sent('sources/s1/startSync').length;
    await waitFor(() => expect(started()).toBe(1));
    // Shown again before the answer: that sync is still the one of the page.
    await click('Hide page');
    await click('Show page');
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(started()).toBe(1);
    // Answered while hidden, which looks like having left: the sync is cancelled, and showing the page starts another.
    await click('Hide page');
    answers[0]!();
    await waitFor(() => expect(sent('runs/r0/cancel')).toHaveLength(1));
    await click('Show page');
    await waitFor(() => expect(started()).toBe(2));
    answers[1]!();
    await screen.findByText('Dee');
    expect(started()).toBe(2);
    expect(sent('runs/r1/cancel')).toEqual([]);
  });

  it('says why it could not start', async () => {
    await open(SYNC, {
      answer: ({ path }) =>
        path.endsWith('/startSync')
          ? refuse(409, 'USER_SYNC_WRITING')
          : undefined,
    });
    await screen.findByText('The sync cannot start');
    expect(screen.getByText('Refused by the server.')).toBeInTheDocument();
  });

  it('shows a confirmed sync again instead of starting another one', async () => {
    const { sent } = await open(`${SYNC}?run=r1`, { run: () => finished() });
    await screen.findByRole('heading', { name: 'Everything is up to date' });
    expect(sent('sources/s1/startSync')).toEqual([]);
  });

  it.each([
    {
      what: 'nothing but what is always ignored',
      counts: { ignored: 2 },
      once: 0,
      title: 'Everything is up to date',
      description: 'This system matches "Staff".',
    },
    {
      what: 'reminders beside what is always ignored',
      counts: { ignored: 1, reminders: 4 },
      once: 0,
      title: 'Nothing to write. Reminders: 4',
      description: 'Nothing was written.',
    },
    {
      what: 'something ignored this time',
      counts: { ignored: 2, reminders: 4 },
      once: 1,
      title: 'Sync finished',
      description: 'Nothing was written.',
    },
    {
      what: 'something written beside what is always ignored',
      counts: { updated: 1, ignored: 1 },
      once: 0,
      title: 'Sync finished',
      description: 'The changes from "Staff" were written.',
    },
  ])(
    'says how a sync ended with $what',
    async ({ counts: some, once, title, description }) => {
      await open(`${SYNC}?run=r1`, {
        run: () => finished({ counts: counts(some) }),
        answer: ({ path, query }) =>
          path.endsWith('/items') && query.note === 'IGNORED_ONCE'
            ? {
                data: once
                  ? [item({ result: 'ignore', notes: [{ code: query.note }] })]
                  : [],
                meta: { total: once, page: 1, pageSize: 10, results: {} },
              }
            : undefined,
      });
      await screen.findByRole('heading', { name: title });
      expect(screen.getByText(description)).toBeInTheDocument();
      expect(
        screen.queryAllByRole('heading', { name: 'Ignore this time' }),
      ).toHaveLength(once);
      // It still counts.
      expect(
        screen.getByText('Ignored', { selector: 'dt' }).nextSibling,
      ).toHaveTextContent(String(some.ignored));
    },
  );

  it.each([
    { what: 'something was written', counts: { updated: 1, ignored: 1 } },
    { what: 'something had an error', counts: { errors: 1, ignored: 1 } },
    {
      what: '"Always ignore" was just chosen',
      counts: { ignored: 1 },
      choose: true,
    },
  ])(
    'lists what was ignored this time only once it is known, when $what',
    async ({ counts: some, choose = false }) => {
      const done = finished({ counts: counts(some) });
      let view = choose ? run({ reviewCount: 1 }) : done;
      const waiting: ((answer: unknown) => void)[] = [];
      await open(choose ? SYNC : `${SYNC}?run=r1`, {
        run: () => view,
        users: duplicates.slice(0, 1),
        answer: ({ path, query }) => {
          if (path.endsWith('/confirm')) view = done;
          return path.endsWith('/items') && query.note === 'IGNORED_ONCE'
            ? new Promise((resolve) => waiting.push(resolve))
            : undefined;
        },
      });
      if (choose) {
        await act('Ann', /^Always ignore/u);
        await click('Next');
        await click(/^Confirm/u);
      }
      const list = () =>
        screen.queryByRole('heading', { name: 'Ignore this time' });
      await waitFor(() => expect(waiting).toHaveLength(1));
      await screen.findByText('Ignored', { selector: 'dt' });
      expect(list()).toBeNull();

      // It can be read again when that failed.
      waiting[0]?.(refuse(500, 'INTERNAL'));
      await click('Retry');
      expect(list()).toBeInTheDocument();
      await waitFor(() => expect(waiting).toHaveLength(2));
      waiting[1]?.({
        data: [item({ result: 'ignore', notes: [{ code: 'IGNORED_ONCE' }] })],
        meta: { total: 1, page: 1, pageSize: 10, results: {} },
      });
      await screen.findByText('Dee');
      expect(list()).toBeInTheDocument();
    },
  );
});

const department = (
  position: number,
  name: string,
  more: Partial<ReviewDepartment> = {},
): ReviewDepartment => ({
  position,
  externalId: `d-${position}`,
  parentId: null,
  name,
  parentPath: [],
  existing: {
    id: `x-${position}`,
    name,
    memberCount: 2,
    sourceName: null,
    wasSynced: false,
  },
  canRename: true,
  stays: false,
  suggestedName: `${name} (old)`,
  level: 0,
  children: [],
  preset: null,
  ...more,
});
/** Sales has a team that is in the way too, and IT is synced by another source. */
const taken = [
  department(0, 'Sales', {
    children: [{ externalId: 'c1', name: 'Field', parentId: 'd-0' }],
  }),
  department(1, 'East', { parentId: 'c1', parentPath: ['Sales', 'Field'] }),
  department(2, 'IT', {
    canRename: false,
    existing: {
      id: 'x-2',
      name: 'IT',
      memberCount: 1,
      sourceName: 'AD',
      wasSynced: false,
    },
  }),
];
const findRow = (name: string) =>
  screen
    .queryAllByRole('row')
    .find((found) => found.querySelector('td')?.textContent === name);
const row = (name: string) =>
  waitFor(() => {
    const found = findRow(name);
    if (!found) throw new Error(`No row "${name}"`);
    return found;
  });

/** The departments as assistive technology gets them: the name, the level and whether it is expanded. */
const treeRows = () =>
  within(screen.getByRole('treegrid'))
    .getAllByRole('row')
    .slice(1)
    .map((found) => [
      found.querySelector('td')?.textContent,
      found.getAttribute('aria-level'),
      found.getAttribute('aria-expanded'),
    ]);

describe('Departments of a sync', () => {
  const both = (more: Partial<RunView> = {}) =>
    run({
      syncDepartments: true,
      departmentReviewCount: 3,
      reviewCount: 1,
      ...more,
    });
  const newName = (name: string) =>
    screen.findByRole('textbox', {
      name: `New name for the existing department "${name}"`,
    });

  it('checks the new names, asks about users next and sends both together', async () => {
    const { sent } = await open(SYNC, {
      run: () => both(),
      departments: taken,
      users: [duplicates[1]],
    });
    await screen.findByRole('heading', { name: 'Review departments' });
    expect(screen.getByText('Synced by "AD"')).toBeInTheDocument();
    const all = [
      ['IT', '1', null],
      ['Sales', '1', 'true'],
      ['Field', '2', 'true'],
      ['East', '3', null],
    ];
    expect(treeRows()).toEqual(all);
    await click('Collapse Field');
    expect(treeRows()).toEqual([all[0], all[1], ['Field', '2', 'false']]);
    await click('Collapse Sales');
    expect(treeRows()).toEqual([all[0], ['Sales', '1', 'false']]);
    await click('Expand Sales');
    await click('Expand Field');
    expect(treeRows()).toEqual(all);
    // Whatever is below an ignored department follows it.
    expect(await row('East')).toHaveTextContent('Not synced this time');
    await click('Rename in bulk');
    expect(await newName('East')).toHaveValue('East (old)');
    expect(
      screen.getByRole('combobox', { name: 'Action for "IT"' }),
    ).toHaveTextContent('Ignore this time');

    const sales = await newName('Sales');
    await userEvent.clear(sales);
    await userEvent.type(sales, 'it');
    expect(sales).toHaveAccessibleDescription(
      'A department in the same place already has this name.',
    );
    await click('Next');
    expect(sent('runs/r1/checkReview')).toEqual([]);
    await waitFor(() => expect(sales).toHaveFocus());
    await userEvent.clear(sales);
    await userEvent.type(sales, 'Old sales');
    await act('East', /^Always ignore/u);
    await click('Next');

    await screen.findByRole('heading', { name: 'Review users' });
    const departments = [
      { item: 0, action: 'rename', newName: 'Old sales' },
      { item: 1, action: 'ignoreAlways' },
    ];
    expect(sent('runs/r1/checkReview')).toEqual([{ departments }]);
    await click('Back');
    expect(await newName('Sales')).toHaveValue('Old sales');
    await click('Next');
    await screen.findByRole('heading', { name: 'Review users' });
    await click('Next');
    await screen.findByRole('heading', { name: 'Preview changes' });
    expect(sent('runs/r1/preview')).toEqual([{ departments, users: [] }]);
  });

  it('goes back to the departments the server refuses', async () => {
    await open(SYNC, {
      run: () => both(),
      departments: taken,
      users: [duplicates[1]],
      answer: ({ path }) =>
        path.endsWith('/preview')
          ? refuse(400, 'USER_SYNC_CHOICE_INVALID', {
              kind: 'department',
              items: [0],
            })
          : undefined,
    });
    await act('Sales', /^Rename existing/u);
    await click('Next');
    await screen.findByRole('heading', { name: 'Review users' });
    await click('Next');
    await screen.findByText('Refused by the server.');
    expect(await newName('Sales')).toHaveFocus();
  });

  it('leaves out the steps of what is not synced', async () => {
    const { calls, sent } = await open(SYNC, {
      run: () => both({ syncUsers: false, reviewCount: 0 }),
      departments: [taken[2]],
      tree: [
        item({ kind: 'department', externalId: 'd', name: 'HR', notes: [] }),
      ],
    });
    await screen.findByRole('heading', { name: 'Review departments' });
    expect(screen.queryByText(/Review users/u)).toBeNull();
    // One is chosen by itself.
    expect(screen.queryByRole('button', { name: 'Rename in bulk' })).toBeNull();
    await click('Next');
    expect(await row('HR')).toHaveTextContent('Created');
    expect(sent('runs/r1/checkReview')).toEqual([]);
    expect(
      calls
        .filter(({ path }) => path.endsWith('/items'))
        .map(({ query }) => query.kind),
    ).toEqual(['department']);
  });

  it('shows the tree after the sync, and unchanged departments when asked', async () => {
    await open(SYNC, {
      run: () => both({ departmentReviewCount: 0, reviewCount: 0 }),
      tree: [
        item({
          kind: 'department',
          externalId: 'a',
          name: 'Sales',
          notes: [
            {
              code: 'DEPARTMENT_RENAMED',
              params: {
                oldName: 'Sales',
                newName: 'Sales (old)',
                memberCount: '2',
              },
            },
          ],
        }),
        item({
          kind: 'department',
          externalId: 'b',
          name: 'Web',
          path: ['R&D'],
          result: 'update',
          notes: [{ code: 'DEPARTMENT_MOVED_BACK' }],
          changes: [
            { field: 'name', from: 'Site', to: 'Web' },
            { field: 'parent', from: null, to: 'R&D' },
          ],
        }),
        item({
          kind: 'department',
          externalId: 'c',
          name: 'Legal',
          result: null,
          notes: [],
        }),
      ],
    });
    expect(await row('Sales (old)')).toHaveTextContent(
      'Renamed' +
        'Existing department "Sales" (members: 2), renamed because of the same name',
    );
    const web = await row('Web');
    expect(web).toHaveTextContent('RenamedMoved');
    expect(web).toHaveTextContent(
      /Was: Site.*Was under: top level.*Moved in this system/u,
    );
    expect(findRow('Legal')).toBeUndefined();
    await click('Show unchanged departments (1)');
    expect(await row('Legal')).toBeDefined();
    expect(treeRows()).toEqual([
      ['Legal', '1', null],
      ['R&D', '1', 'true'],
      ['Web', '2', null],
      ['Sales', '1', null],
      ['Sales (old)', '1', null],
    ]);
  });

  it('shows every department at once', async () => {
    const tree = Array.from({ length: 450 }, (_, index) =>
      item({
        kind: 'department',
        externalId: `d${index}`,
        name: `Team ${index}`,
        path: index % 9 ? [`Team ${index - (index % 9)}`] : [],
        notes: [],
      }),
    );
    await open(SYNC, {
      run: () => run({ syncDepartments: true, syncUsers: false }),
      tree,
    });
    await screen.findByRole('treegrid');
    expect(treeRows()).toHaveLength(450);
    expect(screen.queryByRole('button', { name: /more/iu })).toBeNull();
    await userEvent.click(screen.getByLabelText('Collapse Team 441'));
    expect(treeRows()).toHaveLength(442);
  });

  it('says whose departments were not written', async () => {
    await open(`${SYNC}?run=r1`, {
      run: () =>
        finished({
          syncDepartments: true,
          result: 'partial',
          counts: counts({ created: 1 }),
        }),
      answer: ({ path, query }) =>
        path.endsWith('/items') && query.note === 'MEMBERSHIP_NOT_WRITTEN'
          ? {
              data: [
                item({
                  notes: [
                    {
                      code: 'REPORTING_CYCLE',
                      params: { people: 'A → B → A' },
                    },
                    { code: 'MEMBERSHIP_NOT_WRITTEN' },
                  ],
                }),
              ],
              meta: { total: 1, page: 1, pageSize: 10, results: {} },
            }
          : undefined,
    });
    await screen.findByRole('heading', { name: 'Partly succeeded' });
    expect(screen.queryByText(/^Sync finished/u)).toBeNull();
    await screen.findByText(/^Accounts written without their departments: 1/u);
    expect(await row('Deedee')).toHaveTextContent('Created');
    expect(
      screen.getByText(/^Reporting lines form a cycle.*A → B → A$/u),
    ).toBeInTheDocument();
  });
});

it('places departments by the names above them, also below one that is left out', () => {
  const of = (
    name: string,
    path: readonly string[],
    more: Partial<RunItem> = {},
  ): RunItem =>
    item({
      kind: 'department',
      externalId: name,
      name,
      path,
      notes: [],
      ...more,
    });
  const lines = departmentLines(
    [
      // Gone from the source, and in the way of another one with its name.
      of('Ops', [], { externalId: 'old', result: 'reminder' }),
      of('Ops', [], { externalId: 'new', result: 'ignore' }),
      of('Night', ['Ops'], {
        result: null,
        notes: [{ code: 'PARENT_SKIPPED', params: { name: 'Ops' } }],
      }),
      of('Day', ['Ops'], { result: null }),
      of('Team', ['Site', 'Plant']),
      of('', [], { externalId: 'gone', result: null }),
    ],
    { path: ['Site'], created: true },
    'en-US',
  );
  const parent = (id: string) => lines.find((line) => line.id === id)?.parentId;
  expect(parent('item:Night')).toBe('item:new');
  expect(parent('item:Day')).toBe('item:old');
  expect(parent('item:Team')).toBe('place:["Site","Plant"]');
  expect(parent('place:["Site","Plant"]')).toBe('container');
  expect(lines).toHaveLength(7);
  expect(onlyNews(lines).map(({ name }) => name)).not.toContain('Day');
});

it('finds duplicates by either side, and by what is still to be chosen', () => {
  const chosen = new Map([[0, { action: 'create' as const }]]);
  const found = (search: string, filter: 'all' | 'manual' | 'chosen') =>
    filterReview(duplicates, chosen, search, filter).map(({ name }) => name);
  expect(found(' B1@EXAMPLE ', 'all')).toEqual(['Bob']);
  expect(found('', 'manual')).toEqual(['Ann', 'Cy']);
  expect(found('', 'chosen')).toEqual(['Ann']);
});

describe('Following a sync that was left', () => {
  afterEach(() => vi.useRealTimers());

  it('reports once when it finishes, and never after it was opened again', async () => {
    vi.useFakeTimers();
    const watcher = createRunWatcher();
    const reported: string[] = [];
    let view = run({ status: 'writing' });
    const watch = (runId: string) =>
      watcher.watch({
        runId,
        read: () => Promise.resolve(view),
        onFinished: () => reported.push(runId),
      });
    watch('r1');
    watch('r2');
    await vi.advanceTimersByTimeAsync(6_000);
    expect(reported).toEqual([]);
    watcher.forget('r2');
    view = finished();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(reported).toEqual(['r1']);
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each([
    [{ result: 'success' }, 'Finished syncing "Staff"'],
    [{ result: 'partial' }, 'Partly synced "Staff"'],
    [
      { result: 'partial', counts: counts({ created: 1, errors: 1 }) },
      'Finished syncing "Staff" with errors',
    ],
  ] as const)('says how it ended: %o', async (more, message) => {
    let view = run({ status: 'writing' });
    const { toasts } = await open(`${SYNC}?run=r1`, { run: () => view });
    await screen.findByText('Writing the changes from "Staff"');
    // React needs the other timers to leave the page.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    fireEvent.click(screen.getByRole('link', { name: 'Elsewhere' }));
    await vi.waitFor(() =>
      expect(screen.queryByText(/^Writing the changes/u)).toBeNull(),
    );
    view = finished({ counts: counts({ created: 1 }), ...more });
    await vi.advanceTimersByTimeAsync(6_000);
    await vi.waitFor(() =>
      expect(toasts()).toMatchObject([
        {
          type: more.result === 'success' ? 'success' : 'warning',
          title: message,
        },
      ]),
    );
  });
});

describe('History', () => {
  const record = (more: Partial<RunSummary>): RunSummary => ({
    id: 'r1',
    sourceId: 's1',
    sourceName: 'Staff',
    sourceDeleted: false,
    result: 'success',
    counts: counts(),
    actorName: 'Root',
    startedAt: '2026-01-01T00:00:00.000Z',
    finishedAt: '2026-01-01T00:01:00.000Z',
    ...more,
  });

  it('says what each sync did, and filters by source and result', async () => {
    const { calls } = await open(`${BASE}/records?result=failed,partial`, {
      runs: [
        record({ id: 'r1', counts: counts({ created: 2, errors: 1 }) }),
        record({ id: 'r2', sourceDeleted: true }),
        record({ id: 'r3', result: 'failed', counts: counts({ errors: 3 }) }),
        record({ id: 'r4', result: 'failed', counts: counts({ linked: 4 }) }),
      ],
    });
    await screen.findByText('Created 2, Error 1');
    for (const text of ['No changes', 'Deleted', /Nothing was written/u])
      expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.getByText(/Writing did not finish/u)).toBeInTheDocument();
    expect(
      calls.find(({ path }) => path === 'userSync/runs')?.query,
    ).toMatchObject({ result: 'partial,failed' });
  });

  it('is read again on return to its tab, and says so when a filter loads', async () => {
    let answers: Promise<unknown> | undefined;
    const hold = () => {
      const held = Promise.withResolvers<unknown>();
      answers = held.promise;
      return (actorName: string) =>
        held.resolve({
          data: [record({ id: 'r1', actorName })],
          meta: { total: 1, page: 1, pageSize: 20 },
        });
    };
    await open(`${BASE}/records`, {
      runs: [record({ id: 'r1' })],
      answer: ({ path }) => (path === 'userSync/runs' ? answers : undefined),
    });
    await screen.findByText('Root');
    expect(screen.queryByRole('button', { name: 'Refresh' })).toBeNull();
    await userEvent.click(screen.getByRole('tab', { name: 'Sources' }));
    await waitFor(() => expect(screen.queryByText('Root')).toBeNull());
    let release = hold();
    await userEvent.click(screen.getByRole('tab', { name: 'History' }));
    release('Ada');
    await screen.findByText('Ada');

    release = hold();
    await userEvent.click(screen.getByRole('combobox', { name: 'Result' }));
    await userEvent.click(
      await screen.findByRole('option', { name: 'Failed' }),
    );
    await screen.findByRole('status', { name: 'Loading' });
    release('Eve');
    await screen.findByText('Eve');
  });

  it('filters by results shown as in the list, and names every chosen one', async () => {
    await open(`${BASE}/records`, { runs: [record({ id: 'r1' })] });
    const filter = await screen.findByRole('combobox', { name: 'Result' });
    expect(filter).toHaveTextContent('All results');
    await userEvent.click(filter);
    const names = ['Succeeded', 'Partly succeeded', 'Failed'];
    // The list opens in the frame after the click.
    await screen.findByRole('option', { name: names[0] });
    const colors = names.map((name) => {
      const option = screen.getByRole('option', { name });
      return within(option).getByText(name).className;
    });
    // The list shows a sync that succeeded.
    expect(
      within(screen.getByRole('table', { hidden: true })).getByText('Succeeded')
        .className,
    ).toBe(colors[0]);
    expect(new Set(colors).size).toBe(3);
    for (const [index, name] of names.entries()) {
      await userEvent.click(screen.getByRole('option', { name }));
      await waitFor(() =>
        expect(filter).toHaveAccessibleName(
          ['Result', ...names.slice(0, index + 1)].join(', '),
        ),
      );
      for (const [at, shown] of names.slice(0, index + 1).entries())
        if (at < 2)
          expect(within(filter).getByText(shown).className).toBe(colors[at]);
    }
    expect(within(filter).queryByText('Failed')).toBeNull();
    expect(filter).toHaveTextContent('+1');
  });

  it('opens a sync from the menu with a plain item, keeping the list as it is', async () => {
    await open(`${BASE}/records?page=2&pageSize=10&result=success`, {
      answer: ({ path }) =>
        path === 'userSync/runs'
          ? {
              data: [record({ id: 'r1' })],
              meta: { total: 11, page: 2, pageSize: 10 },
            }
          : undefined,
      run: () => finished({}),
    });
    await userEvent.click(
      await screen.findByRole('button', { name: /^Actions for the sync/u }),
    );
    const item = await screen.findByRole('menuitem', { name: 'View' });
    // The style of a record's name underlines on hover and focus.
    expect(item).not.toHaveAttribute('data-slot', 'record-link');
    expect(item.className).not.toContain('underline');
    expect(item).toHaveAttribute(
      'href',
      expect.stringContaining('/records/r1?page=2&pageSize=10&result=success'),
    );
    await userEvent.click(item);
    await screen.findByRole('dialog');
  });

  it('opens one with its departments and its users, where they can be searched', async () => {
    const { calls } = await open(`${BASE}/records/r1`, {
      run: () =>
        finished({ syncDepartments: true, counts: counts({ created: 1 }) }),
      tree: [
        item({
          kind: 'department',
          externalId: 'a',
          name: 'Web',
          path: ['R&D'],
          notes: [],
        }),
      ],
    });
    await row('Web');
    expect(treeRows()).toEqual([
      ['R&D', '1', 'true'],
      ['Web', '2', null],
    ]);
    await screen.findByText('The source has no email. A placeholder is used.');
    await userEvent.type(screen.getByRole('searchbox'), 'dee');
    await waitFor(() =>
      expect(
        calls.filter(({ path }) => path.endsWith('/items')).at(-1)?.query,
      ).toMatchObject({ q: 'dee', kind: 'user' }),
    );
  });

  it('tells linked accounts from updated ones by color', async () => {
    await open(`${BASE}/records/r1`, {
      run: () => finished({ counts: counts({ linked: 1, updated: 1 }) }),
      answer: ({ path }) =>
        path.endsWith('/items')
          ? {
              data: [
                item({ externalId: 'e-1', result: 'link' }),
                item({ externalId: 'e-2', result: 'update' }),
              ],
              meta: { total: 2, results: { link: 1, update: 1 } },
            }
          : undefined,
    });
    const table = within(await screen.findByRole('table'));
    expect(await table.findByText('Linked')).toHaveClass('text-chart-3');
    expect(table.getByText('Updated')).toHaveClass('text-primary');
  });

  it('marks a deleted source, and says when every item had an error', async () => {
    await open(`${BASE}/records/r1`, {
      run: () => finished({ result: 'failed', counts: counts({ errors: 3 }) }),
      answer: ({ path }) =>
        path === 'userSync/runSources'
          ? { data: [{ sourceId: 's1', sourceName: 'Staff', deleted: true }] }
          : undefined,
    });
    const drawer = within(await screen.findByRole('dialog'));
    expect(await drawer.findByRole('alert')).toHaveTextContent(
      /^Nothing was written$/u,
    );
    expect(await drawer.findByText('Deleted')).toBeInTheDocument();
  });

  it('says that writing stopped when something was written before', async () => {
    await open(`${BASE}/records/r1`, {
      run: () =>
        finished({
          result: 'failed',
          counts: counts({ linked: 4, errors: 1 }),
        }),
    });
    const drawer = within(await screen.findByRole('dialog'));
    expect(await drawer.findByRole('alert')).toHaveTextContent(
      /^Writing did not finish/u,
    );
    expect(drawer.queryByText(/Nothing was written/u)).toBeNull();
    expect(drawer.queryByText('Deleted')).toBeNull();
  });

  it('shows departments and users without changes the same way', async () => {
    await open(`${BASE}/records/r1`, {
      run: () => finished({ syncDepartments: true }),
      answer: ({ path }) =>
        path.endsWith('/items')
          ? { data: [], meta: { total: 0, results: {}, root: null } }
          : undefined,
    });
    const drawer = within(await screen.findByRole('dialog'));
    await waitFor(() =>
      expect(
        drawer.getAllByRole('status').map(({ textContent }) => textContent),
      ).toEqual(['No changes', 'No changes']),
    );
  });

  it('restores the users of a record, and leaves the list as it was', async () => {
    const { calls } = await open(
      `${BASE}/records/r1?page=2&result=success&itemsPage=2&itemsPageSize=10&itemsFilter=create&itemsSearch=d`,
      {
        run: () => finished(),
        answer: ({ path }) =>
          path === 'userSync/runs'
            ? {
                data: [record({ id: 'r1' })],
                meta: { total: 21, page: 2, pageSize: 20 },
              }
            : path.endsWith('/items')
              ? {
                  data: [item()],
                  meta: { total: 30, results: { create: 30, link: 1 } },
                }
              : undefined,
      },
    );
    const asked = (suffix: string) =>
      calls.filter(({ path }) => path.endsWith(suffix)).at(-1)?.query;
    const drawer = within(await screen.findByRole('dialog'));
    await drawer.findByText('Dee');
    expect(asked('/items')).toMatchObject({
      page: '2',
      pageSize: '10',
      result: 'create',
      q: 'd',
    });
    expect(drawer.getByRole('searchbox')).toHaveValue('d');
    await userEvent.type(drawer.getByRole('searchbox'), 'ee');
    await waitFor(() => expect(asked('/items')).toMatchObject({ q: 'dee' }));
    const list = { page: '2', result: 'success' };
    await waitFor(() =>
      expect(query()).toEqual({
        ...list,
        itemsPageSize: '10',
        itemsFilter: 'create',
        itemsSearch: 'dee',
      }),
    );
    await userEvent.click(drawer.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(address().pathname).toBe(`${BASE}/records`));
    await waitFor(() => expect(query()).toEqual(list));
    expect(asked('userSync/runs')).toMatchObject({ page: '2' });
  });
});
