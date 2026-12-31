import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { RequiredMark } from '../src/index.js';

it('draws one hidden asterisk with the shared size, weight and color', () => {
  const { container } = render(<RequiredMark className='ms-1' />);
  const mark = container.firstElementChild;
  expect(mark).toHaveTextContent(/^\*$/u);
  expect(mark).toHaveAttribute('aria-hidden', 'true');
  expect(mark).toHaveClass(
    'text-xs',
    'font-normal',
    'text-destructive',
    'ms-1',
  );
});
