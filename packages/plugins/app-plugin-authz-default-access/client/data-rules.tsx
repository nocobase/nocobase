import { AUTHORIZATION_NAMESPACE } from '@nocobase/app-plugin-authorization/client';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import {
  AuthorizationPage,
  DATA_RULES_TAB,
} from '@nocobase/app-plugin-authorization/client/page-frame';
import { RulePanels } from '@nocobase/app-plugin-authorization/client/page-parts/data-rules';

export default function DataRulesPage(): ReactElement {
  const { t } = useTranslation(AUTHORIZATION_NAMESPACE);
  return (
    <AuthorizationPage
      tab={DATA_RULES_TAB}
      description={t('settings.dataRulesDescription')}
    >
      {(tabs) => <RulePanels tabs={tabs} />}
    </AuthorizationPage>
  );
}
