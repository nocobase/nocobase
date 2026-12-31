import { useApiClient } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useCallback, useMemo, type ReactElement } from 'react';
import { Link, useLocation } from 'react-router';
import { SetupReadiness } from '#components/setup-readiness';
import {
  setupInspectionFailure,
  useSetupReadiness,
} from '#components/setup-readiness-state';
import { Button } from '#components/ui/button';
import { settingsScope, type ProjectSettings } from './model.js';

/**
 * The list's setup hint (SetupReadiness): while the module's default owner is unset, new projects start without an
 * owner, so the list says so and links to the settings page. It reads the real settings, hides once they are
 * complete, and checks again on return from the settings page.
 */
export function ProjectSetupHint(): ReactElement | null {
  const { t } = useTranslation();
  const api = useApiClient();
  const location = useLocation();
  const checks = useMemo(
    () => [
      {
        id: 'defaultOwner',
        title: t('uiReference.setupOwner'),
        description: t('uiReference.setupOwnerHint'),
        action: (
          <Button
            variant='outline'
            size='sm'
            render={<Link to='settings' />}
            nativeButton={false}
          >
            {t('uiReference.openSettings')}
          </Button>
        ),
      },
    ],
    [t],
  );
  const inspect = useCallback(async () => {
    try {
      const { data } = await api.request<{ data: ProjectSettings }>({
        path: settingsScope,
      });
      return {
        defaultOwner: { status: data.defaultOwner ? 'ready' : 'missing' },
      } as const;
    } catch (error) {
      return { defaultOwner: setupInspectionFailure(error) };
    }
  }, [api]);
  const state = useSetupReadiness(checks, inspect, {
    refreshKey: location.key,
  });
  return (
    <SetupReadiness
      state={state}
      labels={{
        title: t('settings.setup.title'),
        checking: t('settings.setup.checking'),
        checkAgain: t('settings.setup.checkAgain'),
        ready: t('settings.setup.ready'),
        missing: t('settings.setup.missing'),
        unknown: {
          unavailable: t('settings.setup.unavailable'),
          signIn: t('settings.setup.signIn'),
          forbidden: t('settings.setup.forbidden'),
          invalid: t('settings.setup.invalid'),
        },
      }}
    />
  );
}
