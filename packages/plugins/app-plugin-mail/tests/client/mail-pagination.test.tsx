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
  it('disables every control during loading and does not reload the active page', () => {
    const onPageChange = vi.fn();
    const view = render(
      <MailPagination {...defaults} onPageChange={onPageChange} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Page 1' }));
    expect(onPageChange).not.toHaveBeenCalled();
    view.rerender(<MailPagination {...defaults} disabled />);
    for (const button of screen.getAllByRole('button'))
      expect(button).toBeDisabled();
    expect(screen.getByRole('spinbutton')).toBeDisabled();
    expect(screen.getByRole('combobox')).toBeDisabled();
  });

  it('validates page entry, submits with Enter, and syncs the input after navigation', () => {
    const onPageChange = vi.fn();
    const view = render(
      <MailPagination {...defaults} total={200} onPageChange={onPageChange} />,
    );
    const input = screen.getByRole('spinbutton');
    for (const value of ['', '0', '-1', '1.5', '11', '9007199254740992']) {
      fireEvent.change(input, { target: { value } });
      expect(
        screen.getByRole('button', { name: 'Go', exact: true }),
      ).toBeDisabled();
    }
    fireEvent.change(input, { target: { value: '8' } });
    fireEvent.submit(input.closest('form')!);
    expect(onPageChange).toHaveBeenCalledWith(8);
    view.rerender(
      <MailPagination
        {...defaults}
        page={8}
        total={200}
        onPageChange={onPageChange}
      />,
    );
    expect(input).toHaveValue(8);
    expect(screen.getByRole('button', { name: 'Page 8' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Page 10' }));
    expect(onPageChange).toHaveBeenLastCalledWith(10);
  });

  it('offers only the previous and next page, without page entry, when a list is paged by token', () => {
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
    expect(screen.queryByRole('button', { name: /^Page \d+$/ })).toBeNull();
    expect(screen.queryByRole('spinbutton')).toBeNull();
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
    expect(screen.queryByRole('spinbutton')).toBeNull();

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
