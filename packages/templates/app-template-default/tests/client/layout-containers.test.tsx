import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppSidebarProvider } from '../../client/layouts/components/app-sidebar.js';
import { LayoutHeader } from '../../client/layouts/components/layout-header.js';
import {
  createAppSidebarPreferenceStore,
  SidebarPreferenceProvider,
} from '../../client/layouts/use-sidebar-preference.js';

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

describe('the shell beside a phone keyboard', () => {
  class FakeViewport extends EventTarget {
    height = 800;
    offsetTop = 0;
    scale = 1;
    move(next: { height: number; offsetTop: number }) {
      Object.assign(this, next);
      act(() => {
        this.dispatchEvent(new Event('resize'));
      });
    }
  }
  let viewport: FakeViewport;
  let phone = true;
  const store = createAppSidebarPreferenceStore('/layout-containers');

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

  function renderShell() {
    const view = render(
      <SidebarPreferenceProvider value={store}>
        <AppSidebarProvider>
          <LayoutHeader>Header</LayoutHeader>
        </AppSidebarProvider>
      </SidebarPreferenceProvider>,
    );
    const shell = view.container.querySelector<HTMLElement>(
      '[data-slot="sidebar-wrapper"]',
    )!;
    return { ...view, shell };
  }

  it('takes the dynamic viewport height instead of the static one', () => {
    const { shell } = renderShell();
    expect(shell).toHaveClass('h-dvh', 'min-h-0');
    expect(shell).not.toHaveClass('h-svh');
  });

  it('covers only the visible area while the keyboard shrinks just the visual viewport, then lets go', () => {
    const { shell } = renderShell();
    expect(shell.style.position).toBe('');

    viewport.move({ height: 420, offsetTop: 260 });
    expect(shell).toHaveAttribute('data-keyboard');
    expect(shell.style).toMatchObject({
      position: 'fixed',
      top: '260px',
      left: '0px',
      right: '0px',
      height: '420px',
    });

    // Safari scrolls the visual viewport further to reveal the focused field.
    viewport.offsetTop = 300;
    act(() => {
      viewport.dispatchEvent(new Event('scroll'));
    });
    expect(shell.style.top).toBe('300px');

    viewport.move({ height: 800, offsetTop: 0 });
    expect(shell).not.toHaveAttribute('data-keyboard');
    expect(shell.getAttribute('style')).not.toMatch(
      /position|top|left|right|height/,
    );
  });

  it('leaves the shell alone where the layout viewport shrinks with the keyboard, and on a desktop', () => {
    const { shell } = renderShell();
    // Android Chrome under `interactive-widget=resizes-content`: the window shrinks too.
    vi.stubGlobal('innerHeight', 420);
    viewport.move({ height: 420, offsetTop: 0 });
    expect(shell).not.toHaveAttribute('data-keyboard');
    expect(shell.style.position).toBe('');

    phone = false;
    vi.stubGlobal('innerHeight', 800);
    viewport.move({ height: 420, offsetTop: 260 });
    expect(shell).not.toHaveAttribute('data-keyboard');
    expect(shell.style.position).toBe('');
  });

  it('removes everything it set when the shell unmounts with the keyboard open', () => {
    const { shell, unmount } = renderShell();
    viewport.move({ height: 420, offsetTop: 260 });
    expect(shell.style.position).toBe('fixed');
    unmount();
    expect(shell).not.toHaveAttribute('data-keyboard');
    expect(shell.getAttribute('style')).not.toMatch(
      /position|top|left|right|height/,
    );
  });
});
