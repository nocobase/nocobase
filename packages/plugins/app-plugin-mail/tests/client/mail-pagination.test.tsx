import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MailPagination } from '../../client/components/mail-pagination.js';
import { MailTablePagination } from '../../client/components/mail-table-pagination.js';

const defaults = {
  page: 1,
  pageSize: 20,
  hasNext: true,
  onPageChange: vi.fn(),
  onPageSizeChange: vi.fn(),
};

describe('shared mail pagination', () => {
  it('moves to the first, previous, next and last page, and disables every control while loading', () => {
    const onPageChange = vi.fn();
    const props = { ...defaults, page: 4, total: 200, onPageChange };
    const view = render(<MailPagination {...props} />);
    for (const [name, page] of [
      ['First page', 1],
      ['Previous page', 3],
      ['Next page', 5],
      ['Last page', 10],
    ] as const) {
      fireEvent.click(screen.getByRole('button', { name }));
      expect(onPageChange).toHaveBeenLastCalledWith(page);
    }
    view.rerender(<MailPagination {...props} disabled />);
    for (const button of screen.getAllByRole('button'))
      expect(button).toBeDisabled();
    expect(screen.getByRole('combobox')).toBeDisabled();
  });

  it('offers only the previous and next page when a list is paged by token', () => {
    const onPageChange = vi.fn();
    render(
      <MailPagination
        {...defaults}
        page={2}
        total={200}
        maxPage={3}
        onPageChange={onPageChange}
      />,
    );
    expect(screen.queryByRole('button', { name: 'First page' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Last page' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPageChange).toHaveBeenLastCalledWith(3);
    fireEvent.click(screen.getByRole('button', { name: 'Previous page' }));
    expect(onPageChange).toHaveBeenLastCalledWith(1);
  });

  it('renders nothing when there is nothing to page through', () => {
    const { container, rerender } = render(
      <MailPagination {...defaults} hasNext={false} total={0} />,
    );
    expect(container).toBeEmptyDOMElement();
    rerender(<MailPagination {...defaults} hasNext={false} total={12} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<MailPagination {...defaults} hasNext={false} maxPage={1} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('keeps only rows per page on a single page that a smaller page size would split', () => {
    const onPageSizeChange = vi.fn();
    const { rerender } = render(
      <MailPagination
        {...defaults}
        hasNext={false}
        pageSize={50}
        total={30}
        onPageSizeChange={onPageSizeChange}
      />,
    );
    expect(
      screen.getByRole('combobox', { name: 'Rows per page' }),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();

    rerender(
      <MailTablePagination
        page={1}
        pageSize={50}
        total={30}
        onPageChange={vi.fn()}
        onPageSizeChange={onPageSizeChange}
      />,
    );
    expect(
      screen.getByRole('combobox', { name: 'Rows per page' }),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Last page' })).toBeNull();
    rerender(
      <MailTablePagination
        page={1}
        pageSize={50}
        total={8}
        onPageChange={vi.fn()}
        onPageSizeChange={onPageSizeChange}
      />,
    );
    expect(screen.queryByRole('navigation')).toBeNull();
  });
});
