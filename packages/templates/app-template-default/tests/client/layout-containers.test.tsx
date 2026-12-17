import { act, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AppSidebarProvider } from '../../client/layouts/components/app-sidebar.js';
import { LayoutHeader } from '../../client/layouts/components/layout-header.js';
import {
  createAppSidebarPreferenceStore,
  SidebarPreferenceProvider,
} from '../../client/layouts/use-sidebar-preference.js';

function stubViewport({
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

it('renders arbitrary header content and native attributes without providers', () => {
  render(
    <LayoutHeader aria-label='Tools' className='justify-end'>
      <input aria-label='Search' />
    </LayoutHeader>,
  );
  expect(screen.getByRole('banner', { name: 'Tools' })).toHaveClass(
    'justify-end',
  );
  expect(screen.getByRole('textbox', { name: 'Search' })).toBeVisible();
});

it('pins the application shell to the visual viewport when a phone keyboard shrinks only visualViewport', () => {
  const viewport = stubViewport({
    matches: true,
    innerHeight: 844,
    height: 844,
    offsetTop: 0,
  });
  const store = createAppSidebarPreferenceStore('/main');
  const { container } = render(
    <SidebarPreferenceProvider value={store}>
      <AppSidebarProvider>
        <div>content</div>
      </AppSidebarProvider>
    </SidebarPreferenceProvider>,
  );
  const wrapper = container.querySelector<HTMLDivElement>(
    '[data-slot="sidebar-wrapper"]',
  )!;
  expect(wrapper).toHaveClass('h-dvh', 'min-h-0');
  expect(wrapper.style.position).toBe('');

  act(() => {
    viewport.height = 460;
    viewport.offsetTop = 180;
    viewport.emit('resize');
  });
  expect(wrapper.style.position).toBe('fixed');
  expect(wrapper.style.top).toBe('180px');
  expect(wrapper.style.height).toBe('460px');
  expect(wrapper.dataset.keyboard).toBe('');

  act(() => {
    viewport.height = 844;
    viewport.offsetTop = 0;
    viewport.emit('resize');
  });
  expect(wrapper.style.position).toBe('');
  expect(wrapper.style.top).toBe('');
  expect(wrapper.style.height).toBe('');
  expect(wrapper.dataset.keyboard).toBeUndefined();
});

it('leaves the shell unpinned when layout and visual viewports shrink together', () => {
  stubViewport({
    matches: true,
    innerHeight: 460,
    height: 460,
    offsetTop: 0,
  });
  const store = createAppSidebarPreferenceStore('/main');
  const { container } = render(
    <SidebarPreferenceProvider value={store}>
      <AppSidebarProvider>
        <div>content</div>
      </AppSidebarProvider>
    </SidebarPreferenceProvider>,
  );
  const wrapper = container.querySelector<HTMLDivElement>(
    '[data-slot="sidebar-wrapper"]',
  )!;
  expect(wrapper.style.position).toBe('');
  expect(wrapper.style.height).toBe('');
  expect(wrapper.dataset.keyboard).toBeUndefined();
});
