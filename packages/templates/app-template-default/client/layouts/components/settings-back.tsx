import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { ArrowLeft } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link, useLocation } from 'react-router';

import { buttonVariants } from '#components/ui/button';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '#components/ui/sidebar';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';

import {
  isAnySettingsPath,
  isOpeningLocation,
  isReloadNavigation,
  readSettingsReturn,
  useSidebarReturnTarget,
} from '../../routing/settings-shell.js';

/**
 * The first row above the system and personal settings menus and a route's independent sidebar (`route.sidebar`): back
 * to where the viewer came from.
 */
export function SettingsBack({
  active,
  className,
  iconClassName,
  iconOnly = false,
  label: labelOverride,
  title,
}: {
  /** Whether the location is inside a sidebar that replaces the main menu; defaults to whether it is a settings page. */
  readonly active?: boolean;
  readonly className?: string;
  readonly iconClassName?: string;
  /** The arrow alone, for placing beside a page heading or sharing a compact row with another control. */
  readonly iconOnly?: boolean;
  /** Replaces the translated "Back". */
  readonly label?: string | undefined;
  /** When set, renders the workspace sidebar header (`← Title`) in expanded mode and a centered icon with tooltip when collapsed. */
  readonly title?: string | undefined;
} = {}): ReactElement {
  const { t } = useTranslation();
  const location = useLocation();
  const { isMobile, setOpenMobile, state } = useSidebar();
  const label = labelOverride ?? t('settings.back', { defaultValue: 'Back' });
  // Read on every location of such a sidebar, after the layout tracks the previous sidebar area
  // (`useSidebarReturn`); a page the document opened directly on (not reloaded) leads home.
  const inAlternateSidebar = active ?? isAnySettingsPath(location.pathname);
  const contextReturnTo = useSidebarReturnTarget();
  const to = !inAlternateSidebar
    ? '/'
    : contextReturnTo !== undefined
      ? contextReturnTo
      : isOpeningLocation(location) && !isReloadNavigation()
        ? '/'
        : readSettingsReturn();
  const closeMobile = () => {
    if (isMobile) setOpenMobile(false);
  };
  const link = <Link to={to} onClick={closeMobile} />;
  if (title) {
    if (state === 'collapsed' && !isMobile)
      return (
        <Tooltip>
          <TooltipTrigger
            render={link}
            aria-label={label}
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'icon' }),
              'size-8 shrink-0 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:border-sidebar-ring focus-visible:ring-sidebar-ring dark:hover:bg-sidebar-accent',
            )}
          >
            <ArrowLeft className='size-4 rtl:rotate-180' aria-hidden />
          </TooltipTrigger>
          <TooltipContent role='tooltip' side='right' sideOffset={8}>
            {label}
          </TooltipContent>
        </Tooltip>
      );
    return (
      <Link
        to={to}
        onClick={closeMobile}
        aria-label={label}
        data-slot='sidebar-back-header'
        className={cn(
          'group/back inline-flex min-w-0 items-center gap-1.5 rounded-md py-1.5 ps-1 pe-0.5 text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
          isMobile && 'min-h-[44px]',
        )}
      >
        <ArrowLeft
          aria-hidden
          className='size-4 shrink-0 text-muted-foreground transition-[color,transform] group-hover/back:-translate-x-0.5 rtl:rotate-180 rtl:motion-safe:group-hover/back:translate-x-0.5 group-hover/back:text-sidebar-foreground motion-reduce:transition-none motion-reduce:group-hover/back:translate-x-0'
        />
        <span
          className='truncate text-sm font-semibold tracking-tight'
          onMouseEnter={(event) => {
            const el = event.currentTarget;
            if (el.scrollWidth > el.clientWidth) el.title = title;
            else el.removeAttribute('title');
          }}
        >
          {title}
        </span>
      </Link>
    );
  }
  if (iconOnly)
    return (
      <Link
        to={to}
        onClick={closeMobile}
        aria-label={label}
        className={cn(
          'group/back inline-flex size-9 shrink-0 items-center justify-center rounded-md text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
          // A finger's target wherever the sidebar is a sheet, in every theme's spacing.
          isMobile && 'size-[44px]',
          className,
        )}
      >
        <ArrowLeft
          className={cn(
            'size-4 transition-[color,transform] group-hover/back:-translate-x-0.5 rtl:rotate-180 rtl:motion-safe:group-hover/back:translate-x-0.5 group-hover/back:text-foreground motion-reduce:transition-none motion-reduce:group-hover/back:translate-x-0',
            iconClassName,
          )}
          aria-hidden
        />
      </Link>
    );
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          render={link}
          tooltip={{ children: label, role: 'tooltip', sideOffset: 8 }}
        >
          <ArrowLeft className='rtl:rotate-180' />
          <span>{label}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
