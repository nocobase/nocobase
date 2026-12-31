import {
  ClientApplicationContext,
  divider,
  headerAction,
  hideItems,
  remaining,
  resolveHeaderActionsMenu,
  type AppClientBadge,
  type AppClientRegisteredHeaderAction,
  type ClientApplication,
} from '@nocobase/app-client';
import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import { MemoryRouter } from 'react-router';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  TestI18nProvider,
  createTestI18nRuntime,
} from '@nocobase/i18n/testing';
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  HeaderActionBar,
  HeaderActions,
} from '../../client/layouts/components/header-actions.js';
import enUS from '../../client/locales/en-US.js';
import { RouteTreeProvider } from '../../client/routing/route-context.js';
import { routeKey } from '../../client/routing/route-navigation.js';

const authentication = vi.hoisted(() => ({
  session: null as { user: { id: string } } | null,
}));

vi.mock('@nocobase/app-plugin-authentication/client', () => ({
  useAuthentication: () => ({ session: authentication.session }),
}));

vi.mock('../../client/layouts/components/user-menu.js', () => ({
  UserMenu: () => <button type='button'>Account</button>,
}));

const runtime = await createTestI18nRuntime({
  application: { namespace: '@nocobase/header-actions-test', resources: enUS },
  strict: false,
});

function I18n({ children }: { readonly children: ReactNode }) {
  return <TestI18nProvider runtime={runtime}>{children}</TestI18nProvider>;
}

/** A badge store a test changes while the bar is mounted, as a hook with its own data would. */
function badgeStore(initial: AppClientBadge | undefined) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    set(next: AppClientBadge | undefined) {
      value = next;
      for (const listener of listeners) listener();
    },
    useBadge: () =>
      useSyncExternalStore(
        (listener) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
        () => value,
      ),
  };
}

function action(
  name: string,
  badge?: () => AppClientBadge | undefined,
  component: ComponentType = () => <button type='button'>{name}</button>,
): AppClientRegisteredHeaderAction {
  return {
    name,
    order: 0,
    auth: 'required',
    packageName: '@example/plugin',
    source: 'plugin',
    component,
    ...(badge ? { badge } : {}),
  };
}

/** An action whose component renders nothing, as one the viewer cannot use does. */
const nothing = (name: string, badge?: () => AppClientBadge | undefined) =>
  action(name, badge, () => null);

