import { getAvatarInitials } from '@nocobase/app-client';
import { useAuthentication } from '@nocobase/app-plugin-authentication/client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '#components/ui/sidebar';

/**
 * Who the personal settings belong to, as shadcn's `NavUser` shows a person: a large sidebar row with a rounded avatar,
 * the name and a second line. It only names the account, so the row is not a control. Hidden while the sidebar shows
 * icons only.
 */
export function PersonalSettingsIdentity({
  detail = 'title',
}: {
  /** The second line: the area's title, or the account's email when the surrounding header already carries that title. */
  readonly detail?: 'title' | 'email';
}): ReactElement | null {
  const { session } = useAuthentication();
  const { t } = useTranslation();
  const { isMobile, state } = useSidebar();
  if (state === 'collapsed' && !isMobile) return null;
  const user = session?.user;
  const name =
    user?.name ||
    user?.email ||
    t('account.fallback', { defaultValue: 'Account' });
  const initials = getAvatarInitials(name, { cjk: Boolean(user?.name) });
  const second =
    detail === 'email'
      ? user?.name && user.email
        ? user.email
        : undefined
      : t('settings.personal.title');
  return (
    <SidebarMenu data-slot='personal-settings-identity'>
      <SidebarMenuItem>
        <SidebarMenuButton
          render={<div />}
          size='lg'
          className='cursor-default hover:bg-transparent hover:text-sidebar-foreground active:bg-transparent active:text-sidebar-foreground'
        >
          {user?.image ? (
            <img
              src={user.image}
              alt=''
              className='size-8 shrink-0 rounded-lg object-cover'
            />
          ) : (
            <span className='grid size-8 shrink-0 place-items-center rounded-lg bg-sidebar-accent text-xs font-medium text-sidebar-accent-foreground'>
              {initials}
            </span>
          )}
          <span className='grid min-w-0 flex-1 text-start text-sm leading-tight'>
            <span className='truncate font-medium'>{name}</span>
            {second ? (
              <span className='truncate text-xs text-muted-foreground'>
                {second}
              </span>
            ) : null}
          </span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
