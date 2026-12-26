import { act, cleanup, render, screen } from '@testing-library/react';
import { useRef, useState, type ReactElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  OverlayActionsContext,
  useSwipeDismiss,
  type SwipeDismissSide,
} from '../src/index.js';

const SIZE = 300;

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(SIZE);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(SIZE);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function Panel({
  side = 'right',
  onDismiss,
  children,
}: {
  readonly side?: SwipeDismissSide | undefined;
  readonly onDismiss?: () => void;
  readonly children?: ReactNode;
}): ReactElement {
  const ref = useSwipeDismiss({ side, onDismiss });
  return (
    <div data-testid='panel' ref={ref}>
      <p>content</p>
      {children}
    </div>
  );
}

function touch(
  type: string,
  target: Element,
  points: readonly (readonly [number, number])[],
  time: number,
): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const touches = points.map(([clientX, clientY], identifier) => ({
    identifier,
    clientX,
    clientY,
  }));
  Object.defineProperties(event, {
    touches: { value: type === 'touchend' ? [] : touches },
    changedTouches: { value: touches.slice(-1) },
    timeStamp: { value: time },
  });
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
}

/** Moves a finger by `x`/`y` in ten steps of `step` milliseconds, resting before letting go unless it is a flick. */
function drag(
  target: Element,
  { x = 0, y = 0, step = 50, rest = 200, end = 'touchend' },
): Event {
  touch('touchstart', target, [[100, 100]], 0);
  let moved!: Event;
  for (let index = 1; index <= 10; index += 1)
    moved = touch(
      'touchmove',
      target,
      [[100 + (x * index) / 10, 100 + (y * index) / 10]],
      index * step,
    );
  touch(end, target, [[100 + x, 100 + y]], 10 * step + rest);
  return moved;
}

