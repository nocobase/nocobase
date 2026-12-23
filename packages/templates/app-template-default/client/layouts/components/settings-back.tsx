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
  readSettingsReturn,
} from '../../routing/settings-shell.js';

/**
 * The first row above the system and personal settings menus and a route's independent sidebar (`route.sidebar`): back
 * to where the viewer came from.
 */
export function SettingsBack({
  active,
  iconOnly = false,
  label: labelOverride,
}: {
  /** Whether the location is inside a sidebar that replaces the main menu; defaults to whether it is a settings page. */
  readonly active?: boolean;
  /** The arrow alone with its label in a tooltip, for the row shared with the search (`SettingsTop`) or a primary action (`RouteSidebarTop`). */
  readonly iconOnly?: boolean;
  /** Replaces the translated "Back". */
  readonly label?: string;
} = {}): ReactElement {
  const { t } = useTranslation();
  const location = useLocation();
  const { isMobile, setOpenMobile } = useSidebar();
  const label = labelOverride ?? t('settings.back', { defaultValue: 'Back' });
  // Read on every location of such a sidebar, after the layout stored the page the viewer left
  // (`useRememberSettingsReturn`); the page the document opened on leads home.
  const inAlternateSidebar = active ?? isAnySettingsPath(location.pathname);
  const to =
    inAlternateSidebar && !isOpeningLocation(location)
      ? readSettingsReturn()
      : '/';
  const link = (
    <Link
      to={to}
      onClick={() => {
        if (isMobile) setOpenMobile(false);
      }}
    />
  );
  if (iconOnly)
    return (
      <Tooltip>
        <TooltipTrigger
          render={link}
          aria-label={label}
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'icon' }),
            'shrink-0 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:border-sidebar-ring focus-visible:ring-sidebar-ring dark:hover:bg-sidebar-accent',
            // A finger's target wherever the sidebar is a sheet, in every theme's spacing.
            isMobile && 'size-[44px]',
          )}
        >
          <ArrowLeft aria-hidden />
        </TooltipTrigger>
        <TooltipContent side='bottom'>{label}</TooltipContent>
      </Tooltip>
    );
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          render={link}
          tooltip={{ children: label, role: 'tooltip', sideOffset: 8 }}
        >
          <ArrowLeft />
          <span>{label}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
