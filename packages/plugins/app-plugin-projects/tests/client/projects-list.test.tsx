import { cleanup, render, screen, within } from '@testing-library/react';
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
const { DataTable } = await import('../../client/components/data-table.js');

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
  it.each([375, 1440])(
    'shows the projects as a table at %ipx wide',
    async (width) => {
      viewport(width);
      renderAt('/projects', [{ path: '/projects', element: <ProjectsPage /> }]);
      const table = await screen.findByRole('table');
      expect(within(table).getByText('Apollo')).toBeTruthy();
      expect(within(table).getByText('Ada')).toBeTruthy();
      expect(document.querySelector('[data-slot=data-table-card]')).toBeNull();
      expect(
        screen.getByRole('textbox', { name: 'projects.search' }),
      ).toBeTruthy();
    },
  );
});

describe('the project list header', () => {
  it('shows New project as a plus with its name beside the title on a phone', async () => {
    viewport(375);
    renderAt('/projects', [{ path: '/projects', element: <ProjectsPage /> }]);
    await screen.findByRole('table');
    const header = screen.getByRole('banner');
    const button = within(header).getByRole('button', { name: 'projects.new' });
    // The button carries its own name; below `sm` only the visible label is hidden.
    expect(button.getAttribute('aria-label')).toBe('projects.new');
    expect(within(button).getByText('projects.new').className).toBe(
      'max-sm:sr-only',
    );
  });
});

describe('DataTable cards', () => {
  const columns = [{ accessorKey: 'name', header: 'Name' }];

  it('shows one card per row on a phone', () => {
    viewport(375);
    render(
      <DataTable<ProjectListItem>
        columns={columns}
        data={[project]}
        renderCard={(row) => <span>{row.original.name}</span>}
      />,
    );
    const card = screen
      .getByText('Apollo')
      .closest('[data-slot=data-table-card]');
    expect(card).not.toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('keeps the table on wider screens', () => {
    viewport(1440);
    render(
      <DataTable<ProjectListItem>
        columns={columns}
        data={[project]}
        renderCard={(row) => <span>{row.original.name}</span>}
      />,
    );
    expect(screen.getByRole('table')).toBeTruthy();
    expect(document.querySelector('[data-slot=data-table-card]')).toBeNull();
  });
});
