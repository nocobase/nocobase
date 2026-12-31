import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import { Link } from 'react-router';

import { useModuleTabs } from '../../hooks/use-module-tabs.js';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../../components/ui/alert.js';
import { DEPARTMENT_NAMESPACE } from '../../namespace.js';
import { DEPARTMENT_ROUTES } from '../../routes.js';

/**
 * What an unknown address inside the module shows, such as an Enterprise tab on a Community installation: a not-found
 * notice and a link back to Departments & members in the same entry.
 */
export function NotFoundView(): ReactElement {
  const { t } = useTranslation(DEPARTMENT_NAMESPACE);
  const { tabs } = useModuleTabs();
  const back = tabs.find(
    (tab) =>
      tab.id === DEPARTMENT_ROUTES.members ||
      tab.id === DEPARTMENT_ROUTES.menuMembers,
  );
  return (
    <Alert>
      <AlertTitle>{t('notFound.title')}</AlertTitle>
      <AlertDescription>
        <p>{t('notFound.description')}</p>
        {back ? (
          <Link
            to={back.path}
            className='font-medium text-primary underline-offset-4 hover:underline'
          >
            {t('notFound.back')}
          </Link>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}
