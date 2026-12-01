import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { api, clientMocks, me, resetApi } from './fake-client.js';
import {
  ExecutorPresentationContext,
  type ExecutorPresentationProps,
} from '../../client/kit/executor-presentation.js';
import { renderAt } from './render.js';

vi.mock('@nocobase/app-client', () => clientMocks.appClient());
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());
vi.mock('@nocobase/app-plugin-authorization/client', () =>
  clientMocks.authorization(),
);

const { default: NewIssuePage } =
  await import('../../client/pages/issues/new.js');
const { NewIssueButton } =
  await import('../../client/pages/issues/new-issue-button.js');

function QuotaExecutor({
  name,
  place,
}: ExecutorPresentationProps): ReactElement {
  return (
    <span>
      {name} quota detail {place}
    </span>
  );
}

const withAgents = () => {
  const viewer = me('admin');
  return {
    ...viewer,
    kinds: [
      ...viewer.kinds,
      { key: 'agent', title: 'Agent', executor: true, mentionable: true },
    ],
  };
};

beforeEach(() => {
  resetApi({
    'projects/me': () => ({ data: me('admin') }),
    projects: () => ({ data: [] }),
    'projects/labels': () => ({ data: [] }),
    'projects/members': () => ({
      data: [{ userId: 'u1', name: 'Ann', email: null }],
    }),
    'projects/executors': () => ({
      data: [{ type: 'agent', id: 'a1', name: 'Coder' }],
    }),
  });
});
afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

const DRAFT = 'pm.newIssueDraft:u1:/issues/new';

const renderNewIssue = (search = '?tab=manual') =>
  renderAt(`/issues/new${search}`, [
    { path: '/issues/new', element: <NewIssuePage /> },
    { path: '*', element: <p>list</p> },
  ]);

const location = () => screen.getByTestId('location').textContent;

/** The dialog, once its fields show: they wait for the signed-in person and their draft. */
async function openDialog(): Promise<HTMLElement> {
  const dialog = await screen.findByRole('dialog');
  await within(dialog).findByRole('textbox', { name: 'issueForm.titleLabel' });
  return dialog;
}

