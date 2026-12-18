import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { ApiClientError, type ApiClient } from '@nocobase/app-client';
import { describe, expect, it, vi } from 'vitest';

import {
  DepartmentFilterTree,
  DepartmentLabel,
  DepartmentSelect,
  useDepartmentFilter,
  useDepartmentNames,
  useMyDepartments,
  type DepartmentSelection,
} from '../../client/business/index.js';
import { DepartmentStore } from '../../client/business/store.js';
import {
  D,
  FakeDepartmentSources,
  renderBusiness,
  type FakeSource,
  uuid,
} from '../helpers/business.js';

function fakeWith(sources: Record<string, FakeSource>): FakeDepartmentSources {
  const fake = new FakeDepartmentSources();
  for (const [name, source] of Object.entries(sources))
    fake.sources.set(name, source);
  return fake;
}

/** A list filter that shows what it would send to the business route. */
function ContractFilter({
  multiple = false,
}: {
  multiple?: boolean;
}): ReactElement {
  const filter = useDepartmentFilter();
  return (
    <>
      <DepartmentFilterTree
        source='contracts.list'
        multiple={multiple}
        value={filter.value}
        onChange={filter.setValue}
        counts={{ [D.sales]: 7 }}
        allCount={12}
      />
      <output aria-label='selection'>
        {JSON.stringify(filter.selection ?? null)}
      </output>
    </>
  );
}

const selection = () =>
  JSON.parse(
    screen.getByLabelText('selection').textContent!,
  ) as DepartmentSelection | null;

describe('DepartmentFilterTree', () => {
  it('filters by one department, its sub-departments or several, and clears back to all', async () => {
    const fake = fakeWith({
      'contracts.list': {
        ids: new Set([D.company, D.sales, D.east, D.west, D.support]),
      },
    });
    await renderBusiness(<ContractFilter multiple />, fake);
    const tree = await screen.findByRole('tree', { name: 'Departments' });
    expect(
      within(tree).getByRole('treeitem', { name: 'Company / Sales' })
        .textContent,
    ).toContain('7');
    expect(
      screen.getByRole('button', { name: /All departments/ }).textContent,
    ).toContain('12');

    await userEvent.click(
      within(tree).getByRole('treeitem', { name: 'Company / Sales' }),
    );
    expect(selection()).toEqual({
      departmentIds: [D.sales],
      includeDescendants: false,
    });
    await userEvent.click(screen.getByRole('switch'));
    expect(selection()).toEqual({
      departmentIds: [D.sales],
      includeDescendants: true,
    });
    await userEvent.click(
      within(tree).getByRole('treeitem', { name: 'Company / Support' }),
    );
    expect(selection()?.departmentIds).toEqual([D.sales, D.support]);
    expect(screen.getByText('Selected: 2')).toBeTruthy();

    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    // Clearing omits the selection; an empty list would match no records.
    expect(selection()).toBeNull();
    await userEvent.click(
      screen.getByRole('button', { name: 'Expand Company / Sales' }),
    );
    await userEvent.click(
      within(tree).getByRole('treeitem', { name: 'Company / Sales / East' }),
    );
    expect(selection()).toEqual({
      departmentIds: [D.east],
      includeDescendants: true,
    });
    await userEvent.click(
      screen.getByRole('button', { name: /All departments/ }),
    );
    expect(selection()).toBeNull();
  });

  it('loads a tree larger than one page from one revision and shows a hidden parent’s child as a root named by its full path', async () => {
    const fake = new FakeDepartmentSources();
    const teams = fake.addDepartments(230, D.east);
    // East is visible, its parents are not: the user may filter East and below only.
    fake.sources.set('contracts.list', { ids: new Set([D.east, ...teams]) });
    let bumped = false;
    fake.before = (call) => {
      // The organization changes after the first page of the first attempt.
      if (!bumped && call.query?.page === '2') {
        bumped = true;
        fake.revision = 'r2';
      }
    };
    await renderBusiness(<ContractFilter />, fake);
    const tree = await screen.findByRole('tree');
    const east = within(tree).getByRole('treeitem', {
      name: 'Company / Sales / East',
    });
    expect(east.getAttribute('aria-level')).toBe('1');
    // The hidden parents are named in East's row, never offered as rows of their own.
    expect(east.textContent).toBe('Company / Sales / East');
    expect(
      within(tree).queryByRole('treeitem', { name: /^Company( \/ Sales)?$/ }),
    ).toBeNull();
    // A child sits under East and reads as its own name, with the full path as its accessible name.
    expect(
      within(tree).getByRole('treeitem', {
        name: 'Company / Sales / East / Team 001',
      }).textContent,
    ).toBe('Team 001');
    // 231 options take three pages; the mixed first attempt is discarded and restarted from page one.
    const pages = fake
      .requests('contracts.list', 'options')
      .map((call) => call.query?.page);
    expect(pages.filter((page) => page === '1')).toHaveLength(2);
    expect(pages).toHaveLength(6);
    expect(
      fake
        .requests('contracts.list', 'options')
        .every((call) => call.query?.pageSize === '100'),
    ).toBe(true);
    expect(within(tree).getAllByRole('treeitem')).toHaveLength(231);
  });

  it('searches the loaded tree and keeps the path to each match', async () => {
    const fake = fakeWith({
      'contracts.list': {
        ids: new Set([D.company, D.sales, D.east, D.west, D.support]),
      },
    });
    await renderBusiness(<ContractFilter />, fake);
    await screen.findByRole('tree');
    await userEvent.type(screen.getByRole('searchbox'), 'wes');
    const tree = screen.getByRole('tree');
    expect(
      within(tree)
        .getAllByRole('treeitem')
        .map((item) => item.getAttribute('aria-label')),
    ).toEqual(['Company', 'Company / Sales', 'Company / Sales / West']);
    await userEvent.clear(screen.getByRole('searchbox'));
    await userEvent.type(screen.getByRole('searchbox'), 'nothing');
    expect(screen.getByText('No matching departments')).toBeTruthy();
    // Searching the tree sends no request.
    expect(fake.requests('contracts.list', 'options')).toHaveLength(1);
  });

  it('works with the keyboard: arrows move and fold, Enter selects', async () => {
    const fake = fakeWith({
      'contracts.list': {
        ids: new Set([D.company, D.sales, D.east, D.west, D.support]),
      },
    });
    await renderBusiness(<ContractFilter />, fake);
    const tree = await screen.findByRole('tree');
    const item = (name: string) => within(tree).getByRole('treeitem', { name });
    // Sales starts folded below the first level.
    expect(item('Company / Sales').getAttribute('aria-expanded')).toBe('false');
    item('Company').focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(item('Company / Sales'));
    await userEvent.keyboard('{ArrowRight}');
    expect(item('Company / Sales').getAttribute('aria-expanded')).toBe('true');
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(item('Company / Sales / East'));
    await userEvent.keyboard('{Enter}');
    expect(selection()?.departmentIds).toEqual([D.east]);
    await userEvent.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(item('Company / Sales'));
    await userEvent.keyboard('{ArrowLeft}');
    expect(item('Company / Sales').getAttribute('aria-expanded')).toBe('false');
    await userEvent.keyboard('{End}');
    expect(document.activeElement).toBe(item('Company / Support'));

    // A search hides East: the right arrow goes to the first child still shown.
    await userEvent.type(screen.getByRole('searchbox'), 'West');
    item('Company / Sales').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(item('Company / Sales / West'));
    await userEvent.keyboard('{Enter}');
    expect(selection()?.departmentIds).toEqual([D.west]);
  });

  it('offers a retry while the organization is busy, and none when access is refused', async () => {
    const fake = fakeWith({
      'contracts.list': {
        ids: new Set([D.sales]),
        status: 409,
        reason: 'ORGANIZATION_BUSY',
      },
      'contracts.other': { ids: new Set([D.sales]), status: 403 },
      'contracts.bad': { ids: new Set([D.sales]), status: 400 },
    });
    await renderBusiness(
      <>
        <ContractFilter />
        <DepartmentFilterTree source='contracts.other' label='Other' />
        <DepartmentFilterTree source='contracts.bad' label='Bad' />
      </>,
      fake,
    );
    await screen.findByText('The organization is changing. Try again.');
    await screen.findByText('You do not have access to these departments.');
    await screen.findByText('Departments could not be loaded.');
    // Neither a refusal nor an invalid request can succeed by trying again.
    expect(screen.getAllByRole('button', { name: 'Try again' })).toHaveLength(
      1,
    );
    fake.sources.set('contracts.list', { ids: new Set([D.sales]) });
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await screen.findByRole('treeitem', { name: 'Company / Sales' });
    // Regaining focus does not ask again for what was refused.
    act(() => {
      window.dispatchEvent(new Event('focus'));
    });
    expect(fake.requests('contracts.other', 'options')).toHaveLength(1);
  });

  it('shows an empty state when the source offers nothing', async () => {
    const fake = fakeWith({ 'contracts.list': { ids: new Set() } });
    await renderBusiness(<ContractFilter />, fake);
    await screen.findByText('No departments available');
  });
});

