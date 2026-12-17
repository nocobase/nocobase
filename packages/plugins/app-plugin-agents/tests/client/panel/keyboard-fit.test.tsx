import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useKeyboardFit } from '../../../client/panel/use-keyboard-fit.js';

function Subject() {
  const ref = useKeyboardFit();
  return <div ref={ref} data-testid='panel' />;
}

function stubPhoneViewport({
  matches = true,
  innerHeight = 844,
  height = 844,
  offsetTop = 0,
  scale = 1,
}: {
  matches?: boolean;
  innerHeight?: number;
  height?: number;
  offsetTop?: number;
  scale?: number;
}) {
  const listeners = new Map<string, Set<() => void>>();
  const viewport = {
    height,
    offsetTop,
    scale,
    addEventListener(type: string, listener: () => void) {
      let set = listeners.get(type);
      if (!set) {
        set = new Set();
        listeners.set(type, set);
      }
      set.add(listener);
    },
    removeEventListener(type: string, listener: () => void) {
      listeners.get(type)?.delete(listener);
    },
    emit(type: 'resize' | 'scroll') {
      for (const listener of listeners.get(type) ?? []) listener();
    },
  };
  Object.defineProperty(window, 'innerHeight', {
    configurable: true,
    value: innerHeight,
  });
  vi.stubGlobal('visualViewport', viewport);
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  return viewport;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('useKeyboardFit', () => {
  it('pins the panel to visualViewport offsetTop and height when only the visual viewport shrinks', () => {
    const viewport = stubPhoneViewport({
      innerHeight: 844,
      height: 844,
      offsetTop: 0,
    });
    const view = render(<Subject />);
    const panel = screen.getByTestId('panel');

    expect(panel.style.height).toBe('');
    expect(panel.dataset.keyboard).toBeUndefined();

    // Soft keyboard opens and browser pans visual viewport downward.
    act(() => {
      viewport.height = 460;
      viewport.offsetTop = 180;
      viewport.emit('resize');
    });
    expect(panel.style.top).toBe('180px');
    expect(panel.style.height).toBe('460px');
    expect(panel.style.maxHeight).toBe('460px');
    expect(panel.style.paddingBottom).toBe('0px');
    expect(panel.dataset.keyboard).toBe('');

    // Visual viewport scrolls while keyboard stays open.
    act(() => {
      viewport.offsetTop = 210;
      viewport.emit('scroll');
    });
    expect(panel.style.top).toBe('210px');
    expect(panel.style.height).toBe('460px');

    // Keyboard closes.
    act(() => {
      viewport.height = 844;
      viewport.offsetTop = 0;
      viewport.emit('resize');
    });
    expect(panel.style.top).toBe('');
    expect(panel.style.height).toBe('');
    expect(panel.style.maxHeight).toBe('');
    expect(panel.style.paddingBottom).toBe('');
    expect(panel.dataset.keyboard).toBeUndefined();

    view.unmount();
  });

  it.each([
    {
      name: 'layout viewport shrinks together (interactive-widget=resizes-content)',
      matches: true,
      innerHeight: 460,
      height: 460,
      scale: 1,
    },
    {
      name: 'desktop viewport',
      matches: false,
      innerHeight: 900,
      height: 500,
      scale: 1,
    },
    {
      name: 'pinch-zoomed phone viewport',
      matches: true,
      innerHeight: 844,
      height: 460,
      scale: 1.5,
    },
  ])('leaves inline geometry untouched on $name', ({
    matches,
    innerHeight,
    height,
    scale,
  }) => {
    stubPhoneViewport({ matches, innerHeight, height, offsetTop: 120, scale });
    render(<Subject />);
    const panel = screen.getByTestId('panel');
    expect(panel.style.top).toBe('');
    expect(panel.style.height).toBe('');
    expect(panel.dataset.keyboard).toBeUndefined();
  });
});
