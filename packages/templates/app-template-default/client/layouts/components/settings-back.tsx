import { useTranslation } from '@nocobase/i18n/client';
import { ArrowLeft } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link, useLocation } from 'react-router';

import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '#components/ui/sidebar';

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
  label: labelOverride,
}: {
  /** Whether the location is inside a sidebar that replaces the main menu; defaults to whether it is a settings page. */
  readonly active?: boolean;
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
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          render={
            <Link
              to={to}
              onClick={() => {
                if (isMobile) setOpenMobile(false);
              }}
            />
          }
          tooltip={{ children: label, role: 'tooltip', sideOffset: 8 }}
        >
          <ArrowLeft />
          <span>{label}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