describe('the new issue dialog', () => {
  it('opens the manual form from an old AI draft link', async () => {
    renderNewIssue('?tab=ai&draft=previous');
    const dialog = await openDialog();
    expect(within(dialog).queryByRole('tablist')).toBeNull();
    fireEvent.change(
      within(dialog).getByRole('textbox', { name: 'issueForm.titleLabel' }),
      {
        target: { value: 'Manual fallback' },
      },
    );
    fireEvent.click(within(dialog).getByText('actions.cancel'));
    expect(await screen.findByText('unsavedChanges.title')).toBeTruthy();
  });
  it('closes at once when nothing was entered', async () => {
    renderNewIssue();
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByText('actions.cancel'));
    await waitFor(() => expect(location()).not.toContain('/issues/new'));
    expect(screen.queryByText('unsavedChanges.title')).toBeNull();
  });

  it('asks before discarding what was typed', async () => {
    renderNewIssue();
    const dialog = await openDialog();
    fireEvent.change(
      within(dialog).getByRole('textbox', { name: 'issueForm.titleLabel' }),
      {
        target: { value: 'Draft' },
      },
    );

    fireEvent.click(within(dialog).getByText('actions.cancel'));
    expect(await screen.findByText('unsavedChanges.title')).toBeTruthy();
    fireEvent.click(screen.getByText('unsavedChanges.keepEditing'));
    await waitFor(() =>
      expect(screen.queryByText('unsavedChanges.title')).toBeNull(),
    );
    expect(location()).toBe('/issues/new?tab=manual');

    fireEvent.click(within(dialog).getByText('actions.cancel'));
    fireEvent.click(await screen.findByText('unsavedChanges.discard'));
    await waitFor(() => expect(location()).not.toContain('/issues/new'));
  });

  it('offers agents as executors when the agent kind is registered', async () => {
    api.routes['projects/me'] = () => ({ data: withAgents() });
    renderNewIssue();
    const dialog = await openDialog();
    await waitFor(() =>
      expect(api.calls.some((call) => call.path === 'projects/executors')).toBe(
        true,
      ),
    );
    // A user's press, not a bare click event: it lets React finish wiring a trigger that has just appeared.
    await userEvent.click(within(dialog).getByLabelText('properties.executor'));
    expect(await screen.findByRole('option', { name: /Coder/u })).toBeTruthy();
    expect(screen.getByRole('option', { name: /Ann/u })).toBeTruthy();
  });

  it('lets the application describe an executor without changing the offered candidates', async () => {
    api.routes['projects/me'] = () => ({ data: withAgents() });
    const view = renderAt('/issues/new?tab=manual', [
      {
        path: '/issues/new',
        element: (
          <ExecutorPresentationContext.Provider
            value={{
              kind: 'agent',
              Component: QuotaExecutor,
            }}
          >
            <NewIssuePage />
          </ExecutorPresentationContext.Provider>
        ),
      },
    ]);
    const dialog = await openDialog();
    await userEvent.click(within(dialog).getByLabelText('properties.executor'));
    expect(await screen.findByText('Coder quota detail menu')).toBeVisible();
    expect(screen.queryByText('Unregistered agent')).toBeNull();
    view.unmount();
  });
  it('starts now by default, or later in backlog, and keeps the default executor to the server', async () => {
    api.routes['projects/me'] = () => ({ data: withAgents() });
    api.routes['projects/executors'] = () => ({
      data: [
        { type: 'agent', id: 'pm', name: 'Project manager', isDefault: true },
        { type: 'agent', id: 'a1', name: 'Coder' },
      ],
    });
    const created: unknown[] = [];
    api.routes['POST projects/issues'] = (request) => {
      created.push(request.json);
      return { data: { id: 'i1', identifier: 'PM-1' } };
    };
    renderNewIssue();
    const dialog = await openDialog();
    // The default executor is shown as chosen.
    await waitFor(() =>
      expect(
        within(dialog).getByLabelText('properties.executor').textContent,
      ).toContain('Project manager'),
    );
    expect(within(dialog).getByText('issueForm.createAndStart')).toBeTruthy();
    fireEvent.change(
      within(dialog).getByRole('textbox', { name: 'issueForm.titleLabel' }),
      {
        target: { value: 'Now' },
      },
    );
    fireEvent.click(within(dialog).getByText('issueForm.createAndStart'));
    await waitFor(() => expect(created).toHaveLength(1));
    expect(created[0]).toMatchObject({
      title: 'Now',
      statusKey: 'in_progress',
    });
    // Left as it was, the executor goes to the server's default.
    expect(created[0]).not.toHaveProperty('executor');
  });

  it('creates a later issue in backlog', async () => {
    const created: unknown[] = [];
    api.routes['POST projects/issues'] = (request) => {
      created.push(request.json);
      return { data: { id: 'i1', identifier: 'PM-1' } };
    };
    renderNewIssue();
    const dialog = await openDialog();
    fireEvent.change(
      within(dialog).getByRole('textbox', { name: 'issueForm.titleLabel' }),
      {
        target: { value: 'Later' },
      },
    );
    await userEvent.click(within(dialog).getByText('issueForm.startLater'));
    await waitFor(() =>
      expect(within(dialog).getByText('common.create')).toBeTruthy(),
    );
    fireEvent.click(within(dialog).getByText('common.create'));
    await waitFor(() => expect(created).toHaveLength(1));
    expect(created[0]).toMatchObject({ title: 'Later', statusKey: 'backlog' });
  });

  it('does not look for other executors when only people execute', async () => {
    renderNewIssue();
    await screen.findByRole('dialog');
    await waitFor(() =>
      expect(api.calls.some((call) => call.path === 'projects/me')).toBe(true),
    );
    expect(api.calls.some((call) => call.path === 'projects/executors')).toBe(
      false,
    );
  });

  it('marks the title as required and returns focus to it after an empty submit', async () => {
    renderNewIssue();
    const dialog = await openDialog();
    const title = within(dialog).getByRole('textbox', {
      name: 'issueForm.titleLabel',
    });
    expect(title.hasAttribute('required')).toBe(true);
    expect(
      dialog.querySelector('label[for="pm-issue-title"]')?.textContent,
    ).toBe('issueForm.titleLabel*');
    const submit = within(dialog).getByText('issueForm.createAndStart');
    submit.focus();
    fireEvent.click(submit);
    expect(
      await within(dialog).findByText('issueForm.titleRequired'),
    ).toBeTruthy();
    expect(document.activeElement).toBe(title);
  });

  it('keeps what was entered for a reload and drops it on cancel', async () => {
    renderNewIssue();
    const dialog = await openDialog();
    fireEvent.change(
      within(dialog).getByRole('textbox', { name: 'issueForm.titleLabel' }),
      { target: { value: 'Kept' } },
    );
    await userEvent.click(within(dialog).getByText('issueForm.startLater'));
    await waitFor(() =>
      expect(JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null')).toMatchObject(
        { title: 'Kept', startNow: false },
      ),
    );
    fireEvent.click(within(dialog).getByText('actions.cancel'));
    fireEvent.click(await screen.findByText('unsavedChanges.discard'));
    await waitFor(() => expect(location()).not.toContain('/issues/new'));
    expect(sessionStorage.getItem(DRAFT)).toBeNull();
  });

  it('binds an image uploaded before a reload when the restored draft is created', async () => {
    const contentUrl = '/api/projects/attachments/f1/content';
    sessionStorage.setItem(
      DRAFT,
      JSON.stringify({
        title: 'With image',
        description: `![shot.png](${contentUrl})`,
        uploads: [
          {
            name: 'shot.png',
            size: 3,
            attachment: {
              id: 'f1',
              filename: 'shot.png',
              contentUrl,
              previewable: true,
            },
          },
        ],
      }),
    );
    const created: unknown[] = [];
    api.routes['POST projects/issues'] = (request) => {
      created.push(request.json);
      return { data: { id: 'i1', identifier: 'PM-1' } };
    };
    renderNewIssue();
    const dialog = await openDialog();
    await waitFor(() =>
      expect(
        within(dialog).getByRole<HTMLInputElement>('textbox', {
          name: 'issueForm.titleLabel',
        }).value,
      ).toBe('With image'),
    );
    expect(within(dialog).getByText('shot.png')).toBeTruthy();
    fireEvent.click(within(dialog).getByText('issueForm.createAndStart'));
    await waitFor(() => expect(created).toHaveLength(1));
    expect(created[0]).toMatchObject({
      title: 'With image',
      attachmentIds: ['f1'],
    });
  });

  it('never restores the draft another account left in this tab', async () => {
    const other = 'pm.newIssueDraft:u2:/issues/new';
    sessionStorage.setItem(other, JSON.stringify({ title: 'Not yours' }));
    renderNewIssue();
    const dialog = await openDialog();
    await waitFor(() =>
      expect(api.calls.some((call) => call.path === 'projects/me')).toBe(true),
    );
    fireEvent.change(
      within(dialog).getByRole('textbox', { name: 'issueForm.titleLabel' }),
      { target: { value: 'Mine' } },
    );
    await waitFor(() =>
      expect(JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null')).toMatchObject(
        { title: 'Mine' },
      ),
    );
    expect(
      within(dialog).getByRole<HTMLInputElement>('textbox', {
        name: 'issueForm.titleLabel',
      }).value,
    ).toBe('Mine');
    expect(JSON.parse(sessionStorage.getItem(other) ?? 'null')).toEqual({
      title: 'Not yours',
    });
  });

  it('waits for the signed-in person before showing the fields of a reloaded draft', async () => {
    sessionStorage.setItem(
      DRAFT,
      JSON.stringify({ title: 'Reloaded', description: 'Kept text' }),
    );
    let answer!: (value: unknown) => void;
    api.routes['projects/me'] = () =>
      new Promise((resolve) => {
        answer = resolve;
      });
    renderNewIssue();
    const dialog = await screen.findByRole('dialog');
    await waitFor(() => expect(answer).toBeTypeOf('function'));
    expect(
      within(dialog).queryByRole('textbox', { name: 'issueForm.titleLabel' }),
    ).toBeNull();
    answer({ data: me('admin') });
    const title = await within(dialog).findByRole<HTMLInputElement>('textbox', {
      name: 'issueForm.titleLabel',
    });
    expect(title.value).toBe('Reloaded');
    fireEvent.change(title, { target: { value: 'Reloaded, edited' } });
    await waitFor(() =>
      expect(JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null')).toMatchObject(
        { title: 'Reloaded, edited', description: 'Kept text' },
      ),
    );
  });

  it('drops the draft of whoever is signed in when cancelled before the fields show', async () => {
    const other = 'pm.newIssueDraft:u2:/issues/new';
    sessionStorage.setItem(DRAFT, JSON.stringify({ title: 'Abandoned' }));
    sessionStorage.setItem(other, JSON.stringify({ title: 'Not mine' }));
    let answer!: (value: unknown) => void;
    api.routes['projects/me'] = () =>
      new Promise((resolve) => {
        answer = resolve;
      });
    renderNewIssue();
    const dialog = await screen.findByRole('dialog');
    await waitFor(() => expect(answer).toBeTypeOf('function'));
    fireEvent.click(within(dialog).getByText('actions.cancel'));
    await waitFor(() => expect(location()).not.toContain('/issues/new'));
    // Still unknown: nothing is dropped yet.
    expect(sessionStorage.getItem(DRAFT)).not.toBeNull();
    answer({ data: me('admin') });
    await waitFor(() => expect(sessionStorage.getItem(DRAFT)).toBeNull());
    expect(JSON.parse(sessionStorage.getItem(other) ?? 'null')).toEqual({
      title: 'Not mine',
    });
  });

  it('says the profile failed, keeps the draft and shows it after a retry', async () => {
    sessionStorage.setItem(DRAFT, JSON.stringify({ title: 'Survives' }));
    let failing = true;
    api.routes['projects/me'] = () => {
      if (failing) throw new Error('offline');
      return { data: me('admin') };
    };
    renderNewIssue();
    const dialog = await screen.findByRole('dialog');
    expect(
      await within(dialog).findByText('common.requestFailed'),
    ).toBeTruthy();
    expect(
      within(dialog).queryByRole('textbox', { name: 'issueForm.titleLabel' }),
    ).toBeNull();
    expect(JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null')).toEqual({
      title: 'Survives',
    });
    failing = false;
    fireEvent.click(within(dialog).getByText('common.retry'));
    const title = await within(dialog).findByRole<HTMLInputElement>('textbox', {
      name: 'issueForm.titleLabel',
    });
    expect(title.value).toBe('Survives');
  });

  it('rebuilds the fields from their own draft when another person signs in while open', async () => {
    const other = 'pm.newIssueDraft:u2:/issues/new';
    sessionStorage.setItem(other, JSON.stringify({ title: 'Second draft' }));
    const view = renderNewIssue();
    const dialog = await openDialog();
    fireEvent.change(
      within(dialog).getByRole('textbox', { name: 'issueForm.titleLabel' }),
      { target: { value: 'First draft' } },
    );
    await waitFor(() =>
      expect(JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null')).toMatchObject(
        { title: 'First draft' },
      ),
    );
    api.routes['projects/me'] = () => ({ data: me('admin', 'u2') });
    await act(() => view.queryClient.invalidateQueries());
    await waitFor(() =>
      expect(
        within(dialog).getByRole<HTMLInputElement>('textbox', {
          name: 'issueForm.titleLabel',
        }).value,
      ).toBe('Second draft'),
    );
    // Neither person's draft takes the other's text, and the first one's stays for them.
    expect(JSON.parse(sessionStorage.getItem(other) ?? 'null')).toMatchObject({
      title: 'Second draft',
    });
    expect(JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null')).toMatchObject({
      title: 'First draft',
    });
  });

  it('restores a reloaded draft and drops it once created', async () => {
    sessionStorage.setItem(
      DRAFT,
      JSON.stringify({ title: 'Restored', priority: 'high', startNow: false }),
    );
    const created: unknown[] = [];
    api.routes['POST projects/issues'] = (request) => {
      created.push(request.json);
      return { data: { id: 'i1', identifier: 'PM-1' } };
    };
    renderNewIssue();
    const dialog = await openDialog();
    await waitFor(() =>
      expect(
        within(dialog).getByRole<HTMLInputElement>('textbox', {
          name: 'issueForm.titleLabel',
        }).value,
      ).toBe('Restored'),
    );
    fireEvent.click(await within(dialog).findByText('common.create'));
    await waitFor(() => expect(created).toHaveLength(1));
    expect(created[0]).toMatchObject({
      title: 'Restored',
      priority: 'high',
      statusKey: 'backlog',
    });
    await waitFor(() => expect(location()).not.toContain('/issues/new'));
    expect(sessionStorage.getItem(DRAFT)).toBeNull();
  });
});

