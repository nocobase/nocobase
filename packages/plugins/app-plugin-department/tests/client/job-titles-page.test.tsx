import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { DirectoryDouble } from '../fixtures/api-double/directory.js';
import { demoSeed } from '../fixtures/api-double/seed.js';

import { pageSizeParam, parsePageSize } from '../../client/lib/pagination.js';
import {
  answerDirectory,
  JOB_TITLES,
  refusal,
  renderDepartmentPage,
} from '../helpers/client.js';

const rowOf = (name: string) =>
  waitFor(() =>
    within(screen.getByRole('table')).getByText(name).closest('tr')!,
  );

describe('Job titles', () => {
  it('lets a phone user dismiss the deletion of an unused job title without removing it', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('max-width'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    try {
      const directory = new DirectoryDouble(demoSeed());
      directory.createJobTitle('Robot Wrangler');
      await renderDepartmentPage(`${JOB_TITLES}?pageSize=50`, { directory });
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

  it('disables a held job title after saying its holders are not affected, and deletes only unused ones', async () => {
    const directory = new DirectoryDouble(demoSeed());
    const created = directory.createJobTitle('Robot Wrangler');
    const { rendered } = await renderDepartmentPage(
      `${JOB_TITLES}?pageSize=50`,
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
    // A used job title can only be disabled.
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
        .jobTitlesList({ page: 1, pageSize: 50 })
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
        .filter((call) => call.path === 'departments/job-titles')
        .map((call) => (call.query as Record<string, string>).pageSize);
    const first = await renderDepartmentPage(JOB_TITLES);
    const size = await screen.findByRole('combobox', { name: 'Rows per page' });
    expect((size as HTMLSelectElement).value).toBe('20');
    expect(listed(first.calls).at(-1)).toBe('20');
    await userEvent.selectOptions(size, '10');
    await waitFor(() => expect(listed(first.calls).at(-1)).toBe('10'));
    first.rendered.unmount();

    const reopened = await renderDepartmentPage(`${JOB_TITLES}?pageSize=10`);
    expect(
      (
        (await screen.findByRole('combobox', {
          name: 'Rows per page',
        })) as HTMLSelectElement
      ).value,
    ).toBe('10');
    expect(listed(reopened.calls).at(-1)).toBe('10');
  });

  it('adds a job title and refuses a name already taken', async () => {
    const { rendered } = await renderDepartmentPage(`${JOB_TITLES}/new`);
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

  it('shows job titles read-only without department.manage', async () => {
    await renderDepartmentPage(JOB_TITLES, { actions: ['read'] });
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

  it('renames a job title people hold, and its holders show the new name', async () => {
    const directory = new DirectoryDouble(demoSeed());
    await renderDepartmentPage(`${JOB_TITLES}/p-07`, { directory });
    const name = await screen.findByDisplayValue('Department Manager');
    const dialog = name.closest<HTMLElement>('[role=dialog]')!;
    await userEvent.clear(name);
    await userEvent.type(name, 'Team Lead');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(within(await rowOf('Team Lead')).getByText('11')).toBeTruthy();
    // A holder's assignment reads the new name.
    expect(
      directory.member('u-07').assignments.map((item) => item.jobTitleName),
    ).toContain('Team Lead');
  });

  describe('when the organization has no job title', () => {
    const noJobTitles = () => {
      const seed = demoSeed();
      return new DirectoryDouble({
        ...seed,
        jobTitles: [],
        assignments: seed.assignments.map((item) => ({
          ...item,
          jobTitleId: null,
        })),
      });
    };

    it('shows neither the add button nor the box until it knows whether a job title exists', async () => {
      const directory = noJobTitles();
      let release!: () => void;
      const held = new Promise<void>((resolve) => (release = resolve));
      await renderDepartmentPage(JOB_TITLES, {
        directory,
        answer: (call) =>
          call.method === 'GET' && call.path === 'departments/job-titles'
            ? held.then(() => answerDirectory(directory, call))
            : undefined,
      });
      await screen.findByRole('status', { name: 'Loading' });
      expect(
        screen.queryByRole('button', { name: 'Add job title' }),
      ).toBeNull();
      expect(screen.queryByRole('table')).toBeNull();
      release();
      await screen.findByRole('heading', { name: 'No job titles yet' });
      expect(screen.queryByRole('status', { name: 'Loading' })).toBeNull();
    });

    it('shows the failed reload with its retry after the first job title is saved, then the new job title', async () => {
      let failList = false;
      await renderDepartmentPage(JOB_TITLES, {
        directory: noJobTitles(),
        answer: (call) => {
          if (call.method === 'POST' && call.path === 'departments/job-titles')
            failList = true;
          // Every list read after the save fails until the person retries.
          if (
            failList &&
            call.method === 'GET' &&
            call.path === 'departments/job-titles'
          )
            return refusal(500, 'INTERNAL');
          return undefined;
        },
      });
      await screen.findByRole('heading', { name: 'No job titles yet' });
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
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      // The failed reload is not hidden behind the empty box the page knew before.
      await screen.findByText('Failed to load');
      expect(
        screen.queryByRole('heading', { name: 'No job titles yet' }),
      ).toBeNull();
      failList = false;
      await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
      expect(await rowOf('Treasurer')).toBeTruthy();
      expect(screen.queryByText('Failed to load')).toBeNull();
    });

    it('offers the first job title in place of the search, the filter and the table', async () => {
      await renderDepartmentPage(JOB_TITLES, { directory: noJobTitles() });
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
      await renderDepartmentPage(JOB_TITLES, {
        directory: noJobTitles(),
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
      await renderDepartmentPage(`${JOB_TITLES}?q=zzz`);
      expect(await screen.findByText('No matching job titles')).toBeTruthy();
      expect(
        screen.queryByRole('heading', { name: 'No job titles yet' }),
      ).toBeNull();
    });
  });
});