describe('DepartmentSelect', () => {
  it('searches the server once typing pauses and keeps only the current term’s answer', async () => {
    const fake = new FakeDepartmentSources();
    fake.addDepartments(45, D.company, 'Region');
    fake.sources.set('contracts.admin', {
      ids: new Set(
        fake.departments.filter((d) => d.status === 'active').map((d) => d.id),
      ),
    });
    const changes: (string | null)[] = [];
    await renderBusiness(
      <DepartmentSelect
        source='contracts.admin'
        aria-label='Department'
        onChange={(id) => changes.push(id)}
      />,
      fake,
    );
    await userEvent.click(screen.getByRole('combobox', { name: 'Department' }));
    await screen.findByRole('option', { name: 'Company' });
    // 50 departments, 20 per page.
    await userEvent.click(
      screen.getByRole('button', { name: 'Load more (20 of 50)' }),
    );
    await screen.findByRole('button', { name: 'Load more (40 of 50)' });

    fake.hold = (call) => call.query?.q === 'reg';
    await userEvent.type(screen.getByRole('combobox'), 'reg');
    await waitFor(() =>
      expect(
        fake
          .requests('contracts.admin', 'options')
          .some((c) => c.query?.q === 'reg'),
      ).toBe(true),
    );
    fake.hold = undefined;
    await userEvent.type(screen.getByRole('combobox'), 'ion 04');
    await screen.findByRole('option', { name: /Region 040/ });
    fake.release();
    await waitFor(() =>
      expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
        'Company / Region 040',
        'Company / Region 041',
        'Company / Region 042',
        'Company / Region 043',
        'Company / Region 044',
        'Company / Region 045',
      ]),
    );
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(changes).toEqual([uuid(1045)]);
  });

  it('defaults a new contract to the primary assignment and offers no sub-department switch', async () => {
    const fake = fakeWith({
      'contracts.create': {
        ids: new Set([D.sales, D.support]),
        memberships: new Map([
          [D.sales, false],
          [D.support, true],
        ]),
      },
    });
    function Form(): ReactElement {
      const [value, setValue] = useState<string | null>(null);
      return (
        <form>
          <DepartmentSelect
            source='contracts.create'
            aria-label='Department'
            name='departmentId'
            defaultToMain
            value={value}
            onChange={setValue}
          />
          <output aria-label='value'>{value ?? 'none'}</output>
        </form>
      );
    }
    const { container } = await renderBusiness(<Form />, fake);
    await waitFor(() =>
      expect(screen.getByLabelText('value').textContent).toBe(D.support),
    );
    expect(screen.queryByRole('switch')).toBeNull();
    expect(
      container.querySelector<HTMLInputElement>('input[name=departmentId]')
        ?.value,
    ).toBe(D.support);
    await userEvent.click(screen.getByRole('combobox', { name: 'Department' }));
    const primary = await screen.findByRole('option', { name: /Support/ });
    expect(primary.textContent).toContain('Primary');
    // Clearing is respected: the primary is not chosen again.
    await userEvent.keyboard('{Escape}');
    await userEvent.click(
      screen.getByRole('button', { name: 'Clear selection' }),
    );
    expect(screen.getByLabelText('value').textContent).toBe('none');
  });

  it('chooses several departments for a list filter with the sub-department switch', async () => {
    const fake = fakeWith({
      'contracts.list': { ids: new Set([D.sales, D.east, D.support]) },
    });
    function Filter(): ReactElement {
      const filter = useDepartmentFilter();
      return (
        <>
          <DepartmentSelect
            multiple
            source='contracts.list'
            aria-label='Departments'
            value={filter.departmentIds}
            onChange={filter.setDepartmentIds}
            includeDescendants={filter.includeDescendants}
            onIncludeDescendantsChange={filter.setIncludeDescendants}
          />
          <output aria-label='selection'>
            {JSON.stringify(filter.selection ?? null)}
          </output>
        </>
      );
    }
    await renderBusiness(<Filter />, fake);
    await userEvent.click(
      screen.getByRole('combobox', { name: 'Departments' }),
    );
    await userEvent.click(
      await screen.findByRole('option', { name: 'Company / Sales' }),
    );
    await userEvent.click(
      await screen.findByRole('option', { name: /Support/ }),
    );
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('switch'));
    expect(selection()).toEqual({
      departmentIds: [D.sales, D.support],
      includeDescendants: true,
    });
  });

  it('stops naming a chosen department once the permission no longer offers it', async () => {
    const fake = fakeWith({
      'contracts.list': { ids: new Set([D.sales, D.east, D.west]) },
    });
    const reported: (string | undefined)[][] = [];
    function Filter(): ReactElement {
      const [ids, setIds] = useState<string[]>([]);
      return (
        <DepartmentSelect
          multiple
          source='contracts.list'
          aria-label='Departments'
          value={ids}
          onChange={(next, departments) => {
            setIds(next);
            reported.push(departments.map((d) => d?.name));
          }}
        />
      );
    }
    const { switchIdentity } = await renderBusiness(<Filter />, fake);
    await userEvent.click(
      screen.getByRole('combobox', { name: 'Departments' }),
    );
    await userEvent.click(await screen.findByRole('option', { name: /East/ }));
    await userEvent.keyboard('{Escape}');
    expect(screen.getByTitle('Company / Sales / East').textContent).toBe(
      'Company / Sales / East',
    );

    // The same session loses East and West at the same organization revision.
    fake.sources.set('contracts.list', { ids: new Set([D.sales]) });
    act(() => switchIdentity());
    await screen.findByText('Unavailable department');
    expect(screen.queryByTitle('Company / Sales / East')).toBeNull();
    await userEvent.click(
      screen.getByRole('combobox', { name: 'Departments' }),
    );
    await screen.findByRole('option', { name: 'Company / Sales' });
    expect(screen.queryByRole('option', { name: /East/ })).toBeNull();
    await userEvent.click(
      screen.getByRole('option', { name: 'Company / Sales' }),
    );
    // The callback reports no stale department object for East.
    expect(reported.at(-1)).toEqual([undefined, 'Sales']);
  });

  it('refreshes its options once when opened again, keeping the earlier list until then', async () => {
    const fake = fakeWith({
      'contracts.transfer': { ids: new Set([D.east, D.west]) },
    });
    await renderBusiness(
      <>
        <DepartmentSelect source='contracts.transfer' aria-label='Target' />
        <DepartmentSelect source='contracts.transfer' aria-label='Other' />
      </>,
      fake,
    );
    const target = screen.getByRole('combobox', { name: 'Target' });
    await userEvent.click(target);
    await screen.findByRole('option', { name: /West/ });
    await userEvent.keyboard('{Escape}');
    // The rule now allows East only, at the same organization revision.
    fake.sources.set('contracts.transfer', { ids: new Set([D.east]) });
    await userEvent.click(target);
    await waitFor(() =>
      expect(screen.queryByRole('option', { name: /West/ })).toBeNull(),
    );
    screen.getByRole('option', { name: /East/ });
    expect(fake.requests('contracts.transfer', 'options')).toHaveLength(2);
  });

  it('marks a chosen target unavailable once the record or permission no longer offers it, without clearing valid ones', async () => {
    const fake = fakeWith({
      'contracts.transfer': { ids: new Set([D.east, D.west]) },
    });
    const unavailable: string[][] = [];
    function Dialog(): ReactElement {
      const [target, setTarget] = useState<string | null>(null);
      return (
        <>
          <DepartmentSelect
            source='contracts.transfer'
            recordId='c-1'
            aria-label='Target'
            value={target}
            onChange={setTarget}
            onUnavailable={(ids) => {
              unavailable.push(ids);
              setTarget(null);
            }}
          />
          <button type='button' disabled={!target}>
            Transfer
          </button>
        </>
      );
    }
    await renderBusiness(<Dialog />, fake);
    const target = screen.getByRole('combobox', { name: 'Target' });
    await userEvent.click(target);
    await userEvent.click(await screen.findByRole('option', { name: /West/ }));
    expect((target as HTMLInputElement).value).toBe('Company / Sales / West');
    // Searching for something else is no reason to drop a valid choice.
    await userEvent.click(target);
    await userEvent.type(target, 'Eas');
    await screen.findByRole('option', { name: /East/ });
    await userEvent.keyboard('{Escape}');
    expect((target as HTMLInputElement).value).toBe('Company / Sales / West');
    expect(unavailable).toEqual([]);

    // The contract moves to West at the same revision: West is no longer a destination.
    fake.sources.set('contracts.transfer', { ids: new Set([D.east]) });
    await userEvent.click(target);
    await waitFor(() => expect(unavailable).toEqual([[D.west]]));
    await userEvent.keyboard('{Escape}');
    expect((target as HTMLInputElement).value).toBe('');
    expect(
      (screen.getByRole('button', { name: 'Transfer' }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);

    // Chosen again, then refused outright: the old name does not survive the 403.
    fake.sources.set('contracts.transfer', { ids: new Set([D.east]) });
    await userEvent.click(target);
    await userEvent.click(await screen.findByRole('option', { name: /East/ }));
    fake.sources.set('contracts.transfer', { ids: new Set(), status: 403 });
    await userEvent.click(target);
    await screen.findByText('You do not have access to these departments.');
    await waitFor(() => expect(unavailable).toEqual([[D.west], [D.east]]));
  });

  describe('a chosen transfer target', () => {
    /** A transfer form as the Skill shows it: a target the source no longer offers is cleared, or only reported. */
    function TransferForm({
      clear = true,
      reports,
      pageSize = 1,
      label = 'Target',
    }: {
      clear?: boolean;
      reports: string[][];
      pageSize?: number;
      label?: string;
    }): ReactElement {
      const [target, setTarget] = useState<string | null>(null);
      return (
        <>
          <DepartmentSelect
            source='contracts.transfer'
            recordId='c-1'
            aria-label={label}
            pageSize={pageSize}
            value={target}
            onChange={setTarget}
            onUnavailable={(ids) => {
              reports.push(ids);
              if (clear) setTarget(null);
            }}
          />
          <button type='button' disabled={!target}>
            {label === 'Target' ? 'Transfer' : `Transfer to ${label}`}
          </button>
        </>
      );
    }
    const field = (label = 'Target') =>
      screen.getByRole('combobox', { name: label }) as HTMLInputElement;
    const submit = (label = 'Target') =>
      screen.getByRole('button', {
        name: label === 'Target' ? 'Transfer' : `Transfer to ${label}`,
      }) as HTMLButtonElement;
    /** Chooses West from the second page, one option per page, and closes the list. */
    async function chooseWestFromPageTwo(): Promise<void> {
      await userEvent.click(field());
      await screen.findByRole('option', { name: /East/ });
      await userEvent.click(
        screen.getByRole('button', { name: 'Load more (1 of 2)' }),
      );
      await userEvent.click(
        await screen.findByRole('option', { name: /West/ }),
      );
      expect(field().value).toBe('Company / Sales / West');
    }
    /** Opens the list again and waits for its first page. */
    async function reopen(fake: FakeDepartmentSources): Promise<void> {
      const before = fake.requests('contracts.transfer', 'options').length;
      await userEvent.click(field());
      await waitFor(() =>
        expect(
          fake.requests('contracts.transfer', 'options').length,
        ).toBeGreaterThan(before),
      );
    }

    it('keeps a target only on another page, and clears it once the complete list leaves it out, even with its name still granted', async () => {
      const fake = fakeWith({
        'contracts.transfer': { ids: new Set([D.east, D.west]) },
      });
      const reports: string[][] = [];
      await renderBusiness(<TransferForm reports={reports} />, fake);
      await chooseWestFromPageTwo();
      await reopen(fake);
      await screen.findByRole('button', { name: 'Load more (1 of 2)' });
      await userEvent.keyboard('{Escape}');
      expect(field().value).toBe('Company / Sales / West');
      expect(submit().disabled).toBe(false);
      expect(reports).toEqual([]);

      // West is no longer a destination; the source still names it for display.
      fake.sources.set('contracts.transfer', {
        ids: new Set([D.east]),
        labelIds: new Set([D.west]),
      });
      await reopen(fake);
      await waitFor(() => expect(reports).toEqual([[D.west]]));
      await userEvent.keyboard('{Escape}');
      expect(field().value).toBe('');
      expect(submit().disabled).toBe(true);
    });

    it('rules a target out when the list is refused, even if its name can still be read', async () => {
      const fake = fakeWith({
        'contracts.transfer': { ids: new Set([D.east, D.west]) },
      });
      const reports: string[][] = [];
      await renderBusiness(
        <TransferForm clear={false} reports={reports} />,
        fake,
      );
      await chooseWestFromPageTwo();
      fake.sources.set('contracts.transfer', {
        ids: new Set([D.east, D.west]),
        optionsStatus: 403,
      });
      await reopen(fake);
      await screen.findByText('You do not have access to these departments.');
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(reports).toEqual([[D.west]]));
      expect(field().value).toBe('Unavailable department');
      await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
      expect(field().value).toBe('Unavailable department');
    });

    it('does not let a late answer to an earlier lookup bring a ruled-out target back', async () => {
      const fake = fakeWith({
        'contracts.transfer': { ids: new Set([D.east, D.west]) },
      });
      const reports: string[][] = [];
      await renderBusiness(
        <TransferForm clear={false} reports={reports} />,
        fake,
      );
      await chooseWestFromPageTwo();
      await userEvent.keyboard('{Escape}');
      // The lookup of West's name, sent while West was still offered, answers late.
      fake.freeze = (call) =>
        (call.json as { ids?: string[] } | undefined)?.ids?.includes(D.west) ??
        false;
      await reopen(fake);
      await waitFor(() =>
        expect(
          fake.requests('contracts.transfer', 'resolveNames').length,
        ).toBeGreaterThan(0),
      );
      await userEvent.keyboard('{Escape}');
      fake.freeze = undefined;
      fake.sources.set('contracts.transfer', { ids: new Set([D.east]) });
      await reopen(fake);
      await waitFor(() => expect(reports).toEqual([[D.west]]));
      await userEvent.keyboard('{Escape}');
      await act(async () => {
        fake.release();
        await new Promise((resolve) => setTimeout(resolve, 20));
      });
      expect(field().value).toBe('Unavailable department');
      expect(reports).toEqual([[D.west]]);
    });

    it('does not rule out a target chosen from a search while the full list kept from before is refreshed', async () => {
      const fake = fakeWith({
        'contracts.transfer': { ids: new Set([D.east]) },
      });
      const reports: string[][] = [];
      await renderBusiness(
        <TransferForm reports={reports} pageSize={20} />,
        fake,
      );
      // The complete list, East only, stays cached once the user searches instead.
      await userEvent.click(field());
      await screen.findByRole('option', { name: /East/ });
      // West becomes a destination at the same revision and is chosen through a search.
      fake.sources.set('contracts.transfer', {
        ids: new Set([D.east, D.west]),
      });
      await userEvent.keyboard('Wes');
      await waitFor(() =>
        expect(
          fake
            .requests('contracts.transfer', 'options')
            .some((call) => call.query?.q === 'Wes'),
        ).toBe(true),
      );
      await userEvent.click(
        await screen.findByRole('option', { name: /West/ }),
      );
      expect(field().value).toBe('Company / Sales / West');
      await act(() => new Promise((resolve) => setTimeout(resolve, 300)));

      // Opened again, the new full list answers late; the kept one must not rule West out meanwhile.
      fake.hold = (call) =>
        call.path.endsWith('/options') && call.query?.q === undefined;
      await reopen(fake);
      await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
      expect(reports).toEqual([]);
      // The open list hides the rest of the page from the accessibility tree.
      expect((screen.getByText('Transfer') as HTMLButtonElement).disabled).toBe(
        false,
      );
      await act(async () => {
        fake.hold = undefined;
        fake.release();
        await new Promise((resolve) => setTimeout(resolve, 20));
      });
      await screen.findByRole('option', { name: /West/ });
      await userEvent.keyboard('{Escape}');
      expect(field().value).toBe('Company / Sales / West');
      expect(submit().disabled).toBe(false);
      expect(reports).toEqual([]);
    });

    it('rules out a target named for display only on the first page, keeping a valid target on a later page', async () => {
      const fake = fakeWith({});
      const teams = fake.addDepartments(24, D.sales);
      fake.sources.set('contracts.transfer', {
        ids: new Set([D.west, ...teams]),
      });
      const west: string[][] = [];
      const team: string[][] = [];
      await renderBusiness(
        <>
          <TransferForm reports={west} pageSize={20} label='West target' />
          <TransferForm reports={team} pageSize={20} label='Team target' />
        </>,
        fake,
      );
      const westField = field('West target');
      await userEvent.click(westField);
      await userEvent.click(
        await screen.findByRole('option', { name: /West/ }),
      );
      const teamField = field('Team target');
      await userEvent.click(teamField);
      await userEvent.type(teamField, 'Team 022');
      await userEvent.click(
        await screen.findByRole('option', { name: /Team 022/ }),
      );
      expect([westField.value, teamField.value]).toEqual([
        'Company / Sales / West',
        'Company / Sales / Team 022',
      ]);

      // West is no longer a destination; the source still names it for display. 24 targets remain, 20 per page.
      fake.sources.set('contracts.transfer', {
        ids: new Set(teams),
        labelIds: new Set([D.west]),
      });
      for (const label of ['West target', 'Team target']) {
        await userEvent.click(field(label));
        await screen.findByRole('button', { name: 'Load more (20 of 24)' });
        await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
        await userEvent.keyboard('{Escape}');
      }
      await waitFor(() => expect(west).toEqual([[D.west]]));
      expect(westField.value).toBe('');
      expect(submit('West target').disabled).toBe(true);
      expect(team).toEqual([]);
      expect(teamField.value).toBe('Company / Sales / Team 022');
      expect(submit('Team target').disabled).toBe(false);
      // Decided from the first page and the names, without loading the second page.
      expect(
        fake
          .requests('contracts.transfer', 'options')
          .filter((call) => Number(call.query?.page) > 1),
      ).toEqual([]);
    });

    it('takes a name without selectable, as earlier servers send, as no evidence either way', async () => {
      const fake = fakeWith({
        'contracts.transfer': { ids: new Set([D.east, D.west]) },
      });
      const reports: string[][] = [];
      await renderBusiness(<TransferForm reports={reports} />, fake);
      await chooseWestFromPageTwo();
      fake.sources.set('contracts.transfer', {
        ids: new Set([D.east, D.support]),
        labelIds: new Set([D.west]),
        legacyNames: true,
      });
      await reopen(fake);
      await screen.findByRole('button', { name: 'Load more (1 of 2)' });
      await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
      await userEvent.keyboard('{Escape}');
      // The name alone neither keeps nor clears West for good; the write route still checks it.
      expect(field().value).toBe('Company / Sales / West');
      expect(reports).toEqual([]);

      // Clear evidence still applies: the complete list leaves West out.
      fake.sources.set('contracts.transfer', {
        ids: new Set([D.east]),
        labelIds: new Set([D.west]),
        legacyNames: true,
      });
      await reopen(fake);
      await waitFor(() => expect(reports).toEqual([[D.west]]));
      await userEvent.keyboard('{Escape}');
      expect(field().value).toBe('');
      expect(submit().disabled).toBe(true);
    });

    it('keeps a target whose lookup failed for now, and names it once a lookup succeeds', async () => {
      const fake = fakeWith({
        'contracts.transfer': { ids: new Set([D.east, D.west]) },
      });
      const reports: string[][] = [];
      await renderBusiness(<TransferForm reports={reports} />, fake);
      await chooseWestFromPageTwo();
      await userEvent.keyboard('{Escape}');
      fake.sources.set('contracts.transfer', {
        ids: new Set([D.east, D.west]),
        namesStatus: 500,
      });
      await reopen(fake);
      await waitFor(() =>
        expect(
          fake.requests('contracts.transfer', 'resolveNames').length,
        ).toBeGreaterThan(0),
      );
      await userEvent.keyboard('{Escape}');
      await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
      expect(field().value).toBe('…');
      expect(submit().disabled).toBe(false);
      fake.sources.set('contracts.transfer', {
        ids: new Set([D.east, D.west]),
      });
      await reopen(fake);
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(field().value).toBe('Company / Sales / West'));
      expect(reports).toEqual([]);
    });
  });

  it('tells two departments with the same name apart by their full paths, on any page and in saved values', async () => {
    const fake = new FakeDepartmentSources();
    // Two Sales teams under regions the source does not offer, with IDs ending alike.
    const east = '00000000-0000-4000-8000-00000000a003';
    const south = '00000000-0000-4000-8000-00000001a003';
    const [eastCenter, southCenter] = fake.addDepartments(
      2,
      D.company,
      'Center',
    );
    fake.departments.push(
      { id: east, name: 'Sales', parentId: eastCenter!, status: 'active' },
      { id: south, name: 'Sales', parentId: southCenter!, status: 'active' },
    );
    fake.sources.set('contracts.transfer', { ids: new Set([east, south]) });
    const eastPath = 'Company / Center 001 / Sales';
    const southPath = 'Company / Center 002 / Sales';
    const changes: string[][] = [];
    function Form({ saved }: { saved: string[] }): ReactElement {
      const [single, setSingle] = useState<string | null>(saved[1] ?? null);
      const [several, setSeveral] = useState<string[]>(saved);
      return (
        <>
          <DepartmentSelect
            source='contracts.transfer'
            aria-label='Target'
            pageSize={1}
            value={single}
            onChange={setSingle}
          />
          <DepartmentSelect
            multiple
            source='contracts.transfer'
            aria-label='Targets'
            pageSize={1}
            value={several}
            onChange={(ids) => {
              changes.push(ids);
              setSeveral(ids);
            }}
          />
        </>
      );
    }
    // Saved values are named before any list loads, whatever the other one's page.
    const { unmount } = await renderBusiness(
      <Form saved={[east, south]} />,
      fake,
    );
    const target = () =>
      screen.getByRole('combobox', { name: 'Target' }) as HTMLInputElement;
    await waitFor(() => expect(target().value).toBe(southPath));
    expect(screen.getByTitle(eastPath).textContent).toBe(eastPath);
    expect(screen.getByTitle(southPath).textContent).toBe(southPath);
    expect(fake.requests('contracts.transfer', 'options')).toHaveLength(0);

    // Removing one of two leaves the other with its full path.
    await userEvent.click(
      within(screen.getByTitle(eastPath)).getByRole('button'),
    );
    expect(changes.at(-1)).toEqual([south]);
    expect(screen.queryByTitle(eastPath)).toBeNull();
    expect(screen.getByTitle(southPath).textContent).toBe(southPath);
    unmount();

    // One option per page, from the keyboard alone: the list offers only the two teams, never their regions.
    await renderBusiness(<Form saved={[]} />, fake);
    await userEvent.tab();
    expect(document.activeElement).toBe(target());
    await userEvent.keyboard('{ArrowDown}');
    await screen.findByRole('option', { name: eastPath });
    await userEvent.keyboard('{ArrowDown}');
    // ArrowDown on the last loaded option loads the next page; the focus stays in the field.
    await screen.findByRole('option', { name: southPath });
    expect(document.activeElement).toBe(target());
    expect(fake.requests('contracts.transfer', 'options')).toHaveLength(2);
    expect(screen.getAllByRole('option')).toHaveLength(2);
    expect(screen.queryByRole('option', { name: /Center 00\d$/ })).toBeNull();
    // The next ArrowDown moves on to the second Sales, and Enter chooses it.
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(target().value).toBe(southPath);
    // Opened again and closed, the value keeps its path.
    await userEvent.keyboard('{ArrowDown}');
    await screen.findByRole('option', { name: eastPath });
    await userEvent.keyboard('{Escape}');
    expect(target().value).toBe(southPath);

    // Replacing the chosen value with a search: what is typed stays in the field and is what the server is asked,
    // through the search delay and its answer, and the other Sales can then be chosen.
    await userEvent.keyboard('{Control>}a{/Control}');
    expect(target().selectionStart).toBe(0);
    expect(target().selectionEnd).toBe(southPath.length);
    // A virtual clock times the typing: 50 ms between keys, as a quick typist's, however slow the machine is. A search
    // delay shorter than that pause asks for a prefix; once the keys stop, the pending search runs.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      for (const [index, key] of [...'Sales'].entries()) {
        act(() => {
          fireEvent.input(target(), {
            target: { value: 'Sales'.slice(0, index + 1) },
            inputType: 'insertText',
            data: key,
          });
        });
        expect(target().value).toBe('Sales'.slice(0, index + 1));
        act(() => {
          vi.advanceTimersByTime(50);
        });
      }
      act(() => {
        vi.runOnlyPendingTimers();
      });
    } finally {
      vi.useRealTimers();
    }
    await waitFor(() =>
      expect(
        fake
          .requests('contracts.transfer', 'options')
          .some((c) => c.query?.q === 'Sales'),
      ).toBe(true),
    );
    await screen.findByRole('option', { name: eastPath });
    expect(target().value).toBe('Sales');
    expect(
      fake
        .requests('contracts.transfer', 'options')
        .map((c) => c.query?.q)
        .filter((q) => q !== undefined && q !== ''),
    ).toEqual(['Sales']);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(target().value).toBe(eastPath);
  });

  it('names a saved value the list has not loaded, and marks one the user cannot see', async () => {
    const fake = fakeWith({
      'contracts.transfer': { ids: new Set([D.support]) },
    });
    await renderBusiness(
      <>
        <DepartmentSelect
          source='contracts.transfer'
          recordId='c-1'
          aria-label='Target'
          value={D.support}
        />
        <DepartmentSelect
          multiple
          source='contracts.transfer'
          recordId='c-1'
          aria-label='Others'
          value={[D.east]}
        />
      </>,
      fake,
    );
    await waitFor(() =>
      expect(
        (screen.getByRole('combobox', { name: 'Target' }) as HTMLInputElement)
          .value,
      ).toBe('Company / Support'),
    );
    await screen.findByText('Unavailable department');
    const names = fake.requests('contracts.transfer', 'resolveNames');
    expect(names).toHaveLength(1);
    expect(names[0]!.json).toEqual({
      ids: [D.support, D.east],
      recordId: 'c-1',
    });
    // Options are not loaded until the list opens.
    expect(fake.requests('contracts.transfer', 'options')).toHaveLength(0);
  });
});

