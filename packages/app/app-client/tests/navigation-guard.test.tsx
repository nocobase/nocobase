import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import {
  useContext,
  useLayoutEffect,
  useState,
  type ReactElement,
} from 'react';
import {
  BrowserRouter,
  Link,
  MemoryRouter,
  Route,
  Routes,
  UNSAFE_NavigationContext,
  useLocation,
  useNavigate,
} from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  useOverlayBackDismiss,
  useOverlayEntryHold,
} from '../src/overlay-back-stack.js';
import { NavigationGuardProvider } from '../src/navigation-guard-provider.js';
import {
  isOverlayEntryChange,
  overlayEntryDepth,
  overlayEntryState,
  useNavigationGuard,
} from '../src/navigation-guard.js';

function Editor({
  decide,
}: {
  readonly decide: () => boolean | Promise<boolean>;
}): ReactElement {
  const [draft, setDraft] = useState('');
  const navigate = useNavigate();
  useNavigationGuard(decide);
  return (
    <>
      <input
        aria-label='Draft'
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <Link to='/list'>Leave</Link>
      <button onClick={() => navigate('/list', { replace: true })}>
        Replace
      </button>
      <button onClick={() => navigate(-1)}>Back</button>
    </>
  );
}

function LocationProbe(): ReactElement {
  return <output data-testid='outer-location'>{useLocation().pathname}</output>;
}

function Example({
  decide,
}: {
  readonly decide: () => boolean | Promise<boolean>;
}): ReactElement {
  return (
    <NavigationGuardProvider>
      <Routes>
        <Route path='/list' element={<Link to='/edit'>Open</Link>} />
        <Route path='/edit' element={<Editor decide={decide} />} />
      </Routes>
    </NavigationGuardProvider>
  );
}