function setWidth(width: number) {
  vi.stubGlobal('innerWidth', width);
  vi.stubGlobal('matchMedia', () => ({
    matches: width < 768,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

afterEach(() => vi.unstubAllGlobals());

const slotOf = (name: string) =>
  screen.getByRole('button', { name }).closest('[data-header-action]')!;

describe('header actions', () => {
  it('renders the actions in the given order before the account menu, with their badges', async () => {
    setWidth(1440);
    const inbox = badgeStore({ count: 4, tone: 'attention' });
    render(
      <HeaderActionBar
        actions={[
          action('assistant'),
          action('inbox', inbox.useBadge),
          action('hidden', () => undefined),
        ]}
      >
        <button type='button'>Account</button>
      </HeaderActionBar>,
      { wrapper: I18n },
    );
    const bar = screen.getByTestId('header-actions');
    expect(
      within(bar)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['assistant', 'inbox', 'hidden', 'Account']);
    const badge = slotOf('inbox').querySelector(
      '[data-slot="header-action-badge"]',
    );
    expect(badge).toHaveTextContent('4');
    expect(badge).toHaveAttribute('data-tone', 'attention');
    expect(badge).toHaveAttribute('aria-hidden', 'true');
    expect(
      slotOf('hidden').querySelector('[data-slot="header-action-badge"]'),
    ).toBeNull();

    act(() => inbox.set({ count: 0 }));
    expect(
      slotOf('inbox').querySelector('[data-slot="header-action-badge"]'),
    ).toBeNull();
    act(() => inbox.set({ count: 120 }));
    expect(
      slotOf('inbox').querySelector('[data-slot="header-action-badge"]'),
    ).toHaveTextContent('99+');
  });

  it('keeps the first action on a phone and moves the rest into More, which carries their counts', async () => {
    setWidth(390);
    const user = userEvent.setup();
    const mail = badgeStore({ count: 2 });
    render(
      <HeaderActionBar
        actions={[
          action('assistant'),
          action('inbox', () => ({ count: 3, tone: 'attention' })),
          action('mail', mail.useBadge),
          { ...action('settings'), placement: 'beforeAccount' },
        ]}
      />,
      { wrapper: I18n },
    );
    expect(screen.getByRole('button', { name: 'assistant' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /^inbox/ })).toBeNull();
    const more = screen.getByRole('button', { name: 'More actions' });
    expect(slotOf('settings').previousElementSibling).toContainElement(more);
    const moreBadge = more.querySelector('[data-slot="header-action-badge"]');
    expect(moreBadge).toHaveTextContent('5');
    expect(moreBadge).toHaveAttribute('data-tone', 'attention');
    // An action that needs the viewer to act before it works again turns the count red.
    act(() => mail.set({ count: 2, tone: 'danger' }));
    expect(moreBadge).toHaveAttribute('data-tone', 'danger');
    expect(moreBadge).toHaveClass('bg-destructive');

    await user.click(more);
    const popup = await screen.findByRole('dialog', { name: 'More actions' });
    expect(
      within(popup)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['inbox', 'mail']);
    act(() => mail.set(undefined));
    expect(moreBadge).toHaveTextContent('3');
  });

  it('closes More once a link inside it is followed', async () => {
    setWidth(390);
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <HeaderActionBar
          actions={[
            action('assistant'),
            action('inbox'),
            action('settings', undefined, () => (
              <a href='/settings'>settings</a>
            )),
          ]}
        />
      </MemoryRouter>,
      { wrapper: I18n },
    );
    const more = screen.getByRole('button', { name: 'More actions' });
    await user.click(more);
    const popup = await screen.findByRole('dialog', { name: 'More actions' });
    // A button inside keeps it open; a link closes it and returns focus to More.
    await user.click(within(popup).getByRole('button', { name: 'inbox' }));
    expect(screen.getByRole('dialog', { name: 'More actions' })).toBeVisible();
    const link = within(popup).getByRole('link', { name: 'settings' });
    link.addEventListener('click', (event) => event.preventDefault());
    await user.click(link);
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'More actions' })).toBeNull(),
    );
    expect(more).toHaveFocus();
  });

  it('folds by the actions that render something, never showing an empty More or the badge of a hidden action', () => {
    setWidth(390);
    const { unmount } = render(
      <HeaderActionBar
        actions={[
          action('assistant'),
          nothing('inbox', () => ({ count: 3 })),
          nothing('mail', () => ({ count: 2, tone: 'attention' })),
        ]}
      >
        <button type='button'>Account</button>
      </HeaderActionBar>,
      { wrapper: I18n },
    );
    const bar = screen.getByTestId('header-actions');
    expect(
      within(bar)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['assistant', 'Account']);
    expect(screen.queryByRole('button', { name: 'More actions' })).toBeNull();
    expect(bar.querySelector('[data-slot="header-action-badge"]')).toBeNull();
    expect(bar.querySelector('[data-header-action="inbox"]')).toBeNull();
    unmount();

    render(
      <HeaderActionBar
        actions={[
          nothing('assistant'),
          action('inbox', () => ({ count: 3 })),
          action('mail'),
        ]}
      />,
      { wrapper: I18n },
    );
    expect(screen.getByRole('button', { name: 'inbox' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'mail' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'More actions' })).toBeNull();
    expect(
      slotOf('inbox').querySelector('[data-slot="header-action-badge"]'),
    ).toHaveTextContent('3');
  });

  it('places an action once it renders, without mounting it again as it moves into More', async () => {
    setWidth(390);
    const user = userEvent.setup();
    let mounts = 0;
    let reveal = () => {};
    function Later() {
      const [ready, setReady] = useState(false);
      useEffect(() => {
        mounts += 1;
        reveal = () => setReady(true);
      }, []);
      return ready ? <button type='button'>later</button> : null;
    }
    render(
      <HeaderActionBar
        actions={[
          action('assistant'),
          action('inbox'),
          action('later', undefined, Later),
        ]}
      />,
      { wrapper: I18n },
    );
    expect(screen.getByRole('button', { name: 'inbox' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'More actions' })).toBeNull();
    act(() => reveal());
    await user.click(
      await screen.findByRole('button', { name: 'More actions' }),
    );
    const popup = await screen.findByRole('dialog', { name: 'More actions' });
    expect(
      within(popup)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['inbox', 'later']);
    expect(mounts).toBe(1);
  });

  it('hands focus to More when the focused action moves into it', async () => {
    setWidth(390);
    let reveal = () => {};
    function Later() {
      const [ready, setReady] = useState(false);
      useEffect(() => {
        reveal = () => setReady(true);
      }, []);
      return ready ? <button type='button'>later</button> : null;
    }
    render(
      <HeaderActionBar
        actions={[
          action('assistant'),
          action('inbox'),
          action('later', undefined, Later),
        ]}
      />,
      { wrapper: I18n },
    );
    screen.getByRole('button', { name: 'inbox' }).focus();
    expect(screen.getByRole('button', { name: 'inbox' })).toHaveFocus();
    act(() => reveal());
    // The bar learns that the action renders from a mutation observer, so the move lands after the reveal.
    const more = await screen.findByRole('button', { name: 'More actions' });
    expect(more).toHaveFocus();
  });

  it('leaves focus alone when an action that does not hold it moves into More', async () => {
    setWidth(390);
    let reveal = () => {};
    function Later() {
      const [ready, setReady] = useState(false);
      useEffect(() => {
        reveal = () => setReady(true);
      }, []);
      return ready ? <button type='button'>later</button> : null;
    }
    render(
      <HeaderActionBar
        actions={[
          action('assistant'),
          action('inbox'),
          action('later', undefined, Later),
        ]}
      />,
      { wrapper: I18n },
    );
    screen.getByRole('button', { name: 'assistant' }).focus();
    act(() => reveal());
    await screen.findByRole('button', { name: 'More actions' });
    expect(screen.getByRole('button', { name: 'assistant' })).toHaveFocus();
  });

  it('shows two actions on a phone without a More button', () => {
    setWidth(390);
    render(
      <HeaderActionBar actions={[action('assistant'), action('inbox')]} />,
      {
        wrapper: I18n,
      },
    );
    expect(screen.getByRole('button', { name: 'inbox' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'More actions' })).toBeNull();
  });
});

