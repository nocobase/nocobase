/**
 * "Where my runs go first", for the person's preferences: which kind of runtime the Coding Agent runs they queue from
 * now on go to first (`ChatPreferences.runnerPreference`) — whichever fits, their own runtimes or the team's. Only a
 * preference: the other kind takes a run when the preferred one has no room, is offline or cannot run it. One
 * preference row, like `DefaultAgentPreference`.
 */
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { ACCESS_NAMESPACE } from '../../shared/access.js';
import {
  RUNNER_PREFERENCES,
  type RunnerPreference as RunnerPreferenceValue,
} from '../../shared/conversations.js';
import { PreferenceSelect } from './preference-select.js';

export function RunnerPreference(): ReactElement {
  const { t } = useTranslation(ACCESS_NAMESPACE);
  return (
    <PreferenceSelect
      id='ag-profile-runner'
      testId='profile-runner'
      label={t('me.runner.label')}
      description={t('me.runner.description')}
      saved={t('me.runner.saved')}
      items={RUNNER_PREFERENCES.map((value) => ({
        value,
        label: t(`me.runner.${value}`),
      }))}
      read={(preferences) => preferences.runnerPreference}
      patch={(value) => ({
        runnerPreference: value as RunnerPreferenceValue,
      })}
    />
  );
}
