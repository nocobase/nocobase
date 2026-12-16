import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { StatusBadge } from '#components/status-badge';

// client/styles.css draws every badge at one compact size, whatever its `data-size`; jsdom does not apply it, so this
// checks that `size='sm'` still reaches the badge and that a tone draws no outline.
describe('StatusBadge', () => {
  it('keeps size and draws a tone without an outline', () => {
    render(
      <>
        <StatusBadge tone='success'>Done</StatusBadge>
        <StatusBadge tone='warning' size='sm'>
          Waiting
        </StatusBadge>
      </>,
    );
    expect(screen.getByText('Done')).not.toHaveAttribute('data-size');
    expect(screen.getByText('Waiting')).toHaveAttribute('data-size', 'sm');
    expect(screen.getByText('Waiting')).toHaveAttribute('data-slot', 'badge');
    for (const text of ['Done', 'Waiting'])
      expect(screen.getByText(text).className).not.toMatch(
        /(^|\s)border-(?!transparent)/,
      );
  });
});
