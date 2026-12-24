import { SYSTEM_SETTINGS_ROUTE_PATH } from '@nocobase/app-client/plugins';
import { useTranslation } from '@nocobase/i18n/client';
import { Settings } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link, useLocation } from 'react-router';
import { cn } from 'cn';

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';

import {
  isOpeningLocation,
  isReloadNavigation,
  isSettingsPath,
  readSettingsReturn,
  useSidebarReturnTarget,
} from '../../routing/settings-shell.js';

/**
 * The System settings entry in the header (`client.systemSettings.entry: header`), the same size as the other header
 * buttons and marked as current on every settings page. There it leads back where the sidebar's Back does: the page
 * the viewer left, or home when the document opened on a settings page (`settings-back.tsx`).
 */
export function SystemSettingsButton(): ReactElement {
  const { t } = useTranslation();
  const location = useLocation();
  const current = isSettingsPath(location.pathname);
  const contextReturnTo = useSidebarReturnTarget();
  const to = !current
    ? SYSTEM_SETTINGS_ROUTE_PATH
    : contextReturnTo !== undefined
      ? contextReturnTo
      : isOpeningLocation(location) && !isReloadNavigation()
        ? '/'
        : readSettingsReturn();
  const label = current
    ? t('settings.leave', { defaultValue: 'Leave system settings' })
    : t('settings.open', { defaultValue: 'Open system settings' });
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Link
            to={to}
            aria-current={current ? 'page' : undefined}
            className={cn(
              'inline-flex size-10 items-center justify-center rounded-xl border border-border bg-background/60 text-foreground transition-colors hover:bg-muted [&_svg]:size-4',
              current &&
                'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 dark:border-primary/50',
            )}
            data-testid='system-settings-header-button'
          />
        }
        aria-label={label}
      >
        <Settings aria-hidden />
      </TooltipTrigger>
      <TooltipContent side='bottom'>{label}</TooltipContent>
    </Tooltip>
  );
}
