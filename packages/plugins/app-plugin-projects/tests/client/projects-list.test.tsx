import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ProjectListItem } from '../../shared/projects.js';
import { clientMocks, me, resetApi } from './fake-client.js';
import { renderAt } from './render.js';

vi.mock('@nocobase/app-client', () => clientMocks.appClient());
vi.mock('@nocobase/i18n/client', () => clientMocks.i18n());
vi.mock('@nocobase/app-plugin-authorization/client', () =>
  clientMocks.authorization(),
);

const { default: ProjectsPage } =
  await import('../../client/pages/projects/index.js');

const project: ProjectListItem = {
  id: 'p1',
  name: 'Apollo',
  description: null,
  visibility: 'members',
  status: 'in_progress',
  priority: 'high',
  leadUserId: 'u2',
  startDate: null,
  dueDate: null,
  setupIssueId: null,
  createdAt: '2026-10-01T00:00:00.000Z',
  updatedAt: '2026-10-01T00:00:00.000Z',
  lead: { userId: 'u2', name: 'Ada' },
  memberCount: 3,
  issueCounts: { total: 4, done: 1, byStatus: {} },
};

/** Answers the phone media query the way a viewport of `width` pixels would. */
function viewport(width: number): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(max-width: 767px)' && width < 768,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

beforeEach(() => {
  resetApi({
    'projects/me': () => ({ data: me('admin') }),
    projects: () => ({ data: [project] }),
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('the project list', () => {
  it('shows one card per project on a phone, linking to the project', async () => {
    viewport(375);
    renderAt('/projects', [{ path: '/projects', element: <ProjectsPage /> }]);
    const card = await screen.findByRole('link', { name: /Apollo/ });
    expect(card.closest('[data-slot=data-table-card]')).not.toBeNull();
    expect(card.getAttribute('href')).toBe('/projects/p1');
    expect(within(card).getByText('Ada')).toBeTruthy();
    expect(within(card).getByText('projects.columns.lead')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('keeps the table on wider screens', async () => {
    viewport(1440);
    renderAt('/projects', [{ path: '/projects', element: <ProjectsPage /> }]);
    expect(await screen.findByRole('table')).toBeTruthy();
    expect(document.querySelector('[data-slot=data-table-card]')).toBeNull();
  });

  it('sorts the phone cards from the Sort menu', async () => {
    resetApi({
      'projects/me': () => ({ data: me('admin') }),
      projects: () => ({
        data: [
          { ...project, id: 'p1', name: 'Apollo' },
          { ...project, id: 'p2', name: 'Zephyr' },
        ],
      }),
    });
    viewport(375);
    const user = userEvent.setup();
    renderAt('/projects', [{ path: '/projects', element: <ProjectsPage /> }]);
    await screen.findByRole('link', { name: /Zephyr/ });
    const order = (): string[] =>
      Array.from(
        document.querySelectorAll('[data-slot=data-table-card] a'),
        (card) => card.getAttribute('href') ?? '',
      );
    expect(order()).toEqual(['/projects/p1', '/projects/p2']);

    await user.click(screen.getByRole('button', { name: 'dataTable.sort' }));
    await user.click(
      await screen.findByRole('menuitemradio', {
        name: 'projects.columns.name · dataTable.sortDescending',
      }),
    );
    expect(order()).toEqual(['/projects/p2', '/projects/p1']);
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());

    await user.click(screen.getByRole('button', { name: 'dataTable.sort' }));
    await user.click(
      await screen.findByRole('menuitemradio', {
        name: 'projects.columns.name · dataTable.sortAscending',
      }),
    );
    expect(order()).toEqual(['/projects/p1', '/projects/p2']);
  });

  it('offers no Sort menu above the desktop table, whose headers sort', async () => {
    viewport(1440);
    renderAt('/projects', [{ path: '/projects', element: <ProjectsPage /> }]);
    await screen.findByRole('table');
    expect(screen.queryByRole('button', { name: 'dataTable.sort' })).toBeNull();
  });
});