describe('swipe to dismiss', () => {
  it.each([
    ['right', { x: 200 }, 'translateX(200px)'],
    ['left', { x: -200 }, 'translateX(-200px)'],
    ['bottom', { y: 200 }, 'translateY(200px)'],
  ] as const)(
    'follows the finger and closes past half of a %s panel',
    (side, by, transform) => {
      const onDismiss = vi.fn();
      render(<Panel onDismiss={onDismiss} side={side} />);
      const panel = screen.getByTestId('panel');
      const [x, y] = ['x' in by ? by.x : 0, 'y' in by ? by.y : 0];
      touch('touchstart', panel, [[100, 100]], 0);
      const moved = touch('touchmove', panel, [[100 + x, 100 + y]], 300);
      expect(moved.defaultPrevented).toBe(true);
      expect(panel.style.transform).toBe(transform);
      touch('touchend', panel, [[100 + x, 100 + y]], 600);
      expect(onDismiss).toHaveBeenCalledOnce();
    },
  );

  it('slides back below the threshold and closes on a short flick', () => {
    const onDismiss = vi.fn();
    render(<Panel onDismiss={onDismiss} />);
    const panel = screen.getByTestId('panel');
    drag(panel, { x: 100 });
    expect(onDismiss).not.toHaveBeenCalled();
    expect(panel.style.transform).toBe('translateX(0px)');
    act(() => vi.runAllTimers());
    expect(panel.style.transform).toBe('');
    expect(panel.style.transition).toBe('');

    drag(panel, { x: 100, step: 10, rest: 0 });
    expect(onDismiss).toHaveBeenCalledOnce();

    // The browser may merge a quick flick into a single move.
    touch('touchstart', panel, [[100, 100]], 0);
    touch('touchmove', panel, [[180, 100]], 30);
    touch('touchend', panel, [[180, 100]], 40);
    expect(onDismiss).toHaveBeenCalledTimes(2);
  });

  it('slides back when its owner keeps it open, to ask first or while submitting', () => {
    render(<Panel onDismiss={vi.fn()} />);
    const panel = screen.getByTestId('panel');
    drag(panel, { x: 200 });
    act(() => vi.advanceTimersByTime(200));
    expect(panel.style.transform).toBe('translateX(0px)');
  });

  it.each([
    ['the other way', { x: -200 }],
    ['across', { x: 50, y: 200 }],
    ['a cancelled touch', { x: 200, end: 'touchcancel' }],
  ])('does not close for %s', (_name, by) => {
    const onDismiss = vi.fn();
    render(<Panel onDismiss={onDismiss} />);
    drag(screen.getByTestId('panel'), by);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('gives up the drag for a second finger', () => {
    const onDismiss = vi.fn();
    render(<Panel onDismiss={onDismiss} />);
    const panel = screen.getByTestId('panel');
    touch('touchstart', panel, [[0, 0]], 0);
    touch('touchmove', panel, [[200, 0]], 300);
    touch(
      'touchstart',
      panel,
      [
        [200, 0],
        [220, 0],
      ],
      350,
    );
    expect(panel.style.transform).toBe('translateX(0px)');
    touch('touchend', panel, [[200, 0]], 400);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('leaves the drag to content that needs it', () => {
    const onDismiss = vi.fn();
    render(
      <Panel onDismiss={onDismiss}>
        <div data-testid='wide' style={{ overflowX: 'auto' }}>
          <span>wide row</span>
        </div>
        <input aria-label='volume' type='range' />
        <div role='slider' aria-valuenow={1} tabIndex={0} />
        <button type='button' style={{ touchAction: 'none' }}>
          handle
        </button>
        <input aria-label='name' defaultValue='typed' />
      </Panel>,
    );
    const wide = screen.getByTestId('wide');
    Object.defineProperties(wide, {
      scrollWidth: { value: 600 },
      clientWidth: { value: 300 },
    });
    const name = screen.getByLabelText<HTMLInputElement>('name');
    act(() => name.focus());
    for (const target of [
      screen.getByText('wide row'),
      screen.getByLabelText('volume'),
      screen.getByRole('slider', { name: '' }),
      screen.getByText('handle'),
      name,
    ])
      expect(drag(target, { x: 200 }).defaultPrevented).toBe(false);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('drags a bottom panel down only from the top of its list', () => {
    const onDismiss = vi.fn();
    render(
      <Panel onDismiss={onDismiss} side='bottom'>
        <div data-testid='list' style={{ overflowY: 'auto' }}>
          <span>row</span>
        </div>
      </Panel>,
    );
    const list = screen.getByTestId('list');
    list.scrollTop = 40;
    drag(screen.getByText('row'), { y: 200 });
    expect(onDismiss).not.toHaveBeenCalled();
    list.scrollTop = 0;
    drag(screen.getByText('row'), { y: 200 });
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('ignores the mouse and leaves a panel without an edge alone', () => {
    const onDismiss = vi.fn();
    const { rerender } = render(<Panel onDismiss={onDismiss} />);
    const panel = screen.getByTestId('panel');
    for (const type of ['pointerdown', 'mousedown', 'mousemove', 'mouseup'])
      panel.dispatchEvent(new MouseEvent(type, { bubbles: true }));
    expect(panel.style.transform).toBe('');
    rerender(<Panel onDismiss={onDismiss} side='top' />);
    drag(panel, { y: -200 });
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('closes through the enclosing root, and only the panel the finger is on', () => {
    const outer = vi.fn();
    const close = vi.fn();
    function Stacked(): ReactElement {
      const [shown, setShown] = useState(true);
      const actionsRef = useRef({
        close: () => {
          close();
          setShown(false);
        },
      });
      return (
        <>
          <Panel onDismiss={outer} />
          <OverlayActionsContext value={actionsRef}>
            {shown ? (
              <Panel>
                <b>picker</b>
              </Panel>
            ) : null}
          </OverlayActionsContext>
        </>
      );
    }
    render(<Stacked />);
    drag(screen.getByText('picker'), { x: 200 });
    expect(close).toHaveBeenCalledOnce();
    expect(outer).not.toHaveBeenCalled();
    expect(screen.queryByText('picker')).toBeNull();
  });
});