describe('host navigation guards', () => {
  it('opens and closes overlay entries at the same URL without asking the page, and still asks before leaving it', async () => {
    const leave = vi.fn(() => false);
    function Overlays(): ReactElement {
      const location = useLocation();
      const navigate = useNavigate();
      const depth = overlayEntryDepth(location.state);
      const open = (): void => {
        void navigate(location, {
          state: overlayEntryState(location, depth + 1),
        });
      };
      return (
        <>
          <output data-testid='depth'>{depth}</output>
          <button onClick={open}>Overlay</button>
          <button onClick={() => navigate(-2)}>Close two</button>
          <button
            onClick={() =>
              navigate(location, {
                replace: true,
                state: overlayEntryState(location, 1),
              })
            }
          >
            Replace overlay
          </button>
          <Editor decide={leave} />
        </>
      );
    }
    render(
      <MemoryRouter
        initialEntries={[
          '/list',
          { pathname: '/edit', state: { from: 'list' } },
        ]}
        initialIndex={1}
      >
        <LocationProbe />
        <NavigationGuardProvider>
          <Overlays />
        </NavigationGuardProvider>
      </MemoryRouter>,
    );
    const depth = () => screen.getByTestId('depth');
    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Draft' },
    });
    fireEvent.click(screen.getByText('Overlay'));
    await waitFor(() => expect(depth()).toHaveTextContent('1'));
    fireEvent.click(screen.getByText('Overlay'));
    await waitFor(() => expect(depth()).toHaveTextContent('2'));
    fireEvent.click(screen.getByText('Back'));
    await waitFor(() => expect(depth()).toHaveTextContent('1'));
    fireEvent.click(screen.getByText('Overlay'));
    await waitFor(() => expect(depth()).toHaveTextContent('2'));
    fireEvent.click(screen.getByText('Close two'));
    await waitFor(() => expect(depth()).toHaveTextContent('0'));
    fireEvent.click(screen.getByText('Replace overlay'));
    await waitFor(() => expect(depth()).toHaveTextContent('1'));
    expect(leave).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox')).toHaveValue('Draft');

    // Leaving the URL is a real navigation, from an overlay entry too.
    fireEvent.click(screen.getByText('Leave'));
    await waitFor(() =>
      expect(leave).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'push' }),
      ),
    );
    leave.mockClear();
    fireEvent.click(screen.getByText('Back'));
    await waitFor(() =>
      expect(leave).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'pop' }),
      ),
    );
    await waitFor(() =>
      expect(screen.getByTestId('outer-location')).toHaveTextContent('/edit'),
    );
    expect(depth()).toHaveTextContent('1');
    expect(screen.getByRole('textbox')).toHaveValue('Draft');
  });

  // Record A is the entry `a`; record B is another entry, `b`, at the same URL.
  const at = (record: 'A' | 'B', depth: number) => {
    const key = record.toLowerCase();
    return {
      pathname: '/main/edit',
      search: '?x=1',
      hash: '#test',
      key: depth > 0 ? `${key}${depth}` : key,
      state:
        depth > 0
          ? overlayEntryState({ key, state: { record } }, depth)
          : { record },
    };
  };
  it.each([
    // Another record carries no overlay marker, or the base of its own entry.
    ['push', [at('A', 0)], 0, { record: 'B' }],
    [
      'push',
      [at('A', 1)],
      0,
      overlayEntryState({ key: 'b', state: { record: 'B' } }, 2),
    ],
    ['replace', [at('A', 1)], 0, { record: 'B' }],
    [
      'replace',
      [at('A', 0)],
      0,
      overlayEntryState({ key: 'b', state: { record: 'B' } }, 1),
    ],
    ['pop', [at('B', 0), at('A', 0)], 1, -1],
    ['pop', [at('B', 0), at('A', 1)], 1, -1],
    ['pop', [at('B', 0), at('A', 1), at('A', 2)], 2, -2],
    ['pop', [at('A', 1), at('B', 0)], 0, 1],
  ] as const)(
    'asks the page before a %s to another record at the same URL (row %#)',
    async (action, entries, index, move) => {
      const leave = vi.fn(() => false);
      function Page(): ReactElement {
        const location = useLocation();
        const navigate = useNavigate();
        const record = (location.state as { record: string }).record;
        const go = (): void => {
          if (typeof move === 'number') void navigate(move);
          else
            void navigate(location, {
              replace: action === 'replace',
              state: move,
            });
        };
        return (
          <>
            <output data-testid='record'>{record}</output>
            <output data-testid='depth'>
              {overlayEntryDepth(location.state)}
            </output>
            <button onClick={go}>Switch</button>
            <Editor key={record} decide={leave} />
          </>
        );
      }
      render(
        <MemoryRouter
          basename='/main'
          initialEntries={[...entries]}
          initialIndex={index}
        >
          <NavigationGuardProvider>
            <Page />
          </NavigationGuardProvider>
        </MemoryRouter>,
      );
      const depth = screen.getByTestId('depth').textContent;
      fireEvent.change(screen.getByRole('textbox'), {
        target: { value: 'Draft' },
      });
      fireEvent.click(screen.getByText('Switch'));
      await waitFor(() =>
        expect(leave).toHaveBeenCalledWith(expect.objectContaining({ action })),
      );
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      expect(screen.getByTestId('record')).toHaveTextContent('A');
      expect(screen.getByTestId('depth')).toHaveTextContent(depth ?? '');
      expect(screen.getByRole('textbox')).toHaveValue('Draft');
    },
  );

  it('passes a move only when the depth changes over the same base entry', () => {
    const url = { pathname: '/edit', search: '', hash: '' };
    const page = { ...url, key: 'a', state: { record: 'A' } };
    const first = overlayEntryState(page, 1);
    const opened = { ...url, key: 'a1', state: first };
    const second = overlayEntryState(opened, 2);
    // A nested overlay inherits the base of the entry it opens over, and both keep the page's own state.
    expect(second).toEqual({
      record: 'A',
      nocobaseOverlayEntry: { baseKey: 'a', depth: 2 },
    });
    expect(overlayEntryDepth(second)).toBe(2);
    expect(overlayEntryDepth({ record: 'A' })).toBe(0);

    // Push and replace: the new entry has no key, so its state must name the base.
    expect(isOverlayEntryChange(page, { ...url, state: first })).toBe(true);
    expect(isOverlayEntryChange(opened, { ...url, state: second })).toBe(true);
    expect(isOverlayEntryChange(opened, { ...url, state: first })).toBe(false);
    expect(isOverlayEntryChange(opened, { ...url, state: page.state })).toBe(
      false,
    );
    expect(
      isOverlayEntryChange({ ...page, key: 'b' }, { ...url, state: first }),
    ).toBe(false);
    expect(
      isOverlayEntryChange(page, { ...url, search: '?x', state: first }),
    ).toBe(false);

    // Traversal: both entries have keys and are compared by their bases, whatever the rest of the state holds.
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    const reached = { ...url, key: 'a2', state: { ...second, cyclic } };
    expect(isOverlayEntryChange(reached, page)).toBe(true);
    expect(isOverlayEntryChange(reached, opened)).toBe(true);
    expect(isOverlayEntryChange(page, reached)).toBe(true);
    expect(isOverlayEntryChange(reached, { ...page, key: 'b' })).toBe(false);
    expect(isOverlayEntryChange(page, { ...page, key: 'b' })).toBe(false);
    expect(isOverlayEntryChange(page, { ...page, hash: '#x', key: 'a1' })).toBe(
      false,
    );

    // A state that cannot carry the marker stays unmarked, so pushing it is guarded.
    for (const state of ['record-a', ['a']]) {
      const unmarked = overlayEntryState({ key: 'a', state }, 1);
      expect(unmarked).toBe(state);
      expect(
        isOverlayEntryChange(
          { ...url, key: 'a', state },
          { ...url, state: unmarked },
        ),
      ).toBe(false);
    }
    expect(overlayEntryState({ key: 'a', state: null }, 1)).toEqual({
      nocobaseOverlayEntry: { baseKey: 'a', depth: 1 },
    });
  });

  it.each([
    ['/', false],
    ['/main', false],
    ['/main/', false],
    ['/', true],
    ['/main', true],
    ['/main/', true],
  ] as const)(
    'recovers rejected forward traversal across a native hash index reset at basename %s, remounted: %s',
    async (basename, remount) => {
      const prefix = basename.replace(/\/$/, '');
      window.history.replaceState({ idx: 0 }, '', `${prefix}/list`);
      const decide = vi.fn(() => true);
      const app = (
        <BrowserRouter basename={basename}>
          <LocationProbe />
          <Example decide={decide} />
        </BrowserRouter>
      );
      const view = render(app);
      fireEvent.click(screen.getByText('Open'));
      fireEvent.click(await screen.findByText('Leave'));
      fireEvent.click(await screen.findByText('Open'));
      await screen.findByRole('textbox', { name: 'Draft' });
      expect(window.history.state?.idx).toBe(3);
      decide.mockClear();
      act(() => {
        window.location.hash = 'outside-router';
      });
      await waitFor(() => expect(decide).toHaveBeenCalledOnce());
      fireEvent.click(screen.getByText('Leave'));
      await screen.findByText('Open');
      expect(window.history.state?.idx).toBe(1);

      act(() => window.history.go(-2));
      await screen.findByRole('textbox', { name: 'Draft' });
      if (remount) {
        // A reload mounts the boundary with existing history, without observing the native hash discontinuity.
        view.unmount();
        render(app);
      }
      fireEvent.change(await screen.findByRole('textbox', { name: 'Draft' }), {
        target: { value: 'Keep the older draft' },
      });
      expect(window.history.state?.idx).toBe(3);
      decide.mockReturnValue(false);
      decide.mockClear();
      // At the physical tail, restoring by idx difference would go forward two more entries and never complete.
      act(() => window.history.go(2));
      await waitFor(() => expect(decide).toHaveBeenCalledOnce());
      await waitFor(() =>
        expect(window.location.pathname).toBe(`${prefix}/edit`),
      );
      expect(screen.getByRole('textbox', { name: 'Draft' })).toHaveValue(
        'Keep the older draft',
      );
      fireEvent.click(screen.getByText('Leave'));
      expect(decide).toHaveBeenCalledTimes(2);
      decide.mockReturnValue(true);
      fireEvent.click(screen.getByText('Replace'));
      expect(await screen.findByText('Open')).toBeInTheDocument();
      expect(window.location.pathname).toBe(`${prefix}/list`);
    },
  );

  it.each(['/', '/main', '/main/'])(
    'recovers rejected traversal between entries sharing an index after a native hash at basename %s',
    async (basename) => {
      const prefix = basename.replace(/\/$/, '');
      window.history.replaceState({ idx: 0 }, '', `${prefix}/home`);
      const decide = vi.fn(() => false);
      render(
        <BrowserRouter basename={basename}>
          <LocationProbe />
          <NavigationGuardProvider>
            <Routes>
              <Route path='/home' element={<Link to='/list'>Workflows</Link>} />
              <Route
                path='/list'
                element={
                  <>
                    <Link to='/edit/first'>First workflow</Link>
                    <Link to='/edit/second'>Second workflow</Link>
                  </>
                }
              />
              <Route path='/edit/:id' element={<Editor decide={decide} />} />
            </Routes>
          </NavigationGuardProvider>
        </BrowserRouter>,
      );
      fireEvent.click(screen.getByText('Workflows'));
      fireEvent.click(await screen.findByText('First workflow'));
      fireEvent.change(await screen.findByRole('textbox', { name: 'Draft' }), {
        target: { value: 'First draft' },
      });
      expect(window.history.state?.idx).toBe(2);
      act(() => {
        window.location.hash = 'outside-router';
      });
      await waitFor(() => expect(decide).toHaveBeenCalledOnce());
      await waitFor(() => expect(window.location.hash).toBe(''));
      expect(screen.getByRole('textbox', { name: 'Draft' })).toHaveValue(
        'First draft',
      );

      decide.mockReturnValue(true);
      fireEvent.click(screen.getByText('Leave'));
      fireEvent.click(await screen.findByText('Second workflow'));
      fireEvent.change(await screen.findByRole('textbox', { name: 'Draft' }), {
        target: { value: 'Keep second draft' },
      });
      decide.mockReturnValue(false);
      decide.mockClear();
      // The native hash entry reset the router index: both editor entries now have idx=2.
      expect(window.history.state?.idx).toBe(2);
      act(() => window.history.go(-3));
      await waitFor(() => expect(decide).toHaveBeenCalledOnce());
      await waitFor(() =>
        expect(window.location.pathname).toBe(`${prefix}/edit/second`),
      );
      expect(screen.getByRole('textbox', { name: 'Draft' })).toHaveValue(
        'Keep second draft',
      );

      // Restoration must both keep the guard active and release its navigation lock.
      fireEvent.click(screen.getByText('Leave'));
      fireEvent.click(screen.getByText('Replace'));
      expect(decide).toHaveBeenCalledTimes(3);
      expect(window.location.pathname).toBe(`${prefix}/edit/second`);
      decide.mockReturnValue(true);
      fireEvent.click(screen.getByText('Replace'));
      expect(await screen.findByText('First workflow')).toBeInTheDocument();
      expect(window.location.pathname).toBe(`${prefix}/list`);
      fireEvent.click(screen.getByText('First workflow'));
      expect(await screen.findByRole('textbox', { name: 'Draft' })).toHaveValue(
        '',
      );
    },
  );

  it.each(['/', '/main', '/main/'])(
    'preserves basename %s and checks guards again after rejecting a native hash entry',
    async (basename) => {
      const prefix = basename.replace(/\/$/, '');
      window.history.replaceState({ idx: 0 }, '', `${prefix}/list`);
      const decide = vi.fn(() => false);
      render(
        <BrowserRouter basename={basename}>
          <LocationProbe />
          <Example decide={decide} />
        </BrowserRouter>,
      );
      fireEvent.click(screen.getByText('Open'));
      fireEvent.change(await screen.findByRole('textbox', { name: 'Draft' }), {
        target: { value: 'Keep hash draft' },
      });
      act(() => {
        window.location.hash = 'outside-router';
      });
      await waitFor(() => expect(decide).toHaveBeenCalledOnce());
      await waitFor(() => {
        expect(window.location.pathname).toBe(`${prefix}/edit`);
        expect(window.location.hash).toBe('');
      });
      expect(screen.getByRole('textbox', { name: 'Draft' })).toHaveValue(
        'Keep hash draft',
      );
      // The restored hash entry duplicates the original editor entry; traverse both before leaving.
      act(() => window.history.back());
      await waitFor(() => expect(window.history.state?.idx).toBe(1));
      act(() => window.history.back());
      await waitFor(() => expect(decide).toHaveBeenCalledTimes(2));
      await waitFor(() =>
        expect(screen.getByTestId('outer-location')).toHaveTextContent('/edit'),
      );
      expect(screen.getByRole('textbox', { name: 'Draft' })).toHaveValue(
        'Keep hash draft',
      );
      decide.mockReturnValue(true);
      fireEvent.click(screen.getByText('Leave'));
      expect(await screen.findByText('Open')).toBeInTheDocument();
      expect(window.location.pathname).toBe(`${prefix}/list`);
    },
  );

  it.each(['Leave', 'Replace', 'Back'])(
    'waits for an asynchronous %s decision and preserves a cancelled draft',
    async (action) => {
      let answer: (allowed: boolean) => void = () => undefined;
      const decide = vi.fn(
        () =>
          new Promise<boolean>((resolve) => {
            answer = resolve;
          }),
      );
      render(
        <MemoryRouter initialEntries={['/list']}>
          <LocationProbe />
          <Example decide={decide} />
        </MemoryRouter>,
      );
      fireEvent.click(screen.getByText('Open'));
      fireEvent.change(await screen.findByRole('textbox', { name: 'Draft' }), {
        target: { value: 'Pending draft' },
      });
      fireEvent.click(screen.getByText(action));
      await waitFor(() => expect(decide).toHaveBeenCalledOnce());
      expect(screen.getByRole('textbox', { name: 'Draft' })).toHaveValue(
        'Pending draft',
      );
      await act(async () => answer(false));
      expect(screen.getByRole('textbox', { name: 'Draft' })).toHaveValue(
        'Pending draft',
      );
      await waitFor(() =>
        expect(screen.getByTestId('outer-location')).toHaveTextContent('/edit'),
      );
      fireEvent.click(screen.getByText('Leave'));
      await waitFor(() => expect(decide).toHaveBeenCalledTimes(2));
      await act(async () => answer(true));
      expect(await screen.findByText('Open')).toBeInTheDocument();
    },
  );

  it('shares a pending link decision and ignores it after the boundary unmounts', async () => {
    let answer: (allowed: boolean) => void = () => undefined;
    const decide = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          answer = resolve;
        }),
    );
    const app = (mounted: boolean) => (
      <MemoryRouter initialEntries={['/edit']}>
        <LocationProbe />
        {mounted ? <Example decide={decide} /> : null}
      </MemoryRouter>
    );
    const view = render(app(true));
    fireEvent.click(screen.getByText('Leave'));
    fireEvent.click(screen.getByText('Replace'));
    expect(decide).toHaveBeenCalledOnce();
    view.rerender(app(false));
    await act(async () => answer(true));
    expect(screen.getByTestId('outer-location')).toHaveTextContent('/edit');
  });

  it('ignores a concurrent replace emitted in the same turn as a pending push', async () => {
    let answer: (allowed: boolean) => void = () => undefined;
    const decide = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          answer = resolve;
        }),
    );
    function TwoTargets(): ReactElement {
      const navigate = useNavigate();
      useNavigationGuard(decide);
      return (
        <>
          <button onClick={() => void navigate('/next')}>Push next</button>
          <button onClick={() => void navigate('/other', { replace: true })}>
            Replace other
          </button>
        </>
      );
    }
    render(
      <MemoryRouter initialEntries={['/edit']}>
        <LocationProbe />
        <NavigationGuardProvider>
          <Routes>
            <Route path='/edit' element={<TwoTargets />} />
            <Route path='/next' element={<div>Next</div>} />
            <Route path='/other' element={<div>Other</div>} />
          </Routes>
        </NavigationGuardProvider>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText('Push next'));
    fireEvent.click(screen.getByText('Replace other'));
    expect(decide).toHaveBeenCalledOnce();
    await act(async () => answer(true));
    await screen.findByText('Next');
    expect(screen.getByTestId('outer-location')).toHaveTextContent('/next');
  });

  it.each(['Leave', 'Back'])(
    'keeps a draft when an asynchronous %s guard rejects',
    async (action) => {
      const decide = vi.fn(() =>
        Promise.reject(new Error('Confirmation failed')),
      );
      render(
        <MemoryRouter initialEntries={['/list']}>
          <Example decide={decide} />
        </MemoryRouter>,
      );
      fireEvent.click(screen.getByText('Open'));
      fireEvent.change(await screen.findByRole('textbox', { name: 'Draft' }), {
        target: { value: 'Keep on failure' },
      });
      fireEvent.click(screen.getByText(action));
      await waitFor(() => expect(decide).toHaveBeenCalledOnce());
      await act(async () => {
        await Promise.resolve();
      });
      expect(screen.getByRole('textbox', { name: 'Draft' })).toHaveValue(
        'Keep on failure',
      );
    },
  );

  it('retains the editor on rejected memory traversal and releases it when accepted', async () => {
    const decide = vi.fn(() => false);
    render(
      <MemoryRouter initialEntries={['/list']}>
        <LocationProbe />
        <Example decide={decide} />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText('Open'));
    fireEvent.change(await screen.findByRole('textbox', { name: 'Draft' }), {
      target: { value: 'Keep me' },
    });
    fireEvent.click(screen.getByText('Back'));
    await waitFor(() => expect(decide).toHaveBeenCalledOnce());
    expect(screen.getByRole('textbox', { name: 'Draft' })).toHaveValue(
      'Keep me',
    );
    // Wait for restoration before accepting the next navigation.
    await waitFor(() =>
      expect(screen.getByTestId('outer-location')).toHaveTextContent('/edit'),
    );
    decide.mockReturnValue(true);
    fireEvent.click(screen.getByText('Leave'));
    expect(await screen.findByText('Open')).toBeInTheDocument();
  });

  it('keeps the outer router navigator unchanged and removes unmounted guards', async () => {
    const decide = vi.fn(() => true);
    let originalPush: unknown;
    let readPush: () => unknown = () => undefined;
    function Inspect(): ReactElement {
      const { navigator } = useContext(UNSAFE_NavigationContext);
      useLayoutEffect(() => {
        originalPush = navigator.push;
        readPush = () => navigator.push;
      }, [navigator]);
      return <Example decide={decide} />;
    }
    render(
      <MemoryRouter initialEntries={['/list']}>
        <Inspect />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText('Open'));
    await screen.findByRole('textbox', { name: 'Draft' });
    expect(readPush()).toBe(originalPush);
    fireEvent.click(screen.getByText('Leave'));
    await screen.findByText('Open');
    expect(decide).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByText('Open'));
    await screen.findByRole('textbox', { name: 'Draft' });
    expect(decide).toHaveBeenCalledOnce();
  });
});

