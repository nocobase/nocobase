/**
 * "My reasoning effort", for the person's preferences: how hard the agent thinks in the conversations they start when
 * they choose nothing in the conversation (`ChatPreferences.effort`), or each agent's default. The server applies it
 * where the agent's coding tool offers it. One preference row, like `DefaultAgentPreference`.
 */
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';

import { ACCESS_NAMESPACE } from '../../shared/access.js';
import { PREFERRED_EFFORTS } from '../../shared/agents.js';
import { PreferenceSelect } from './preference-select.js';

const DEFAULT = '__default__';

export function EffortPreference(): ReactElement {
  const { t } = useTranslation(ACCESS_NAMESPACE);
  return (
    <PreferenceSelect
      id='ag-profile-effort'
      testId='profile-effort'
      label={t('me.effort.label')}
      description={t('me.effort.description')}
      saved={t('me.effort.saved')}
      items={[
        { value: DEFAULT, label: t('me.effort.default') },
        ...PREFERRED_EFFORTS.map((value) => ({
          value,
          label: t(`agents.effort.${value}`, { defaultValue: value }),
        })),
      ]}
      read={(preferences) => preferences.effort ?? DEFAULT}
      patch={(value) => ({ effort: value === DEFAULT ? null : value })}
    />
  );
}
