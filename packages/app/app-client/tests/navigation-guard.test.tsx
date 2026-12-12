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
  useNavigationGuard,
  type NavigationGuard,
} from '../src/navigation-guard.js';

function Editor({
  decide,
}: {
  readonly decide: NavigationGuard;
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
  readonly decide: NavigationGuard;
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
  it('lets a parent handle Back before the editor, but passes Forward to the editor', async () => {
    const leave = vi.fn(() => true);
    function Panel(): ReactElement {
      const [open, setOpen] = useState(true);
      const navigate = useNavigate();
      useNavigationGuard(
        (attempt) => {
          if (!open || attempt.action !== 'pop' || attempt.direction !== 'back')
            return true;
          setOpen(false);
          return false;
        },
        { priority: 1 },
      );
      return (
        <>
          {open && <span>Panel</span>}
          <button onClick={() => navigate(1)}>Forward</button>
          <Editor decide={leave} />
        </>
      );
    }
    render(
      <MemoryRouter
        initialEntries={['/list', '/edit', '/next']}
        initialIndex={1}
      >
        <LocationProbe />
        <NavigationGuardProvider>
          <Panel />
        </NavigationGuardProvider>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByText('Forward'));
    await waitFor(() =>
      expect(leave).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'pop', direction: 'forward' }),
      ),
    );
    expect(screen.getByText('Panel')).toBeInTheDocument();
    leave.mockClear();
    fireEvent.click(screen.getByText('Back'));
    await waitFor(() =>
      expect(screen.queryByText('Panel')).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(screen.getByTestId('outer-location')).toHaveTextContent('/next'),
    );
    expect(leave).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Back'));
    await waitFor(() =>
      expect(leave).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'pop', direction: 'back' }),
      ),
    );
  });

  it('handles each Back when a second gesture cancels a browser correction', async () => {
    window.history.replaceState({ idx: 0 }, '', '/list');
    const decide = vi.fn<NavigationGuard>(() => true);
    render(
      <BrowserRouter>
        <Example decide={decide} />
      </BrowserRouter>,
    );
    fireEvent.click(screen.getByText('Open'));
    fireEvent.click(await screen.findByText('Leave'));
    fireEvent.click(await screen.findByText('Open'));
    fireEvent.change(await screen.findByRole('textbox'), {
      target: { value: 'Draft' },
    });
    decide.mockClear().mockReturnValueOnce(false).mockReturnValueOnce(false);
    const go = window.history.go.bind(window.history);
    const correction = vi
      .spyOn(window.history, 'go')
      .mockImplementationOnce(() => {});
    try {
      act(() => go(-1));
      await waitFor(() => expect(correction).toHaveBeenCalledWith(1));
      act(() => go(-1));
      await waitFor(() => expect(decide).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(window.history.state.idx).toBe(3));
      expect(screen.getByRole('textbox')).toHaveValue('Draft');
      act(() => go(-1));
      await screen.findByText('Open');
      expect(window.history.state.idx).toBe(2);
      expect(decide.mock.calls.map(([attempt]) => attempt.direction)).toEqual([
        'back',
        'back',
        'back',
      ]);
    } finally {
      correction.mockRestore();
    }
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
      expect(decide).toHaveBeenCalledWith(
        expect.not.objectContaining({ direction: 'back' }),
      );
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