describe('signed-in state', () => {
  afterEach(() => {
    authentication.session = null;
  });

  function renderHeader() {
    const requiredBadge = vi.fn(() => ({ count: 4 }));
    const optionalBadge = vi.fn(() => ({ count: 1 }));
    const app = {
      runtime: {
        headerActions: [
          action('inbox', requiredBadge),
          { ...action('help', optionalBadge), auth: 'optional' as const },
        ],
      },
    } as unknown as ClientApplication;
    render(
      <ClientApplicationContext value={app}>
        <HeaderActions />
      </ClientApplicationContext>,
      { wrapper: I18n },
    );
    return { requiredBadge, optionalBadge };
  }

  it('shows a signed-out visitor only the optional actions, calling no badge hook', () => {
    setWidth(1440);
    const { requiredBadge, optionalBadge } = renderHeader();
    expect(screen.getByRole('button', { name: 'help' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'inbox' })).toBeNull();
    expect(requiredBadge).not.toHaveBeenCalled();
    expect(optionalBadge).not.toHaveBeenCalled();
    expect(
      screen
        .getByTestId('header-actions')
        .querySelector('[data-slot="header-action-badge"]'),
    ).toBeNull();
    expect(screen.getByRole('button', { name: 'Account' })).toBeVisible();
  });

  it('keeps route shortcuts and their badge hooks hidden while permissions are pending or denied', () => {
    setWidth(1440);
    authentication.session = { user: { id: '1' } };
    const componentLoader = async () => ({ default: () => null });
    const child: AppClientRegisteredRoute = {
      id: '@example/plugin:child',
      name: 'child',
      packageName: '@example/plugin',
      source: 'plugin',
      path: '/parent/child',
      auth: 'required',
      authz: 'skip',
      componentLoader,
    };
    const parent: AppClientRegisteredRoute = {
      ...child,
      id: '@example/plugin:parent',
      name: 'parent',
      path: '/parent',
      authz: 'unrestricted',
      children: [child],
    };
    const routes = [parent];
    const badge = vi.fn(() => ({ count: 4 }));
    const app = {
      runtime: {
        headerActions: [
          { ...action('shortcut', badge), routeId: child.id },
          action('help'),
        ],
      },
    } as unknown as ClientApplication;
    const header = (loading: boolean, denied: ReadonlySet<string>) => (
      <MemoryRouter>
        <ClientApplicationContext value={app}>
          <RouteTreeProvider routes={routes} access={{ loading, denied }}>
            <HeaderActions />
          </RouteTreeProvider>
        </ClientApplicationContext>
      </MemoryRouter>
    );
    const { rerender } = render(header(true, new Set()), { wrapper: I18n });
    expect(screen.getByRole('button', { name: 'help' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'shortcut' })).toBeNull();
    expect(badge).not.toHaveBeenCalled();

    rerender(header(false, new Set([routeKey(parent)])));
    expect(screen.queryByRole('button', { name: 'shortcut' })).toBeNull();
    expect(badge).not.toHaveBeenCalled();

    rerender(header(false, new Set()));
    expect(screen.getByRole('button', { name: 'shortcut' })).toBeVisible();
    expect(
      slotOf('shortcut').querySelector('[data-slot="header-action-badge"]'),
    ).toHaveTextContent('4');

    rerender(header(false, new Set([routeKey(child)])));
    expect(screen.queryByRole('button', { name: 'shortcut' })).toBeNull();
  });

  it('shows a signed-in person every action with its badge', () => {
    setWidth(1440);
    authentication.session = { user: { id: '1' } };
    const { requiredBadge, optionalBadge } = renderHeader();
    expect(
      within(screen.getByTestId('header-actions'))
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['inbox', 'help', 'Account']);
    expect(requiredBadge).toHaveBeenCalled();
    expect(optionalBadge).toHaveBeenCalled();
    expect(
      slotOf('inbox').querySelector('[data-slot="header-action-badge"]'),
    ).toHaveTextContent('4');
  });
});

