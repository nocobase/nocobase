import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { DirectoryDouble } from '../fixtures/api-double/directory.js';
import { demoSeed } from '../fixtures/api-double/seed.js';

import { pageSizeParam, parsePageSize } from '../../client/lib/pagination.js';
import { POSITIONS, renderDepartmentPage } from '../helpers/client.js';

const rowOf = (name: string) =>
  waitFor(() =>
    within(screen.getByRole('table')).getByText(name).closest('tr')!,
  );

describe('Job titles', () => {
  it('lets a phone user dismiss the deletion of an unused position without removing it', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('max-width'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    try {
      const directory = new DirectoryDouble(demoSeed());
      directory.createPosition('Robot Wrangler');
      await renderDepartmentPage(`${POSITIONS}?pageSize=50`, { directory });
      await userEvent.click(
        await screen.findByRole('button', {
          name: 'More actions for Robot Wrangler',
        }),
      );
      await userEvent.click(
        within(await screen.findByRole('dialog')).getByRole('button', {
          name: 'Delete',
        }),
      );
      const question = await screen.findByRole('alertdialog', {
        name: /Robot Wrangler/,
      });
      await userEvent.click(
        within(question).getByRole('button', { name: 'Close' }),
      );
      await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
      expect(screen.getByText('Robot Wrangler')).toBeTruthy();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('disables a held position after saying its holders are not affected, and deletes only unused ones', async () => {
    const directory = new DirectoryDouble(demoSeed());
    const created = directory.createPosition('Robot Wrangler');
    const { rendered } = await renderDepartmentPage(
      `${POSITIONS}?pageSize=50`,
      { directory },
    );
    const manager = await rowOf('Department Manager');
    await userEvent.click(within(manager).getByRole('switch'));
    const question = await screen.findByRole('alertdialog');
    expect(
      within(question).getByText('11 current holders are not affected'),
    ).toBeTruthy();
    await userEvent.click(
      within(question).getByRole('button', { name: 'Disable' }),
    );
    await waitFor(() =>
      expect(rendered.toasts().map((toast) => toast.title)).toContain(
        '"Department Manager" disabled',
      ),
    );
    expect(
      within(await rowOf('Department Manager')).getByText('Disabled'),
    ).toBeTruthy();
    // A used position can only be disabled.
    expect(
      within(await rowOf('Department Manager'))
        .getByRole('button', { name: 'Delete Department Manager' })
        .hasAttribute('disabled'),
    ).toBe(true);

    const unused = await rowOf('Robot Wrangler');
    await userEvent.click(
      within(unused).getByRole('button', { name: 'Delete Robot Wrangler' }),
    );
    await userEvent.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Delete',
      }),
    );
    await waitFor(() =>
      expect(rendered.toasts().map((toast) => toast.title)).toContain(
        '"Robot Wrangler" deleted',
      ),
    );
    expect(
      directory
        .positionsList({ page: 1, pageSize: 50 })
        .data.some((p) => p.id === created.id),
    ).toBe(false);
  });

  it('shows 20 rows by default and keeps another page size in the URL', async () => {
    // The default stays out of the URL; any other offered size is named there and read back.
    expect(pageSizeParam(20)).toBeNull();
    expect(pageSizeParam(10)).toBe('10');
    expect(parsePageSize(null)).toBe(20);
    expect(parsePageSize('10')).toBe(10);
    expect(parsePageSize('7')).toBe(20);

    const listed = (calls: readonly { path: string; query?: unknown }[]) =>
      calls
        .filter((call) => call.path === 'departments/positions')
        .map((call) => (call.query as Record<string, string>).pageSize);
    const first = await renderDepartmentPage(POSITIONS);
    const size = await screen.findByRole('combobox', { name: 'Rows per page' });
    expect((size as HTMLSelectElement).value).toBe('20');
    expect(listed(first.calls).at(-1)).toBe('20');
    await userEvent.selectOptions(size, '10');
    await waitFor(() => expect(listed(first.calls).at(-1)).toBe('10'));
    first.rendered.unmount();

    const reopened = await renderDepartmentPage(`${POSITIONS}?pageSize=10`);
    expect(
      (
        (await screen.findByRole('combobox', {
          name: 'Rows per page',
        })) as HTMLSelectElement
      ).value,
    ).toBe('10');
    expect(listed(reopened.calls).at(-1)).toBe('10');
  });

  it('adds a position and refuses a name already taken', async () => {
    const { rendered } = await renderDepartmentPage(`${POSITIONS}/new`);
    const name = await screen.findByRole('textbox', { name: /Job title$/ });
    const dialog = screen.getByRole('dialog', { name: 'Add job title' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(within(dialog).getByText('Enter a name')).toBeTruthy();
    await userEvent.type(name, 'Accountant');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(
      await within(dialog).findByText(
        'The job title "Accountant" already exists',
      ),
    ).toBeTruthy();
    await userEvent.clear(name);
    await userEvent.type(name, 'Treasurer');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(rendered.toasts().map((toast) => toast.title)).toContain(
      '"Treasurer" added',
    );
  });

  it('shows positions read-only without department.manage', async () => {
    await renderDepartmentPage(POSITIONS, { actions: ['read'] });
    const ceo = await rowOf('Chief Executive Officer');
    expect(screen.queryByRole('button', { name: 'Add job title' })).toBeNull();
    expect(within(ceo).getByRole('switch').hasAttribute('data-disabled')).toBe(
      true,
    );
    expect(
      within(ceo).getByRole('button', { name: 'View Chief Executive Officer' }),
    ).toBeTruthy();
    expect(within(ceo).queryByRole('button', { name: /Delete/ })).toBeNull();
  });

  it('renames a position people hold, and its holders show the new name', async () => {
    const directory = new DirectoryDouble(demoSeed());
    await renderDepartmentPage(`${POSITIONS}/p-07`, { directory });
    const name = await screen.findByDisplayValue('Department Manager');
    const dialog = name.closest<HTMLElement>('[role=dialog]')!;
    await userEvent.clear(name);
    await userEvent.type(name, 'Team Lead');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(within(await rowOf('Team Lead')).getByText('11')).toBeTruthy();
    // A holder's assignment reads the new name.
    expect(
      directory.member('u-07').assignments.map((item) => item.positionName),
    ).toContain('Team Lead');
  });

  describe('when the organization has no position', () => {
    const noPositions = () => {
      const seed = demoSeed();
      return new DirectoryDouble({
        ...seed,
        positions: [],
        assignments: seed.assignments.map((item) => ({
          ...item,
          positionId: null,
        })),
      });
    };

    it('offers the first position in place of the search, the filter and the table', async () => {
      await renderDepartmentPage(POSITIONS, { directory: noPositions() });
      await screen.findByRole('heading', { name: 'No job titles yet' });
      expect(screen.queryByRole('table')).toBeNull();
      expect(screen.queryByLabelText('Search job titles')).toBeNull();
      await userEvent.click(
        screen.getByRole('button', { name: 'Add job title' }),
      );
      const name = await screen.findByLabelText(/Job title/);
      await userEvent.type(name, 'Treasurer');
      await userEvent.click(
        within(name.closest<HTMLElement>('[role=dialog]')!).getByRole(
          'button',
          { name: 'Save' },
        ),
      );
      expect(await rowOf('Treasurer')).toBeTruthy();
      expect(
        screen.queryByRole('heading', { name: 'No job titles yet' }),
      ).toBeNull();
    });

    it('shows the box without the action to a reader', async () => {
      await renderDepartmentPage(POSITIONS, {
        directory: noPositions(),
        actions: ['read'],
      });
      await screen.findByRole('heading', { name: 'No job titles yet' });
      expect(
        screen.getByText(
          'No job titles have been added yet. Ask someone who manages departments to add them.',
        ),
      ).toBeTruthy();
      expect(
        screen.queryByRole('button', { name: 'Add job title' }),
      ).toBeNull();
    });

    it('keeps the table message when only the search finds nothing', async () => {
      await renderDepartmentPage(`${POSITIONS}?q=zzz`);
      expect(await screen.findByText('No matching job titles')).toBeTruthy();
      expect(
        screen.queryByRole('heading', { name: 'No job titles yet' }),
      ).toBeNull();
    });
  });
});
