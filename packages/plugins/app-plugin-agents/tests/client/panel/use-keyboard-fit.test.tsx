import { act, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useKeyboardFit } from '../../../client/panel/use-keyboard-fit.js';

class FakeViewport extends EventTarget {
  height = 800;
  offsetTop = 0;
  scale = 1;
  move(next: { height: number; offsetTop: number }, type = 'resize') {
    Object.assign(this, next);
    act(() => {
      this.dispatchEvent(new Event(type));
    });
  }
}

let viewport: FakeViewport;
let phone = true;

beforeEach(() => {
  phone = true;
  viewport = new FakeViewport();
  vi.stubGlobal('visualViewport', viewport);
  vi.stubGlobal('innerHeight', 800);
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: phone && query.includes('max-width'),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});
afterEach(() => vi.unstubAllGlobals());

function Panel(): ReactElement {
  const fit = useKeyboardFit();
  return <div ref={fit} data-testid='panel' />;
}

const FITTED = /top|height|padding-bottom/;

describe('the phone panel beside a soft keyboard', () => {
  it('covers exactly the visible area, below Safari’s scrolled offset, without the home indicator inset', () => {
    render(<Panel />);
    const panel = screen.getByTestId('panel');
    expect(panel.getAttribute('style') ?? '').not.toMatch(FITTED);

    viewport.move({ height: 420, offsetTop: 260 });
    expect(panel).toHaveAttribute('data-keyboard');
    expect(panel.style).toMatchObject({
      top: '260px',
      height: '420px',
      maxHeight: '420px',
      paddingBottom: '0px',
    });

    viewport.move({ height: 400, offsetTop: 300 }, 'scroll');
    expect(panel.style.top).toBe('300px');
    expect(panel.style.height).toBe('400px');

    viewport.move({ height: 800, offsetTop: 0 });
    expect(panel).not.toHaveAttribute('data-keyboard');
    expect(panel.getAttribute('style') ?? '').not.toMatch(FITTED);
  });

  it('keeps its own layout where the window shrinks with the keyboard, and on a desktop', () => {
    render(<Panel />);
    const panel = screen.getByTestId('panel');
    // Android Chrome under `interactive-widget=resizes-content`.
    vi.stubGlobal('innerHeight', 420);
    viewport.move({ height: 420, offsetTop: 0 });
    expect(panel).not.toHaveAttribute('data-keyboard');

    phone = false;
    vi.stubGlobal('innerHeight', 800);
    viewport.move({ height: 420, offsetTop: 260 });
    expect(panel).not.toHaveAttribute('data-keyboard');
    expect(panel.getAttribute('style') ?? '').not.toMatch(FITTED);
  });

  it('restores everything when it unmounts with the keyboard open', () => {
    const { unmount } = render(<Panel />);
    const panel = screen.getByTestId('panel');
    viewport.move({ height: 420, offsetTop: 260 });
    expect(panel.style.top).toBe('260px');
    unmount();
    expect(panel).not.toHaveAttribute('data-keyboard');
    expect(panel.getAttribute('style') ?? '').not.toMatch(FITTED);
  });
});
