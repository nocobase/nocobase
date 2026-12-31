import {
  collapseSettingsNavigation,
  SETTINGS_GROUP,
} from '../../client/lib/navigation-transform.js';
import {
  createAppSidebarPreferenceStore,
  SidebarPreferenceProvider,
} from '../../client/layouts/use-sidebar-preference.js';
import type { AppClientRegisteredRoute } from '@nocobase/app-client/plugins';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  TestI18nProvider,
  createTestI18nRuntime,
} from '@nocobase/i18n/testing';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  routeKey,
  type RouteNavigationItem,
} from '../../client/routing/route-navigation.js';
import {
  AppSidebar,
  AppSidebarProvider,
  AppSidebarToggle,
} from '../../client/layouts/components/app-sidebar.js';
import {
  NavigationMenu,
  type NavigationBadges,
} from '../../client/layouts/components/navigation-menu.js';

// Navigation titles are route data, not keys any namespace owns: the menu translates each through its package's
// namespace with the title itself as `defaultValue`, so the runtime is not strict.
const runtime = await createTestI18nRuntime({ strict: false });

function I18n({ children }: { readonly children: ReactNode }) {
  return <TestI18nProvider runtime={runtime}>{children}</TestI18nProvider>;
}

const sidebarPreference = createAppSidebarPreferenceStore('/main');

const preferenceKey = 'nocobase:sidebar:collapsed:app:/main';

function setCollapsed(collapsed: boolean) {
  localStorage.setItem(preferenceKey, String(collapsed));
  window.dispatchEvent(
    new Event('nocobase:sidebar-preference-change:app:/main'),
  );
}

function page(name: string): AppClientRegisteredRoute {
  return {
    name,
    id: name,
    path: `/${name}`,
    auth: 'required',
    packageName: 'test',
    source: 'application',
    navigation: { title: name },
    componentLoader: async () => ({ default: () => null }),
  };
}

const child = page('child');
const sibling = page('sibling');

function shell(
  items: readonly RouteNavigationItem[],
  selectedKey?: string,
  sections = true,
  badges?: NavigationBadges,
) {
  return (
    <MemoryRouter>
      <SidebarPreferenceProvider value={sidebarPreference}>
        <AppSidebarProvider>
          <AppSidebar label='Navigation'>
            <NavigationMenu
              items={items}
              label='Menu'
              selectedKey={selectedKey}
              sections={sections}
              badges={badges}
            />
          </AppSidebar>
          <AppSidebarToggle />
        </AppSidebarProvider>
      </SidebarPreferenceProvider>
    </MemoryRouter>
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});
afterEach(() => vi.unstubAllGlobals());

describe.each([
  { title: 'navigation group', clickable: false },
  { title: 'clickable parent', clickable: true },
])('$title', ({ clickable }) => {
  const item: RouteNavigationItem = {
    route: {
      ...page('Group'),
      componentLoader: clickable ? page('Group').componentLoader : undefined,
    },
    children: [
      { route: child, children: [] },
      { route: sibling, children: [] },
    ],
  };
  // The collapsible form: a clickable parent always, and a group without a page when sections are off or it is
  // nested. A top-level group without a page is a section, covered below.
  const tree = (selectedKey: string | undefined) =>
    shell([item], selectedKey, false);
  function toggle() {
    return screen.getByRole('button', { name: 'Group' });
  }
  function expectExpanded(expanded: boolean) {
    expect(toggle()).toHaveAttribute('aria-expanded', String(expanded));
  }

  it('keeps an active group open when navigating to another group', () => {
    const { rerender } = render(tree(routeKey(child)), { wrapper: I18n });
    expectExpanded(true);
    rerender(tree('elsewhere'));
    expectExpanded(true);
  });

  it('preserves a manually expanded group across navigation', async () => {
    const user = userEvent.setup();
    const { rerender } = render(tree('elsewhere'), { wrapper: I18n });
    await user.click(toggle());
    expectExpanded(true);
    rerender(tree('another-page'));
    expectExpanded(true);
    rerender(tree(routeKey(child)));
    rerender(tree('elsewhere'));
    expectExpanded(true);
  });

  it('preserves manual collapse until navigating into the group', async () => {
    const user = userEvent.setup();
    const { rerender } = render(tree(routeKey(child)), { wrapper: I18n });
    await user.click(toggle());
    expectExpanded(false);
    rerender(tree(routeKey(child)));
    expectExpanded(false);
    rerender(tree('elsewhere'));
    expectExpanded(false);
    rerender(tree(routeKey(sibling)));
    expectExpanded(true);
  });
});