describe('mobile overlay back stack', () => {
  function mount(
    active = true,
    width = 390,
    allow: () => boolean | Promise<boolean> = () => true,
    deferGo = false,
  ) {
    vi.stubGlobal('innerWidth', width);
    vi.stubGlobal('navigator', { userActivation: { isActive: active } });
    const guard = vi.fn(allow);
    const go = vi.fn();
    // Browsers traverse after the current task; the memory router would otherwise notify synchronously.
    const traversals: (() => void)[] = [];
    const flushGo = () =>
      act(() => {
        for (const traverse of traversals.splice(0)) traverse();
      });
    function Layers(): ReactElement {
      const [count, setCount] = useState(0);
      const [second, setSecond] = useState(0);
      const [locked, setLocked] = useState(false);
      const location = useLocation();
      const navigate = useNavigate();
      useNavigationGuard(guard);
      useOverlayBackDismiss({ open: count > 0, onDismiss: () => setCount(0) });
      useOverlayBackDismiss({
        open: count > 1 && second === 0,
        backDismiss: !locked,
        onDismiss: () => setCount(1),
      });
      useOverlayBackDismiss({
        open: count > 1 && second === 1,
        onDismiss: () => setCount(1),
      });
      return (
        <>
          <output>
            {location.pathname}:{overlayEntryDepth(location.state)}:{count}
          </output>
          <button onClick={() => setCount(count + 1)}>Open</button>
          <button onClick={() => setCount(0)}>Close</button>
          <button onClick={() => setCount(count - 1)}>Close top</button>
          <button onClick={() => setSecond(1)}>Replace top</button>
          <button onClick={() => setLocked(true)}>Lock</button>
          <button onClick={() => navigate(-1)}>Back</button>
          <button onClick={() => navigate(1)}>Forward</button>
          <button onClick={() => void navigate('/other', { replace: true })}>
            Replace current
          </button>
          <button
            onClick={() => {
              setCount(0);
              void navigate('/next');
            }}
          >
            Leave
          </button>
          <button
            onClick={() => {
              void navigate('/chat', { replace: true });
              void navigate('/chat/1');
              setCount(0);
            }}
          >
            Handoff
          </button>
        </>
      );
    }
    function Host(): ReactElement {
      const { navigator } = useContext(UNSAFE_NavigationContext);
      useLayoutEffect(() => {
        const original = navigator.go;
        const spy = vi.spyOn(navigator, 'go').mockImplementation((delta) => {
          go(delta);
          if (deferGo) traversals.push(() => original(delta));
          else original(delta);
        });
        return () => {
          spy.mockRestore();
        };
      }, [navigator]);
      return (
        <NavigationGuardProvider>
          <Layers />
        </NavigationGuardProvider>
      );
    }
    render(
      <MemoryRouter
        basename='/main'
        initialEntries={['/main/list', '/main/edit?x=1#draft']}
      >
        <Host />
      </MemoryRouter>,
    );
    return { go, guard, flushGo };
  }
  afterEach(() => vi.unstubAllGlobals());
  const click = (text: string) => fireEvent.click(screen.getByText(text));
  async function openTwo() {
    click('Open');
    await screen.findByText('/edit:1:1');
    click('Open');
    await screen.findByText('/edit:2:2');
  }
  it('dismisses only the top layer without consulting the editor', async () => {
    const { guard } = mount();
    await openTwo();
    click('Back');
    await screen.findByText('/edit:1:1');
    click('Back');
    await screen.findByText('/edit:0:0');
    expect(guard).not.toHaveBeenCalled();
    click('Back');
    await screen.findByText('/list:0:0');
    expect(guard).toHaveBeenCalledOnce();
  });
  it('consumes a locked entry without bouncing forward', async () => {
    const { go } = mount();
    await openTwo();
    click('Lock');
    click('Back');
    await screen.findByText('/edit:1:2');
    expect(go).not.toHaveBeenCalled();
  });
  it('combines manual closes into one traversal', async () => {
    const { go } = mount();
    await openTwo();
    click('Close');
    await screen.findByText('/edit:0:0');
    expect(go).toHaveBeenCalledExactlyOnceWith(-2);
  });
  it('keeps a layer that replaces the top in the same tap', async () => {
    const { go, guard, flushGo } = mount(true, 390, () => true, true);
    await openTwo();
    click('Replace top');
    await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
    await flushGo();
    expect(screen.getByText('/edit:2:2')).toBeInTheDocument();
    expect(go).not.toHaveBeenCalled();
    for (const text of ['/edit:1:1', '/edit:0:0', '/list:0:0']) {
      click('Back');
      await flushGo();
      await screen.findByText(text);
    }
    expect(guard).toHaveBeenCalledOnce();
  });
  it('waits for a pending cleanup traversal before opening another layer', async () => {
    const { go, guard, flushGo } = mount(true, 390, () => true, true);
    await openTwo();
    click('Close top');
    await vi.waitFor(() => expect(go).toHaveBeenCalledExactlyOnceWith(-1));
    await act(async () => {
      click('Open');
    });
    expect(screen.getByText('/edit:2:2')).toBeInTheDocument();
    await flushGo();
    await screen.findByText('/edit:2:2');
    for (const text of ['/edit:1:1', '/edit:0:0', '/list:0:0']) {
      click('Back');
      await flushGo();
      await screen.findByText(text);
    }
    expect(guard).toHaveBeenCalledOnce();
  });
  it('keeps an asynchronous leave decision valid when the link closes the layers', async () => {
    const { go } = mount(true, 390, async () => true);
    await openTwo();
    click('Leave');
    await screen.findByText('/next:0:0');
    expect(go).not.toHaveBeenCalled();
  });
  it('cancels cleanup when leaving', async () => {
    const { go } = mount();
    await openTwo();
    click('Leave');
    await screen.findByText('/next:0:0');
    expect(go).not.toHaveBeenCalled();
  });
  it('collapses orphaned overlay entries when returning to the previous route', async () => {
    const { go, guard } = mount();
    await openTwo();
    click('Leave');
    await screen.findByText('/next:0:0');
    expect(go).not.toHaveBeenCalled();
    guard.mockClear();
    click('Back');
    await screen.findByText('/edit:0:0');
    expect(go).toHaveBeenCalledWith(-2);
    // Only the POP from /next consulted the guard; collapsing /edit:2 -> /edit:0 stayed on the same page.
    expect(guard).toHaveBeenCalledOnce();
    click('Back');
    await screen.findByText('/list:0:0');
  });
  it('collapses orphaned overlay entries after a batched replace-and-push handoff', async () => {
    const { go } = mount();
    await openTwo();
    click('Handoff');
    await screen.findByText('/chat/1:0:0');
    expect(go).not.toHaveBeenCalled();
    click('Back');
    await screen.findByText('/chat:0:0');
    click('Back');
    await screen.findByText('/edit:0:0');
    click('Back');
    await screen.findByText('/list:0:0');
  });
  it('runs a batched replace-and-push handoff once an asynchronous leave decision approves', async () => {
    let resolve!: (allowed: boolean) => void;
    const { go, guard } = mount(
      true,
      390,
      () =>
        new Promise<boolean>((done) => {
          resolve = done;
        }),
    );
    await openTwo();
    click('Handoff');
    expect(guard).toHaveBeenCalledOnce();
    expect(screen.getByText('/edit:2:0')).toBeInTheDocument();
    resolve(true);
    await screen.findByText('/chat/1:0:0');
    expect(go).not.toHaveBeenCalled();
    click('Back');
    await vi.waitFor(() => expect(guard).toHaveBeenCalledTimes(2));
    resolve(true);
    await screen.findByText('/chat:0:0');
    click('Back');
    await vi.waitFor(() => expect(guard).toHaveBeenCalledTimes(3));
    resolve(true);
    await screen.findByText('/edit:0:0');
    expect(go).toHaveBeenCalledWith(-1);
  });
  it('does not collapse an orphaned overlay entry after its base slot was replaced', async () => {
    const { go } = mount();
    click('Open');
    await screen.findByText('/edit:1:1');
    click('Leave');
    await screen.findByText('/next:0:0');
    click('Back');
    await screen.findByText('/edit:0:0');
    click('Replace current');
    await screen.findByText('/other:0:0');
    go.mockClear();
    click('Forward');
    await screen.findByText('/edit:1:0');
    click('Forward');
    await screen.findByText('/next:0:0');
    click('Back');
    await screen.findByText('/edit:1:0');
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(screen.getByText('/edit:1:0')).toBeInTheDocument();
    expect(go).not.toHaveBeenCalledWith(-1);
  });
  it.each([true, false])(
    'stops a Back from another URL on an overlay entry only while its overlay still holds it (open: %s)',
    async (keepOpen) => {
      // A sheet that pushes its own entry, and an item it opens at another URL (`?item=`) over the page.
      function Page(): ReactElement {
        const location = useLocation();
        const navigate = useNavigate();
        const hold = useOverlayEntryHold();
        const [sheet, setSheet] = useState<unknown>(null);
        useLayoutEffect(
          () => (sheet === null ? undefined : hold(sheet)),
          [hold, sheet],
        );
        return (
          <>
            <output>
              {location.pathname + location.search}:
              {overlayEntryDepth(location.state)}
            </output>
            <button
              onClick={() => {
                const state = overlayEntryState(location, 1);
                setSheet(state);
                void navigate(location, { state });
              }}
            >
              Sheet
            </button>
            <button
              onClick={() => {
                if (!keepOpen) setSheet(null);
                void navigate('/edit?item=1');
              }}
            >
              Item
            </button>
            <button onClick={() => navigate(-1)}>Back</button>
          </>
        );
      }
      render(
        <MemoryRouter initialEntries={['/list', '/edit']} initialIndex={1}>
          <NavigationGuardProvider>
            <Page />
          </NavigationGuardProvider>
        </MemoryRouter>,
      );
      const click = (text: string) => fireEvent.click(screen.getByText(text));
      click('Sheet');
      await screen.findByText('/edit:1');
      click('Item');
      await screen.findByText('/edit?item=1:0');
      click('Back');
      if (keepOpen) {
        await screen.findByText('/edit:1');
        await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
        expect(screen.getByText('/edit:1')).toBeInTheDocument();
      } else {
        // Closed with the item's opening: its entry was left behind, so Back steps over it to the page.
        await screen.findByText('/edit:0');
        click('Back');
        await screen.findByText('/list:0');
      }
    },
  );
  it.each([
    [false, 390],
    [true, 768],
  ] as const)(
    'skips inactive or desktop openings (%s, %s)',
    async (active, width) => {
      mount(active, width);
      await act(async () => {
        click('Open');
      });
      expect(screen.getByText('/edit:0:1')).toBeInTheDocument();
    },
  );
});
