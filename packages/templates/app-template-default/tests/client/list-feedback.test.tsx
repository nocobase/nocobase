import { useState } from 'react';
import { renderWithApp } from '@nocobase/app-testing/client';
import type { ColumnDef } from '@tanstack/react-table';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  ListFeedback,
  ListFeedbackActions,
} from '../../client/components/list-feedback.js';
import { DataTable } from '../../client/components/data-table/index.js';
import enUS from '../../client/locales/en-US.js';
import zhCN from '../../client/locales/zh-CN.js';

const namespace = '@nocobase/list-feedback-test';
const namespaces = {
  [namespace]: {
    'en-US': async () => ({ default: enUS }),
    'zh-CN': async () => ({ default: zhCN }),
  },
};
const options = { namespace, namespaces };

function RetainedEditor() {
  const [value, setValue] = useState(0);
  return <button onClick={() => setValue(value + 1)}>Edited {value}</button>;
}

describe('shared table and card feedback', () => {
  it('keeps mounted business content and local edits through a refresh failure and recovery', async () => {
    const view = await renderWithApp(
      <ListFeedback state='ready'>
        <RetainedEditor />
      </ListFeedback>,
      options,
    );
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Edited 0' }));
    view.rerender(
      <ListFeedback state='refresh-failed'>
        <RetainedEditor />
      </ListFeedback>,
    );
    expect(screen.getByRole('button', { name: 'Edited 1' })).toBeVisible();
    expect(screen.getByRole('alert').textContent).toBe(
      enUS.listFeedback.refreshFailed,
    );
    view.rerender(
      <ListFeedback state='ready'>
        <RetainedEditor />
      </ListFeedback>,
    );
    expect(screen.getByRole('button', { name: 'Edited 1' })).toBeVisible();
  });

  it('clears local column filters through the table toolbar and resets its input', async () => {
    const user = userEvent.setup();
    await renderWithApp(
      <DataTable
        data={[{ id: 'Camera' }]}
        columns={[{ accessorKey: 'id', header: 'ID' }]}
        listState='ready'
        rowCount={1}
        toolbar={(table) => (
          <input
            aria-label='Camera filter'
            value={String(table.getColumn('id')?.getFilterValue() ?? '')}
            onChange={(event) =>
              table.getColumn('id')?.setFilterValue(event.target.value)
            }
          />
        )}
      />,
      options,
    );
    await user.type(screen.getByLabelText('Camera filter'), 'missing');
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('No matching results');
    expect(within(status).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByLabelText('Camera filter')).toHaveValue('');
    expect(screen.getByRole('cell', { name: 'Camera' })).toBeVisible();
  });

  it('keeps loading and denied states distinct and hides cached rows on denial', async () => {
    const view = await renderWithApp(
      <DataTable
        data={[]}
        columns={[{ accessorKey: 'id', header: 'ID' }]}
        loading
        emptyMessage='Business empty'
        emptyAction={<button>Create record</button>}
      />,
      options,
    );
    expect((await screen.findByRole('status')).textContent).toBe(
      enUS.listFeedback.loading,
    );
    expect(screen.getByRole('columnheader', { name: 'ID' })).toBeVisible();
    expect(screen.queryByText('Business empty')).not.toBeInTheDocument();
    expect(screen.queryByText('Create record')).not.toBeInTheDocument();
    view.rerender(
      <DataTable
        data={[{ id: 'Private row' }]}
        columns={[{ accessorKey: 'id', header: 'ID' }]}
        listState='forbidden'
        emptyMessage='Business empty'
      />,
    );
    expect(screen.getByRole('alert').textContent).toBe(
      enUS.listFeedback.forbidden,
    );
    expect(screen.getByRole('columnheader', { name: 'ID' })).toBeVisible();
    expect(screen.queryByText('Private row')).not.toBeInTheDocument();
  });

  it('keeps the table for loading, denied and stale states and replaces it when there is nothing to list', async () => {
    const user = userEvent.setup();
    const columns: ColumnDef<{ id: string }>[] = [
      { accessorKey: 'id', header: 'ID' },
    ];
    const toolbar = () => <button type='button'>Search tools</button>;
    const view = await renderWithApp(
      <DataTable
        columns={columns}
        data={[]}
        listState='loading'
        toolbar={toolbar}
        onClearFilters={() => undefined}
        onRetry={() => undefined}
      />,
      options,
    );
    const states = [
      ['loading', 'status', true, []],
      ['empty', 'status', false, []],
      ['no-results', 'status', false, ['Clear filters']],
      ['forbidden', 'alert', true, []],
      ['unauthenticated', 'alert', true, ['Sign in']],
      ['failed', 'alert', false, ['Retry']],
    ] as const;
    for (const [state, role, framed, actions] of states) {
      view.rerender(
        <DataTable
          columns={columns}
          data={[]}
          listState={state}
          toolbar={toolbar}
          search={<input aria-label='Search' />}
          filters={<input aria-label='Status' />}
          summary='0 records'
          onClearFilters={() => undefined}
          onRetry={() => undefined}
        />,
      );
      const message = await screen.findByRole(role);
      expect(message.closest('td') !== null).toBe(framed);
      expect(screen.queryAllByRole('columnheader')).toHaveLength(
        framed ? 1 : 0,
      );
      // One recovery action, never repeated between the toolbar and the message.
      expect(
        screen.getAllByRole('button').map((button) => button.textContent),
      ).toEqual(['Search tools', ...actions]);
      // Only a truly empty list has nothing to search; a failed or filtered one keeps its conditions.
      for (const name of ['Search', 'Status'])
        expect(screen.queryAllByLabelText(name)).toHaveLength(
          state === 'empty' ? 0 : 1,
        );
      expect(screen.queryAllByText('0 records')).toHaveLength(framed ? 1 : 0);
      expect(screen.queryByText(/Page \d/)).not.toBeInTheDocument();
    }

    view.rerender(
      <DataTable
        columns={columns}
        data={[{ id: 'Previous result' }]}
        listState='refresh-failed'
        toolbar={toolbar}
        onRetry={() => undefined}
      />,
    );
    expect(screen.getByRole('alert').closest('td')).not.toBeNull();
    expect(screen.getByText('Previous result')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Search tools' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
  });

  it.each([undefined, 'empty', 'ready'] as const)(
    'never calls a filtered list without rows empty (listState %s)',
    async (listState) => {
      await renderWithApp(
        <DataTable
          columns={[{ accessorKey: 'id', header: 'ID' }]}
          data={[]}
          listState={listState}
          filtered
          search={<input aria-label='Search' />}
          emptyMessage='Create the first record'
          onClearFilters={() => undefined}
        />,
        options,
      );
      expect(screen.getByRole('status')).toHaveTextContent(
        'No matching results',
      );
      expect(screen.queryByText('Create the first record')).toBeNull();
      expect(screen.getByLabelText('Search')).toBeVisible();
    },
  );

  it('renders each denied state as one icon and one short line without inline actions', async () => {
    const view = await renderWithApp(
      <ListFeedback state='forbidden' />,
      options,
    );
    for (const state of ['forbidden', 'unauthenticated'] as const) {
      view.rerender(<ListFeedback state={state} />);
      const status = screen.getByRole('alert');
      expect(status.textContent).toBe(enUS.listFeedback[state]);
      expect(status.querySelector('svg')).toHaveAttribute(
        'aria-hidden',
        'true',
      );
      expect(within(status).queryByRole('button')).not.toBeInTheDocument();
    }
  });

  it('preserves custom empty content and its intentional business action', async () => {
    await renderWithApp(
      <div data-testid='host' className='space-y-6'>
        <ListFeedback
          state='empty'
          empty='Business empty'
          emptyAction={<button>Create record</button>}
        />
      </div>,
      options,
    );
    // One element, so the host's sibling spacing cannot open a gap between the status line and its content.
    expect(screen.getByTestId('host').childElementCount).toBe(1);
    expect(screen.getByText('No data yet')).toBeVisible();
    expect(screen.getByText('Business empty')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Create record' })).toBeVisible();
  });

  it('clears filtered results from the host toolbar with keyboard access', async () => {
    const clear = vi.fn();
    await renderWithApp(
      <>
        <div>
          <ListFeedbackActions state='no-results' onClear={clear} />
        </div>
        <ListFeedback state='no-results' />
      </>,
      { ...options, locale: 'zh-CN' },
    );
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent('未找到匹配项');
    expect(within(status).queryByRole('button')).not.toBeInTheDocument();
    const button = screen.getByRole('button', {
      name: zhCN.listFeedback.clear,
    });
    button.focus();
    await userEvent.setup().keyboard('{Enter}');
    expect(clear).toHaveBeenCalledOnce();
  });

  it('keeps one stale-data line while showing old content and places retry outside it', async () => {
    const retry = vi.fn();
    await renderWithApp(
      <>
        <div>
          <ListFeedbackActions state='refresh-failed' onRetry={retry} />
        </div>
        <ListFeedback state='refresh-failed'>
          <p>Retained equipment record</p>
        </ListFeedback>
      </>,
      options,
    );
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe(enUS.listFeedback.refreshFailed);
    expect(within(alert).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('Retained equipment record')).toBeVisible();
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Retry' }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it('keeps retry busy feedback in the toolbar', async () => {
    await renderWithApp(
      <>
        <div>
          <ListFeedbackActions state='failed' onRetry={vi.fn()} busy />
        </div>
        <ListFeedback state='failed' />
      </>,
      options,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Unable to load data');
    expect(screen.getByRole('button')).toBeDisabled();
    expect(
      await screen.findByRole('button', { name: enUS.listFeedback.retrying }),
    ).toBeDisabled();
  });

  it('uses the existing login route outside the session status', async () => {
    await renderWithApp(
      <>
        <div>
          <ListFeedbackActions state='unauthenticated' />
        </div>
        <ListFeedback state='unauthenticated'>
          <p>Private record</p>
        </ListFeedback>
      </>,
      options,
    );
    expect(screen.getByRole('alert').textContent).toBe(
      enUS.listFeedback.unauthenticated,
    );
    expect(screen.queryByText('Private record')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: enUS.listFeedback.signIn }),
    ).toHaveAttribute('href', '/login');
  });
});