describe('DepartmentLabel and useDepartmentNames', () => {
  it('requests the labels of a page once, deduplicated, and degrades missing and hidden departments alike', async () => {
    const fake = fakeWith({
      'contracts.listLabels': {
        ids: new Set(),
        labelIds: new Set([D.sales, D.east, D.legacy]),
      },
    });
    const rows = [
      D.east,
      D.sales,
      D.east,
      D.legacy,
      D.support,
      uuid(999),
      'not-a-uuid',
      null,
    ];
    await renderBusiness(
      <ul>
        {rows.map((id, index) => (
          <li key={index} data-testid={`row-${index}`}>
            <DepartmentLabel
              source='contracts.listLabels'
              id={id}
              format={index === 0 ? undefined : index === 1 ? 'parent' : 'name'}
            />
          </li>
        ))}
      </ul>,
      fake,
    );
    await waitFor(() =>
      expect(screen.getByTestId('row-0').textContent).toBe(
        'Company / Sales / East',
      ),
    );
    // The full path is the default; the parent format is the last two names.
    expect(screen.getByTestId('row-1').textContent).toBe('Company / Sales');
    expect(screen.getByTestId('row-2').textContent).toBe('East');
    expect(screen.getByTestId('row-3').textContent).toBe('LegacyRevoked');
    for (const index of [4, 5, 6, 7])
      expect(screen.getByTestId(`row-${index}`).textContent).toBe('—');
    const calls = fake.requests('contracts.listLabels', 'resolveNames');
    expect(calls).toHaveLength(1);
    expect(calls[0]!.json).toEqual({
      ids: [D.east, D.sales, D.legacy, D.support, uuid(999)],
    });
  });

  it('splits more than 500 IDs into batches', async () => {
    const fake = new FakeDepartmentSources();
    const ids = fake.addDepartments(620, D.company);
    fake.sources.set('contracts.listLabels', {
      ids: new Set(),
      labelIds: new Set(ids),
    });
    function Names(): ReactElement {
      const names = useDepartmentNames('contracts.listLabels', ids);
      return (
        <output aria-label='status'>{`${names.status} ${names.labels.size}`}</output>
      );
    }
    await renderBusiness(<Names />, fake);
    await waitFor(() =>
      expect(screen.getByLabelText('status').textContent).toBe('success 620'),
    );
    expect(
      fake
        .requests('contracts.listLabels', 'resolveNames')
        .map((c) => (c.json as { ids: string[] }).ids.length),
    ).toEqual([500, 120]);
  });

  it('drops the previous user’s names and options when the identity or permissions change', async () => {
    const fake = fakeWith({
      'contracts.create': {
        ids: new Set([D.sales]),
        memberships: new Map([[D.sales, true]]),
      },
      'contracts.listLabels': { ids: new Set(), labelIds: new Set([D.sales]) },
    });
    function Mine(): ReactElement {
      const mine = useMyDepartments('contracts.create');
      const names = useDepartmentNames('contracts.listLabels', [D.sales]);
      return (
        <output aria-label='state'>
          {`${mine.main?.name ?? mine.status} | ${names.get(D.sales)?.name ?? String(names.get(D.sales))}`}
        </output>
      );
    }
    const { switchIdentity } = await renderBusiness(<Mine />, fake);
    await waitFor(() =>
      expect(screen.getByLabelText('state').textContent).toBe('Sales | Sales'),
    );
    // The next user has no assignment and may not see Sales, at the same organization revision.
    fake.sources.set('contracts.create', {
      ids: new Set(),
      memberships: new Map(),
    });
    fake.sources.set('contracts.listLabels', {
      ids: new Set(),
      labelIds: new Set(),
    });
    fake.hold = () => true;
    act(() => switchIdentity());
    // Nothing from the previous user is shown while the new answers load.
    expect(screen.getByLabelText('state').textContent).toBe(
      'loading | undefined',
    );
    fake.hold = undefined;
    fake.release();
    await waitFor(() =>
      expect(screen.getByLabelText('state').textContent).toBe('success | null'),
    );
  });

  it('never shows labels from two revisions, whatever order the batches answer in', async () => {
    const fake = fakeWith({
      'contracts.listLabels': {
        ids: new Set(),
        labelIds: new Set([D.sales, D.east, D.west, D.support]),
      },
    });
    function Rows(): ReactElement {
      const [ids, setIds] = useState<string[]>([D.east]);
      return (
        <>
          {ids.map((id) => (
            <p key={id} data-testid={id}>
              <DepartmentLabel
                source='contracts.listLabels'
                id={id}
                format='name'
              />
            </p>
          ))}
          <button type='button' onClick={() => setIds((v) => [...v, D.west])}>
            Add West
          </button>
          <button
            type='button'
            onClick={() => setIds((v) => [...v, D.support])}
          >
            Add Support
          </button>
          <button type='button' onClick={() => setIds((v) => [...v, D.sales])}>
            Add Sales
          </button>
        </>
      );
    }
    await renderBusiness(<Rows />, fake);
    await waitFor(() =>
      expect(screen.getByTestId(D.east).textContent).toBe('East'),
    );

    // East is renamed; a row added afterwards is answered at the new revision.
    fake.departments.find((d) => d.id === D.east)!.name = 'East Coast';
    fake.revision = 'r2';
    await userEvent.click(screen.getByRole('button', { name: 'Add West' }));
    await waitFor(() =>
      expect(screen.getByTestId(D.east).textContent).toBe('East Coast'),
    );
    expect(screen.getByTestId(D.west).textContent).toBe('West');

    // Support is answered at r2 but delivered late, after Support is renamed and a later batch reports r3.
    fake.freeze = (call) =>
      (call.json as { ids?: string[] } | undefined)?.ids?.includes(D.support) ??
      false;
    await userEvent.click(screen.getByRole('button', { name: 'Add Support' }));
    await waitFor(() =>
      expect(
        fake.requests('contracts.listLabels', 'resolveNames').at(-1)?.json,
      ).toEqual({ ids: [D.support] }),
    );
    fake.freeze = undefined;
    fake.departments.find((d) => d.id === D.support)!.name = 'Support Desk';
    fake.revision = 'r3';
    await userEvent.click(screen.getByRole('button', { name: 'Add Sales' }));
    await waitFor(() =>
      expect(screen.getByTestId(D.support).textContent).toBe('Support Desk'),
    );
    // The stale r2 answer arrives last and changes nothing.
    await act(async () => {
      fake.release();
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(
      [D.east, D.west, D.support, D.sales].map(
        (id) => screen.getByTestId(id).textContent,
      ),
    ).toEqual(['East Coast', 'West', 'Support Desk', 'Sales']);
  });

  it('makes every label unavailable once a name request is refused, and stops asking', async () => {
    const fake = fakeWith({
      'contracts.listLabels': {
        ids: new Set(),
        labelIds: new Set([D.east, D.west]),
      },
    });
    function Rows(): ReactElement {
      const [ids, setIds] = useState<string[]>([D.east]);
      return (
        <>
          {ids.map((id) => (
            <p key={id} data-testid={id}>
              <DepartmentLabel
                source='contracts.listLabels'
                id={id}
                format='name'
              />
            </p>
          ))}
          <button type='button' onClick={() => setIds((v) => [...v, D.west])}>
            Add West
          </button>
        </>
      );
    }
    await renderBusiness(<Rows />, fake);
    await waitFor(() =>
      expect(screen.getByTestId(D.east).textContent).toBe('East'),
    );
    fake.sources.set('contracts.listLabels', { ids: new Set(), status: 403 });
    await userEvent.click(screen.getByRole('button', { name: 'Add West' }));
    await waitFor(() =>
      expect(screen.getByTestId(D.west).textContent).toBe('—'),
    );
    expect(screen.getByTestId(D.east).textContent).toBe('—');
    const asked = fake.requests('contracts.listLabels', 'resolveNames').length;
    act(() => {
      window.dispatchEvent(new Event('focus'));
    });
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    expect(fake.requests('contracts.listLabels', 'resolveNames')).toHaveLength(
      asked,
    );
  });

  it('keeps a refused name lookup refused when the same source reports a new revision, until permissions change', async () => {
    const fake = fakeWith({
      'contracts.list': { ids: new Set([D.sales, D.east]), namesStatus: 403 },
    });
    const { switchIdentity } = await renderBusiness(
      <>
        <p data-testid='label'>
          <DepartmentLabel source='contracts.list' id={D.east} format='name' />
        </p>
        <DepartmentSelect source='contracts.list' aria-label='Department' />
      </>,
      fake,
    );
    await waitFor(() =>
      expect(screen.getByTestId('label').textContent).toBe('—'),
    );
    expect(fake.requests('contracts.list', 'resolveNames')).toHaveLength(1);
    // The options of the same source answer, then answer again at a new organization revision.
    await userEvent.click(screen.getByRole('combobox', { name: 'Department' }));
    await screen.findByRole('option', { name: /East/ });
    await userEvent.keyboard('{Escape}');
    fake.revision = 'r2';
    await userEvent.click(screen.getByRole('combobox', { name: 'Department' }));
    await waitFor(() =>
      expect(fake.requests('contracts.list', 'options')).toHaveLength(2),
    );
    await screen.findByRole('option', { name: /East/ });
    act(() => {
      window.dispatchEvent(new Event('focus'));
    });
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(fake.requests('contracts.list', 'resolveNames')).toHaveLength(1);
    expect(screen.getByTestId('label').textContent).toBe('—');
    await userEvent.keyboard('{Escape}');

    // A real permission change lifts the refusal.
    fake.sources.set('contracts.list', { ids: new Set([D.sales, D.east]) });
    act(() => switchIdentity());
    await waitFor(() =>
      expect(screen.getByTestId('label').textContent).toBe('East'),
    );
  });

  it('discards labels and lists of a scope when the organization revision changes', async () => {
    const fake = fakeWith({
      'contracts.list': { ids: new Set([D.sales, D.east]) },
    });
    function Screen(): ReactElement {
      const [open, setOpen] = useState(false);
      const names = useDepartmentNames('contracts.list', [D.east]);
      return (
        <>
          <output aria-label='east'>
            {names.get(D.east)?.path.join('/') ?? '…'}
          </output>
          <button type='button' onClick={() => setOpen(true)}>
            Filter
          </button>
          {open ? <DepartmentFilterTree source='contracts.list' /> : null}
        </>
      );
    }
    await renderBusiness(<Screen />, fake);
    await waitFor(() =>
      expect(screen.getByLabelText('east').textContent).toBe(
        'Company/Sales/East',
      ),
    );
    // East moves to the top; the filter opened afterwards sees a new revision.
    fake.departments.find((d) => d.id === D.east)!.parentId = null;
    fake.revision = 'r2';
    await userEvent.click(screen.getByRole('button', { name: 'Filter' }));
    await screen.findByRole('treeitem', { name: 'East' });
    await waitFor(() =>
      expect(screen.getByLabelText('east').textContent).toBe('East'),
    );
    expect(fake.requests('contracts.list', 'resolveNames')).toHaveLength(2);
  });
});

describe('DepartmentStore', () => {
  it('keeps a refused name lookup refused after its unwatched cache entry is dropped, until a reload', async () => {
    const request = vi.fn(() =>
      Promise.reject(
        new ApiClientError('denied', {
          status: 403,
          method: 'POST',
          url: 'resolveNames',
        }),
      ),
    );
    const store = new DepartmentStore({ request } as unknown as ApiClient);
    const tick = () => new Promise((resolve) => setTimeout(resolve, 10));
    let names = store.names('contracts.list', undefined);
    const stop = names.subscribe([D.east], () => {});
    await tick();
    expect(request).toHaveBeenCalledTimes(1);
    expect(names.get(D.east)?.error?.kind).toBe('forbidden');
    stop();
    // What happens once nobody has watched the entry for KEEP_UNWATCHED_MS.
    store.drop(names);
    names = store.names('contracts.list', undefined);
    names.subscribe([D.east], () => {});
    await tick();
    expect(request).toHaveBeenCalledTimes(1);
    expect(names.get(D.east)?.error?.kind).toBe('forbidden');
    // An explicit reload asks again.
    store.reload('contracts.list', undefined);
    await tick();
    expect(request).toHaveBeenCalledTimes(2);
    store.dispose();
  });
});
