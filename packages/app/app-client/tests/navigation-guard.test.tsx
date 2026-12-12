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
import { describe, expect, it, vi } from 'vitest';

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
          state: overlayEntryState(location.state, depth + 1),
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
                state: overlayEntryState(location.state, 1),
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
    expect(screen.getByRole('textbox')).toHaveValue('Draft');
  });

  const at = (record: string, depth: number) => ({
    pathname: '/main/edit',
    search: '?x=1',
    hash: '#test',
    state: depth > 0 ? overlayEntryState({ record }, depth) : { record },
  });
  it.each([
    ['push', [at('A', 1)], 0, 'B', 1],
    ['replace', [at('A', 1)], 0, 'B', 2],
    ['pop', [at('B', 0), at('A', 1)], 1, -1, 0],
    ['pop', [at('B', 0), at('A', 1), at('A', 2)], 2, -2, 0],
  ] as const)(
    'asks the page before a %s to another record at the same URL (row %#)',
    async (action, entries, index, move, depth) => {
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
              state: overlayEntryState({ record: move }, depth),
            });
        };
        return (
          <>
            <output data-testid='record'>{record}</output>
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
      expect(screen.getByRole('textbox')).toHaveValue('Draft');
    },
  );

  const sparseAt = (ids: readonly (string | undefined)[], depth: number) => {
    // A hole, not undefined: `[, 'A']` shows A first, while ['B', 'A'] shows B.
    const record = { ids: ids.map((id) => id) };
    ids.forEach((id, index) => {
      if (id === undefined) delete record.ids[index];
    });
    return {
      pathname: '/main/edit',
      state: depth > 0 ? overlayEntryState({ record }, depth) : { record },
    };
  };
  it.each([
    ['replace', [sparseAt([undefined, 'A'], 1)], 0, 2],
    ['pop', [sparseAt(['B', 'A'], 0), sparseAt([undefined, 'A'], 1)], 1, 0],
  ] as const)(
    'asks the page before a %s fills a hole in the page state with another record',
    async (action, entries, index, depth) => {
      const leave = vi.fn(() => false);
      function Page(): ReactElement {
        const location = useLocation();
        const navigate = useNavigate();
        const { ids } = (location.state as { record: { ids: string[] } })
          .record;
        const record = ids.find(Boolean) ?? '';
        const go = (): void => {
          if (action === 'pop') void navigate(-1);
          else
            void navigate(location, {
              replace: true,
              state: overlayEntryState({ record: { ids: ['B', 'A'] } }, depth),
            });
        };
        return (
          <>
            <output data-testid='record'>{record}</output>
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
      expect(screen.getByRole('textbox')).toHaveValue('Draft');
    },
  );

  it('compares page state by value and guards states an overlay entry cannot carry', () => {
    const page = { pathname: '/edit', search: '', hash: '' };
    const state = { record: { id: 1, tags: ['a'] } };
    // Browsers hand Back a structured clone of the stored state.
    const opened = structuredClone(overlayEntryState(state, 1));
    expect(
      isOverlayEntryChange({ ...page, state }, { ...page, state: opened }),
    ).toBe(true);
    expect(
      isOverlayEntryChange(
        { ...page, state: opened },
        { ...page, state: null },
      ),
    ).toBe(false);
    expect(
      isOverlayEntryChange(
        { ...page, state: null },
        { ...page, state: overlayEntryState(null, 1) },
      ),
    ).toBe(true);
    for (const other of ['record-a', ['a']])
      expect(
        isOverlayEntryChange(
          { ...page, state: other },
          { ...page, state: overlayEntryState(other, 1) },
        ),
      ).toBe(false);

    // A sparse array's hole is not the value in the same slot, in either direction.
    // eslint-disable-next-line no-sparse-arrays
    const holed = { ids: [, 'A'] };
    const filled = { ids: ['B', 'A'] };
    expect(
      isOverlayEntryChange(
        { ...page, state: overlayEntryState(holed, 1) },
        { ...page, state: overlayEntryState(filled, 2) },
      ),
    ).toBe(false);
    expect(
      isOverlayEntryChange(
        { ...page, state: overlayEntryState(filled, 1) },
        { ...page, state: holed },
      ),
    ).toBe(false);
    expect(
      isOverlayEntryChange(
        { ...page, state: holed },
        { ...page, state: structuredClone(overlayEntryState(holed, 1)) },
      ),
    ).toBe(true);

    // A cyclic state compares by value against its clone instead of overflowing the stack.
    const cyclic: Record<string, unknown> = { record: 'A' };
    cyclic.self = cyclic;
    const clone = (depth: number) =>
      structuredClone(
        depth > 0 ? overlayEntryState(cyclic, depth) : { ...cyclic },
      );
    expect(
      isOverlayEntryChange(
        { ...page, state: clone(1) },
        { ...page, state: clone(2) },
      ),
    ).toBe(true);
    expect(
      isOverlayEntryChange(
        { ...page, state: clone(1) },
        { ...page, state: clone(0) },
      ),
    ).toBe(true);
    const other = clone(0);
    (other.self as Record<string, unknown>).record = 'B';
    expect(
      isOverlayEntryChange(
        { ...page, state: clone(1) },
        { ...page, state: other },
      ),
    ).toBe(false);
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
