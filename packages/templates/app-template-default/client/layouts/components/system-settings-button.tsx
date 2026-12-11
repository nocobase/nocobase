import { SYSTEM_SETTINGS_ROUTE_PATH } from '@nocobase/app-client/plugins';
import { useTranslation } from '@nocobase/i18n/client';
import { Settings } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link, useLocation } from 'react-router';
import { cn } from 'cn';

import { Button } from '#components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';

import { isSettingsPath } from '../../routing/settings-shell.js';

/**
 * The System settings entry in the header (`client.systemSettings.entry: header`), the same size as the other header
 * buttons and marked as current on every settings page.
 */
export function SystemSettingsButton(): ReactElement {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const current = isSettingsPath(pathname);
  const label = t('settings.open', { defaultValue: 'Open system settings' });
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant='outline'
            size='icon'
            nativeButton={false}
            render={<Link to={SYSTEM_SETTINGS_ROUTE_PATH} />}
            aria-current={current ? 'page' : undefined}
            aria-label={label}
            className={cn(
              'size-10 rounded-xl border-border bg-background/60 text-foreground',
              current &&
                'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary dark:border-primary/50',
            )}
            data-testid='system-settings-header-button'
          />
        }
      >
        <Settings />
      </TooltipTrigger>
      <TooltipContent side='bottom'>
        {t('settings.title', { defaultValue: 'System settings' })}
      </TooltipContent>
    </Tooltip>
  );
}