describe('sections', () => {
  const group: RouteNavigationItem = {
    route: { ...page('Group'), componentLoader: undefined },
    children: [
      { route: child, children: [] },
      { route: sibling, children: [] },
    ],
  };

  it('draws a top-level group without a page as a heading over entries always shown', () => {
    render(shell([{ route: page('Home'), children: [] }, group], 'elsewhere'), {
      wrapper: I18n,
    });
    expect(screen.getByText('Group')).toHaveAttribute(
      'data-sidebar',
      'group-label',
    );
    expect(
      screen.queryByRole('button', { name: 'Group' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'child' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'sibling' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Home' })).toBeVisible();
  });

  it('keeps a group divided into sections as one collapsible entry', () => {
    const divided: RouteNavigationItem = {
      route: { ...page('Flows'), componentLoader: undefined },
      children: [
        {
          section: true,
          route: { ...page('Business'), componentLoader: undefined },
          children: [{ route: child, children: [] }],
        },
      ],
    };
    render(shell([divided], routeKey(child)), { wrapper: I18n });
    expect(screen.getByRole('button', { name: 'Flows' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByRole('group', { name: 'Business' })).toBeVisible();
  });

  it('shows a section entries as icons, not a popup, in the collapsed sidebar', () => {
    setCollapsed(true);
    render(shell([group], routeKey(child)), { wrapper: I18n });
    const link = screen.getByRole('link', { name: 'child' });
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(
      screen.queryByRole('button', { name: 'Group' }),
    ).not.toBeInTheDocument();
  });
});

it('marks the selected page with the selected navigation colors', () => {
  render(
    shell([{ route: page('Home'), children: [] }], routeKey(page('Home'))),
    {
      wrapper: I18n,
    },
  );
  const link = screen.getByRole('link', { name: 'Home' });
  expect(link).toHaveAttribute('aria-current', 'page');
  expect(link).toHaveAttribute('data-active');
  expect(link).toHaveClass(
    'data-active:bg-sidebar-primary',
    'data-active:text-sidebar-primary-foreground',
  );
});

describe('entry counts', () => {
  const entries: RouteNavigationItem[] = [
    { route: page('inbox'), children: [] },
    { route: page('approvals'), children: [] },
    { route: page('runs'), children: [] },
    { route: page('archive'), children: [] },
  ];
  const badges: NavigationBadges = {
    inbox: 5,
    approvals: 120,
    runs: { count: 2, live: true, hint: '2 running' },
    archive: 0,
  };

  it('shows a count beside its entry, in the entry name, and nothing at zero', () => {
    render(shell(entries, undefined, true, badges), { wrapper: I18n });
    const inbox = screen.getByRole('link', { name: 'inbox · 5' });
    const badge = inbox.parentElement?.querySelector(
      '[data-slot="sidebar-menu-badge"]',
    );
    expect(badge).toHaveTextContent('5');
    expect(badge).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('link', { name: 'approvals · 120' })).toBeVisible();
    expect(
      screen
        .getByRole('link', { name: 'approvals · 120' })
        .parentElement?.querySelector('[data-slot="sidebar-menu-badge"]'),
    ).toHaveTextContent('99+');
    const archive = screen.getByRole('link', { name: 'archive' });
    expect(
      archive.parentElement?.querySelector('[data-slot="sidebar-menu-badge"]'),
    ).toBeNull();
  });

  it('shows the count a route declares, nothing at zero or none, and lets the layout replace it', () => {
    const declared = (
      name: string,
      badge: { count: number; tone?: 'attention' | 'danger' } | undefined,
    ): RouteNavigationItem => ({
      route: {
        ...page(name),
        navigation: { title: name, badge: () => badge },
      },
      children: [],
    });
    const items = [
      declared('mail', { count: 3, tone: 'attention' }),
      declared('tasks', { count: 0 }),
      declared('drafts', undefined),
      declared('alerts', { count: 7 }),
      declared('reconnect', { count: 1, tone: 'danger' }),
    ];
    const badgeOf = (name: string) =>
      screen
        .getByRole('link', { name })
        .parentElement?.querySelector('[data-slot="sidebar-menu-badge"]');
    const { unmount } = render(shell(items), { wrapper: I18n });
    expect(badgeOf('mail · 3')).toHaveTextContent('3');
    expect(badgeOf('mail · 3')).toHaveClass('bg-primary');
    expect(badgeOf('tasks')).toBeNull();
    expect(badgeOf('drafts')).toBeNull();
    expect(badgeOf('alerts · 7')).not.toHaveClass('bg-primary');
    // Something that stops working until the viewer acts is red.
    expect(badgeOf('reconnect · 1')).toHaveClass('text-destructive');
    unmount();
    render(shell(items, undefined, true, { alerts: 2, mail: 0 }), {
      wrapper: I18n,
    });
    expect(badgeOf('alerts · 2')).toHaveTextContent('2');
    expect(badgeOf('mail')).toBeNull();
  });

  it('names work under way by its hint', () => {
    render(shell(entries, undefined, true, badges), { wrapper: I18n });
    const runs = screen.getByRole('link', { name: 'runs · 2 running' });
    expect(
      runs.parentElement?.querySelector('[data-slot="sidebar-menu-badge"]'),
    ).toHaveAttribute('title', '2 running');
  });

  describe('in sub-menus', () => {
    const counted = (name: string, count: number): RouteNavigationItem => ({
      route: {
        ...page(name),
        navigation: { title: name, badge: () => ({ count }) },
      },
      children: [],
    });
    const group = (
      name: string,
      children: RouteNavigationItem[],
      section = false,
    ): RouteNavigationItem => ({
      route: { ...page(name), componentLoader: undefined },
      children,
      ...(section ? { section: true } : {}),
    });
    const mail = group('Mail', [
      counted('unread', 7),
      counted('flagged', 0),
      group('Folders', [counted('starred', 3)]),
    ]);
    const work = group('Work', [
      group('Queue', [counted('assigned', 4)], true),
    ]);
    const subBadgeOf = (name: string) =>
      screen
        .getByRole('link', { name })
        .querySelector('[data-slot="navigation-sub-badge"]');

    it('shows the counts of a section and a nested menu once expanded, nothing at zero', async () => {
      const user = userEvent.setup();
      // With sections on, Mail is a heading over its entries and Work a menu holding a section.
      render(shell([mail, work], routeKey(counted('assigned', 4).route)), {
        wrapper: I18n,
      });
      expect(subBadgeOf('assigned · 4')).toHaveTextContent('4');
      expect(
        screen
          .getByRole('link', { name: 'unread · 7' })
          .parentElement?.querySelector('[data-slot="sidebar-menu-badge"]'),
      ).toHaveTextContent('7');
      expect(screen.queryByRole('link', { name: /starred/ })).toBeNull();
      await user.click(screen.getByRole('button', { name: 'Folders' }));
      expect(subBadgeOf('starred · 3')).toHaveTextContent('3');
      expect(subBadgeOf('starred · 3')).toHaveAttribute('aria-hidden', 'true');
    });

    it('shows the counts of a collapsible menu once expanded, and lets the layout replace them, with 0 hiding one', async () => {
      const user = userEvent.setup();
      render(shell([mail], undefined, false, { unread: 0, flagged: 2 }), {
        wrapper: I18n,
      });
      expect(screen.queryByRole('link', { name: /unread/ })).toBeNull();
      await user.click(screen.getByRole('button', { name: 'Mail' }));
      expect(subBadgeOf('unread')).toBeNull();
      expect(subBadgeOf('flagged · 2')).toHaveTextContent('2');
    });

    // A page that also has a sub-menu: Inbox at the top level, holding Threads, itself a page with its own entries.
    const parentPages: RouteNavigationItem = {
      route: {
        ...page('Inbox'),
        navigation: { title: 'Inbox', badge: () => ({ count: 5 }) },
      },
      children: [
        {
          route: {
            ...page('Threads'),
            navigation: {
              title: 'Threads',
              badge: () => ({ count: 3, tone: 'attention' }),
            },
          },
          children: [counted('mentions', 1)],
        },
      ],
    };

    it('shows the count of a page that has a sub-menu, at the top level and nested', async () => {
      const user = userEvent.setup();
      render(shell([parentPages], undefined, false), { wrapper: I18n });
      const inbox = screen.getByRole('link', { name: 'Inbox · 5' });
      expect(inbox).toHaveAttribute('href', '/Inbox');
      expect(
        inbox.parentElement?.querySelector('[data-slot="sidebar-menu-badge"]'),
      ).toHaveTextContent('5');
      await user.click(screen.getByRole('button', { name: 'Inbox' }));
      const threads = screen.getByRole('link', { name: 'Threads · 3' });
      expect(threads).toHaveAttribute('href', '/Threads');
      expect(subBadgeOf('Threads · 3')).toHaveTextContent('3');
      await user.click(screen.getByRole('button', { name: 'Threads' }));
      expect(subBadgeOf('mentions · 1')).toHaveTextContent('1');
    });

    it('lets the layout hide a parent page count with 0', async () => {
      const user = userEvent.setup();
      render(shell([parentPages], undefined, false, { Inbox: 0, Threads: 0 }), {
        wrapper: I18n,
      });
      const inbox = screen.getByRole('link', { name: 'Inbox' });
      expect(
        inbox.parentElement?.querySelector('[data-slot="sidebar-menu-badge"]'),
      ).toBeNull();
      await user.click(screen.getByRole('button', { name: 'Inbox' }));
      expect(subBadgeOf('Threads')).toBeNull();
    });

    it('marks a parent page with a dot and names it with its count in the collapsed sidebar', async () => {
      setCollapsed(true);
      const user = userEvent.setup();
      render(shell([parentPages], undefined, false), { wrapper: I18n });
      const inbox = screen.getByRole('link', { name: 'Inbox · 5' });
      expect(
        inbox.parentElement?.querySelector(
          '[data-slot="navigation-badge-dot"]',
        ),
      ).not.toBeNull();
      fireEvent.mouseEnter(inbox);
      const popup = screen.getByRole('dialog', { name: 'Inbox' });
      fireEvent.mouseLeave(inbox, { relatedTarget: popup });
      await user.hover(popup);
      expect(
        within(popup)
          .getByRole('link', { name: 'Threads · 3' })
          .parentElement?.querySelector('[data-slot="sidebar-menu-badge"]'),
      ).toHaveTextContent('3');
    });

    it('shows the counts in the collapsed sidebar popup, nested ones included', async () => {
      setCollapsed(true);
      const user = userEvent.setup();
      render(shell([mail], undefined, false), { wrapper: I18n });
      const trigger = screen.getByRole('button', { name: 'Mail' });
      fireEvent.mouseEnter(trigger);
      const popup = screen.getByRole('dialog', { name: 'Mail' });
      fireEvent.mouseLeave(trigger, { relatedTarget: popup });
      await user.hover(popup);
      expect(
        within(popup)
          .getByRole('link', { name: 'unread · 7' })
          .parentElement?.querySelector('[data-slot="sidebar-menu-badge"]'),
      ).toHaveTextContent('7');
      await user.click(within(popup).getByText('Folders'));
      expect(
        within(popup)
          .getByRole('link', { name: 'starred · 3' })
          .querySelector('[data-slot="navigation-sub-badge"]'),
      ).toHaveTextContent('3');
    });
  });

  it('marks a counted entry with a dot and its count in the tooltip when collapsed', async () => {
    setCollapsed(true);
    const user = userEvent.setup();
    render(shell(entries, undefined, true, badges), { wrapper: I18n });
    const inbox = screen.getByRole('link', { name: 'inbox · 5' });
    expect(
      inbox.parentElement?.querySelector('[data-slot="navigation-badge-dot"]'),
    ).not.toBeNull();
    expect(
      screen
        .getByRole('link', { name: 'archive' })
        .parentElement?.querySelector('[data-slot="navigation-badge-dot"]'),
    ).toBeNull();
    await user.hover(inbox);
    expect(screen.getByRole('tooltip')).toHaveTextContent('inbox · 5');
  });
});

describe('collapsed navigation', () => {
  beforeEach(() => setCollapsed(true));

  // A group's popup belongs to the collapsible form, so these render without sections.
  function show(item: RouteNavigationItem, selectedKey = routeKey(child)) {
    return render(shell([item], selectedKey, false), { wrapper: I18n });
  }

  it('shows a leaf label immediately on hover and dismisses it on leave', async () => {
    const user = userEvent.setup();
    show({ route: page('Home'), children: [] });
    const link = screen.getByRole('link', { name: 'Home' });
    await user.hover(link);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Home');
    expect(link).not.toHaveAttribute('title');
    await user.unhover(link);
    await waitFor(() =>
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument(),
    );
  });

  it.each([false, true])(
    'opens a group list immediately on hover (clickable parent: %s)',
    async (clickable) => {
      const user = userEvent.setup();
      show({
        route: {
          ...page('Group'),
          componentLoader: clickable
            ? page('Group').componentLoader
            : undefined,
        },
        children: [{ route: child, children: [] }],
      });
      const trigger = screen.getByRole(clickable ? 'link' : 'button', {
        name: 'Group',
      });
      // The group holding the selected page is highlighted.
      expect(trigger).toHaveAttribute('data-active');
      fireEvent.mouseEnter(trigger);
      const popup = screen.getByRole('dialog', { name: 'Group' });
      const link = within(popup).getByRole('link', { name: 'child' });
      expect(link).toHaveAttribute('aria-current', 'page');
      expect(link).toHaveAttribute('href', '/child');
      // user-event omits mouseleave.relatedTarget; with zero close delay and
      // JSDOM's empty rectangles, safePolygon would close before pointer entry.
      fireEvent.mouseLeave(trigger, { relatedTarget: popup });
      await user.hover(popup);
      await user.click(link);
      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
      );
    },
  );

  it('opens on keyboard focus and closes with Escape', async () => {
    const user = userEvent.setup();
    show({
      route: { ...page('Group'), componentLoader: undefined },
      children: [{ route: child, children: [] }],
    });
    // The brand link comes first in the sidebar.
    await user.tab();
    await user.tab();
    expect(await screen.findByRole('dialog', { name: 'Group' })).toBeVisible();
    await user.tab();
    expect(screen.getByRole('link', { name: 'child' })).toHaveFocus();
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });

  it('keeps a parent link navigable and expands nested groups inside the popup', async () => {
    const user = userEvent.setup();
    show({
      route: page('Parent'),
      children: [
        {
          route: { ...page('Nested'), componentLoader: undefined },
          children: [{ route: sibling, children: [] }],
        },
      ],
    });
    const parent = screen.getByRole('link', { name: 'Parent' });
    expect(parent).toHaveAttribute('href', '/Parent');
    fireEvent.mouseEnter(parent);
    const popup = screen.getByRole('dialog', { name: 'Parent' });
    fireEvent.mouseLeave(parent, { relatedTarget: popup });
    await user.hover(popup);
    await user.click(within(popup).getByText('Nested'));
    expect(within(popup).getByRole('link', { name: 'sibling' })).toBeVisible();
    await user.click(parent);
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });

  it('does not reopen an old popup after expanding and collapsing the sidebar', async () => {
    const user = userEvent.setup();
    show(
      {
        route: { ...page('Group'), componentLoader: undefined },
        children: [{ route: child, children: [] }],
      },
      'elsewhere',
    );
    await user.hover(screen.getByRole('button', { name: 'Group' }));
    expect(await screen.findByRole('dialog')).toBeVisible();
    act(() => setCollapsed(false));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    act(() => setCollapsed(true));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it.each(['expanded', 'mobile'])(
    'does not add hover overlays when %s',
    async (mode) => {
      if (mode === 'expanded') setCollapsed(false);
      else vi.stubGlobal('innerWidth', 390);
      const user = userEvent.setup();
      show({ route: page('Home'), children: [] });
      if (mode === 'mobile')
        await user.click(
          screen.getByRole('button', { name: 'Open navigation' }),
        );
      await user.hover(screen.getByRole('link', { name: 'Home' }));
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      expect(
        screen.queryByRole('dialog', { name: 'Home' }),
      ).not.toBeInTheDocument();
    },
  );
});

describe('sidebar shell', () => {
  it('collapses from the header toggle into the shared preference', async () => {
    const user = userEvent.setup();
    render(shell([{ route: page('Home'), children: [] }]), { wrapper: I18n });
    const sidebar = screen.getByRole('complementary', { name: 'Navigation' });
    await user.click(
      screen.getByRole('button', { name: 'Collapse navigation' }),
    );
    expect(localStorage.getItem(preferenceKey)).toBe('true');
    expect(sidebar.closest('[data-state]')).toHaveAttribute(
      'data-state',
      'collapsed',
    );
    expect(
      screen.getByRole('button', { name: 'Expand navigation' }),
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('ignores Ctrl/Cmd+B, leaving the key to whatever is focused', async () => {
    const user = userEvent.setup();
    const onKeyDown = vi.fn<(key: string) => void>();
    render(
      <>
        {shell([{ route: page('Home'), children: [] }])}
        <textarea
          aria-label='Editor'
          onKeyDown={(event) => onKeyDown(event.key)}
        />
      </>,
      { wrapper: I18n },
    );
    await user.click(screen.getByRole('textbox', { name: 'Editor' }));
    await user.keyboard('{Control>}b{/Control}');
    await user.keyboard('{Meta>}b{/Meta}');
    expect(onKeyDown.mock.calls.filter(([key]) => key === 'b')).toHaveLength(2);
    expect(localStorage.getItem(preferenceKey)).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Collapse navigation' }),
    ).toBeInTheDocument();
  });

  it('opens the phone sheet with a translated title and closes it on navigation', async () => {
    vi.stubGlobal('innerWidth', 390);
    const user = userEvent.setup();
    render(shell([{ route: page('Home'), children: [] }]), { wrapper: I18n });
    await user.click(screen.getByRole('button', { name: 'Open navigation' }));
    const sheet = await screen.findByRole('dialog', { name: 'Navigation' });
    expect(sheet).toHaveAttribute('data-sidebar', 'sidebar');
    await user.click(within(sheet).getByRole('link', { name: 'Home' }));
    // A followed link removes the drawer at once, without waiting for its exit animation.
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Open navigation' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Close navigation',
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });

  it('swipes the phone sheet out through the start edge, following a language switch', async () => {
    vi.stubGlobal('innerWidth', 390);
    const user = userEvent.setup();
    const switched = await createTestI18nRuntime({
      strict: false,
      application: {
        namespace: '@nocobase/test-app',
        resources: {
          'en-US': () => Promise.resolve({}),
          'fa-IR': () => Promise.resolve({}),
        },
      },
    });
    render(
      <TestI18nProvider runtime={switched}>
        {shell([{ route: page('Home'), children: [] }])}
      </TestI18nProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Open navigation' }));
    const sheet = await screen.findByRole('dialog', { name: 'Navigation' });
    expect(sheet).toHaveAttribute('data-swipe-direction', 'left');
    await act(() => switched.changeLanguage('fa-IR'));
    expect(sheet).toHaveAttribute('data-swipe-direction', 'right');
    await act(() => switched.changeLanguage('en-US'));
    expect(sheet).toHaveAttribute('data-swipe-direction', 'left');
  });
});

it.each(['expanded', 'collapsed', 'mobile'])(
  'separates settings from business links in the %s sidebar',
  async (mode) => {
    if (mode === 'collapsed') setCollapsed(true);
    if (mode === 'mobile') vi.stubGlobal('innerWidth', 390);
    const settingsHome = { ...page('settingsHome'), navigation: undefined };
    const users = page('Users');
    const settings = {
      route: {
        ...page(SETTINGS_GROUP),
        navigation: { title: 'System settings' },
        componentLoader: undefined,
        children: [settingsHome, users],
      },
      children: [
        { route: settingsHome, children: [] },
        { route: users, children: [] },
      ],
    };
    const business = [
      { route: page('Home'), children: [] },
      { route: page('Projects'), children: [] },
    ];
    const items = collapseSettingsNavigation([...business, settings]);
    render(shell(items), { wrapper: I18n });
    if (mode === 'mobile')
      fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }));
    const home = await screen.findByRole('link', { name: 'Home' });
    const projects = screen.getByRole('link', { name: 'Projects' });
    const configuration = screen.getByRole('link', { name: 'System settings' });
    expect(home.closest('ul')).toBe(projects.closest('ul'));
    expect(configuration.closest('ul')).not.toBe(home.closest('ul'));
    expect(configuration).toHaveAttribute('href', '/settingsHome');
    expect(
      collapseSettingsNavigation([...business, { ...settings, children: [] }]),
    ).toEqual(business);
  },
);