describe('the "New issue" button', () => {
  it('shows the "C" hint wherever it is the primary button', () => {
    const { unmount } = renderAt('/issues', [
      { path: '/issues', element: <NewIssueButton /> },
    ]);
    expect(screen.getByText('C')).toBeTruthy();
    unmount();
    renderAt('/my-issues', [
      { path: '/my-issues', element: <NewIssueButton absolute /> },
    ]);
    expect(screen.getByText('issues.new')).toBeTruthy();
    expect(screen.getByText('C')).toBeTruthy();
  });
});

it('pastes an image at the caret, blocks creation until upload finishes, and binds it on creation', async () => {
  let finish!: (value: unknown) => void;
  api.routes['POST projects/attachments'] = () =>
    new Promise((resolve) => {
      finish = resolve;
    });
  api.routes['POST projects/issues'] = () => ({
    data: { id: 'i1', identifier: 'PM-1' },
  });
  renderNewIssue();
  const description = await screen.findByRole('textbox', {
    name: 'issueForm.descriptionLabel',
  });
  fireEvent.change(
    screen.getByRole('textbox', { name: 'issueForm.titleLabel' }),
    {
      target: { value: 'Screenshot' },
    },
  );
  description.focus();
  fireEvent.paste(description, {
    clipboardData: {
      files: [new File(['png'], 'image.png', { type: 'image/png' })],
      getData: () => '',
      types: ['Files'],
    },
  });
  await waitFor(() => expect(finish).toBeTypeOf('function'));
  expect(
    screen
      .getByRole('button', { name: 'issueForm.createAndStart' })
      .hasAttribute('disabled'),
  ).toBe(true);
  finish({
    data: {
      id: 'f1',
      filename: 'shot.png',
      contentUrl: '/api/projects/attachments/f1/content',
      previewable: true,
    },
  });
  await waitFor(() =>
    expect(description.querySelector('img')?.getAttribute('src')).toBe(
      '/api/projects/attachments/f1/content',
    ),
  );
  fireEvent.submit(document.getElementById('pm-issue-new-form')!);
  await waitFor(() =>
    expect(
      api.calls.find(
        (call) => call.method === 'POST' && call.path === 'projects/issues',
      )?.json,
    ).toMatchObject({
      attachmentIds: ['f1'],
      description: expect.stringContaining(
        '![shot.png](/api/projects/attachments/f1/content)',
      ),
    }),
  );
});