/** The bar's visible sequence: action names, `|` for a divider, `More` and the account button. */
function barSequence(): string[] {
  // The ordinary actions and More share a row of their own.
  const items = [...screen.getByTestId('header-actions').children].flatMap(
    (child) =>
      child.getAttribute('data-slot') === 'header-actions-ordinary'
        ? [...child.children]
        : [child],
  );
  return items.map((child) =>
    child.getAttribute('data-slot') === 'header-action-divider'
      ? '|'
      : (child.getAttribute('data-header-action') ??
        (child.getAttribute('data-testid') === 'header-actions-more'
          ? 'More'
          : (child.textContent ?? ''))),
  );
}

describe('composed header actions', () => {
  const catalog = [
    action('assistant'),
    nothing('unavailable'),
    action('inbox'),
    { ...action('agent'), placement: 'beforeAccount' as const },
    action('tasks'),
    action('help'),
  ];
  const menu = resolveHeaderActionsMenu(catalog, [
    divider(),
    headerAction('assistant'),
    divider(),
    headerAction('unavailable'),
    divider(),
    headerAction('inbox'),
    headerAction('agent'),
    divider(),
    headerAction('tasks'),
    headerAction('help', { placement: 'beforeAccount' }),
    hideItems('help'),
    divider(),
  ]);

  it('draws dividers only between shown actions on a desktop', () => {
    setWidth(1440);
    render(
      <HeaderActionBar menu={menu}>
        <button type='button'>Account</button>
      </HeaderActionBar>,
      { wrapper: I18n },
    );
    expect(barSequence()).toEqual([
      'assistant',
      '|',
      'inbox',
      '|',
      'tasks',
      'agent',
      'Account',
    ]);
  });

  it('keeps dividers out of the phone More popover', async () => {
    setWidth(390);
    render(
      <HeaderActionBar menu={menu}>
        <button type='button'>Account</button>
      </HeaderActionBar>,
      { wrapper: I18n },
    );
    expect(barSequence()).toEqual([
      'assistant',
      '|',
      'More',
      'agent',
      'Account',
    ]);
    await userEvent.setup().click(screen.getByTestId('header-actions-more'));
    const popover = await screen.findByRole('dialog', { name: 'More actions' });
    expect(
      within(popover)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['inbox', 'tasks']);
    expect(
      popover.querySelector('[data-slot="header-action-divider"]'),
    ).toBeNull();
  });

  it('shows System settings as an optional header action only where the menu names it', () => {
    setWidth(1440);
    authentication.session = { user: { id: '1' } };
    const app = {
      runtime: {
        headerActions: [
          action('inbox'),
          { ...action('tasks'), visibility: 'optional' as const },
        ],
      },
    } as unknown as ClientApplication;
    const view = render(
      <MemoryRouter>
        <ClientApplicationContext value={app}>
          <HeaderActions systemSettings='optional' />
        </ClientApplicationContext>
      </MemoryRouter>,
      { wrapper: I18n },
    );
    expect(barSequence()).toEqual(['inbox', 'Account']);
    view.rerender(
      <MemoryRouter>
        <ClientApplicationContext value={app}>
          <HeaderActions
            systemSettings='optional'
            menu={[
              headerAction('systemSettings'),
              divider(),
              headerAction('tasks'),
              remaining(),
            ]}
          />
        </ClientApplicationContext>
      </MemoryRouter>,
    );
    expect(barSequence()).toEqual([
      'systemSettings',
      '|',
      'tasks',
      'inbox',
      'Account',
    ]);
    view.rerender(
      <MemoryRouter>
        <ClientApplicationContext value={app}>
          <HeaderActions systemSettings='default' />
        </ClientApplicationContext>
      </MemoryRouter>,
    );
    expect(barSequence()).toEqual(['inbox', 'systemSettings', 'Account']);
    authentication.session = null;
  });
});

it('keeps the sidebar settings entry out of the header', async () => {
  const { headerActions } = await import('../../client/header-actions.js');
  expect(
    headerActions.some((action) => action.routeId === 'app:settingsHome'),
  ).toBe(false);
});
