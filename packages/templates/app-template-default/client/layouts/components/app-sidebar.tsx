import { useTranslation } from '@nocobase/i18n/client';
import { flushSync } from 'react-dom';
import { useHref, useNavigate } from 'react-router';
import { PanelLeft, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';

import { Button } from '#components/ui/button';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '#components/ui/drawer';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from '#components/ui/sidebar';
import { TooltipProvider } from '#components/ui/tooltip';
import { useShellConfig } from '#lib/shell-config';

import { useSidebarPreference } from '../use-sidebar-preference.js';
import { AppBrand } from './app-brand.js';

// The layouts compose shadcn's Sidebar without editing `components/ui/sidebar.tsx`, so the primitive stays as the
// shadcn CLI writes it and can be updated from the registry. Everything the template needs differently is done here.

/**
 * The shell's sidebar state: shadcn's provider, with the desktop icon mode kept in the shared sidebar preference
 * (`use-sidebar-preference.ts`) so every layout of this application opens it the same way. Whether the phone's sheet is
 * open stays local to the layout.
 */
export function AppSidebarProvider({
  children,
}: {
  readonly children: ReactNode;
}): ReactElement {
  const [collapsed, setCollapsed] = useSidebarPreference();
  const fitKeyboard = useShellKeyboardFit();
  useSuppressSidebarShortcut();
  return (
    <SidebarProvider
      ref={fitKeyboard}
      open={!collapsed}
      onOpenChange={(open) => setCollapsed(!open)}
      // Both themes paint the sidebar with the card color. Beside the desktop `inset` variant the sidebar is the ground
      // the page's card is raised over, so it takes the page background there, and its selection tint follows it.
      className='min-h-0 h-dvh bg-background md:has-data-[variant=inset]:[--sidebar-primary:color-mix(in_srgb,var(--primary)_8%,var(--background))] md:has-data-[variant=inset]:[--sidebar:var(--background)]'
      // shadcn's 16rem in spacing units, so a density preset that changes the unit scales the sidebar together with
      // the items inside it (the provider's documented width override).
      style={
        {
          '--sidebar-width': 'calc(var(--spacing) * 64)',
          '--sidebar-width-icon': 'calc(var(--spacing) * 12)',
        } as CSSProperties
      }
    >
      {/* Icon-mode labels appear as soon as the pointer reaches an entry, like the header's hints. */}
      <TooltipProvider delay={0}>{children}</TooltipProvider>
    </SidebarProvider>
  );
}

/**
 * Keeps the application shell inside the visual viewport when a mobile browser shrinks only the visual viewport
 * (and pans it downward) for the soft keyboard, such as iOS Safari / WebKit or browsers ignoring
 * `interactive-widget=resizes-content`.
 */
function useShellKeyboardFit(): (element: HTMLDivElement | null) => void {
  const elementRef = useRef<HTMLDivElement | null>(null);
  const [attached, setAttached] = useState(0);
  useEffect(() => {
    const viewport = window.visualViewport;
    const element = elementRef.current;
    if (!element || !viewport) return;
    const { style, dataset } = element;
    const fit = (): void => {
      const keyboard =
        window.matchMedia('(max-width: 767px)').matches &&
        viewport.scale === 1 &&
        viewport.height < window.innerHeight - 60;
      if (keyboard) {
        style.position = 'fixed';
        style.top = `${Math.max(0, viewport.offsetTop)}px`;
        style.left = '0';
        style.right = '0';
        style.height = `${Math.max(0, viewport.height)}px`;
        dataset.keyboard = '';
      } else {
        style.position = '';
        style.top = '';
        style.left = '';
        style.right = '';
        style.height = '';
        delete dataset.keyboard;
      }
    };
    fit();
    viewport.addEventListener('resize', fit);
    viewport.addEventListener('scroll', fit);
    return () => {
      viewport.removeEventListener('resize', fit);
      viewport.removeEventListener('scroll', fit);
      style.position = '';
      style.top = '';
      style.left = '';
      style.right = '';
      style.height = '';
      delete dataset.keyboard;
    };
  }, [attached]);
  return useCallback((next: HTMLDivElement | null) => {
    if (elementRef.current === next) return;
    elementRef.current = next;
    setAttached((count) => count + 1);
  }, []);
}

/**
 * shadcn's provider toggles the sidebar on Ctrl/Cmd+B from a `window` keydown listener. The template has no such
 * shortcut (it is bold in every rich-text editor), so a `document` listener in the bubble phase stops the event
 * before it reaches `window`. Whatever is focused, an editor included, still receives the key first.
 */
function useSuppressSidebarShortcut(): void {
  useEffect(() => {
    const stop = (event: KeyboardEvent) => {
      if (event.key === 'b' && (event.metaKey || event.ctrlKey))
        event.stopPropagation();
    };
    document.addEventListener('keydown', stop);
    return () => document.removeEventListener('keydown', stop);
  }, []);
}

/**
 * The sidebar: the brand, what stays above the menu, the given navigation and an optional footer. On a desktop it is
 * shadcn's `Sidebar` in icon mode, in the container `client.layout.sidebarVariant` names; on a phone it is a Drawer
 * rendered here with the same slots, because the primitive's own mobile sheet carries an untranslated title.
 */
export function AppSidebar({
  children,
  top,
  footer,
  label,
}: {
  readonly children: ReactNode;
  /** Rows kept in view above the scrolling navigation, such as the settings' way back and search, set off by a line. */
  readonly top?: ReactNode;
  readonly footer?: ReactNode;
  /** The accessible name of the sidebar, and the title of the phone's sheet. */
  readonly label: string;
}): ReactElement {
  const { t } = useTranslation();
  const { isMobile, openMobile, setOpenMobile, state } = useSidebar();
  const navigate = useNavigate();
  const drawerActions = useRef<{ close(): void; unmount(): void } | null>(null);
  const base = useHref('/').replace(/\/$/, '');
  const { sidebarVariant } = useShellConfig();
  // A sheet left open on a phone must not reappear when the window narrows again after widening.
  useEffect(() => {
    if (!isMobile && openMobile) setOpenMobile(false);
  }, [isMobile, openMobile, setOpenMobile]);

  const header = (
    <SidebarHeader className='h-(--app-header-height) shrink-0 flex-row items-center justify-between border-b border-sidebar-border px-5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0'>
      <AppBrand compact={state === 'collapsed' && !isMobile} />
      {isMobile ? (
        <Button
          aria-label={t('navigation.close', {
            defaultValue: 'Close navigation',
          })}
          className='max-sm:size-[44px] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:border-sidebar-ring focus-visible:ring-sidebar-ring dark:hover:bg-sidebar-accent'
          onClick={() => setOpenMobile(false)}
          size='icon'
          variant='ghost'
        >
          <X />
        </Button>
      ) : null}
    </SidebarHeader>
  );
  const content = (
    <>
      {header}
      {top ? (
        <>
          <SidebarHeader className='shrink-0'>{top}</SidebarHeader>
          {/* The primitive's full width plus its side margins would overflow the sidebar; keep equal margins instead. */}
          <SidebarSeparator className='data-horizontal:w-auto' />
        </>
      ) : null}
      {/* The primitive hides the icon mode's overflow; a long menu still scrolls there. */}
      <SidebarContent className='app-navigation group-data-[collapsible=icon]:overflow-y-auto'>
        {children}
      </SidebarContent>
      {footer}
    </>
  );

  const railLabel = t('navigation.toggle', {
    defaultValue: 'Expand or collapse navigation',
  });

  if (isMobile)
    return (
      // Stays mounted so Base UI can animate opening and closing; a followed link unmounts it at once instead.
      <Drawer
        swipeDirection='left'
        backDismiss={false}
        actionsRef={drawerActions}
        open={openMobile}
        onOpenChange={setOpenMobile}
      >
        {/* The attributes and classes of the primitive's own mobile branch, so `sidebar-*` styles apply alike. */}
        <DrawerContent
          onClickCapture={(event) => {
            // Remove both portal layers before Safari snapshots the outgoing history entry.
            const link =
              event.target instanceof Element
                ? event.target.closest('a[href]')
                : null;
            if (
              !(link instanceof HTMLAnchorElement) ||
              (link.target && link.target !== '_self') ||
              link.hasAttribute('download') ||
              event.defaultPrevented ||
              event.button !== 0 ||
              event.metaKey ||
              event.ctrlKey ||
              event.shiftKey ||
              event.altKey ||
              link.origin !== window.location.origin ||
              (link.pathname !== base && !link.pathname.startsWith(base + '/'))
            )
              return;
            event.preventDefault();
            const to = {
              pathname: link.pathname.slice(base.length) || '/',
              search: link.search,
              hash: link.hash,
            };
            flushSync(() => setOpenMobile(false));
            // Skip the exit animation: nothing of the drawer may remain in the outgoing entry's snapshot.
            flushSync(() => drawerActions.current?.unmount());
            void navigate(to);
          }}
          data-sidebar='sidebar'
          data-slot='sidebar'
          data-mobile='true'
          className='w-(--sidebar-width) gap-0 bg-sidebar p-0 text-sidebar-foreground'
          showCloseButton={false}
          side='left'
          style={
            { '--sidebar-width': 'calc(var(--spacing) * 72)' } as CSSProperties
          }
        >
          <DrawerHeader className='sr-only'>
            <DrawerTitle>{label}</DrawerTitle>
            <DrawerDescription>
              {t('navigation.description', {
                defaultValue: 'Go to a page of this application.',
              })}
            </DrawerDescription>
          </DrawerHeader>
          <div className='flex h-full w-full flex-col'>{content}</div>
        </DrawerContent>
      </Drawer>
    );

  return (
    <Sidebar
      collapsible='icon'
      variant={sidebarVariant}
      role='complementary'
      aria-label={label}
    >
      {content}
      {/* The primitive's edge handle; its built-in label is untranslated, and the props given here replace it. */}
      <SidebarRail aria-label={railLabel} title={railLabel} />
    </Sidebar>
  );
}

/** The header's sidebar button: opens the sheet on a phone, and switches the icon mode on a desktop. */
export function AppSidebarToggle(): ReactElement {
  const { t } = useTranslation();
  const { isMobile, state, toggleSidebar } = useSidebar();
  const collapsed = state === 'collapsed';
  const label = isMobile
    ? t('navigation.open', { defaultValue: 'Open navigation' })
    : collapsed
      ? t('navigation.expand', { defaultValue: 'Expand navigation' })
      : t('navigation.collapse', { defaultValue: 'Collapse navigation' });
  return (
    <Button
      aria-label={label}
      aria-pressed={isMobile ? undefined : collapsed}
      className='size-9 rounded-xl text-muted-foreground hover:text-foreground'
      onClick={toggleSidebar}
      size='icon'
      variant='ghost'
    >
      <PanelLeft />
    </Button>
  );
}
